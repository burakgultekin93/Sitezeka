// KY-B duman testi: kullanıcı/yetki + düzeltme talebi (backend v1). Geçici DB; dev.db ve QA şablon DB'lerine DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/ky-duman.ts
// Kapsam: izin paketi + kişi başı KALDIR/VER (son kayıt geçerli), tüm yazma action'larında sunucu reddi, KULLANICI doğrudan iptal/düzenleme yapamaz,
// onayda ters + yeni fiş ve fiş dengesi, kilitli dönem kuralı, onaylı yıl reddi, red gerekçesi zorunlu, siteId izolasyonu, kullanıcı yönetimi, rozet.
import assert from "node:assert";
import { execSync } from "node:child_process";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { mkdtempSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const kavanoz = new Map<string, string>();
const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") {
    return { cookies: async () => ({
      get: (ad: string) => (kavanoz.has(ad) ? { name: ad, value: kavanoz.get(ad)! } : undefined),
      set: (ad: string, v: string) => { kavanoz.set(ad, v); },
      delete: (ad: string) => { kavanoz.delete(ad); },
    }) };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

// DIŞ İSTEK YOK.
let disIstek = 0;
const yasak = () => { disIstek++; throw new Error("DIŞ İSTEK YASAK (demo)"); };
(globalThis as { fetch: unknown }).fetch = yasak;
(http as unknown as { request: unknown }).request = yasak; (https as unknown as { request: unknown }).request = yasak;
(http as unknown as { get: unknown }).get = yasak; (https as unknown as { get: unknown }).get = yasak;
net.Socket.prototype.connect = yasak as never;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
type R = { ok: boolean; hata?: string };
function ok<T extends R>(r: T, ad = ""): Extract<T, { ok: true }> { assert.ok(r.ok, `${ad}: beklenen başarı, hata: ${(r as { hata?: string }).hata}`); return r as Extract<T, { ok: true }>; }
function red(r: R, desen: RegExp, ad = "") { assert.ok(!r.ok, `${ad}: reddedilmeliydi`); assert.match(r.hata ?? "", desen, `${ad}: hata metni: ${r.hata}`); }

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-ky-")), "ky.db");
  const env = temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` });
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const O = await import("../apps/web/src/lib/oturum");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const P = await import("../apps/web/src/lib/yetki-paket");
  const T = await import("../apps/web/src/lib/veri/tahsilat-actions");
  const G = await import("../apps/web/src/lib/veri/gider-actions");
  const B = await import("../apps/web/src/lib/veri/borclandirma-actions");
  const IL = await import("../apps/web/src/lib/veri/iletisim-actions");
  const K = await import("../apps/web/src/lib/veri/kasa-actions");
  const AE = await import("../apps/web/src/lib/veri/adres-etiketi-actions");
  const BIL = await import("../apps/web/src/lib/veri/bildirim-actions");
  const D = await import("../apps/web/src/lib/veri/duzeltme-actions");
  const DC = await import("../apps/web/src/lib/veri/duzeltme");
  const KA = await import("../apps/web/src/lib/veri/kullanici-actions");
  const { menuRozetleri } = await import("../apps/web/src/lib/veri/menu-rozet");
  const { BUGUN } = await import("../apps/web/src/lib/veri/daireler");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;

  // ---- oturum yardımcıları (cookie jar; DB'de kullanıcının güncel rolleri okunur)
  const girisYap = async (telefon: string) => {
    const u = await db.kullanici.findUniqueOrThrow({ where: { telefon }, include: { roller: true } });
    kavanoz.clear();
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: u.id, a: u.ad, e: Date.now() + 3_600_000, r: u.roller.map((r) => ({ s: r.siteId, r: r.rol as never })) }));
    kavanoz.set(IM.SITE_COOKIE, siteId);
    return u;
  };
  const yonetici = () => kavanoz.clear(); // oturumsuz DEMO = demo yönetici
  const ayse = await db.kullanici.findUniqueOrThrow({ where: { telefon: "05550000091" } });
  const mehmet = await db.kullanici.findUniqueOrThrow({ where: { telefon: "05550000092" } });
  const denetci = "05550000002", kurul = "05550000003", sakin = "05550000007", yoneticiTel = "05550000001", ayseTel = "05550000091", mehmetTel = "05550000092";

  const fisSayisi = () => db.yevmiyeFis.count({ where: { siteId } });
  const sonFisNo = async () => (await db.siteAyar.findUniqueOrThrow({ where: { siteId } })).sonFisNo;
  async function dengesizFis() {
    const f = await db.yevmiyeFis.findMany({ where: { siteId }, include: { satirlar: true } });
    return f.filter((x) => x.satirlar.reduce((s, y) => s + y.borcKurus, 0) !== x.satirlar.reduce((s, y) => s + y.alacakKurus, 0)).length;
  }
  const kasaBak = async (id: string) => {
    const g = await db.yevmiyeSatir.aggregate({ where: { siteId, kasaHesapId: id, hesapKod: { in: ["100", "102"] } }, _sum: { borcKurus: true, alacakKurus: true } });
    return (g._sum.borcKurus ?? 0) - (g._sum.alacakKurus ?? 0);
  };

  adim("1) Saf izin motoru: paket, VER/KALDIR, son kayıt geçerli, yalnız-yönetici izinleri");
  {
    const kul = P.etkinIzinler(["KULLANICI"]);
    for (const i of ["okuma.mali", "talep.olustur", "tahsilat.gir", "gider.gir"] as const) assert.ok(kul.has(i), `KULLANICI paketi ${i}`);
    for (const i of ["gider.onayla", "borclandir", "iletisim.gonder", "ayar.degistir", "kullanici.yonet", "donem.kilitle", "duzeltme.karar", "okuma.kisi"] as const) assert.ok(!kul.has(i), `KULLANICI paketi ${i} YOK`);
    assert.equal(P.etkinIzinler(["YONETICI"]).size, P.IZINLER.length, "yönetici hepsi");
    assert.equal(P.etkinIzinler(["YONETICI"], [{ izin: "tahsilat.gir", islem: "KALDIR", tarih: new Date() }]).has("tahsilat.gir"), true, "yönetici kapatılamaz");
    const t0 = new Date("2026-01-01"), t1 = new Date("2026-01-02"), t2 = new Date("2026-01-03");
    assert.ok(!P.etkinIzinler(["KULLANICI"], [{ izin: "tahsilat.gir", islem: "KALDIR", tarih: t0 }]).has("tahsilat.gir"), "KALDIR");
    assert.ok(P.etkinIzinler(["KULLANICI"], [{ izin: "tahsilat.gir", islem: "KALDIR", tarih: t0 }, { izin: "tahsilat.gir", islem: "VER", tarih: t1 }]).has("tahsilat.gir"), "son kayıt VER");
    assert.ok(!P.etkinIzinler(["KULLANICI"], [{ izin: "tahsilat.gir", islem: "KALDIR", tarih: t2 }, { izin: "tahsilat.gir", islem: "VER", tarih: t1 }]).has("tahsilat.gir"), "kayıt sırası tarihe göre (son = KALDIR)");
    assert.ok(P.etkinIzinler(["KULLANICI"], [{ izin: "borclandir", islem: "VER", tarih: t0 }]).has("borclandir"), "VER paket dışı izin ekler");
    for (const y of P.YALNIZ_YONETICI) assert.ok(!P.etkinIzinler(["KULLANICI"], [{ izin: y, islem: "VER", tarih: t0 }]).has(y), `${y} yönetici dışına verilemez`);
    assert.ok(P.etkinIzinler(["KULLANICI", "DENETCI"]).has("okuma.mali"), "çoklu rol birleşir");
    assert.deepEqual(P.paketSapmasi(["KULLANICI"], [{ izin: "tahsilat.gir", islem: "KALDIR", tarih: t0 }, { izin: "gider.gir", islem: "VER", tarih: t0 }, { izin: "borclandir", islem: "VER", tarih: t0 }]).map((x) => x.izin).sort(), ["borclandir", "tahsilat.gir"], "sapma yalnız gerçekten farklıysa");
  }

  adim("2) Seed: kilit rakamlar + 2 KULLANICI + talepler (BEKLIYOR fiş yazmaz)");
  const fis0 = await fisSayisi();
  assert.equal(await dengesizFis(), 0, "seed fişleri dengeli");
  assert.equal(await db.kullaniciRol.count({ where: { siteId, rol: "KULLANICI" } }), 2);
  const mehmetIzin = await db.kullaniciIzin.findMany({ where: { siteId, kullaniciId: mehmet.id } });
  assert.deepEqual(mehmetIzin.map((x) => `${x.izin}:${x.islem}`), ["tahsilat.gir:KALDIR"], "personelin tahsilat.gir KALDIR kaydı");
  assert.equal(await db.duzeltmeTalebi.count({ where: { siteId, durum: "BEKLIYOR" } }), 3);
  assert.equal(await db.duzeltmeTalebi.count({ where: { siteId, durum: "ONAYLANDI" } }), 1);
  assert.equal(await db.duzeltmeTalebi.count({ where: { siteId, durum: "REDDEDILDI" } }), 1);
  const bekleyenler = await db.duzeltmeTalebi.findMany({ where: { siteId, durum: "BEKLIYOR" } });
  assert.deepEqual(bekleyenler.map((t) => t.kayitTuru).sort(), ["DAIRE_KISI", "GIDER", "ODEME"]);
  assert.equal((await menuRozetleri()).duzeltmeBekleyen, 3, "rozet: duzeltmeBekleyen = 3");
  assert.equal(await db.duzeltmeTalebi.count({ where: { siteId: "baska-site" } }), 0);
  const tOdeme = bekleyenler.find((t) => t.kayitTuru === "ODEME")!, tGider = bekleyenler.find((t) => t.kayitTuru === "GIDER")!, tKisi = bekleyenler.find((t) => t.kayitTuru === "DAIRE_KISI")!;

  adim("3) Tüm yazma action'larında sunucu izin reddi (rol paketi + kişi başı KALDIR)");
  const kasa = await db.kasaHesap.findFirstOrThrow({ where: { siteId, hesapKod: "100" } });
  const gider0 = await db.gider.findFirstOrThrow({ where: { siteId, durum: "ONAYLI", tedarikciId: { not: null } } });
  const tahGirdi = { daireKod: "B-7", tutarKurus: 10000, tarih: "2026-11-20", kasaId: kasa.id, odeyenSifat: "MALIK" as const };
  const borcGirdi = { tur: "EK_BUTCE" as const, donem: "2026-11", vade: "2026-11-28", yontem: "SABIT" as const, tutarKurus: 1000, hedef: "DAIRELER" as const, dairelerIds: ["B-7"], aciklama: "x", sorumlu: "MALIK" as const };
  // KULLANICI (Ayşe): paket -> tahsilat.gir var; gider.onayla/borclandir/iletisim.gonder/ayar.degistir/okuma.kisi/kullanici.yonet/duzeltme.karar YOK
  await girisYap(ayseTel);
  red(await G.giderOde({ giderId: gider0.id, tutarKurus: 100, kasaId: kasa.id, tarih: "2026-11-20" }), /izniniz yok \(gider\.onayla\)/, "KULLANICI giderOde");
  red(await B.borclandirmaUygula({ ...(ok(await (async () => { yonetici(); const x = await B.borclandirmaOnizle(borcGirdi); await girisYap(ayseTel); return x; })()).onizleme) }), /izniniz yok \(borclandir\)/, "KULLANICI borclandirmaUygula");
  red(await IL.iletisimGonderSimule({ tur: "TUMU" } as never, { tur: "ELLE", metin: "x" } as never, "SMS" as never), /izniniz yok \(iletisim\.gonder\)/, "KULLANICI iletişim");
  red(await K.kasaHesabiEkle({ ad: "Yeni", tur: "KASA" }), /izniniz yok \(ayar\.degistir\)/, "KULLANICI kasaHesabiEkle");
  red(await AE.adresEtiketiGetir(), /izniniz yok \(okuma\.kisi\)/, "KULLANICI okuma.kisi (KVKK)");
  red(await KA.kullaniciListele(), /izniniz yok \(kullanici\.yonet\)/, "KULLANICI kullanıcı yönetimi");
  red(await D.duzeltmeOnayla(tOdeme.id), /izniniz yok \(duzeltme\.karar\)/, "KULLANICI duzeltmeOnayla");
  red(await D.duzeltmeReddet(tOdeme.id, "deneme red"), /izniniz yok \(duzeltme\.karar\)/, "KULLANICI duzeltmeReddet");
  // KULLANICI: doğrudan düzenle/sil yok -> tahsilat iptali yalnız kayit.iptal izni olanda (yönetici); gider ödeme iptali de
  const odemeAyse = await db.odeme.findFirstOrThrow({ where: { siteId, durum: "AKTIF", kaynak: "MANUEL", bankaHareketId: null, fisId: { not: null }, id: { not: tOdeme.kayitId } }, orderBy: { tarih: "desc" } });
  red(await T.tahsilatIptal(odemeAyse.id, "doğrudan iptal denemesi"), /izniniz yok \(kayit\.iptal\)/, "KULLANICI doğrudan tahsilat iptali");
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: odemeAyse.id } })).durum, "AKTIF", "iptal olmadı");
  red(await K.hariciGelirIptal("yok", "deneme gerekce"), /izniniz yok \(kayit\.iptal\)/, "KULLANICI hariciGelirIptal");
  // Okuma serbest (KULLANICI okuma.mali)
  ok(await K.kasaHesaplari(), "KULLANICI okuma");
  // Personel (Mehmet): kişi başı KALDIR -> doğrudan tahsilat GİREMEZ
  await girisYap(mehmetTel);
  const f0 = await fisSayisi();
  red(await T.tahsilatKaydet(tahGirdi), /izniniz yok \(tahsilat\.gir\)/, "KALDIR: personel doğrudan tahsilat giremez");
  const bild = await db.odemeBildirimi.findFirstOrThrow({ where: { siteId, durum: "BEKLIYOR" } });
  red(await BIL.bildirimOnayla(bild.id, {}), /izniniz yok \(tahsilat\.gir\)/, "KALDIR: bildirim onayı = tahsilat");
  red(await BIL.bildirimReddet(bild.id, "deneme red"), /izniniz yok \(tahsilat\.gir\)/, "KALDIR: bildirim reddi");
  assert.equal((await db.odemeBildirimi.findUniqueOrThrow({ where: { id: bild.id } })).durum, "BEKLIYOR", "bildirim değişmedi");
  ok(await T.tahsilatOnizle(tahGirdi), "önizleme (okuma) KALDIR'dan etkilenmez");
  assert.equal(await fisSayisi(), f0, "reddedilen action fiş yazmadı");
  // Ayşe (paket: tahsilat.gir VAR): giriş yapabilir. (gerçek yazma bölüm 6'da; burada yalnız izin kontrolü)
  {
    const { izinKontrol } = await import("../apps/web/src/lib/yetki");
    await girisYap(ayseTel); assert.ok(await izinKontrol(await O.aktifBaglam(), "tahsilat.gir"), "Ayşe pakette tahsilat.gir");
    await girisYap(mehmetTel); assert.ok(!(await izinKontrol(await O.aktifBaglam(), "tahsilat.gir")), "Mehmet KALDIR");
    assert.ok(await izinKontrol(await O.aktifBaglam(), "gider.gir"), "Mehmet gider.gir hâlâ var (yalnız tahsilat KALDIR)");
  }
  // Mevcut roller bozulmadı
  await girisYap(denetci);
  red(await T.tahsilatKaydet(tahGirdi), /^Denetçi rolü değişiklik yapamaz$/, "DENETÇİ mesajı aynı");
  red(await G.tedarikciEkle({ ad: "Deneme A.Ş.", tur: "FIRMA" }), /^Denetçi rolü değişiklik yapamaz$/, "DENETÇİ gider");
  red(await B.borclandirmaUygula({} as never), /^Denetçi rolü değişiklik yapamaz$/, "DENETÇİ borçlandırma");
  ok(await K.kasaHesaplari(), "DENETÇİ okur");
  await girisYap(kurul);
  red(await T.tahsilatKaydet(tahGirdi), /^Bu işlem için yetkiniz yok\.$/, "KURUL yazamaz");
  await girisYap(sakin);
  red(await T.tahsilatKaydet(tahGirdi), /^Bu işlem için yetkiniz yok\.$/, "SAKIN yazamaz");
  yonetici();
  ok(await K.kasaHesaplari(), "demo yönetici okur");
  assert.equal(await fisSayisi(), f0, "reddedilen hiçbir action fiş yazmadı");

  adim("4) Kullanıcı yönetimi (yalnız kullanici.yonet): listele, ekle, rol, izin VER/KALDIR, pasifleştir; siteId süzgeci");
  {
    const l = ok(await KA.kullaniciListele(), "listele").kullanicilar;
    assert.ok(l.length >= 5, `kullanıcılar: ${l.length}`);
    for (const k of l) assert.ok(!k.telefonMaskeli.match(/\d{11}/) && /^0555 \*\*\* \*\* \d\d$/.test(k.telefonMaskeli), "telefon maskeli");
    assert.ok(!l.some((k) => k.roller.includes("SAKIN")), "sakinler yönetim listesinde değil");
    const m = l.find((k) => k.id === mehmet.id)!;
    assert.deepEqual(m.ozelIzinler, [{ izin: "tahsilat.gir", islem: "KALDIR" }], "özel rozeti");
    assert.ok(!m.etkinIzinler.includes("tahsilat.gir"));
    const ekle = ok(await KA.kullaniciEkle({ ad: "Sahte Kullanıcı", telefon: "0555 000 00 95", eposta: "sahte.kullanici@ornek.test", rol: "KULLANICI", geciciSifre: "Gecici-Duman-2026" }), "ekle");
    assert.ok(ekle.kullanici.etkinIzinler.includes("talep.olustur"));
    red(await KA.kullaniciEkle({ ad: "Aynı Telefon", telefon: "05550000095", rol: "KULLANICI", geciciSifre: "Gecici-Duman-2026" }), /zaten kayıtlı/, "mükerrer telefon");
    // KUL-F: telefon başka sitede kayıtlıysa mevcut hesaba bu site için rol eklenir; şifre/ad değişmez; geçici şifre yok sayılır ve bildirilir.
    const sBaska = await db.site.create({ data: { ad: "Başka Site (sahte)" } });
    const bk = await db.kullanici.create({ data: { ad: "Başka Sitede Kişi", telefon: "05550000097", roller: { create: { siteId: sBaska.id, rol: "KULLANICI" } } } });
    const mv = ok(await KA.kullaniciEkle({ ad: "Farklı Ad", telefon: "0555 000 00 97", rol: "DENETCI", geciciSifre: "Gecici-Duman-2026" }), "mevcut hesaba rol");
    assert.equal(mv.mevcutHesap, true); assert.equal(mv.sifreYokSayildi, true); assert.equal(mv.kullanici.id, bk.id); assert.deepEqual(mv.kullanici.roller, ["DENETCI"]);
    const bk2 = await db.kullanici.findUniqueOrThrow({ where: { id: bk.id } });
    assert.equal(bk2.ad, "Başka Sitede Kişi"); assert.equal(bk2.sifreOzeti, null, "şifre/ad değişmedi");
    assert.equal(await db.kullaniciRol.count({ where: { kullaniciId: bk.id } }), 2, "diğer sitedeki rol korunur");
    assert.ok(await db.denetimIzi.findFirst({ where: { siteId, kayitId: bk.id, islem: "KULLANICI_ROL_EKLENDI" } }), "iz");
    red(await KA.kullaniciEkle({ ad: "Farklı Ad", telefon: "0555 000 00 97", rol: "KULLANICI" }), /bu sitede zaten kayıtlı/, "aynı sitede ikinci kez");
    // P6-B: YONETICI artık atanabilir (ayrıntı scripts/p6b-duman.ts); SAKIN yalnız davet akışıyla eklenir.
    red(await KA.kullaniciEkle({ ad: "Sakin X", telefon: "05550000096", rol: "SAKIN" }), /atanamaz/, "SAKIN buradan atanamaz");
    red(await KA.kullaniciEkle({ ad: "X", telefon: "123", rol: "KULLANICI" }), /geçersiz|2-100/, "geçersiz girdi");
    // izin VER/KALDIR
    const yeniId = ekle.kullanici.id;
    const k1 = ok(await KA.kullaniciIzinDegistir(yeniId, "gider.gir", "KALDIR")).kullanici;
    assert.ok(!k1.etkinIzinler.includes("gider.gir") && k1.ozelIzinler.some((x) => x.izin === "gider.gir"));
    const k2 = ok(await KA.kullaniciIzinDegistir(yeniId, "gider.gir", "VER")).kullanici;
    assert.ok(k2.etkinIzinler.includes("gider.gir") && k2.ozelIzinler.length === 0, "VER sonra paketle aynı -> özel yok (son kayıt geçerli)");
    assert.equal(await db.kullaniciIzin.count({ where: { siteId, kullaniciId: yeniId } }), 2, "geçmiş silinmez");
    ok(await KA.kullaniciIzinDegistir(yeniId, "borclandir", "VER"));
    red(await KA.kullaniciIzinDegistir(yeniId, "duzeltme.karar", "VER"), /yalnız yöneticide/, "yönetici-izni verilemez");
    red(await KA.kullaniciIzinDegistir(yeniId, "kullanici.yonet", "VER"), /yalnız yöneticide/);
    red(await KA.kullaniciIzinDegistir(yeniId, "yok.izin", "VER"), /Bilinmeyen/);
    const yon = await db.kullanici.findUniqueOrThrow({ where: { telefon: yoneticiTel } });
    red(await KA.kullaniciIzinDegistir(yon.id, "tahsilat.gir", "KALDIR"), /kapatılamaz/, "yönetici izni kapatılamaz");
    assert.ok(await db.denetimIzi.count({ where: { siteId, islem: "IZIN_DEGISTI" } }) >= 4 && await db.denetimIzi.count({ where: { siteId, islem: "KULLANICI_EKLENDI" } }) >= 3, "denetim izi");
    // verilen izin gerçekten işe yarar: yeni kullanıcı borclandir artık var, iletisim.gonder hâlâ yok
    await girisYap("05550000095");
    const { izinKontrol } = await import("../apps/web/src/lib/yetki");
    assert.ok(await izinKontrol(await O.aktifBaglam(), "borclandir")); assert.ok(!(await izinKontrol(await O.aktifBaglam(), "iletisim.gonder")));
    // rol ata, pasifleştir
    yonetici();
    const r = ok(await KA.kullaniciRolAta(yeniId, "DENETCI")).kullanici; assert.deepEqual(r.roller, ["DENETCI"]);
    red(await KA.kullaniciRolAta(yon.id, "DENETCI"), /en az bir aktif yönetici/, "tek yönetici düşürülemez");
    const p = ok(await KA.kullaniciPasiflestir(yeniId)).kullanici; assert.equal(p.aktif, false);
    assert.equal((await db.kullanici.count({ where: { id: yeniId } })), 1, "silinmedi");
    red((await O.kodGonder("05550000095")) as never as R & { hata?: string }, /aktif bir kullanıcı yok/, "pasif kullanıcı girişi");
    await girisYap(ayseTel); await db.kullanici.update({ where: { id: ayse.id }, data: { aktif: false } });
    assert.equal(await O.oturumGetir(), null, "pasif kullanıcının açık oturumu bir sonraki istekte düşer");
    await db.kullanici.update({ where: { id: ayse.id }, data: { aktif: true } });
    // kendini ve son yöneticiyi pasifleştirme
    await girisYap(yoneticiTel);
    red(await KA.kullaniciPasiflestir(yon.id), /Kendinizi/, "kendini pasifleştirme");
    yonetici();
    red(await KA.kullaniciPasiflestir(yon.id), /Son aktif yönetici/, "son yönetici");
    ok(await KA.kullaniciAktiflestir(yeniId));
  }

  adim("5) Talep oluşturma: yetki, gerekçe, tek bekleyen talep, değişiklik yok, sunucu 'önce'yi okur; KVKK maskeleme");
  await girisYap(sakin);
  red(await D.duzeltmeTalebiOlustur({ kayitTuru: "ODEME", kayitId: odemeAyse.id, degisiklik: [{ alan: "tutarKurus", sonra: 1 }], gerekce: "yetkisiz deneme" }), /yetkiniz yok/, "sakin talep açamaz");
  await girisYap(denetci);
  red(await D.duzeltmeTalebiOlustur({ kayitTuru: "ODEME", kayitId: odemeAyse.id, degisiklik: [{ alan: "tutarKurus", sonra: 1 }], gerekce: "denetçi deneme" }), /yetkiniz yok|Denetçi/, "denetçi talep açamaz");
  await girisYap(ayseTel);
  const tf = (g: string, sonra: number = odemeAyse.tutarKurus + 5000) => ({ kayitTuru: "ODEME" as const, kayitId: odemeAyse.id, degisiklik: [{ alan: "tutarKurus", sonra }], gerekce: g });
  red(await D.duzeltmeTalebiOlustur(tf("kısa")), /Gerekçe zorunlu/, "gerekçe ≥ 10");
  red(await D.duzeltmeTalebiOlustur(tf("")), /Gerekçe zorunlu/);
  red(await D.duzeltmeTalebiOlustur(tf("yeterince uzun gerekçe", odemeAyse.tutarKurus)), /aynı|değişiklik yok/, "değişiklik yok");
  red(await D.duzeltmeTalebiOlustur({ ...tf("yeterince uzun gerekçe"), degisiklik: [{ alan: "kasaHesapId", sonra: "x" }] }), /düzeltilemez/, "izinsiz alan");
  red(await D.duzeltmeTalebiOlustur({ ...tf("yeterince uzun gerekçe"), degisiklik: [{ alan: "tutarKurus", sonra: -5 }] }), /0'dan büyük/, "negatif tutar");
  red(await D.duzeltmeTalebiOlustur({ ...tf("yeterince uzun gerekçe"), degisiklik: [{ alan: "tutarKurus", sonra: 12.5 }] }), /tam sayı/, "float yasak");
  red(await D.duzeltmeTalebiOlustur({ ...tf("yeterince uzun gerekçe"), kayitId: "yok" }), /Kayıt bulunamadı/);
  red(await D.duzeltmeTalebiOlustur({ ...tf("yeterince uzun gerekçe"), kayitId: tOdeme.kayitId }), /zaten bekleyen/, "aynı kayıtta ikinci bekleyen talep");
  const bankaOdeme = await db.odeme.findFirst({ where: { siteId, bankaHareketId: { not: null }, durum: "AKTIF" } });
  if (bankaOdeme) red(await D.duzeltmeTalebiOlustur({ ...tf("yeterince uzun gerekçe"), kayitId: bankaOdeme.id }), /Banka hareketinden/, "banka kaynaklı ödeme");
  const al = ok(await D.duzeltmeAlanlari("ODEME", odemeAyse.id), "alanlar");
  assert.ok(al.alanlar.find((a) => a.alan === "tutarKurus")!.mevcut === odemeAyse.tutarKurus && al.engeller.length === 0);
  const talepA = ok(await D.duzeltmeTalebiOlustur(tf("rakamlar yer değiştirmiş, makbuza göre düzeltilmeli")), "talep").talepId;
  const kayitA = await db.duzeltmeTalebi.findUniqueOrThrow({ where: { id: talepA } });
  assert.deepEqual(JSON.parse(kayitA.degisiklik), [{ alan: "tutarKurus", once: odemeAyse.tutarKurus, sonra: odemeAyse.tutarKurus + 5000 }]);
  assert.equal(kayitA.talepEden, ayse.id); assert.equal(kayitA.durum, "BEKLIYOR");
  assert.equal(await fisSayisi(), f0, "talep fiş yazmaz");
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: odemeAyse.id } })).tutarKurus, odemeAyse.tutarKurus, "kayıt talep ile değişmez");
  // Taleplerim
  const benim = ok(await D.duzeltmeTalepleri()).talepler;
  assert.ok(benim.length >= 3 && benim.every((t) => t.talepEdenId === ayse.id), "KULLANICI yalnız kendi talepleri");
  const kisiGecmis = benim.find((t) => t.kayitTuru === "DAIRE_KISI")!;
  assert.match(String(kisiGecmis.degisiklik[0]!.sonra), /\*\*\*/, "KVKK: okuma.kisi yok -> kişi değerleri maskeli");
  ok(await D.duzeltmeTalebiGetir(talepA));
  red(await D.duzeltmeTalebiGetir(tKisi.id), /bulunamadı/, "başkasının talebi görünmez");
  yonetici();
  const tum = ok(await D.duzeltmeTalepleri()).talepler;
  assert.equal(tum.length, 6, "yönetici tüm talepler");
  const kisiY = tum.find((t) => t.kayitTuru === "DAIRE_KISI" && t.durum === "ONAYLANDI")!;
  assert.ok(!String(kisiY.degisiklik[0]!.sonra).includes("***"), "yönetici (okuma.kisi) tam değer görür");
  assert.equal(ok(await D.duzeltmeTalepleri({ durum: "BEKLIYOR" })).talepler.length, 4);
  assert.equal((await menuRozetleri()).duzeltmeBekleyen, 4);
  // Telefon: başka giriş hesabına ait numara
  await girisYap(mehmetTel);
  const kisiOrnek = await db.kisi.findFirstOrThrow({ where: { siteId, id: { not: tKisi.kayitId }, telefon: { not: "0555 000 00 01" } } });
  red(await D.duzeltmeTalebiOlustur({ kayitTuru: "DAIRE_KISI", kayitId: kisiOrnek.id, degisiklik: [{ alan: "telefon", sonra: "0555 000 00 01" }], gerekce: "telefon çakışma denemesi" }), /başka bir giriş hesabına/, "Kullanici.telefon benzersizliği");
  red(await D.duzeltmeTalebiOlustur({ kayitTuru: "DAIRE_KISI", kayitId: kisiOrnek.id, degisiklik: [{ alan: "telefon", sonra: "12345" }], gerekce: "geçersiz telefon denemesi" }), /Telefon geçersiz/);

  adim("6) Onay: ödeme -> ters fiş + yeni fiş, denge, iz (seed talebi: tutar +270,00)");
  yonetici();
  const o1 = await db.odeme.findUniqueOrThrow({ where: { id: tOdeme.kayitId } });
  const kasaOnce = await kasaBak(o1.kasaHesapId!);
  const fisOnce = await fisSayisi(), noOnce = await sonFisNo();
  const onz = ok(await D.duzeltmeOnizle(tOdeme.id), "önizleme").onizleme;
  assert.ok(onz.uygulanabilir && onz.engeller.length === 0);
  assert.deepEqual(onz.talep.degisiklik.map((d) => d.alan), ["tutarKurus"]);
  assert.equal(onz.etkiSonra.kasa!.bakiyeKurus - onz.etkiOnce.kasa!.bakiyeKurus, 27000, "önizleme: kasa +270,00");
  assert.ok(onz.etkiSonra.daire!.alacakKurus < onz.etkiOnce.daire!.alacakKurus, "önizleme: daire alacağı (120) azalır");
  assert.ok(onz.yazilacakFisler.length >= 2 && onz.yazilacakFisler.every((f) => f.dengeli), "önizleme fişleri dengeli");
  assert.ok(onz.yazilacakFisler.some((f) => f.tur === "TERS") && onz.yazilacakFisler.some((f) => f.tur === "TAHSILAT"));
  assert.equal(await fisSayisi(), fisOnce, "önizleme hiçbir şey yazmadı (fiş)"); assert.equal(await sonFisNo(), noOnce, "önizleme fiş no tüketmedi");
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: o1.id } })).durum, "AKTIF");
  const onay = ok(await D.duzeltmeOnayla(tOdeme.id), "onay").sonuc;
  assert.ok(onay.fisler.length >= 2 && onay.fisler.every((f) => f.dengeli), "yazılan her fiş dengeli");
  const eskiOdeme = await db.odeme.findUniqueOrThrow({ where: { id: o1.id } });
  assert.equal(eskiOdeme.durum, "IPTAL", "eski ödeme silinmedi: IPTAL damgalı"); assert.equal(eskiOdeme.tutarKurus, o1.tutarKurus, "eski değer üzerine yazılmadı");
  const yeniOdeme = await db.odeme.findFirstOrThrow({ where: { siteId, duzeltilenId: o1.id } });
  assert.equal(yeniOdeme.tutarKurus, o1.tutarKurus + 27000); assert.equal(yeniOdeme.durum, "AKTIF"); assert.equal(yeniOdeme.kasaHesapId, o1.kasaHesapId);
  const eskiFis = await db.yevmiyeFis.findUniqueOrThrow({ where: { id: o1.fisId! }, include: { satirlar: true } });
  assert.equal(eskiFis.durum, "TERS_EDILDI", "orijinal fiş silinmedi, TERS_EDILDI");
  const ters = await db.yevmiyeFis.findFirstOrThrow({ where: { siteId, tersiOlanFisId: o1.fisId! }, include: { satirlar: true } });
  assert.equal(ters.tur, "TERS");
  assert.deepEqual(ters.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus]).sort(), eskiFis.satirlar.map((s) => [s.hesapKod, s.alacakKurus, s.borcKurus]).sort(), "ters fiş = orijinalin tarafları değişmiş");
  const yeniFis = await db.yevmiyeFis.findUniqueOrThrow({ where: { id: yeniOdeme.fisId! }, include: { satirlar: true } });
  assert.equal(yeniFis.satirlar.reduce((s, x) => s + x.borcKurus, 0), yeniFis.satirlar.reduce((s, x) => s + x.alacakKurus, 0), "yeni fiş dengeli");
  assert.equal(yeniFis.satirlar.reduce((s, x) => s + x.borcKurus, 0), o1.tutarKurus + 27000);
  assert.equal(await kasaBak(o1.kasaHesapId!), kasaOnce + 27000, "kasa bakiyesi +270,00");
  assert.equal(await dengesizFis(), 0, "tüm fişler dengeli");
  const t1 = await db.duzeltmeTalebi.findUniqueOrThrow({ where: { id: tOdeme.id } });
  assert.equal(t1.durum, "ONAYLANDI"); assert.equal(t1.kararVeren, "demo"); assert.ok(t1.kararTarihi);
  assert.ok(JSON.parse(t1.uygulananFisIdleri!).includes(ters.id) && JSON.parse(t1.uygulananFisIdleri!).includes(yeniFis.id), "uygulananFisIdleri");
  const izOnay = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "DuzeltmeTalebi", kayitId: tOdeme.id, islem: "TALEP_ONAY" } });
  assert.match(izOnay.sonraki!, /Ayşe Muhasebe/, "denetim izi: talep eden"); assert.ok(izOnay.neden && izOnay.neden.length > 10, "denetim izi: neden = gerekçe");
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "Odeme", kayitId: o1.id, islem: "DUZELT" } }) === 1, "DUZELT izi (önceki/sonraki)");
  red(await D.duzeltmeOnayla(tOdeme.id), /karara bağlanmış/, "ikinci onay");
  assert.equal((await menuRozetleri()).duzeltmeBekleyen, 3, "rozet düştü");
  // Çakışma: kayıt talepten sonra değişirse onay engellenir
  await girisYap(ayseTel);
  const odemeC = await db.odeme.findFirstOrThrow({ where: { siteId, durum: "AKTIF", kaynak: "MANUEL", bankaHareketId: null, fisId: { not: null }, id: { notIn: [odemeAyse.id, o1.id, yeniOdeme.id, tOdeme.kayitId] } }, orderBy: { tarih: "asc" } });
  const talepC = ok(await D.duzeltmeTalebiOlustur({ kayitTuru: "ODEME", kayitId: odemeC.id, degisiklik: [{ alan: "tutarKurus", sonra: odemeC.tutarKurus + 100 }], gerekce: "çakışma testi için talep" })).talepId;
  await db.odeme.update({ where: { id: odemeC.id }, data: { odeyenSifat: "KIRACI" } }); // kayıt talepten sonra değişti
  yonetici();
  red(await D.duzeltmeOnayla(talepC), /talep açıldıktan sonra değişti/, "çakışma");
  await db.odeme.update({ where: { id: odemeC.id }, data: { odeyenSifat: odemeC.odeyenSifat } });
  // Red: gerekçe zorunlu; kayıt değişmez
  red(await D.duzeltmeReddet(talepC, ""), /Red gerekçesi zorunlu/, "red gerekçesiz");
  red(await D.duzeltmeReddet(talepC, "  "), /Red gerekçesi zorunlu/, "red boşluk");
  const fisRed = await fisSayisi();
  ok(await D.duzeltmeReddet(talepC, "Makbuzla uyumlu; düzeltme gerekmiyor."), "red");
  const tc = await db.duzeltmeTalebi.findUniqueOrThrow({ where: { id: talepC } });
  assert.equal(tc.durum, "REDDEDILDI"); assert.equal(tc.kararGerekcesi, "Makbuzla uyumlu; düzeltme gerekmiyor.");
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: odemeC.id } })).tutarKurus, odemeC.tutarKurus, "reddedilen kayıt değişmez");
  assert.equal(await fisSayisi(), fisRed, "red fiş yazmaz");
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "DuzeltmeTalebi", kayitId: talepC, islem: "TALEP_RED" } }) === 1);
  red(await D.duzeltmeReddet(talepC, "tekrar red"), /karara bağlanmış/);

  adim("7) GIDER (seed talebi): ters + yeni fiş; ödemeli/dağıtımlı gider talep edilemez");
  const g1 = await db.gider.findUniqueOrThrow({ where: { id: tGider.kayitId } });
  const gOnz = ok(await D.duzeltmeOnizle(tGider.id)).onizleme;
  assert.ok(gOnz.uygulanabilir && gOnz.yazilacakFisler.length === 2 && gOnz.yazilacakFisler.every((f) => f.dengeli), "gider önizleme: ters + yeni");
  assert.equal(gOnz.etkiSonra.tedarikci!.odenecekKurus, gOnz.etkiOnce.tedarikci!.odenecekKurus, "tutar aynı -> tedarikçi borcu aynı");
  const gOnay = ok(await D.duzeltmeOnayla(tGider.id)).sonuc;
  assert.ok(gOnay.fisler.every((f) => f.dengeli));
  assert.equal((await db.gider.findUniqueOrThrow({ where: { id: g1.id } })).durum, "IPTAL", "eski gider silinmedi, IPTAL");
  const g2 = await db.gider.findFirstOrThrow({ where: { siteId, duzeltilenId: g1.id } });
  assert.equal(g2.tutarKurus, g1.tutarKurus); assert.equal(g2.durum, "ONAYLI"); assert.notEqual(g2.sonOdeme!.toISOString(), g1.sonOdeme!.toISOString(), "vade düzeldi");
  assert.equal((await db.yevmiyeFis.findUniqueOrThrow({ where: { id: g1.fisId! } })).durum, "TERS_EDILDI");
  assert.equal(await dengesizFis(), 0);
  const odemeli = (await db.giderOdeme.findFirst({ where: { siteId, durum: "AKTIF" } }))!;
  await girisYap(ayseTel);
  red(await D.duzeltmeTalebiOlustur({ kayitTuru: "GIDER", kayitId: odemeli.giderId, degisiklik: [{ alan: "tutarKurus", sonra: 12345 }], gerekce: "ödemeli gider denemesi" }), /ödeme yapılmış/, "ödemeli gider");

  adim("8) BORC_SATIRI: çok daireli işlemde kısmi ters + yeni satır; işlem toplu geri alınamaz");
  yonetici();
  const bOnz = ok(await B.borclandirmaOnizle({ ...borcGirdi, tutarKurus: 100000, dairelerIds: ["B-5", "B-6", "B-8"], aciklama: "Test ek bütçe (KY)" }), "borç önizle").onizleme;
  const bUy = ok(await B.borclandirmaUygula(bOnz), "borç uygula").sonuc;
  const daireB5 = await db.daire.findFirstOrThrow({ where: { siteId, no: "5", blok: { ad: "B Blok" } } });
  const tah5 = await db.tahakkuk.findFirstOrThrow({ where: { siteId, islemId: bUy.islemId, daireId: daireB5.id } });
  const orijFis = await db.yevmiyeFis.findUniqueOrThrow({ where: { id: tah5.fisId! }, include: { satirlar: true } });
  assert.equal(orijFis.satirlar.filter((s) => s.hesapKod === "120").length, 3, "3 paylı işlem fişi");
  await girisYap(ayseTel);
  const talepB = ok(await D.duzeltmeTalebiOlustur({ kayitTuru: "BORC_SATIRI", kayitId: tah5.id, degisiklik: [{ alan: "tutarKurus", sonra: 120000 }], gerekce: "B-5 için tutar yanlış girilmiş, 1.200,00 olmalı" }), "borç talebi").talepId;
  yonetici();
  const bOnzDuz = ok(await D.duzeltmeOnizle(talepB)).onizleme;
  assert.equal(bOnzDuz.etkiSonra.daire!.alacakKurus - bOnzDuz.etkiOnce.daire!.alacakKurus, 20000, "B-5 alacağı +200,00");
  assert.equal(bOnzDuz.etkiOnce.daire!.kod, "B-5");
  const bOnay = ok(await D.duzeltmeOnayla(talepB)).sonuc;
  assert.ok(bOnay.fisler.length >= 2 && bOnay.fisler.every((f) => f.dengeli));
  assert.equal((await db.tahakkuk.findUniqueOrThrow({ where: { id: tah5.id } })).durum, "IPTAL");
  const tah5y = await db.tahakkuk.findFirstOrThrow({ where: { siteId, duzeltilenId: tah5.id } });
  assert.equal(tah5y.tutarKurus, 120000); assert.equal(tah5y.durum, "AKTIF");
  assert.equal((await db.yevmiyeFis.findUniqueOrThrow({ where: { id: tah5.fisId! } })).durum, "AKTIF", "diğer daireleri içeren orijinal fiş AKTIF kalır (kısmi ters)");
  const kismi = await db.yevmiyeFis.findFirstOrThrow({ where: { siteId, tersiOlanFisId: tah5.fisId! }, include: { satirlar: true } });
  assert.equal(kismi.tur, "TERS"); assert.equal(kismi.satirlar.reduce((s, x) => s + x.borcKurus, 0), 100000);
  assert.equal(await dengesizFis(), 0);
  red(await B.borclandirmaGeriAl(bUy.islemId, "toplu geri al denemesi"), /toplu geri alınamaz/, "çift ters önlenir");

  adim("9) DAIRE_KISI (seed talebi): para dışı alan güncelleme + iz; fiş yazmaz");
  const kisi0 = await db.kisi.findUniqueOrThrow({ where: { id: tKisi.kayitId } });
  const fKisi = await fisSayisi();
  const kOnz = ok(await D.duzeltmeOnizle(tKisi.id)).onizleme;
  assert.ok(kOnz.uygulanabilir && kOnz.yazilacakFisler.length === 0);
  ok(await D.duzeltmeOnayla(tKisi.id));
  const kisi1 = await db.kisi.findUniqueOrThrow({ where: { id: kisi0.id } });
  assert.equal(kisi1.telefon, "0555 000 00 88"); assert.equal(kisi1.ad, kisi0.ad);
  assert.equal(await fisSayisi(), fKisi, "kişi düzeltmesi fiş yazmaz");
  const kIz = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "Kisi", kayitId: kisi0.id, islem: "DUZELT", neden: { contains: "Düzeltme talebi" } } });
  assert.match(kIz.onceki!, /telefon/); assert.match(kIz.sonraki!, /0555 000 00 88/); assert.match(kIz.sonraki!, /Mehmet/, "talep eden izde");

  adim("10) Kilitli dönem: ters + yeni fiş açık dönemin ilk gününe; kilitli dönem rakamları DEĞİŞMEZ");
  const KILIT = "2026-09-01";
  await db.siteAyar.update({ where: { siteId }, data: { kilitTarihi: new Date(`${KILIT}T00:00:00.000Z`) } });
  const kilitOdeme = await db.odeme.findFirstOrThrow({ where: { siteId, durum: "AKTIF", kaynak: "MANUEL", bankaHareketId: null, fisId: { not: null }, tarih: { lt: new Date(`${KILIT}T00:00:00.000Z`) } }, orderBy: { tarih: "desc" } });
  const hesapToplam = async () => {
    const s = await db.yevmiyeSatir.findMany({ where: { siteId, fis: { tarih: { lt: new Date(`${KILIT}T00:00:00.000Z`) } } }, select: { hesapKod: true, borcKurus: true, alacakKurus: true } });
    const m = new Map<string, string>();
    for (const x of s) { const [b, a] = (m.get(x.hesapKod) ?? "0:0").split(":").map(Number); m.set(x.hesapKod, `${b! + x.borcKurus}:${a! + x.alacakKurus}`); }
    return JSON.stringify([...m.entries()].sort());
  };
  const kilitOnce = await hesapToplam();
  await girisYap(ayseTel);
  const talepK = ok(await D.duzeltmeTalebiOlustur({ kayitTuru: "ODEME", kayitId: kilitOdeme.id, degisiklik: [{ alan: "tutarKurus", sonra: kilitOdeme.tutarKurus + 5000 }], gerekce: "kilitli dönem düzeltme testi" }), "kilitli talep").talepId;
  yonetici();
  const kOnzK = ok(await D.duzeltmeOnizle(talepK)).onizleme;
  assert.ok(kOnzK.kilitliDonemUyarisi && /kilitli/i.test(kOnzK.kilitliDonemUyarisi), "önizleme kilitli dönem uyarısı");
  const kOnay = ok(await D.duzeltmeOnayla(talepK), "kilitli onay").sonuc;
  const yazilanTarihler = (await db.yevmiyeFis.findMany({ where: { id: { in: kOnay.fisler.map((f) => f.id) } } })).map((f) => f.tarih.toISOString().slice(0, 10));
  assert.ok(yazilanTarihler.every((t) => t >= KILIT), `hiçbir fiş kilitli döneme yazılmadı: ${yazilanTarihler}`);
  const tersK = await db.yevmiyeFis.findFirstOrThrow({ where: { siteId, tersiOlanFisId: kilitOdeme.fisId! } });
  assert.equal(tersK.tarih.toISOString().slice(0, 10), KILIT, "ters fiş açık dönemin ilk günü");
  const yeniK = await db.odeme.findFirstOrThrow({ where: { siteId, duzeltilenId: kilitOdeme.id } });
  assert.equal((await db.yevmiyeFis.findUniqueOrThrow({ where: { id: yeniK.fisId! } })).tarih.toISOString().slice(0, 10), KILIT, "yeni fiş açık dönemin ilk günü");
  assert.equal(await hesapToplam(), kilitOnce, "kilitli dönem rakamları (hesap toplamları) DEĞİŞMEDİ");
  assert.equal(await dengesizFis(), 0);
  await db.siteAyar.update({ where: { siteId }, data: { kilitTarihi: null } });

  adim("11) Genel kurulda onaylı yıl: talep edilemez, bekleyen talep onaylanamaz");
  const onaysizOdeme = await db.odeme.findFirstOrThrow({ where: { siteId, durum: "AKTIF", kaynak: "MANUEL", bankaHareketId: null, fisId: { not: null }, id: { notIn: [odemeAyse.id, odemeC.id, kilitOdeme.id, yeniK.id, yeniOdeme.id] } }, orderBy: { tarih: "desc" } });
  await girisYap(ayseTel);
  const bekleyenYil = ok(await D.duzeltmeTalebiOlustur({ kayitTuru: "ODEME", kayitId: onaysizOdeme.id, degisiklik: [{ alan: "tutarKurus", sonra: onaysizOdeme.tutarKurus + 100 }], gerekce: "onaylı yıl öncesi açılan talep" })).talepId;
  const yil = onaysizOdeme.tarih.getUTCFullYear();
  assert.deepEqual(await DC.onayliYillar(db, siteId), [], "başlangıçta onaylı yıl yok");
  const top = await db.toplanti.create({ data: { siteId, tur: "OLAGAN", birinciTarih: new Date(`${yil + 1}-03-01T00:00:00.000Z`), yer: "Test salonu (sahte)", durum: "YAPILDI" } });
  const gd = await db.gundemMaddesi.create({ data: { siteId, toplantiId: top.id, sira: 1, baslik: "Faaliyet ve hesap raporunun görüşülmesi, ibrası" } });
  await db.karar.create({ data: { siteId, toplantiId: top.id, gundemId: gd.id, metin: "Hesaplar ibra edildi (sahte)", sonuc: "KABUL", kabulOy: 40, retOy: 0, cekimserOy: 0, kabulPay: 100, retPay: 0, cekimserPay: 0 } });
  assert.deepEqual(await DC.onayliYillar(db, siteId), [yil], "genel kurul onaylı yıl");
  red(await D.duzeltmeTalebiOlustur({ kayitTuru: "ODEME", kayitId: odemeC.id, degisiklik: [{ alan: "tutarKurus", sonra: odemeC.tutarKurus + 7 }], gerekce: "onaylı yıl düzeltme denemesi" }), new RegExp(`${yil} yılı genel kurulda onaylanmış`), "onaylı yıl: talep edilemez");
  const alY = ok(await D.duzeltmeAlanlari("ODEME", odemeC.id)); assert.ok(alY.engeller.some((e) => /onaylanmış/.test(e)), "alanlar: engel bilgisi");
  yonetici();
  const fisY = await fisSayisi();
  red(await D.duzeltmeOnayla(bekleyenYil), /genel kurulda onaylanmış/, "onaylı yıl: bekleyen talep onaylanamaz");
  const oy = ok(await D.duzeltmeOnizle(bekleyenYil)).onizleme; assert.ok(!oy.uygulanabilir && /onaylanmış/.test(oy.engeller[0]!), "önizleme engeli");
  assert.equal(await fisSayisi(), fisY);
  assert.equal((await db.duzeltmeTalebi.findUniqueOrThrow({ where: { id: bekleyenYil } })).durum, "BEKLIYOR", "engellenen talep BEKLIYOR kalır (reddedilebilir)");
  ok(await D.duzeltmeReddet(bekleyenYil, "Onaylı yıl; yönetici manuel işlem yapmalı."));

  adim("12) siteId izolasyonu: başka sitenin yöneticisi Kalevar kayıt/kullanıcı/talebe erişemez");
  const site2 = await db.site.create({ data: { ad: "Başka Site (sahte)" } });
  await db.siteAyar.create({ data: { siteId: site2.id } });
  const y2 = await db.kullanici.create({ data: { telefon: "05550000099", ad: "Başka Yönetici (sahte)" } });
  await db.kullaniciRol.create({ data: { kullaniciId: y2.id, siteId: site2.id, rol: "YONETICI" } });
  kavanoz.clear();
  kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: y2.id, a: y2.ad, e: Date.now() + 3_600_000, r: [{ s: site2.id, r: "YONETICI" }] }));
  kavanoz.set(IM.SITE_COOKIE, site2.id);
  assert.equal((await O.aktifBaglam()).siteId, site2.id);
  assert.deepEqual(ok(await D.duzeltmeTalepleri()).talepler, [], "talep listesi site2'de boş");
  assert.equal((await menuRozetleri()).duzeltmeBekleyen, 0, "rozet site bazlı");
  red(await D.duzeltmeOnayla(tKisi.id), /bulunamadı/, "başka sitenin talebi onaylanamaz");
  red(await D.duzeltmeReddet(tGider.id, "başka site red denemesi"), /bulunamadı/);
  red(await D.duzeltmeOnizle(tGider.id), /bulunamadı/);
  red(await D.duzeltmeAlanlari("ODEME", odemeAyse.id), /Kayıt bulunamadı/, "başka sitenin kaydı");
  red(await D.duzeltmeTalebiOlustur({ kayitTuru: "ODEME", kayitId: odemeAyse.id, degisiklik: [{ alan: "tutarKurus", sonra: 1234 }], gerekce: "başka site kaydına talep" }), /Kayıt bulunamadı/);
  red(await D.duzeltmeTalebiOlustur({ kayitTuru: "DAIRE_KISI", kayitId: tKisi.kayitId, degisiklik: [{ alan: "ad", sonra: "Yabancı Ad" }], gerekce: "başka site kişisine talep" }), /Kayıt bulunamadı/);
  const l2 = ok(await KA.kullaniciListele()).kullanicilar;
  assert.deepEqual(l2.map((k) => k.id), [y2.id], "kullanıcı listesi yalnız kendi sitesi");
  red(await KA.kullaniciIzinDegistir(ayse.id, "gider.gir", "KALDIR"), /Kullanıcı bulunamadı/, "başka sitenin kullanıcısı değiştirilemez");
  red(await KA.kullaniciPasiflestir(mehmet.id), /Kullanıcı bulunamadı/);
  red(await KA.kullaniciRolAta(mehmet.id, "DENETCI"), /Kullanıcı bulunamadı/);
  red(await KA.kullaniciIzinleri(ayse.id), /Kullanıcı bulunamadı/);
  assert.equal((await db.kullanici.findUniqueOrThrow({ where: { id: ayse.id } })).aktif, true);
  assert.equal(await db.kullaniciIzin.count({ where: { siteId: site2.id } }), 0);

  adim("13) Son kontroller: dış istek yok, fişler dengeli, sahte veri");
  yonetici();
  assert.equal(disIstek, 0, "dış istek atılmadı");
  assert.equal(await dengesizFis(), 0, "tüm fişler dengeli");
  const bos = (await db.yevmiyeFis.findMany({ where: { siteId }, include: { satirlar: true } })).filter((f) => f.satirlar.length < 2).length;
  assert.equal(bos, 0, "boş fiş yok");
  console.log("\nKY-DUMAN TAMAM");
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
