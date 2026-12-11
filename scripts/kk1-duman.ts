// KK-1 + DA-3 duman testi: kişi kartı, kişi bilgisi düzeltme, daire kişi geçmişi, borç bildirimi (YAZI/PORTAL/SMS-simülasyon). Geçici DB; dev.db'ye DOKUNMAZ. Tüm veri sahte.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/kk1-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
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
    }), headers: async () => new Headers() };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
type R = { ok: boolean; hata?: string };
function ok<T extends R>(r: T, ad = ""): Extract<T, { ok: true }> { assert.ok(r.ok, `${ad}: beklenen başarı, hata: ${(r as { hata?: string }).hata}`); return r as Extract<T, { ok: true }>; }
function red(r: R, desen: RegExp, ad = "") { assert.ok(!r.ok, `${ad}: reddedilmeliydi`); assert.match(r.hata ?? "", desen, `${ad}: hata metni: ${r.hata}`); }

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-kk1-")), "kk1.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const KK = await import("../apps/web/src/lib/veri/kisi-karti-actions");
  const DA = await import("../apps/web/src/lib/veri/daire-actions");
  const H = await import("../apps/web/src/lib/veri/hesap-ozeti");
  const SB = await import("../apps/web/src/lib/veri/bildirim-sablon");
  const { yasakliIfadeDenetimi } = await import("../packages/iletisim/src");
  const { daireleriGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  const girisYap = async (telefon: string) => {
    const u = await db.kullanici.findUniqueOrThrow({ where: { telefon }, include: { roller: true } });
    kavanoz.clear();
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: u.id, a: u.ad, e: Date.now() + 3_600_000, r: u.roller.map((r) => ({ s: r.siteId, r: r.rol as never })) }));
    kavanoz.set(IM.SITE_COOKIE, siteId);
  };
  const yonetici = () => kavanoz.clear();
  yonetici();

  const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);
  const daireler = await daireleriGetir();
  const borclular = daireler.filter((d) => d.bakiye.vadesiGelmisKurus > 0 && d.malikListesi.length > 0);
  assert.ok(borclular.length >= 4, "demoda yeterli borçlu daire var");
  const [dA, dB, dC, dD] = borclular as [typeof borclular[0], typeof borclular[0], typeof borclular[0], typeof borclular[0]];

  adim("1) şablonlar (saf): SMS sabit metni, ihtar kelimesi yok, denetim temiz");
  assert.equal(SB.SMS_METNI, "Portalınızda yeni bilgi var.");
  assert.ok(yasakliIfadeDenetimi(SB.SMS_METNI).temiz);
  assert.equal(SB.gunEkle("2026-02-25", 10), "2026-03-07", "şubat");
  assert.equal(SB.gunEkle("2026-12-25", 10), "2027-01-04", "yıl sonu");

  adim("2) kişi kartı: çok daireli kişi, toplam = aktif dairelerin bakiyeHesapla toplamı; eski daire cari ayrı");
  const kisi = await db.kisi.create({ data: { siteId, ad: "Zzsahte Cokdaireli Kisi", telefon: "05559990001", eposta: "zz.sahte@ornek.test" } });
  await db.daireKisi.createMany({ data: [
    { siteId, daireId: dA.dbId, kisiId: kisi.id, rol: "MALIK", baslangic: gun("2026-01-01") },
    { siteId, daireId: dB.dbId, kisiId: kisi.id, rol: "KIRACI", baslangic: gun("2026-02-01") },
    { siteId, daireId: dC.dbId, kisiId: kisi.id, rol: "MALIK", baslangic: gun("2020-01-01"), bitis: gun("2025-12-31") },
  ] });
  const cAktif = await db.cariHesap.create({ data: { siteId, tur: "UYE_MALIK", daireId: dA.dbId, kisiId: kisi.id, ad: "Zzsahte Cari A" } });
  const cEski = await db.cariHesap.create({ data: { siteId, tur: "UYE_MALIK", daireId: dC.dbId, kisiId: kisi.id, ad: "Zzsahte Cari Eski" } });
  const kart = ok(await KK.kisiKartiGetir(kisi.id), "kart").kart;
  assert.equal(kart.hesapTarihi, BUGUN);
  assert.equal(kart.roller.length, 3);
  assert.equal(kart.roller.filter((r) => r.bitis === null).length, 2);
  assert.ok(kart.roller.some((r) => r.daireId === dC.dbId && r.bitis === "2025-12-31" && r.baslangic === "2020-01-01"));
  assert.deepEqual(kart.aktifDaireler.map((d) => d.daireId).sort(), [dA.dbId, dB.dbId].sort(), "tahsilat için aktif daire listesi");
  assert.equal(kart.toplam.vadesiGelmisKurus, dA.bakiye.vadesiGelmisKurus + dB.bakiye.vadesiGelmisKurus, "toplam = motor toplamı");
  assert.equal(kart.toplam.yaklasanKurus, dA.bakiye.yaklasanKurus + dB.bakiye.yaklasanKurus);
  assert.equal(kart.toplam.avansKurus, dA.bakiye.alacakBakiyesiKurus + dB.bakiye.alacakBakiyesiKurus);
  assert.ok(kart.toplam.vadesiGelmisKurus > dA.bakiye.vadesiGelmisKurus, "eski daire (C) toplama katılmaz, B katılır");
  assert.deepEqual(kart.cariler.map((c) => c.cariId), [cAktif.id]);
  assert.deepEqual(kart.eskiCariler.map((c) => c.cariId), [cEski.id], "eski dairedeki cari ayrı liste");
  assert.equal(kart.kisi.adSoyad, "Zzsahte Cokdaireli Kisi");
  assert.equal(kart.kisi.ad, "Zzsahte Cokdaireli");
  assert.equal(kart.kisi.soyad, "Kisi");
  assert.equal(kart.kisi.maskeli, false);
  // tek daireli demo kişisi
  const tekKisiId = dD.malikListesi[0]!.kisiId;
  const tekKart = ok(await KK.kisiKartiGetir(tekKisiId)).kart;
  const tekDaireler = (await db.daireKisi.findMany({ where: { siteId, kisiId: tekKisiId, bitis: null } })).map((x) => x.daireId);
  assert.equal(tekKart.aktifDaireler.length, new Set(tekDaireler).size);
  assert.equal(tekKart.toplam.vadesiGelmisKurus, daireler.filter((d) => new Set(tekDaireler).has(d.dbId)).reduce((t, d) => t + d.bakiye.vadesiGelmisKurus, 0));
  red(await KK.kisiKartiGetir("yok-boyle-kisi"), /bulunamadı/, "olmayan kişi");

  adim("3) başka site kişisi reddi");
  const dig = await db.site.create({ data: { ad: "Zzsahte Diger Site" } });
  const digKisi = await db.kisi.create({ data: { siteId: dig.id, ad: "Zzsahte Baska Sitenin Kisisi", telefon: "05559990002" } });
  red(await KK.kisiKartiGetir(digKisi.id), /bulunamadı/, "kart");
  red(await KK.kisiBilgiGuncelle({ kisiId: digKisi.id, ad: "Hack", soyad: "Er" }), /bulunamadı/, "güncelle");
  red(await KK.borcBildirimOnizle(dA.dbId, digKisi.id), /bulunamadı/, "önizle");
  red(await KK.borcBildirimOlustur({ daireId: dA.dbId, kisiId: digKisi.id, kanallar: ["PORTAL"] }), /bulunamadı/, "oluştur");
  assert.equal((await db.kisi.findUniqueOrThrow({ where: { id: digKisi.id } })).ad, "Zzsahte Baska Sitenin Kisisi");

  adim("4) kişi bilgisi güncelle: doğrulama + iz");
  red(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "Zzsahte", soyad: "Yeni", telefon: "123" }), /telefon/i, "geçersiz telefon");
  red(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "Zzsahte", soyad: "Yeni", telefon: "0212 555 00 01" }), /telefon/i, "sabit hat reddi");
  red(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "Zzsahte", soyad: "Yeni", eposta: "gecersiz" }), /e-posta/i, "geçersiz e-posta");
  red(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "  ", soyad: "Yeni" }), /Ad zorunlu/, "boş ad");
  red(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "Zzsahte Cokdaireli", soyad: "Kisi" }), /Değişiklik yok/, "aynı değer");
  assert.equal((await db.kisi.findUniqueOrThrow({ where: { id: kisi.id } })).ad, "Zzsahte Cokdaireli Kisi", "reddedilenler yazmadı");
  const izOnce = await db.denetimIzi.count({ where: { siteId, tablo: "Kisi", kayitId: kisi.id } });
  const g1 = ok(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "Zzsahte", soyad: "Yenisoyad", telefon: "+90 555 999 00 03", eposta: "ZZ.Yeni@Ornek.test", adres: "  Sahte Mah.   Deneme Sok. No:1  " }), "güncelle");
  assert.deepEqual(g1.degisenAlanlar.sort(), ["ad", "adres", "eposta", "telefon"]);
  assert.equal((await db.kisi.findUniqueOrThrow({ where: { id: kisi.id } })).adres, "Sahte Mah. Deneme Sok. No:1", "adres sadeleştirilip saklanır");
  red(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "Zzsahte", soyad: "Yenisoyad", adres: "x".repeat(301) }), /300/, "adres >300");
  assert.equal(ok(await KK.kisiKartiGetir(kisi.id)).kart.kisi.adres, "Sahte Mah. Deneme Sok. No:1", "kart adresi gösterir");
  const k2 = await db.kisi.findUniqueOrThrow({ where: { id: kisi.id } });
  assert.equal(k2.ad, "Zzsahte Yenisoyad"); assert.equal(k2.telefon, "05559990003"); assert.equal(k2.eposta, "zz.yeni@ornek.test");
  const izler = await db.denetimIzi.findMany({ where: { siteId, tablo: "Kisi", kayitId: kisi.id }, orderBy: { zaman: "desc" } });
  assert.equal(izler.length, izOnce + 1);
  const iz = izler[0]!;
  assert.equal(iz.islem, "DUZELT");
  assert.match(iz.onceki ?? "", /Zzsahte Cokdaireli Kisi/); assert.match(iz.sonraki ?? "", /Zzsahte Yenisoyad/);
  // Burak kararı (KARARLAR 2026-12-11): hareket raporunda kişisel veri maskelenmez -> telefon/e-posta/adres AÇIK yazılır.
  const ozOnceki = JSON.parse(iz.onceki ?? "{}"), ozSonraki = JSON.parse(iz.sonraki ?? "{}");
  assert.equal(ozOnceki.telefon, "05559990001"); assert.equal(ozSonraki.telefon, "05559990003");
  assert.equal(ozOnceki.eposta, "zz.sahte@ornek.test"); assert.equal(ozSonraki.eposta, "zz.yeni@ornek.test");
  assert.equal(ozOnceki.adres, null); assert.equal(ozSonraki.adres, "Sahte Mah. Deneme Sok. No:1");
  assert.ok(!/\*\*\*/.test((iz.onceki ?? "") + (iz.sonraki ?? "")), "izde maske yok");
  // yalnız e-posta temizle; telefon undefined -> değişmez
  ok(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "Zzsahte", soyad: "Yenisoyad", eposta: "" }), "eposta temizle");
  const k3 = await db.kisi.findUniqueOrThrow({ where: { id: kisi.id } });
  assert.equal(k3.eposta, null); assert.equal(k3.telefon, "05559990003");
  // geçmiş kayıtlar değişmedi: daire bakiyeleri aynı
  const sonra = await daireleriGetir();
  assert.equal(sonra.find((d) => d.dbId === dA.dbId)!.bakiye.vadesiGelmisKurus, dA.bakiye.vadesiGelmisKurus, "bakiye etkilenmez");
  const kart2 = ok(await KK.kisiKartiGetir(kisi.id)).kart;
  assert.equal(kart2.kisi.adSoyad, "Zzsahte Yenisoyad");
  assert.ok(kart2.sonIslemler.some((i) => i.tablo === "Kisi" && i.islem === "DUZELT" && i.degisiklikler.some((x) => x.alan.toLowerCase().includes("ad"))), "son işlemlerde bilgi düzeltme");
  assert.ok(kart2.sonIslemler.length <= KK_ADET);

  adim("5) daire kişi geçmişi: değişim sonrası eski + yeni kayıt, kim/ne zaman");
  const kiracili = await db.daireKisi.findFirstOrThrow({ where: { siteId, rol: "KIRACI", bitis: null, daireId: { notIn: [dA.dbId, dB.dbId] } } });
  const dg = ok(await DA.daireKisiDegistir({ daireId: kiracili.daireId, rol: "KIRACI", yeniKisi: { ad: "Zzsahte", soyad: "Yenikiraci" }, baslangic: BUGUN }), "kiracı değişimi");
  void dg;
  const gecmis = ok(await KK.daireKisiGecmisi(kiracili.daireId), "geçmiş").gecmis;
  const eskiK = gecmis.kayitlar.find((k) => k.daireKisiId === kiracili.id)!;
  const yeniK = gecmis.kayitlar.find((k) => k.ad === "Zzsahte Yenikiraci")!;
  assert.ok(eskiK && yeniK);
  assert.ok(!eskiK.aktif && eskiK.bitis !== null, "eski kiracı kapandı, silinmedi");
  assert.ok(yeniK.aktif && yeniK.bitis === null && yeniK.baslangic === BUGUN);
  assert.ok(eskiK.degisiklikler.length >= 1 && eskiK.degisiklikler.every((o) => o.kullaniciAd && o.zamanMetni), "eski kayıt: kim/ne zaman (kapatan işlem)");
  assert.ok(yeniK.degisiklikler.length >= 1, "yeni kayıt: açan işlem");
  assert.equal(gecmis.kayitlar.filter((k) => k.rol === "MALIK" && k.aktif).length >= 1, true);
  assert.equal(ok(await KK.daireKisiGecmisi(gecmis.daireKodu)).gecmis.daireId, kiracili.daireId, "daire kodu da kabul");
  red(await KK.daireKisiGecmisi("Z-999"), /bulunamadı/);
  const digBlok = await db.blok.create({ data: { siteId: dig.id, ad: "Z Blok" } });
  const digDaire = await db.daire.create({ data: { siteId: dig.id, blokId: digBlok.id, no: "1", m2: 80, arsaPayi: 1, arsaPayiPayda: 10, kat: 1 } as never }).catch(() => null);
  if (digDaire) red(await KK.daireKisiGecmisi(digDaire.id), /bulunamadı/, "başka site dairesi");

  adim("6) borç bildirimi önizleme: yazı toplamı = borcDokumu vadesi gelmiş toplamı");
  const kisiA = dA.malikListesi[0]!;
  const dokum = await H.borcDokumu(dA.dbId);
  const on = ok(await KK.borcBildirimOnizle(dA.dbId, kisiA.kisiId), "önizle").onizleme;
  assert.equal(on.yazi.toplamKurus, dokum.vadesiGelmis.toplamKurus);
  assert.equal(on.yazi.toplamKurus, dA.bakiye.vadesiGelmisKurus, "= motor vadesi gelmiş");
  assert.equal(on.yazi.satirlar.reduce((t, s) => t + s.kalanKurus, 0), on.yazi.toplamKurus, "satır toplamı");
  assert.equal(on.yazi.satirlar.length, dokum.vadesiGelmis.satirlar.length);
  assert.equal(on.yazi.yaklasanKurus, dokum.yaklasan.toplamKurus); assert.ok(on.yazi.toplamKurus > 0 && on.borcVar);
  assert.equal(on.yazi.iban, "________"); assert.equal(on.yazi.ibanSahibi, "________");
  assert.equal(on.yazi.sonOdemeTarihi, SB.gunEkle(BUGUN, 10)); assert.equal(on.yazi.siteAdi, site.ad); assert.equal(on.yazi.daireKodu, dA.id);
  assert.match(on.yazi.ustNot, /bilgilendirme amaçlıdır/); assert.match(on.yaziDuzMetin, /bilgilendirme amaçlıdır/);
  assert.ok(!/ihtar/i.test(on.yaziDuzMetin + on.portal.metin + on.sms.metin), "ihtar kelimesi geçmez");
  assert.deepEqual(on.yasakliIfadeler, [], "yazı/portal/SMS yasaklı ifade denetimi temiz");
  assert.equal(on.sms.metin, "Portalınızda yeni bilgi var.");
  assert.ok(!/\d/.test(on.sms.metin), "SMS: rakam (tutar/daire) yok");
  const ad0 = (await db.kisi.findUniqueOrThrow({ where: { id: kisiA.kisiId } })).ad;
  for (const parca of [...ad0.split(" "), dA.id, site.ad, "₺", "borç", "TL"]) assert.ok(!on.sms.metin.toLocaleLowerCase("tr").includes(parca.toLocaleLowerCase("tr")), `SMS'te yok: ${parca}`);
  assert.ok(on.portal.metin.includes(ad0) && /₺/.test(on.portal.metin), "portal: tutar ve ad olabilir");
  assert.equal(on.sms.parca, 1);
  // site IBAN'ı kayıtlıysa yazıya girer
  await db.site.update({ where: { id: siteId }, data: { siteIban: "TR000000000000000000000000", siteIbanSahibi: "Zzsahte Site Yonetimi" } });
  assert.equal(ok(await KK.borcBildirimOnizle(dA.dbId, kisiA.kisiId)).onizleme.yazi.iban, "TR000000000000000000000000");
  await db.site.update({ where: { id: siteId }, data: { siteIban: null, siteIbanSahibi: null } });

  adim("7) borç bildirimi oluştur: 3 kanal, kayıt + iz, SMS simülasyon + kredi");
  const kredi0 = (await db.siteAyar.findUniqueOrThrow({ where: { siteId } })).smsKredi;
  const tel = await db.kisi.update({ where: { id: kisiA.kisiId }, data: { telefon: "05559990010", iletisimTercihi: "IKISI" } });
  void tel;
  const gOnce = await db.iletisimGonderim.count({ where: { siteId } });
  const s = ok(await KK.borcBildirimOlustur({ daireId: dA.dbId, kisiId: kisiA.kisiId, kanallar: ["SMS", "YAZI", "PORTAL", "SMS"] }), "oluştur").sonuc;
  assert.deepEqual(s.kayitlar.map((x) => x.kanal), ["YAZI", "PORTAL", "SMS"], "kanallar tekrarsız, sıralı");
  assert.deepEqual(s.kayitlar.map((x) => x.durum), ["HAZIRLANDI", "PORTALDA", "SIMULE_EDILDI"]);
  assert.ok(s.kayitlar.every((x) => x.gonderimId) && !s.kayitlar.some((x) => /gönderildi/i.test(x.durum)));
  assert.equal(s.yazi?.toplamKurus, dokum.vadesiGelmis.toplamKurus);
  assert.equal(await db.iletisimGonderim.count({ where: { siteId } }), gOnce + 3);
  assert.equal(s.krediKalan, kredi0 - 1, "SMS 1 kredi");
  const smsKayit = await db.iletisimAlici.findFirstOrThrow({ where: { siteId, gonderimId: s.kayitlar[2]!.gonderimId! } });
  assert.equal(smsKayit.metin, "Portalınızda yeni bilgi var."); assert.equal(smsKayit.durum, "SIMULE_EDILDI"); assert.equal(smsKayit.hedef, "05xx xxx 00 10");
  const yaziKayit = await db.iletisimAlici.findFirstOrThrow({ where: { siteId, gonderimId: s.kayitlar[0]!.gonderimId! } });
  assert.match(yaziKayit.metin, /bilgilendirme amaçlıdır/);
  for (const k of s.kayitlar) assert.equal(await db.denetimIzi.count({ where: { siteId, tablo: "IletisimGonderim", kayitId: k.gonderimId!, islem: "OLUSTUR" } }), 1);

  adim("8) sakin portalı: bildirim yalnız o daireye görünür");
  const p = await KK.sakinPortalBildirimleri(dA.id);
  assert.ok(p.ok && p.bildirimler.length === 1 && p.bildirimler[0]!.metin.includes("₺"), "kendi dairesi");
  const pB = await KK.sakinPortalBildirimleri(dB.id);
  assert.ok(pB.ok && pB.bildirimler.length === 0, "başka daire görmez");
  const pYok = await KK.sakinPortalBildirimleri("???");
  assert.ok(!pYok.ok && pYok.durum === 404);

  adim("9) olumsuz durumlar: telefonsuz SMS atlanır, borçsuz daire, aktif olmayan kişi, geçersiz kanal");
  const kisiB = dB.malikListesi[0]!;
  await db.kisi.update({ where: { id: kisiB.kisiId }, data: { telefon: null } });
  const sB = ok(await KK.borcBildirimOlustur({ daireId: dB.dbId, kisiId: kisiB.kisiId, kanallar: ["SMS", "PORTAL"] })).sonuc;
  assert.equal(sB.kayitlar[1]!.durum, "ATLANDI"); assert.match(sB.kayitlar[1]!.neden ?? "", /telefon/); assert.equal(sB.kayitlar[1]!.gonderimId, null);
  assert.equal(sB.krediKalan, kredi0 - 1, "atlanan SMS kredi düşmez");
  const borcsuz = daireler.find((d) => d.bakiye.vadesiGelmisKurus === 0 && d.malikListesi.length > 0)!;
  red(await KK.borcBildirimOlustur({ daireId: borcsuz.dbId, kisiId: borcsuz.malikListesi[0]!.kisiId, kanallar: ["PORTAL"] }), /vadesi gelmiş borç yok/, "borçsuz");
  assert.equal(ok(await KK.borcBildirimOnizle(borcsuz.dbId, borcsuz.malikListesi[0]!.kisiId)).onizleme.borcVar, false);
  red(await KK.borcBildirimOlustur({ daireId: dA.dbId, kisiId: dC.malikListesi[0]!.kisiId, kanallar: ["PORTAL"] }), /aktif malik\/kiracısı değil/, "kişi bu dairede değil");
  red(await KK.borcBildirimOlustur({ daireId: dA.dbId, kisiId: kisiA.kisiId, kanallar: [] }), /kanal/, "kanalsız");
  red(await KK.borcBildirimOlustur({ daireId: dA.dbId, kisiId: kisiA.kisiId, kanallar: ["EPOSTA" as never] }), /Geçersiz kanal/);
  await db.siteAyar.update({ where: { siteId }, data: { smsKredi: 0 } });
  red(await KK.borcBildirimOlustur({ daireId: dA.dbId, kisiId: kisiA.kisiId, kanallar: ["SMS"] }), /kredisi yetersiz/, "kredi yok");
  assert.equal(await db.iletisimGonderim.count({ where: { siteId } }), gOnce + 3 + 1, "kredi hatasında kayıt kalmaz (tek işlem)");
  await db.siteAyar.update({ where: { siteId }, data: { smsKredi: kredi0 - 1 } });

  adim("10) yetki: KULLANICI (okuma.mali var; daire.duzenle/iletisim.gonder/okuma.kisi yok) ve DENETÇİ");
  await girisYap("05550000091");
  const kk = ok(await KK.kisiKartiGetir(kisi.id), "KULLANICI kart okur").kart;
  assert.ok(kk.kisi.maskeli && /\*\*\*/.test(kk.kisi.adSoyad) && !kk.kisi.adSoyad.includes("Zzsahte") && kk.kisi.telefon !== "05559990003", "okuma.kisi yok: maskeli");
  assert.ok(kk.sonIslemler.every((i) => i.degisiklikler.length === 0), "kişisel alan farkları gizli");
  assert.equal(kk.kisi.adres, "***", "okuma.kisi yok: adres maskeli");
  // KK-1b: rapor.hareket yok -> son işlemler yalnız oturum kullanıcısının kendi işlemleri (yönetici işlemleri görünmez)
  assert.equal(kk.sonIslemler.length, 0, "KULLANICI: başkasının işlemleri yok");
  const ayse = await db.kullanici.findUniqueOrThrow({ where: { telefon: "05550000091" } });
  await db.denetimIzi.create({ data: { siteId, tablo: "Kisi", kayitId: kisi.id, islem: "DUZELT", kullanici: ayse.ad, kullaniciId: ayse.id, neden: "KK1B kendi işlemi" } });
  const kk2 = ok(await KK.kisiKartiGetir(kisi.id), "KULLANICI kart okur 2").kart;
  assert.equal(kk2.sonIslemler.length, 1); assert.equal(kk2.sonIslemler[0]!.neden, "KK1B kendi işlemi");
  assert.equal(kk.toplam.vadesiGelmisKurus, kart.toplam.vadesiGelmisKurus);
  red(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "X", soyad: "Y" }), /izniniz yok \(daire\.duzenle\)/, "KULLANICI güncelle");
  red(await KK.borcBildirimOlustur({ daireId: dA.dbId, kisiId: kisiA.kisiId, kanallar: ["PORTAL"] }), /izniniz yok \(iletisim\.gonder\)|yetkiniz yok/, "KULLANICI oluştur");
  red(await KK.borcBildirimOnizle(dA.dbId, kisiA.kisiId), /yetkiniz yok/, "KULLANICI önizle");
  await girisYap("05550000002");
  const kd = ok(await KK.kisiKartiGetir(kisi.id)).kart;
  assert.ok(kd.kisi.maskeli, "denetçi: kişi alanları maskeli");
  assert.ok(kd.sonIslemler.length > 1 && kd.sonIslemler.some((i) => i.kullaniciAd !== ayse.ad), "denetçi (rapor.hareket var): tüm işlemler");
  red(await KK.kisiBilgiGuncelle({ kisiId: kisi.id, ad: "X", soyad: "Y" }), /Denetçi rolü değişiklik yapamaz/, "denetçi güncelle");
  red(await KK.borcBildirimOlustur({ daireId: dA.dbId, kisiId: kisiA.kisiId, kanallar: ["PORTAL"] }), /Denetçi rolü değişiklik yapamaz/, "denetçi oluştur");
  await girisYap("05550000007"); // sakin
  red(await KK.kisiKartiGetir(kisi.id), /./, "sakin kişi kartı göremez");
  assert.equal((await db.kisi.findUniqueOrThrow({ where: { id: kisi.id } })).ad, "Zzsahte Yenisoyad", "yetkisiz denemeler yazmadı");

  console.log("\nKK1-DUMAN TAMAM");
}
const KK_ADET = 50;
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
