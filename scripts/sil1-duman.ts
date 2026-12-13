// SIL-1 duman: silme yetkisi (ONAY-77). Demo seed'li geçici DB; dev.db'ye DOKUNMAZ.
// (1) Yönetici izli silme: her tür için sil -> bakiye/defter tutarlı (K-A…K-G) -> "Silinenleri göster" -> geri al -> eski hale döner; engel kuralları; neden zorunlu.
// (2) Platform kalıcı silme: devir sonrası reddedilir, TOTP/ad/yedek şartları, zincir silme, K-A…K-G temiz, İZ YOK (PlatformIzi/DenetimIzi), rollback.
// Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/sil1-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
const adim = (s: string) => console.log(`\n== ${s}`);

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "sz-sil1-"));
  const dbDosya = join(dizin, "t.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  process.env.OTURUM_GIZLI = "sil1-duman-gizli-anahtar-0123456789";
  delete process.env.DEMO_MODE;
  const yedekDizin = join(dizin, "yedek");
  process.env.YEDEK_DIZIN = yedekDizin;
  try {
    await govde(dizin, yedekDizin);
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}

async function govde(dizin: string, yedekDizin: string) {
  const { db } = await import("../apps/web/src/lib/db");
  const { BUGUN, daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const T = await import("../apps/web/src/lib/veri/tahsilat");
  const K = await import("../apps/web/src/lib/veri/kasa");
  const G = await import("../apps/web/src/lib/veri/gider-yonetim");
  const B = await import("../apps/web/src/lib/veri/borclandirma");
  const S = await import("../apps/web/src/lib/veri/silme");
  const SA = await import("../apps/web/src/lib/veri/silme-actions");
  const BU = await import("../apps/web/src/lib/veri/butunluk");
  const KS = await import("../apps/web/src/lib/platform/kalici-sil");
  const { totpSirUret, totpUret } = await import("../apps/web/src/lib/platform/totp");
  const { sirSifrele } = await import("../apps/web/src/lib/platform/sir");

  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  assert.ok(site.devirTarihi, "demo sitesi devredilmiş (seed)");
  const kasa = await db.kasaHesap.findFirstOrThrow({ where: { siteId, tur: "BANKA" } });

  const hepsiOk = async (etiket: string) => {
    const r = await BU.butunlukKontrol(db as never, siteId, BUGUN);
    const kotu = r.filter((x) => !x.ok);
    assert.equal(kotu.length, 0, `${etiket}: bütünlük bozuk: ${kotu.map((x) => `${x.kod} (${x.ayrinti})`).join(" | ")}`);
  };
  const daire = async (kod: string) => { const d = (await daireleriGetir()).find((x) => x.id === kod)!; return { borc: d.bakiye.borcBakiyesiKurus, alacak: d.bakiye.alacakBakiyesiKurus, defter: d.defterBorcKurus }; };
  const kasaBakiye = async () => { const a = await db.yevmiyeSatir.aggregate({ where: { siteId, kasaHesapId: kasa.id, hesapKod: { in: ["100", "102"] } }, _sum: { borcKurus: true, alacakKurus: true } }); return (a._sum.borcKurus ?? 0) - (a._sum.alacakKurus ?? 0); };

  adim("0. Taban: seed bütünlük kontrolü temiz (K-A…K-G, motor-DB)");
  await hepsiOk("seed");

  adim("1. Neden zorunlu; tür doğrulama; yetki kapısı kayit.iptal");
  const { etkinIzinler } = await import("../apps/web/src/lib/yetki-paket");
  assert.ok(!etkinIzinler(["DENETCI"]).has("kayit.iptal") && !etkinIzinler(["KULLANICI"]).has("kayit.iptal") && etkinIzinler(["YONETICI"]).has("kayit.iptal"), "kayit.iptal yalnız yönetici paketinde");
  await assert.rejects(S.izliSil("TAHSILAT", "x", "ab"), /Neden yazmak zorunlu/);
  await assert.rejects(S.izliSil("YOK_TUR", "x", "geçerli neden"), /Kayıt türü geçersiz/);
  const bos = await SA.izliSilEylem("TAHSILAT", "yok", "  ");
  assert.equal(bos.ok, false);

  adim("2. TAHSİLAT: sil -> bakiye eski haline; silinenler; geri al; çift işlem engeli");
  const B3 = "B-3";
  const b3Once = await daire(B3);
  assert.ok(b3Once.borc > 1000000, "B-3 borçlu");
  const ts = await T.tahsilatKaydet({ daireKod: B3, tutarKurus: 500000, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK" });
  const b3Odeme = await daire(B3);
  assert.equal(b3Odeme.borc < b3Once.borc, true);
  const kasaOdemeli = await kasaBakiye();
  const sil1 = await S.izliSil("TAHSILAT", ts.odemeId, "yanlış daireye girildi");
  assert.ok(sil1.tersFisNo);
  assert.equal((await daire(B3)).borc, b3Once.borc, "silme sonrası borç ilk haline döndü");
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: ts.odemeId } })).durum, "IPTAL");
  assert.equal((await db.makbuz.findFirstOrThrow({ where: { odemeId: ts.odemeId } })).durum, "IPTAL");
  await hepsiOk("tahsilat silindi");
  await assert.rejects(S.izliSil("TAHSILAT", ts.odemeId, "tekrar"), /zaten iptal/);
  const iz1 = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "Odeme", kayitId: ts.odemeId, islem: "IPTAL" } });
  assert.equal(iz1.neden, "yanlış daireye girildi"); assert.ok(iz1.onceki && iz1.sonraki);
  let sl = await S.silinenleriListele("TAHSILAT");
  assert.ok(sl.some((x) => x.id === ts.odemeId && x.silen?.neden === "yanlış daireye girildi"), "silinenler listesinde");
  const gerial1 = await S.izliGeriAl("TAHSILAT", ts.odemeId, "yanlışlıkla silindi");
  assert.ok(gerial1.yeniId);
  assert.equal((await daire(B3)).borc, b3Odeme.borc, "geri al sonrası borç ödemeli hale döndü");
  assert.equal(await kasaBakiye(), kasaOdemeli, "kasa eski hale");
  await hepsiOk("tahsilat geri alındı");
  await assert.rejects(S.izliGeriAl("TAHSILAT", ts.odemeId, "tekrar geri al"), /zaten geri alınmış/);
  sl = await S.silinenleriListele("TAHSILAT");
  assert.ok(!sl.some((x) => x.id === ts.odemeId), "geri alınan listeden düşer");
  assert.ok(await db.denetimIzi.findFirst({ where: { siteId, tablo: "Odeme", kayitId: ts.odemeId, islem: "GERI_ALINDI" } }));
  const yeniOdeme = await db.odeme.findUniqueOrThrow({ where: { id: gerial1.yeniId! } });
  assert.equal(yeniOdeme.duzeltilenId, ts.odemeId); assert.equal(yeniOdeme.durum, "AKTIF");

  adim("3. HARİCİ GELİR: sil/geri al");
  const hg = await K.hariciGelir({ tur: "KIRA", tutarKurus: 250000, kasaId: kasa.id, tarih: BUGUN, aciklama: "Test kira" });
  const kasaHg = await kasaBakiye();
  const hgSil = await S.izliSil("HARICI_GELIR", hg.hariciGelirId, "mükerrer giriş");
  assert.equal(await kasaBakiye(), kasaHg - 250000);
  await hepsiOk("harici gelir silindi");
  const hgGeri = await S.izliGeriAl("HARICI_GELIR", hg.hariciGelirId, "geri alındı");
  assert.equal(await kasaBakiye(), kasaHg);
  assert.equal((await db.hariciGelir.findUniqueOrThrow({ where: { id: hgGeri.yeniId! } })).grup, "Kira");
  await hepsiOk("harici gelir geri alındı");
  assert.ok(hgSil.tersFisNo);

  adim("4. GİDER (aidatla karşılanan): ödemeli gider silinemez; ödeme silinir -> gider silinir -> geri al; ödeme geri al");
  const grup = await db.giderGrubu.findFirstOrThrow({ where: { siteId, ustGrupId: { not: null }, aktif: true } });
  const ted = await db.tedarikci.findFirstOrThrow({ where: { siteId, aktif: true } });
  const gk = await G.giderKaydet({ tedarikciId: ted.id, giderGrubuId: grup.id, tutarKurus: 400000, tarih: BUGUN, vade: BUGUN, belgeNo: "SIL1-F1", aciklama: "Silme testi faturası" }, BUGUN);
  const kasaGider0 = await kasaBakiye();
  const go = await G.giderOde({ giderId: gk.giderId, tutarKurus: 150000, kasaId: kasa.id, tarih: BUGUN }, BUGUN);
  await assert.rejects(S.izliSil("GIDER", gk.giderId, "yanlış fatura"), /ödeme yapılmış/);
  await S.izliSil("GIDER_ODEME", go.giderOdemeId, "ödeme yanlış hesaptan");
  assert.equal(await kasaBakiye(), kasaGider0);
  await hepsiOk("gider ödemesi silindi");
  const goGeri = await S.izliGeriAl("GIDER_ODEME", go.giderOdemeId, "doğru hesaptı");
  assert.equal(await kasaBakiye(), kasaGider0 - 150000);
  await S.izliSil("GIDER_ODEME", goGeri.yeniId!, "tekrar sil");
  await S.izliSil("GIDER", gk.giderId, "mükerrer fatura");
  assert.equal((await db.gider.findUniqueOrThrow({ where: { id: gk.giderId } })).durum, "IPTAL");
  await hepsiOk("gider silindi");
  await assert.rejects(S.izliSil("GIDER", gk.giderId, "tekrar"), /zaten silinmiş/);
  assert.ok((await S.silinenleriListele("GIDER")).some((x) => x.id === gk.giderId));
  const gGeri = await S.izliGeriAl("GIDER", gk.giderId, "fatura geçerliymiş");
  const yeniGider = await db.gider.findUniqueOrThrow({ where: { id: gGeri.yeniId! } });
  assert.equal(yeniGider.durum, "ONAYLI"); assert.equal(yeniGider.belgeNo, "SIL1-F1"); assert.ok(yeniGider.fisId);
  await hepsiOk("gider geri alındı");

  adim("5. DAĞITIMLI GİDER: mahsuplu dağıtım silinemez; tahsilat silinince gider silinir; geri al tahakkukları yeniden yazar");
  const dagitimliGider = async (kodlar: string[], toplam: number, ad: string) => {
    const kalem = (await db.kalem.findFirst({ where: { siteId, kod: "DIGER" } }))!;
    const altGrup = await db.giderGrubu.findFirstOrThrow({ where: { siteId, ustGrupId: { not: null }, aktif: true } });
    const g = await db.gider.create({ data: { siteId, kalemId: kalem.id, tedarikci: ad, donem: BUGUN.slice(0, 7), tutarKurus: toplam, sonOdeme: new Date(`${BUGUN}T00:00:00Z`), giderGrubuId: altGrup.id, dagitimAnahtari: "ESIT", durum: "ONAYLI", aciklama: `Fatura: ${ad}` } });
    const pay = toplam / kodlar.length;
    const dl = await daireleriGetir();
    for (const kod of kodlar) {
      const d = dl.find((x) => x.id === kod)!;
      await db.giderDagitim.create({ data: { siteId, giderId: g.id, daireId: d.dbId, tutarKurus: pay } });
      await db.tahakkuk.create({ data: { siteId, daireId: d.dbId, kalemId: kalem.id, donem: BUGUN.slice(0, 7), tutarKurus: pay, vade: new Date(`${BUGUN}T00:00:00Z`), giderId: g.id, aciklama: `${ad} faturası (eşit dağıtım)` } });
    }
    await G.faturaDagitimiFisle(g.id, BUGUN);
    return g.id;
  };
  const temizDaire = (await daireleriGetir()).find((d) => d.borcKurus === 0 && d.bakiye.alacakBakiyesiKurus === 0)!.id;
  const baska = (await daireleriGetir()).filter((d) => d.borcKurus === 0 && d.id !== temizDaire).slice(0, 2).map((d) => d.id);
  const dagKodlar = [temizDaire, ...baska];
  const sinirOnce = await Promise.all(dagKodlar.map(daire));
  const tsAvans = await T.tahsilatKaydet({ daireKod: temizDaire, tutarKurus: 60000, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK" }); // avans
  const dg = await dagitimliGider(dagKodlar, 300000, "Silme Testi Elektrik A.Ş.");
  assert.equal(await db.tahakkuk.count({ where: { siteId, giderId: dg, durum: "AKTIF", fisId: { not: null } } }), 3, "3 dağıtım tahakkuku fişli");
  assert.ok((await db.mahsup.count({ where: { siteId, durum: "AKTIF", tahakkuk: { giderId: dg } } })) > 0, "avans dağıtıma mahsup edildi");
  await hepsiOk("dağıtımlı gider kuruldu");
  await assert.rejects(S.izliSil("GIDER", dg, "yanlış fatura"), /mahsup edilmiş/);
  await S.izliSil("TAHSILAT", tsAvans.odemeId, "avans yanlış");
  await S.izliSil("GIDER", dg, "yanlış fatura");
  assert.equal(await db.tahakkuk.count({ where: { siteId, giderId: dg, durum: "AKTIF" } }), 0);
  for (let i = 0; i < dagKodlar.length; i++) assert.deepEqual(await daire(dagKodlar[i]!), sinirOnce[i], `${dagKodlar[i]} ilk haline döndü`);
  await hepsiOk("dağıtımlı gider silindi");
  const dgGeri = await S.izliGeriAl("GIDER", dg, "fatura doğruydu");
  assert.equal(await db.tahakkuk.count({ where: { siteId, giderId: dgGeri.yeniId!, durum: "AKTIF", fisId: { not: null } } }), 3);
  assert.equal((await daire(dagKodlar[0]!)).borc, 100000);
  await hepsiOk("dağıtımlı gider geri alındı");
  // temizlik: bu gider ve avans geri gelsin (sonraki bölümler için temiz daire kalsın)
  await S.izliSil("GIDER", dgGeri.yeniId!, "test temizliği");

  adim("6. BORÇLANDIRMA + tekil TAHAKKUK: sil / geri al / mahsup engeli");
  const dl6 = await daireleriGetir();
  const hedefler = dl6.filter((d) => d.borcKurus === 0).slice(0, 3);
  const onz = await B.borclandirmaOnizle({ tur: "AIDAT", donem: "2027-01", vade: BUGUN, yontem: "SABIT", tutarKurus: 123456, hedef: "DAIRELER", dairelerIds: hedefler.map((d) => d.dbId), aciklama: "Silme testi aidatı", sorumlu: "MALIK" } as never, BUGUN);
  const uy = await B.borclandirmaUygula(onz, BUGUN);
  await hepsiOk("borçlandırma uygulandı");
  const tahlar = await db.tahakkuk.findMany({ where: { siteId, islemId: uy.islemId, durum: "AKTIF" }, orderBy: { id: "asc" } });
  assert.equal(tahlar.length, 3);
  const t0 = tahlar[0]!;
  const d0 = hedefler.find((d) => d.dbId === t0.daireId)!.id;
  const d0Once = await daire(d0);
  assert.equal(d0Once.borc, 123456);
  await S.izliSil("TAHAKKUK", t0.id, "bu daireye yanlışlıkla borç yazıldı");
  assert.equal((await daire(d0)).borc, 0, "tekil borç silindi");
  await hepsiOk("tekil tahakkuk silindi (paylı fişten kısmi ters)");
  assert.ok((await S.silinenleriListele("TAHAKKUK")).some((x) => x.id === t0.id));
  const tGeri = await S.izliGeriAl("TAHAKKUK", t0.id, "borç doğruymuş");
  assert.equal((await daire(d0)).borc, 123456);
  await hepsiOk("tekil tahakkuk geri alındı");
  assert.ok(!(await S.silinenleriListele("TAHAKKUK")).some((x) => x.id === t0.id));
  // mahsuplu: tahsilat yap -> tahakkuk silinemez
  const tsM = await T.tahsilatKaydet({ daireKod: d0, tutarKurus: 123456, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK" });
  await assert.rejects(S.izliSil("TAHAKKUK", tGeri.yeniId!, "sil"), /mahsup edilmiş/);
  await S.izliSil("TAHSILAT", tsM.odemeId, "ödeme yanlış");
  // tekil satırı silinip geri alınmış işlem toplu silinemez (çift ters önlenir; mevcut KY-B kuralı) — açık mesaj
  await assert.rejects(S.izliSil("BORCLANDIRMA", uy.islemId, "toplu sil"), /toplu geri alınamaz/);
  // temiz işlem: toplu sil / geri al
  const hedefler2 = (await daireleriGetir()).filter((d) => d.borcKurus === 0 && !hedefler.some((h) => h.id === d.id)).slice(0, 3);
  const uy2 = await B.borclandirmaUygula(await B.borclandirmaOnizle({ tur: "AIDAT", donem: "2027-03", vade: BUGUN, yontem: "SABIT", tutarKurus: 98765, hedef: "DAIRELER", dairelerIds: hedefler2.map((d) => d.dbId), aciklama: "Silme testi aidatı 2", sorumlu: "MALIK" } as never, BUGUN), BUGUN);
  const tsM2b = await T.tahsilatKaydet({ daireKod: hedefler2[0]!.id, tutarKurus: 50000, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK" });
  await assert.rejects(S.izliSil("BORCLANDIRMA", uy2.islemId, "sil"), /mahsup edilmiş/);
  await S.izliSil("TAHSILAT", tsM2b.odemeId, "ödeme yanlış");
  await S.izliSil("BORCLANDIRMA", uy2.islemId, "borçlandırma hatalı");
  for (const d of hedefler2) assert.equal((await daire(d.id)).borc, 0);
  await hepsiOk("borçlandırma silindi");
  assert.ok((await S.silinenleriListele("BORCLANDIRMA")).some((x) => x.id === uy2.islemId));
  const bGeri = await S.izliGeriAl("BORCLANDIRMA", uy2.islemId, "borçlandırma geçerliydi");
  assert.ok(bGeri.yeniId && bGeri.yeniId !== uy2.islemId);
  for (const d of hedefler2) assert.equal((await daire(d.id)).borc, 98765);
  await hepsiOk("borçlandırma geri alındı");
  await assert.rejects(S.izliGeriAl("BORCLANDIRMA", uy2.islemId, "tekrar"), /zaten geri getirilmiş/);

  adim("7. BANKA HAREKETİ: yok say / geri al; onaylı engeli; yeniden yüklemede geri gelmez (kayıt kalır)");
  const hr = await db.bankaHareket.findFirstOrThrow({ where: { siteId, durum: "YENI" } });
  await S.izliSil("BANKA_HAREKETI", hr.id, "bu bir iç virman");
  assert.equal((await db.bankaHareket.findUniqueOrThrow({ where: { id: hr.id } })).durum, "YOK_SAYILDI");
  assert.equal(await db.bankaHareket.count({ where: { id: hr.id } }), 1, "kayıt silinmez (dosyaHash unique)");
  assert.ok((await S.silinenleriListele("BANKA_HAREKETI")).some((x) => x.id === hr.id));
  await S.izliGeriAl("BANKA_HAREKETI", hr.id, "yanlış sildim");
  assert.equal((await db.bankaHareket.findUniqueOrThrow({ where: { id: hr.id } })).durum, "YENI");
  const onayli = await db.bankaHareket.findFirstOrThrow({ where: { siteId, durum: "YENI", id: { not: hr.id } } });
  await db.bankaHareket.update({ where: { id: onayli.id }, data: { durum: "ONAYLI" } });
  await assert.rejects(S.izliSil("BANKA_HAREKETI", onayli.id, "sil"), /tahsilata dönüşmüş/);
  await db.bankaHareket.update({ where: { id: onayli.id }, data: { durum: "YENI" } });

  adim("8. DUYURU / KİŞİ / DAİRE-KİŞİ bağı");
  const duy = await db.duyuru.create({ data: { siteId, baslik: "Test duyurusu", metin: "metin", yayinTarihi: new Date(`${BUGUN}T00:00:00Z`) } });
  assert.ok((await db.duyuru.findMany({ where: { siteId } })).some((x) => x.id === duy.id));
  await S.izliSil("DUYURU", duy.id, "yanlış duyuru");
  assert.ok(!(await db.duyuru.findMany({ where: { siteId } })).some((x) => x.id === duy.id), "silinen duyuru okumalardan elenir (db filtresi)");
  assert.ok((await S.silinenleriListele("DUYURU")).some((x) => x.id === duy.id));
  await S.izliGeriAl("DUYURU", duy.id, "geri");
  assert.ok((await db.duyuru.findMany({ where: { siteId } })).some((x) => x.id === duy.id));

  const yeniKisi = await db.kisi.create({ data: { siteId, ad: "Sahte Kişi Sil1" } });
  const daireHedef = (await db.daire.findMany({ where: { siteId } }))[0]!;
  const bag = await db.daireKisi.create({ data: { siteId, daireId: daireHedef.id, kisiId: yeniKisi.id, rol: "KIRACI", baslangic: new Date("2026-11-01T00:00:00Z") } });
  const dKod = (await daireleriGetir()).find((d) => d.dbId === daireHedef.id)!;
  assert.equal(dKod.kiraci, "Sahte Kişi Sil1");
  await S.izliSil("DAIRE_KISI", bag.id, "yanlış kiracı girildi");
  assert.equal((await daireleriGetir()).find((d) => d.dbId === daireHedef.id)!.kiraci, null, "silinen bağ daire kartında yok (bitis=baslangic)");
  assert.ok((await S.silinenleriListele("DAIRE_KISI")).some((x) => x.id === bag.id));
  await S.izliGeriAl("DAIRE_KISI", bag.id, "bağ doğruymuş");
  assert.equal((await daireleriGetir()).find((d) => d.dbId === daireHedef.id)!.kiraci, "Sahte Kişi Sil1");
  await S.izliSil("KISI", yeniKisi.id, "kişi yanlış girilmiş");
  assert.equal(await db.kisi.count({ where: { id: yeniKisi.id } }), 0, "silinen kişi okumada yok");
  assert.equal(await db.kisi.count({ where: { id: yeniKisi.id, silinmeZamani: { not: null } } }), 1, "kayıt duruyor (soft-delete)");
  assert.equal((await daireleriGetir()).find((d) => d.dbId === daireHedef.id)!.kiraci, null);
  await assert.rejects(S.izliGeriAl("DAIRE_KISI", bag.id, "geri al dene"), /Bağlı kişi silinmiş|zaten aktif|silinmiş değil/);
  await S.izliGeriAl("KISI", yeniKisi.id, "kişi geri");
  assert.equal((await daireleriGetir()).find((d) => d.dbId === daireHedef.id)!.kiraci, "Sahte Kişi Sil1");
  // cari hareketi olan kişi silinemez (malik carisi olan, borcu/ödemesi bulunan)
  const borcluMalik = (await db.cariHesap.findMany({ where: { siteId, tur: "UYE_MALIK", kisiId: { not: null } } }))[0]!;
  await assert.rejects(S.izliSil("KISI", borcluMalik.kisiId!, "sil"), /cari hesabında/);
  await hepsiOk("izli silme turu sonunda");

  // ================================================================ KALICI SILME
  adim("9. Kalıcı silme: devir sonrası reddedilir (demo devredilmiş)");
  const adm = await db.kullanici.create({ data: { ad: "Platform Sil1", girisEposta: "sil1@ornek.test", platformYonetici: { create: { totpSir: sirSifrele(totpSirUret()) } } }, include: { platformYonetici: true } });
  const sir = (await import("../apps/web/src/lib/platform/sir")).sirCoz(adm.platformYonetici!.totpSir)!;
  const kod = () => totpUret(sir);
  const b3Taban = await daire(B3);
  const tsK = await T.tahsilatKaydet({ daireKod: B3, tutarKurus: 300000, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK" });
  const mk = await db.makbuz.findFirstOrThrow({ where: { odemeId: tsK.odemeId } });
  const mkNo = T.makbuzNoMetni(mk.yil, mk.no);
  await assert.rejects(KS.kaliciSil(adm.id, { siteId, tur: "TAHSILAT", id: tsK.odemeId, onayMetni: mkNo, totpKodu: kod() }), /devredilmiş/);
  await assert.rejects(KS.kaliciSilOnizle(adm.id, { siteId, tur: "TAHSILAT", id: tsK.odemeId }), /devredilmiş/);
  const aktifDegil = await db.kullanici.create({ data: { ad: "Sıradan Kişi", girisEposta: "x@ornek.test" } });
  await db.site.update({ where: { id: siteId }, data: { devirTarihi: null } }); // kurulum aşamasına al
  await assert.rejects(KS.kaliciSil(aktifDegil.id, { siteId, tur: "TAHSILAT", id: tsK.odemeId, onayMetni: mkNo, totpKodu: "123456" }), /yalnız platform yöneticisine/);
  const aksiyon = await SA.kaliciSilEylem("TAHSILAT", tsK.odemeId, mkNo, "000000");
  assert.equal(aksiyon.ok, false, "destek modu olmadan action reddeder");
  assert.match((aksiyon as { hata: string }).hata, /destek modunda/);

  adim("10. Kalıcı silme koşulları: yanlış TOTP, yanlış ad, yedek başarısız -> hiçbir şey silinmez");
  const sayilar = async () => ({ odeme: await db.odeme.count(), mahsup: await db.mahsup.count(), makbuz: await db.makbuz.count(), fis: await db.yevmiyeFis.count(), satir: await db.yevmiyeSatir.count(), izS: await db.denetimIzi.count(), izP: await db.platformIzi.count() });
  const s0 = await sayilar();
  KS._denemeleriSifirla();
  await assert.rejects(KS.kaliciSil(adm.id, { siteId, tur: "TAHSILAT", id: tsK.odemeId, onayMetni: mkNo, totpKodu: "000000" }), /Doğrulama kodu hatalı/);
  await assert.rejects(KS.kaliciSil(adm.id, { siteId, tur: "TAHSILAT", id: tsK.odemeId, onayMetni: "yanlış", totpKodu: kod() }), /birebir/);
  const onizle = await KS.kaliciSilOnizle(adm.id, { siteId, tur: "TAHSILAT", id: tsK.odemeId });
  assert.equal(onizle.ad, mkNo); assert.ok(onizle.sayimlar.some((x) => x.etiket === "Muhasebe fişi" && x.sayi >= 1)); assert.ok(onizle.sayimlar.some((x) => x.etiket === "Makbuz"));
  writeFileSync(join(dizin, "dosya"), "x"); process.env.YEDEK_DIZIN = join(dizin, "dosya", "alt");
  await assert.rejects(KS.kaliciSil(adm.id, { siteId, tur: "TAHSILAT", id: tsK.odemeId, onayMetni: mkNo, totpKodu: kod() }), /yedek alınamadı/);
  process.env.YEDEK_DIZIN = yedekDizin;
  assert.deepEqual(await sayilar(), s0, "başarısız denemelerde hiçbir şey değişmedi");
  // TOTP deneme sınırı
  KS._denemeleriSifirla();
  for (let i = 0; i < 5; i++) await assert.rejects(KS.totpYenidenDogrula(adm.id, "111111"), /hatalı/);
  await assert.rejects(KS.totpYenidenDogrula(adm.id, kod()), /Çok fazla/);
  KS._denemeleriSifirla();

  adim("11. TAHSİLAT zinciri kalıcı silinir: bakiye ilk hale, K-A…K-G temiz, İZ YOK");
  // zincir: sil + geri al ile iki kayıt
  await S.izliSil("TAHSILAT", tsK.odemeId, "zincir testi");
  const zGeri = await S.izliGeriAl("TAHSILAT", tsK.odemeId, "zincir testi geri");
  const yeniZ = zGeri.yeniId!;
  const yeniMk = await db.makbuz.findFirstOrThrow({ where: { odemeId: yeniZ } });
  const yeniNo = T.makbuzNoMetni(yeniMk.yil, yeniMk.no);
  const once = await sayilar();
  const k1 = await KS.kaliciSil(adm.id, { siteId, tur: "TAHSILAT", id: yeniZ, onayMetni: yeniNo, totpKodu: kod() });
  assert.equal(k1.yedekYenidenKullanildi, false); assert.ok(existsSync(k1.yedekDosya) && k1.yedekDosya.startsWith(yedekDizin) && /kayit-silme-/.test(k1.yedekDosya));
  assert.equal(await db.odeme.count({ where: { id: { in: [tsK.odemeId, yeniZ] } } }), 0, "zincirin iki ödemesi de gitti");
  assert.equal(await db.makbuz.count({ where: { odemeId: { in: [tsK.odemeId, yeniZ] } } }), 0);
  assert.equal(await db.mahsup.count({ where: { odemeId: { in: [tsK.odemeId, yeniZ] } } }), 0);
  assert.equal(await db.yevmiyeFis.count({ where: { kaynakTur: "Odeme", kaynakId: { in: [tsK.odemeId, yeniZ] } } }), 0, "tahsilat/ters fişleri gitti");
  assert.equal(await db.denetimIzi.count({ where: { tablo: { in: ["Odeme", "Makbuz"] }, kayitId: { in: [tsK.odemeId, yeniZ, mk.id, yeniMk.id] } } }), 0, "kaydın kendi iz satırları yok");
  assert.deepEqual(await daire(B3), b3Taban, "bakiye ödeme öncesi hale döndü");
  await hepsiOk("kalıcı silme sonrası");
  const sonra = await sayilar();
  assert.equal(sonra.izP, once.izP, "PlatformIzi'ne bu işlem için satır YAZILMADI");
  assert.ok(sonra.izS <= once.izS, "sitenin DenetimIzi'ne yeni satır eklenmedi (yalnız silindi)");
  assert.equal(await db.denetimIzi.count({ where: { siteId, neden: { contains: "zincir" }, tablo: { notIn: ["Odeme", "Makbuz"] } } }), 0);
  assert.ok(!(await db.platformIzi.findFirst({ where: { eylem: { contains: "KALICI" } } })), "platformda kalıcı silme izi yok");
  assert.equal(Number((await db.siteAyar.findUniqueOrThrow({ where: { siteId } })).sonFisNo) >= (await db.yevmiyeFis.aggregate({ where: { siteId }, _max: { no: true } }))._max.no!, true, "fiş no boşluğu kabul");

  adim("12. Yedek 10 dk içinde yeniden kullanılır; ödemeli gider ve mahsuplu tahakkuk kalıcı silinemez");
  const ted2 = await db.tedarikci.findFirstOrThrow({ where: { siteId, aktif: true } });
  const g2 = await G.giderKaydet({ tedarikciId: ted2.id, giderGrubuId: grup.id, tutarKurus: 80000, tarih: BUGUN, vade: BUGUN, belgeNo: "SIL1-K1", aciklama: "Kalıcı silme testi" }, BUGUN);
  const go2 = await G.giderOde({ giderId: g2.giderId, tutarKurus: 30000, kasaId: kasa.id, tarih: BUGUN }, BUGUN);
  await assert.rejects(KS.kaliciSil(adm.id, { siteId, tur: "GIDER", id: g2.giderId, onayMetni: "Kalıcı silme testi", totpKodu: kod() }), /birebir|ödeme kaydı bağlı/);
  assert.match((await KS.kaliciSilOnizle(adm.id, { siteId, tur: "GIDER", id: g2.giderId })).engel ?? "", /ödeme kaydı bağlı/);
  const kasaG = await kasaBakiye();
  const gadi = (await db.gider.findUniqueOrThrow({ where: { id: g2.giderId } })).tedarikci;
  const k2 = await KS.kaliciSil(adm.id, { siteId, tur: "GIDER_ODEME", id: go2.giderOdemeId, onayMetni: gadi, totpKodu: kod() });
  assert.equal(k2.yedekYenidenKullanildi, true, "10 dk içinde yedek yeniden alınmadı");
  assert.equal(await kasaBakiye(), kasaG + 30000, "gider ödemesi kalıcı silindi, kasa eski hale");
  await hepsiOk("gider ödemesi kalıcı silindi");
  const k3 = await KS.kaliciSil(adm.id, { siteId, tur: "GIDER", id: g2.giderId, onayMetni: gadi, totpKodu: kod() });
  assert.equal(await db.gider.count({ where: { id: g2.giderId } }), 0);
  assert.equal(await db.yevmiyeFis.count({ where: { kaynakTur: "Gider", kaynakId: g2.giderId } }), 0);
  assert.ok(k3.sayimlar.some((x) => x.etiket === "Gider"));
  await hepsiOk("gider kalıcı silindi");

  adim("13. Tekil TAHAKKUK (paylı fişten çift çıkarılır), mahsuplu engel, BORÇLANDIRMA tamamı");
  const dl13 = await daireleriGetir();
  const h13 = dl13.filter((d) => d.borcKurus === 0).slice(0, 3);
  const o13 = await B.borclandirmaUygula(await B.borclandirmaOnizle({ tur: "AIDAT", donem: "2027-02", vade: BUGUN, yontem: "SABIT", tutarKurus: 77700, hedef: "DAIRELER", dairelerIds: h13.map((d) => d.dbId), aciklama: "Kalıcı test aidatı", sorumlu: "MALIK" } as never, BUGUN), BUGUN);
  const th13 = await db.tahakkuk.findMany({ where: { siteId, islemId: o13.islemId }, orderBy: { id: "asc" } });
  const fisPay = await db.yevmiyeSatir.count({ where: { fisId: th13[0]!.fisId! } });
  const tHedef = th13[0]!;
  const tKod = h13.find((d) => d.dbId === tHedef.daireId)!.id;
  const tsM2 = await T.tahsilatKaydet({ daireKod: tKod, tutarKurus: 77700, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK" });
  assert.match((await KS.kaliciSilOnizle(adm.id, { siteId, tur: "TAHAKKUK", id: tHedef.id })).engel ?? "", /mahsup edilmiş/);
  await KS.kaliciSil(adm.id, { siteId, tur: "TAHSILAT", id: tsM2.odemeId, onayMetni: T.makbuzNoMetni(2026, (await db.makbuz.findFirstOrThrow({ where: { odemeId: tsM2.odemeId } })).no), totpKodu: kod() });
  await KS.kaliciSil(adm.id, { siteId, tur: "TAHAKKUK", id: tHedef.id, onayMetni: tKod, totpKodu: kod() });
  assert.equal(await db.tahakkuk.count({ where: { id: tHedef.id } }), 0);
  assert.equal(await db.yevmiyeSatir.count({ where: { fisId: th13[0]!.fisId! } }), fisPay - 1, "paylı fişten borç satırı çıktı, gelir satırı azaldı; fiş dengede");
  assert.equal((await daire(tKod)).borc, 0);
  await hepsiOk("tekil tahakkuk kalıcı silindi");
  await KS.kaliciSil(adm.id, { siteId, tur: "BORCLANDIRMA", id: o13.islemId, onayMetni: "Kalıcı test aidatı", totpKodu: kod() });
  assert.equal(await db.borclandirmaIslem.count({ where: { id: o13.islemId } }), 0);
  assert.equal(await db.tahakkuk.count({ where: { islemId: o13.islemId } }), 0);
  for (const d of h13) assert.equal((await daire(d.id)).borc, 0);
  await hepsiOk("borçlandırma kalıcı silindi");

  adim("14. Harici gelir, banka hareketi, duyuru, kişi, bağ kalıcı silme");
  const hg2 = await K.hariciGelir({ tur: "REKLAM", tutarKurus: 99900, tarih: BUGUN, kasaId: kasa.id, aciklama: "kalıcı" });
  const kasaH = await kasaBakiye();
  await KS.kaliciSil(adm.id, { siteId, tur: "HARICI_GELIR", id: hg2.hariciGelirId, onayMetni: "Reklam", totpKodu: kod() });
  assert.equal(await kasaBakiye(), kasaH - 99900); assert.equal(await db.hariciGelir.count({ where: { id: hg2.hariciGelirId } }), 0);
  await hepsiOk("harici gelir kalıcı silindi");
  const hr2 = await db.bankaHareket.findFirstOrThrow({ where: { siteId, durum: "YENI" } });
  await KS.kaliciSil(adm.id, { siteId, tur: "BANKA_HAREKETI", id: hr2.id, onayMetni: hr2.tarih.toISOString().slice(0, 10), totpKodu: kod() });
  assert.equal(await db.bankaHareket.count({ where: { id: hr2.id } }), 0);
  const duy2 = await db.duyuru.create({ data: { siteId, baslik: "Silinecek duyuru", metin: "m", yayinTarihi: new Date(`${BUGUN}T00:00:00Z`) } });
  await KS.kaliciSil(adm.id, { siteId, tur: "DUYURU", id: duy2.id, onayMetni: "Silinecek duyuru", totpKodu: kod() });
  assert.equal(await db.duyuru.count({ where: { id: duy2.id, silinmeZamani: undefined } }), 0);
  const kisi2 = await db.kisi.create({ data: { siteId, ad: "Silinecek Sahte Kişi" } });
  const bag2 = await db.daireKisi.create({ data: { siteId, daireId: daireHedef.id, kisiId: kisi2.id, rol: "KIRACI", baslangic: new Date("2026-11-01T00:00:00Z") } });
  await KS.kaliciSil(adm.id, { siteId, tur: "DAIRE_KISI", id: bag2.id, onayMetni: "Silinecek Sahte Kişi", totpKodu: kod() });
  assert.equal(await db.daireKisi.count({ where: { id: bag2.id, silinmeZamani: undefined } }), 0);
  assert.equal(await db.kisi.count({ where: { id: kisi2.id } }), 1, "bağ silinince kişi kalır");
  await KS.kaliciSil(adm.id, { siteId, tur: "KISI", id: kisi2.id, onayMetni: "Silinecek Sahte Kişi", totpKodu: kod() });
  assert.equal(await db.kisi.count({ where: { id: kisi2.id, silinmeZamani: undefined } }), 0);
  const malikCari = await db.cariHesap.findFirstOrThrow({ where: { siteId, tur: "UYE_MALIK", kisiId: { not: null } } });
  const kisiM = await db.kisi.findFirstOrThrow({ where: { id: malikCari.kisiId! } });
  assert.match((await KS.kaliciSilOnizle(adm.id, { siteId, tur: "KISI", id: kisiM.id })).engel ?? "", /cari hesabında/);
  await hepsiOk("çeşitli kalıcı silmeler");

  adim("15. Bütünlük bozulursa ROLLBACK (tetikleyici ile bozma)");
  const ts15 = await T.tahsilatKaydet({ daireKod: B3, tutarKurus: 200000, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK" });
  const no15 = (await db.makbuz.findFirstOrThrow({ where: { odemeId: ts15.odemeId } }));
  const s15 = await sayilar();
  await db.$executeRawUnsafe(`CREATE TRIGGER sil1_boz AFTER DELETE ON "Odeme" BEGIN UPDATE "YevmiyeSatir" SET "borcKurus" = "borcKurus" + 1 WHERE "id" = (SELECT "id" FROM "YevmiyeSatir" LIMIT 1); END`);
  await assert.rejects(KS.kaliciSil(adm.id, { siteId, tur: "TAHSILAT", id: ts15.odemeId, onayMetni: T.makbuzNoMetni(no15.yil, no15.no), totpKodu: kod() }), /bütünlük kontrolü bozuldu/);
  await db.$executeRawUnsafe(`DROP TRIGGER sil1_boz`);
  assert.deepEqual(await sayilar(), s15, "rollback: hiçbir şey silinmedi");
  assert.equal(await db.odeme.count({ where: { id: ts15.odemeId } }), 1);
  await hepsiOk("rollback sonrası");

  adim("16. Devret: tek yönlü; sonra kalıcı silme kapanır; PlatformIzi + site DenetimIzi DEVIR");
  await assert.rejects(KS.siteyiDevret(adm.id, { siteId, neden: "ab" }), /Neden/);
  const dv = await KS.siteyiDevret(adm.id, { siteId, neden: "Kurulum tamamlandı" });
  assert.ok(dv.devirTarihi);
  await assert.rejects(KS.siteyiDevret(adm.id, { siteId, neden: "tekrar devret" }), /zaten yöneticiye devredilmiş/);
  assert.ok(await db.platformIzi.findFirst({ where: { eylem: "YONETICIYE_DEVIR", hedefSiteId: siteId } }));
  assert.ok(await db.denetimIzi.findFirst({ where: { siteId, tablo: "Site", islem: "DUZELT", neden: "Kurulum tamamlandı" } }));
  await assert.rejects(KS.kaliciSil(adm.id, { siteId, tur: "TAHSILAT", id: ts15.odemeId, onayMetni: T.makbuzNoMetni(no15.yil, no15.no), totpKodu: kod() }), /devredilmiş/);
  assert.equal(await db.odeme.count({ where: { id: ts15.odemeId } }), 1);
  // izli silme devirden sonra da çalışır
  await S.izliSil("TAHSILAT", ts15.odemeId, "devir sonrası izli silme");
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: ts15.odemeId } })).durum, "IPTAL");
  await hepsiOk("devir sonrası");
  assert.equal(readdirSync(yedekDizin).filter((x) => x.startsWith("kayit-silme-")).length >= 1, true);
  console.log("\nSIL-1 duman: TAMAM");
  await db.$disconnect();
}
main().then(() => process.exit(0), (e) => { console.error("SIL-1 duman HATA:", e); process.exit(1); });
