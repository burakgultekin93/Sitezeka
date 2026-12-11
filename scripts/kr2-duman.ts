// KR-2 duman testi: kurulum v2 (tek tablo). Saf doğrulayıcı (tabloDogrula, kurulumDogrula) + taslak (kaydet/getir/sil/30 gün/başkası okuyamaz)
// + "Excel dosyasından doldur" (DB'ye yazmaz) + siteKurV2 (tek transaction: rollback, sayılar, açılış fişi, cari bakiyeleri, çift tıklama).
// Geçici DB; dev.db'ye DOKUNMAZ. Tüm veri SAHTE. Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/kr2-duman.ts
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
const GUN = 86_400_000;

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-kr2-")), "kr2.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "kr2-duman-gizli-anahtar-0123456789", ACIK_KAYIT: "true" });

  const T = await import("../apps/web/src/lib/veri/kurulum-v2-tipler");
  const { db } = await import("../apps/web/src/lib/db");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const KA = await import("../apps/web/src/lib/veri/kurulum-actions");
  const { cariListesi } = await import("../apps/web/src/lib/veri/cari");
  const { daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const ExcelJS = (await import("../apps/web/node_modules/exceljs")).default;

  const S = (o: Partial<import("../apps/web/src/lib/veri/kurulum-v2-tipler").KurulumSatiri>) => ({ blok: "A Blok", no: "1", ...o });
  const hucreHata = (r: ReturnType<typeof T.tabloDogrula>, satir: number, sutun: string) => r.hatalar.find((h) => h.satir === satir && h.sutun === sutun);
  const hucreUyari = (r: ReturnType<typeof T.tabloDogrula>, satir: number, sutun: string) => r.uyarilar.find((h) => h.satir === satir && h.sutun === sutun);

  // ------------------------------------------------------------------------------------------------ 1. saf doğrulayıcı
  adim("1. tabloDogrula: normal, ÖRNEK atlama, TCKN yok sayma, bos satir");
  let r = T.tabloDogrula({
    satirlar: [
      { ...S({ no: "1", m2: "85", pay: "100", malikAd: "Ali Deneme", malikTel: "0555 111 22 33", tur: "Konut", kat: "Zemin" }), tckn: "12345678901" } as never,
      S({ no: "2", m2: "90,5", pay: "120", malikAd: "Veli Deneme", kiraciAd: "Kira Cı", kiraciTel: "555 222 33 44", kat: "-1" }),
      { blok: "A Blok", no: "ÖRNEK-1", malikAd: "ÖRNEK Kişi", ornek: true },
      { blok: "", no: "" },
    ],
    payda: "12000",
  });
  assert.equal(r.gecerli, true, JSON.stringify(r.hatalar));
  assert.equal(r.satirlar.length, 2); assert.equal(r.ornekAtlanan, 1); assert.equal(r.bosAtlanan, 1);
  assert.equal(r.satirlar[0]!.malik!.telefon, "5551112233", "telefon normalize");
  assert.equal(r.satirlar[0]!.kat, "Zemin"); assert.equal(r.satirlar[1]!.kat, "-1");
  assert.equal(r.satirlar[1]!.m2, 91, "90,5 → ROUND_HALF_UP 91"); assert.equal(r.satirlar[1]!.m2Yuzde, 9050);
  assert.ok(hucreUyari(r, 1, "m2"), "ondalık m² uyarısı");
  assert.ok(r.uyarilar.some((u) => u.satir === -1 && /TC kimlik/.test(u.mesaj)), "TCKN yok sayıldı uyarısı");
  assert.ok(!JSON.stringify(r.satirlar).includes("12345678901"), "TCKN çıktıda yok");
  assert.equal(r.satirlar[0]!.kod, "A-1");

  adim("2. m² / pay / numara / tekrar / tür hataları");
  r = T.tabloDogrula({ satirlar: [S({ no: "3", m2: "85 m2" }), S({ no: "3" }), S({ no: "4", m2: "0" }), S({ no: "5", pay: "1/48" }), S({ no: "6", pay: "abc" }), S({ no: "7", pay: "0" }), S({ no: "8", tur: "Villa" }), S({ no: "9", kat: "üst" }), S({ blok: "", no: "10" }), S({ no: "" })] });
  assert.equal(r.gecerli, false);
  const e1 = hucreHata(r, 0, "m2")!; assert.match(e1.mesaj, /birim yazmayın/); assert.equal(e1.oneri, "85");
  assert.match(hucreHata(r, 1, "no")!.mesaj, /A-3 tekrar ediyor/);
  assert.ok(hucreHata(r, 2, "m2"));
  const e2 = hucreHata(r, 3, "pay")!; assert.deepEqual(e2.duzelt, { pay: 1, payda: 48 }); assert.match(e2.mesaj, /kesir/);
  assert.ok(hucreHata(r, 4, "pay")); assert.ok(hucreHata(r, 5, "pay")); assert.ok(hucreHata(r, 6, "tur")); assert.ok(hucreHata(r, 7, "kat"));
  assert.ok(hucreHata(r, 8, "blok")); assert.ok(hucreHata(r, 9, "no"));

  adim("3. pay toplamı ≠ payda yalnız UYARI; eşitse ESIT; payda satır pay>payda hata");
  const pay11940 = [S({ no: "1", pay: "5970" }), S({ no: "2", pay: "5970" })];
  r = T.tabloDogrula({ satirlar: pay11940, payda: 12000 });
  assert.equal(r.gecerli, true, "uyuşmazlık engel değil");
  assert.deepEqual(r.paySaglik, { toplam: 11940, payda: 12000, fark: 60, durum: "EKSIK" });
  assert.ok(r.uyarilar.some((u) => u.satir === -1 && /60 eksik/.test(u.mesaj)));
  r = T.tabloDogrula({ satirlar: [S({ no: "1", pay: "6000" }), S({ no: "2", pay: "6000" })], payda: "12000" });
  assert.equal(r.paySaglik.durum, "ESIT"); assert.equal(r.gecerli, true);
  r = T.tabloDogrula({ satirlar: [S({ no: "1", pay: "7000" }), S({ no: "2", pay: "6000" })], payda: "12000" });
  assert.equal(r.paySaglik.durum, "FAZLA"); assert.equal(r.gecerli, true);
  r = T.tabloDogrula({ satirlar: [S({ no: "1", pay: "13000" })], payda: "12000" });
  assert.ok(hucreHata(r, 0, "pay"), "pay > payda hata");
  r = T.tabloDogrula({ satirlar: [S({ no: "1", pay: "5" })] });
  assert.equal(r.payda, 5, "payda girilmediyse pay toplamı"); assert.ok(r.uyarilar.some((u) => /paydası girilmedi/.test(u.mesaj)));

  adim("4. arsa payı kuralı + eksik pay daireleri (3 daire); M2 kuralı; istisna yalnız SABIT");
  const eksikTablo = [S({ no: "1", pay: "100" }), S({ blok: "A Blok", no: "2" }), S({ no: "3" }), S({ blok: "B Blok", no: "1" }), S({ blok: "B Blok", no: "2", pay: "50" })];
  r = T.tabloDogrula({ satirlar: eksikTablo, aidatKurali: "ARSA_PAYI" });
  assert.deepEqual(r.eksikPayDaireler, ["A-2", "A-3", "B-1"]);
  assert.equal(r.gecerli, false); assert.equal(r.hatalar.filter((h) => h.sutun === "pay").length, 3);
  r = T.tabloDogrula({ satirlar: eksikTablo, aidatKurali: "SABIT" });
  assert.equal(r.gecerli, true, "SABIT'te eksik pay engel değil"); assert.deepEqual(r.eksikPayDaireler, ["A-2", "A-3", "B-1"], "liste yine verilir (Adım 3 paneli)");
  r = T.tabloDogrula({ satirlar: [S({ no: "1", m2: "80" }), S({ no: "2" })], aidatKurali: "M2" });
  assert.deepEqual(r.eksikM2Daireler, ["A-2"]); assert.ok(hucreHata(r, 1, "m2"));
  r = T.tabloDogrula({ satirlar: [S({ no: "1", aidatIstisna: "2.000,00" })], aidatKurali: "ARSA_PAYI" });
  assert.ok(hucreHata(r, 0, "aidatIstisna"));
  r = T.tabloDogrula({ satirlar: [S({ no: "1", aidatIstisna: "2.000,00" }), S({ no: "2", aidatIstisna: "-5" }), S({ no: "3", aidatIstisna: "x" })], aidatKurali: "SABIT" });
  assert.equal(r.satirlar[0]!.aidatIstisnaKurus, 200000); assert.ok(hucreHata(r, 1, "aidatIstisna")); assert.ok(hucreHata(r, 2, "aidatIstisna"));

  adim("5. telefon biçimi (uyarı), kiracı tel adsız (hata), kiracı devri adsız (hata)");
  r = T.tabloDogrula({ satirlar: [S({ no: "1", malikAd: "A B", malikTel: "123" }), S({ no: "2", kiraciTel: "5551112233" }), S({ no: "3", kiraciAcilis: "100,00 B" })] });
  assert.ok(hucreUyari(r, 0, "malikTel")); assert.ok(!hucreHata(r, 0, "malikTel"));
  assert.ok(hucreHata(r, 1, "kiraciTel")); assert.ok(hucreHata(r, 2, "kiraciAcilis"));
  assert.deepEqual(r.malikBilgisizDaireler, ["A-2", "A-3"]);

  adim("6. açılış bakiyesi ayrıştırma: 1.250,00 B/A, kuruş Int, çakışma, negatif, sayı değil, sıfır");
  r = T.tabloDogrula({
    satirlar: [
      S({ no: "1", malikAd: "X Y", malikAcilis: "1.250,00 B" }),
      S({ no: "2", malikAd: "X Y", malikAcilis: "1.234,56 (A)" }),
      S({ no: "3", malikAd: "X Y", malikAcilis: "500,10", malikBA: "a" }),
      S({ no: "4", malikAd: "X Y", malikAcilis: "75" }),
      S({ no: "5", malikAd: "X Y", malikAcilis: "0,00 B" }),
      S({ no: "6", malikAd: "X Y", malikAcilis: "100,00 B", malikBA: "A" }),
      S({ no: "7", malikAd: "X Y", malikAcilis: "-5" }),
      S({ no: "8", malikAd: "X Y", malikAcilis: "abc" }),
      S({ no: "9", malikAd: "X Y", malikAcilis: "10", malikBA: "Z" }),
      S({ no: "10", malikAd: "X Y", malikAcilis: "1.000,00 borç", kiraciAd: "Kiracı Z", kiraciAcilis: "20,50 A" }),
    ],
  });
  const sat = (i: number) => r.satirlar.find((s) => s.indeks === i);
  assert.deepEqual(sat(0)!.malikDevir, { kurus: 125000, yon: "B" });
  assert.deepEqual(sat(1)!.malikDevir, { kurus: 123456, yon: "A" });
  assert.deepEqual(sat(2)!.malikDevir, { kurus: 50010, yon: "A" });
  assert.deepEqual(sat(3)!.malikDevir, { kurus: 7500, yon: "B" }); assert.ok(hucreUyari(r, 3, "malikAcilis"), "yön yazılmadı uyarısı");
  assert.equal(sat(4)!.malikDevir, null, "sıfır = bakiye yok");
  assert.match(hucreHata(r, 5, "malikAcilis")!.mesaj, /çakışıyor/);
  assert.match(hucreHata(r, 6, "malikAcilis")!.mesaj, /negatif olamaz; alacak için A seçin/);
  assert.match(hucreHata(r, 7, "malikAcilis")!.mesaj, /sayı olmalı: 'abc'/);
  assert.ok(hucreHata(r, 8, "malikAcilis"));
  assert.deepEqual(sat(9)!.malikDevir, { kurus: 100000, yon: "B" }); assert.deepEqual(sat(9)!.kiraciDevir, { kurus: 2050, yon: "A" });
  assert.equal(r.devir.borcKurus, 125000 + 7500 + 100000); assert.equal(r.devir.alacakKurus, 123456 + 50010 + 2050);
  assert.equal(r.devir.borcSatir, 3); assert.equal(r.devir.alacakSatir, 3);

  adim("7. aynı kişi iki dairede; tablo sınırları; site alanları (kurulumDogrula)");
  r = T.tabloDogrula({ satirlar: [S({ no: "1", malikAd: "Ayşe Deneme", malikTel: "5553334455" }), S({ no: "2", malikAd: "AYŞE DENEME", malikTel: "0555 333 44 55" }), S({ no: "3", malikAd: "Ayşe Deneme" }), S({ no: "4", malikAd: "Ayşe Deneme" })] });
  assert.equal(r.ayniKisiler.length, 1); assert.deepEqual(r.ayniKisiler[0]!.daireler, ["A-1", "A-2"]);
  r = T.tabloDogrula({ satirlar: [] }); assert.equal(r.gecerli, false);
  r = T.tabloDogrula({ satirlar: Array.from({ length: 2001 }, (_, i) => S({ no: String(i + 1) })) }); assert.equal(r.gecerli, false); assert.match(r.hatalar[0]!.mesaj, /2000/);
  r = T.tabloDogrula({ satirlar: [S({ blok: "C Blok", no: "1" })], blokAdlari: ["A Blok", "B Blok"] }); assert.ok(hucreHata(r, 0, "blok"));
  const temel: import("../apps/web/src/lib/veri/kurulum-v2-tipler").KurulumDurumu = {
    site: { ad: "Deneme Sitesi (sahte)", il: "Ankara", acilisTarihi: "2026-12-01" },
    bloklar: [{ ad: "A Blok" }], satirlar: [S({ no: "1" })], aidat: { kural: "SABIT", tutarKurus: 100000, vadeGunu: 15 },
  };
  const bugunStr = "2026-12-11";
  assert.equal(T.kurulumDogrula(temel, bugunStr).gecerli, true);
  assert.ok(T.kurulumDogrula({ ...temel, site: { ...temel.site, acilisTarihi: "2027-01-01" } }, bugunStr).siteHatalari.some((h) => h.alan === "acilisTarihi"), "gelecek tarih");
  assert.ok(T.kurulumDogrula({ ...temel, site: { ...temel.site, acilisTarihi: "" } }, bugunStr).siteHatalari.some((h) => h.alan === "acilisTarihi"), "açılış tarihi zorunlu");
  assert.ok(T.kurulumDogrula({ ...temel, aidat: { ...temel.aidat, vadeGunu: 29 } }, bugunStr).siteHatalari.some((h) => h.alan === "vadeGunu"));
  assert.ok(T.kurulumDogrula({ ...temel, aidat: { kural: "SABIT" } }, bugunStr).siteHatalari.some((h) => h.alan === "aidatTutar"));
  assert.ok(T.kurulumDogrula({ ...temel, aidat: { kural: "SONRA" } }, bugunStr).gecerli, "Sonra: tutar gerekmez");
  assert.ok(T.kurulumDogrula({ ...temel, site: { ...temel.site, ad: "A" } }, bugunStr).siteHatalari.some((h) => h.alan === "ad"));
  assert.ok(T.kurulumDogrula({ ...temel, bloklar: [{ ad: "A Blok" }, { ad: "a blok" }] }, bugunStr).siteHatalari.some((h) => h.alan === "bloklar"));

  // ------------------------------------------------------------------------------------------------ 2. taslak
  adim("8. taslak: kaydet/getir/sil, çakışma, kimlik anahtarı temizliği, 1 MB / 2000 satır, 30 gün, başkası okuyamaz");
  const imzala = async (k: { id: string; ad: string }, roller: { s: string; r: "YONETICI" }[]) => kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k.id, a: k.ad, e: Date.now() + 3_600_000, r: roller, m: "E" }));
  const k1 = await db.kullanici.create({ data: { ad: "Kurucu Bir (sahte)", girisEposta: "kr2-1@ornek.test" } });
  const k2 = await db.kullanici.create({ data: { ad: "Kurucu İki (sahte)", girisEposta: "kr2-2@ornek.test" } });
  kavanoz.clear();
  assert.deepEqual(await KA.taslakGetir(), { var: false }, "oturumsuz: taslak yok");
  const oturumsuz = await KA.taslakKaydet({ adim: 1, veri: { x: 1 } }); assert.equal(oturumsuz.tamam, false);

  await imzala(k1, []);
  assert.deepEqual(await KA.taslakGetir(), { var: false });
  const veri1 = { ...temel, satirlar: [{ ...S({ no: "1", malikAd: "Gizli Kişi" }), tckn: "11111111110", TCKimlikNo: "2" }] };
  const kay1 = await KA.taslakKaydet({ adim: 2, veri: veri1 as never });
  assert.equal(kay1.tamam, true);
  const g1 = await KA.taslakGetir();
  assert.ok(g1.var && g1.taslak.adim === 2 && g1.taslak.surum === T.TASLAK_SURUM);
  const satir0 = ((g1 as { taslak: { veri: { satirlar: Record<string, unknown>[] } } }).taslak.veri.satirlar)[0]!;
  assert.equal(satir0.malikAd, "Gizli Kişi"); assert.ok(!("tckn" in satir0) && !("TCKimlikNo" in satir0), "kimlik alanları taslağa yazılmaz");
  assert.ok(!(await db.kurulumTaslagi.findUniqueOrThrow({ where: { kullaniciId: k1.id } })).veriJson.includes("11111111110"));
  // çakışma
  const eskiG = (g1 as { taslak: { guncellendi: string } }).taslak.guncellendi;
  await new Promise((r2) => setTimeout(r2, 15));
  const kay2 = await KA.taslakKaydet({ adim: 3, veri: veri1 as never, beklenenGuncellendi: eskiG }); assert.equal(kay2.tamam, true);
  const cak = await KA.taslakKaydet({ adim: 3, veri: veri1 as never, beklenenGuncellendi: eskiG }); assert.equal(cak.tamam, false); assert.equal((cak as { cakisma?: boolean }).cakisma, true);
  assert.equal((await KA.taslakKaydet({ adim: 3, veri: veri1 as never, beklenenGuncellendi: eskiG, zorla: true })).tamam, true, "zorla: son yazan kazanır");
  assert.equal(await db.kurulumTaslagi.count({ where: { kullaniciId: k1.id } }), 1, "kullanıcı başına tek taslak");
  // sınırlar
  assert.equal((await KA.taslakKaydet({ adim: 1, veri: { satirlar: Array.from({ length: 2001 }, () => ({})) } })).tamam, false, "2001 satır");
  assert.equal((await KA.taslakKaydet({ adim: 1, veri: { not: "x".repeat(1_100_000) } })).tamam, false, "1 MB üstü");
  assert.equal((await KA.taslakKaydet({ adim: 9, veri: {} })).tamam, false, "adım 1-4");
  assert.equal((await KA.taslakKaydet({ adim: 1, veri: [] as never })).tamam, false, "dizi kabul edilmez");
  assert.equal((await KA.taslakKaydet({ adim: 2, veri: { satirlar: Array.from({ length: 2000 }, (_, i) => ({ blok: "A Blok", no: String(i + 1) })) } })).tamam, true, "2000 satır sınırda geçerli");
  await KA.taslakKaydet({ adim: 2, veri: veri1 as never });
  // başka kullanıcı
  await imzala(k2, []);
  assert.deepEqual(await KA.taslakGetir(), { var: false }, "k2, k1'in taslağını okuyamaz");
  assert.equal((await KA.taslakKaydet({ adim: 1, veri: { ad: "k2 taslağı" } })).tamam, true);
  assert.equal((await KA.taslakSil()).tamam, true);
  assert.equal(await db.kurulumTaslagi.count({ where: { kullaniciId: k1.id } }), 1, "k2 silmesi k1'in taslağına dokunmaz");
  assert.equal(await db.kurulumTaslagi.count({ where: { kullaniciId: k2.id } }), 0);
  // 30 gün
  await imzala(k1, []);
  await db.kurulumTaslagi.update({ where: { kullaniciId: k1.id }, data: { guncellendi: new Date(Date.now() - 29 * GUN) } });
  assert.equal((await KA.taslakGetir() as { var: boolean }).var, true, "29 günlük taslak duruyor");
  await db.kurulumTaslagi.update({ where: { kullaniciId: k1.id }, data: { guncellendi: new Date(Date.now() - 31 * GUN) } });
  assert.deepEqual(await KA.taslakGetir(), { var: false, silindi: "SURE_DOLDU" });
  assert.equal(await db.kurulumTaslagi.count({ where: { kullaniciId: k1.id } }), 0, "30 günü geçen taslak okuma anında fiziksel silindi");
  // sürüm uyumsuz
  await KA.taslakKaydet({ adim: 1, veri: veri1 as never });
  await db.kurulumTaslagi.update({ where: { kullaniciId: k1.id }, data: { surum: 99 } });
  assert.deepEqual(await KA.taslakGetir(), { var: false, silindi: "SURUM_UYUMSUZ" });
  // sil
  await KA.taslakKaydet({ adim: 1, veri: veri1 as never });
  assert.deepEqual(await KA.taslakSil(), { tamam: true, silindi: true });
  assert.deepEqual(await KA.taslakSil(), { tamam: true, silindi: false });
  assert.equal(await db.kurulumTaslagi.count(), 0);

  // ------------------------------------------------------------------------------------------------ 3. dosyadan doldur
  adim("9. Excel dosyasından doldur: tabloya doldurur, DB'ye YAZMAZ; malik/kiracı ayrı satır birleşir; TCKN yok sayılır");
  const siteSayisi0 = await db.site.count(), daireSayisi0 = await db.daire.count(), kisiSayisi0 = await db.kisi.count();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Üyeler");
  ws.addRow(["Blok", "Kapı No", "Ad Soyad", "Durumu", "Telefon 1", "TC Kimlik No", "Bakiye"]);
  ws.addRow(["A Blok", "1", "Ali Deneme", "Malik", "05551112233", "12345678901", "1.250,00 B"]);
  ws.addRow(["A Blok", "1", "Kira Cı", "Kiracı", "05554445566", "10987654321", "200,00 A"]);
  ws.addRow(["A Blok", "2", "Veli Deneme", "Malik", "05556667788", "11122233344", "0,00"]);
  ws.addRow(["A Blok", "", "Hatalı Satır", "Malik", "", "", ""]);
  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  kavanoz.clear(); await imzala(k1, []);
  const fd = new FormData();
  fd.set("dosya", new File([new Uint8Array(buf)], "uyeler.xlsx"));
  fd.set("blokAdlari", JSON.stringify(["A Blok"]));
  const dd = await KA.kurulumDosyaDoldur(fd);
  assert.ok(dd.tamam, JSON.stringify(dd));
  if (dd.tamam) {
    assert.equal(dd.satirlar.length, 2, "iki daire (malik+kiracı satırı birleşti)");
    assert.equal(dd.satirlar[0]!.malikAd, "Ali Deneme"); assert.equal(dd.satirlar[0]!.kiraciAd, "Kira Cı");
    assert.equal(dd.satirlar[0]!.malikAcilis, "1.250,00 B"); assert.equal(dd.satirlar[0]!.kiraciAcilis, "200,00 A");
    assert.deepEqual(dd.yoksayilanSutunlar, ["TC Kimlik No"]);
    assert.ok(!JSON.stringify(dd).includes("12345678901"), "TCKN yanıtta yok");
    assert.equal(dd.hatalar.length, 1, "okunamayan daire no satırı raporlanır");
    const dv = T.tabloDogrula({ satirlar: dd.satirlar, aidatKurali: "SONRA", blokAdlari: ["A Blok"] });
    assert.equal(dv.gecerli, true, JSON.stringify(dv.hatalar));
    assert.deepEqual(dv.devir, { borcKurus: 125000, alacakKurus: 20000, borcSatir: 1, alacakSatir: 1 });
  }
  assert.equal(await db.site.count(), siteSayisi0); assert.equal(await db.daire.count(), daireSayisi0); assert.equal(await db.kisi.count(), kisiSayisi0, "DB değişmedi");
  const kotu = new FormData(); kotu.set("dosya", new File([new Uint8Array(Buffer.from("PK-degil"))], "bozuk.xlsx"));
  assert.equal((await KA.kurulumDosyaDoldur(kotu)).tamam, false);

  // ------------------------------------------------------------------------------------------------ 4. siteKurV2
  adim("10. siteKurV2: sunucu doğrulaması UI atlatılsa da reddeder");
  const durum: import("../apps/web/src/lib/veri/kurulum-v2-tipler").KurulumDurumu = {
    site: { ad: "Gül Sitesi (sahte)", il: "Ankara", ilce: "Çankaya", acilisTarihi: "2026-12-01", payda: 1000 },
    bloklar: [{ ad: "A Blok" }, { ad: "B Blok" }],
    satirlar: [
      S({ no: "1", tur: "Konut", kat: "1", m2: "85", pay: "300", malikAd: "Ali Deneme", malikTel: "5551112233", malikAcilis: "1.250,00 B", kiraciAd: "Kira Cı", kiraciTel: "5554445566", kiraciAcilis: "100,00 B" }),
      S({ no: "2", m2: "90", pay: "200", malikAd: "Ali Deneme", malikTel: "05551112233", malikAcilis: "300,50", aidatIstisna: "2.000,00" }), // aynı kişi iki dairede
      S({ no: "3", m2: "70", pay: "100", malikAd: "Veli Deneme", malikAcilis: "75,25 A" }),
      S({ blok: "B Blok", no: "1", m2: "60", pay: "250" }), // malik bilgisi yok
      S({ blok: "B Blok", no: "2", m2: "60", pay: "150", malikAd: "Ayşe Deneme" }),
      { blok: "A Blok", no: "ÖRNEK", malikAd: "ÖRNEK Satır", ornek: true },
    ],
    aidat: { kural: "SABIT", tutarKurus: 125000, vadeGunu: 10 },
  };
  kavanoz.clear(); await imzala(k1, []);
  const kotuDurum = { ...durum, satirlar: [...durum.satirlar, S({ no: "1" })] }; // A-1 tekrar
  const red = await KA.siteKurV2(kotuDurum);
  assert.equal(red.tamam, false); assert.ok((red as { dogrulama?: unknown }).dogrulama); assert.equal(await db.site.count(), siteSayisi0);
  assert.equal((await KA.siteKurV2({ ...durum, site: { ...durum.site, ad: "Kalevar Demo Sitesi" } })).tamam, false, "demo adı");

  adim("11. siteKurV2: hata ortasında HİÇ kayıt kalmaz, taslak durur (rollback)");
  await KA.taslakKaydet({ adim: 4, veri: durum as never });
  const say = async () => ({ site: await db.site.count(), blok: await db.blok.count(), daire: await db.daire.count(), kisi: await db.kisi.count(), dk: await db.daireKisi.count(), cari: await db.cariHesap.count(), fis: await db.yevmiyeFis.count(), grup: await db.aidatGrubu.count(), rol: await db.kullaniciRol.count(), plan: await db.borclandirmaPlan.count(), iz: await db.denetimIzi.count(), hesap: await db.hesap.count() });
  const once = await say();
  await db.$executeRawUnsafe(`CREATE TRIGGER kr2_hata BEFORE INSERT ON "YevmiyeFis" BEGIN SELECT RAISE(ABORT, 'kr2 zorlanmis hata'); END;`);
  const hata = await KA.siteKurV2(durum);
  assert.equal(hata.tamam, false); assert.match((hata as { mesaj: string }).mesaj, /hiçbir kayıt eklenmedi/);
  assert.deepEqual(await say(), once, "rollback: hiçbir tablo değişmedi");
  assert.equal((await KA.taslakGetir() as { var: boolean }).var, true, "taslak durur");
  await db.$executeRawUnsafe(`DROP TRIGGER kr2_hata`);

  adim("12. siteKurV2: çift tıklama tek site; başarıda sayılar, kişi birleştirme, açılış fişi, cari bakiyeleri, taslak silinir");
  const [a, b] = await Promise.all([KA.siteKurV2(durum), KA.siteKurV2(durum)]);
  assert.equal([a, b].filter((x) => x.tamam).length, 1, "tek site üretildi");
  const ok = ([a, b].find((x) => x.tamam)) as Extract<typeof a, { tamam: true }>;
  assert.equal(await db.site.count(), siteSayisi0 + 1);
  assert.equal(ok.blokSayisi, 2); assert.equal(ok.daireSayisi, 5, "ÖRNEK satır atlandı");
  assert.equal(ok.kisiSayisi, 4, "Ali (2 dairede tek kayıt) + Kira Cı + Veli + Ayşe");
  assert.equal(ok.daireKisiSayisi, 5); assert.equal(ok.malikBilgisizDaire, 1);
  assert.equal(ok.devirBorcKurus, 125000 + 10000 + 30050); assert.equal(ok.devirAlacakKurus, 7525);
  assert.equal(ok.aylikAidatToplamKurus, 4 * 125000 + 200000, "4 daire sabit + 1 istisna");
  const siteId = ok.siteId;
  assert.equal(await db.daire.count({ where: { siteId } }), 5); assert.equal(await db.blok.count({ where: { siteId } }), 2);
  assert.equal(await db.kisi.count({ where: { siteId } }), 4);
  assert.equal(await db.daireKisi.count({ where: { siteId } }), 5);
  const aliKisi = await db.kisi.findMany({ where: { siteId, ad: "Ali Deneme" }, include: { daireler: true } });
  assert.equal(aliKisi.length, 1); assert.equal(aliKisi[0]!.daireler.length, 2, "1 Kisi, 2 DaireKisi");
  const d11 = await db.daire.findFirstOrThrow({ where: { siteId, no: "1", blok: { ad: "A Blok" } } });
  assert.equal(d11.kat, "1"); assert.equal(d11.m2, 85); assert.equal(d11.arsaPayi, 300); assert.equal(d11.arsaPayiPayda, 1000); assert.equal(d11.tur, "KONUT");
  const fisler = await db.yevmiyeFis.findMany({ where: { siteId }, include: { satirlar: true } });
  assert.equal(fisler.length, 1, "TEK açılış fişi"); assert.equal(fisler[0]!.tur, "ACILIS"); assert.equal(fisler[0]!.no, 1);
  assert.equal(fisler[0]!.tarih.toISOString().slice(0, 10), "2026-12-01");
  const brc = fisler[0]!.satirlar.reduce((t, x) => t + x.borcKurus, 0), alc = fisler[0]!.satirlar.reduce((t, x) => t + x.alacakKurus, 0);
  assert.equal(brc, alc, "K-A: fiş dengeli"); assert.equal((await db.siteAyar.findUniqueOrThrow({ where: { siteId } })).sonFisNo, 1, "K-A: sonFisNo tutarlı");
  assert.equal((await db.siteAyar.findUniqueOrThrow({ where: { siteId } })).devirTazminat, false, "devire tazminat işlemez");
  const gr = await db.aidatGrubu.findMany({ where: { siteId } }); assert.equal(gr.length, 2, "Sabit aidat + 1 istisna");
  const plan = await db.borclandirmaPlan.findFirstOrThrow({ where: { siteId } }); assert.equal(plan.aktif, false); assert.equal(plan.vadeGunu, 10); assert.equal(plan.yontem, "GRUP");
  assert.equal((await db.kullaniciRol.findFirstOrThrow({ where: { siteId, kullaniciId: k1.id } })).rol, "YONETICI");
  assert.equal(await db.kurulumTaslagi.count({ where: { kullaniciId: k1.id } }), 0, "başarıda taslak silindi");
  assert.equal(kavanoz.get(IM.SITE_COOKIE), siteId, "yeni site seçili");
  const iz = await db.denetimIzi.findMany({ where: { siteId } }); assert.ok(iz.some((x) => x.tablo === "Site" && x.islem === "OLUSTUR")); assert.ok(iz.some((x) => x.tablo === "YevmiyeFis"));
  assert.ok(!iz.some((x) => (x.sonraki ?? "").includes("Ali Deneme")), "denetim izine kişi adı yazılmaz");

  // cari bakiyeleri + motor (bakiyeHesapla) tutarlılığı; ekranlar AKTİF siteyi okur (#7)
  const cariler = await cariListesi();
  const cariOf = (ad: RegExp) => cariler.find((c) => ad.test(c.ad))!;
  assert.equal(cariler.filter((c) => c.tur === "MALIK").length, 5); assert.equal(cariler.filter((c) => c.tur === "KIRACI").length, 1);
  assert.equal(cariOf(/A-1 — Ali Deneme/).bakiyeKurus, 125000); assert.equal(cariOf(/A-1 — Kira Cı/).bakiyeKurus, 10000);
  assert.equal(cariOf(/A-2 — Ali Deneme/).bakiyeKurus, 30050);
  assert.equal(cariOf(/A-3 — Veli Deneme/).bakiyeKurus, 0); assert.equal(cariOf(/A-3 — Veli Deneme/).avansKurus, 7525, "alacak devri = alacak bakiyesi");
  assert.equal(cariOf(/A-3 — Veli Deneme/).netKurus, -7525);
  for (const c of cariler.filter((x) => x.daireKod)) { if (c.daireMotorBorcKurus !== undefined) assert.ok(c.daireMotorBorcKurus >= 0); }
  const dl = await daireleriGetir();
  assert.equal(dl.length, 5, "Daireler ekranı yeni siteyi (5 daire) gösterir; demo siteyi değil (#7)");

  adim("12b. kurulumPlaniGetir: pasif plandan Borçlandır ön dolumu (kriter 11); önizleme toplamı = Σ daire aidatı; DB'ye yazmaz");
  const KP = await import("../apps/web/src/lib/veri/kurulum-plani");
  const BM = await import("../apps/web/src/lib/veri/borclandirma");
  const tahSay0 = await db.tahakkuk.count({ where: { siteId } }), islSay0 = await db.borclandirmaIslem.count({ where: { siteId } });
  const kp = await KP.kurulumPlaniGetir("2026-12-11");
  assert.ok(kp.var && kp.girdi); assert.equal(kp.kural, "SABIT");
  assert.equal(kp.girdi!.tur, "AIDAT"); assert.equal(kp.girdi!.yontem, "AIDAT_GRUBU"); assert.equal(kp.girdi!.donem, "2026-12");
  assert.equal(kp.girdi!.vade, "2026-12-10", "vade günü 10"); assert.equal(kp.vadeGecmiste, true); assert.equal(kp.girdi!.hedef, "TUMU");
  assert.equal(kp.aylikToplamKurus, ok.aylikAidatToplamKurus); assert.equal(kp.daireSayisi, 5);
  assert.equal((await KP.kurulumPlaniGetir("2026-12-05")).vadeGecmiste, false, "vade henüz gelmedi");
  const onz = await BM.borclandirmaOnizle({ ...kp.girdi!, aciklama: "Aidat ön dolum testi" }, "2026-12-11");
  assert.equal(onz.engeller.length, 0, JSON.stringify(onz.engeller));
  assert.equal(onz.toplamKurus, kp.aylikToplamKurus, "önizleme toplamı = Σ daire aidatı"); assert.equal(onz.daireSayisi, 5);
  assert.equal(await db.tahakkuk.count({ where: { siteId } }), tahSay0, "ön dolum borç üretmez"); assert.equal(await db.borclandirmaIslem.count({ where: { siteId } }), islSay0);

  adim("13. siteKurV2: aynı ad ikinci kez reddedilir; ek site (EK_SITE) işareti; kurulum sonrası taslak yok");
  const ikinci = await KA.siteKurV2(durum); assert.equal(ikinci.tamam, false); assert.match((ikinci as { mesaj: string }).mesaj, /zaten var/);
  const ek = await KA.siteKurV2({ ...durum, site: { ...durum.site, ad: "Ek Site (sahte)" }, satirlar: [S({ no: "1", malikAd: "Boş Kişi" })], aidat: { kural: "SONRA" } });
  assert.ok(ek.tamam, JSON.stringify(ek)); assert.equal((ek as { ekSite?: boolean }).ekSite, true);
  assert.equal((ek as { acilisFisNo: number | null }).acilisFisNo, null, "devir yoksa fiş yok");
  assert.equal(await db.borclandirmaPlan.count({ where: { siteId: (ek as { siteId: string }).siteId } }), 0, "Sonra: plan yok");

  adim("14. siteKurV2: kural değişkenleri (arsa payı / m²) ve eksik pay reddi");
  const apDurum = { ...durum, site: { ...durum.site, ad: "Pay Sitesi (sahte)" }, aidat: { kural: "ARSA_PAYI" as const, tutarKurus: 500000, vadeGunu: 5 }, satirlar: durum.satirlar.map((s) => ({ ...s, aidatIstisna: undefined })) };
  const apEksik = await KA.siteKurV2({ ...apDurum, satirlar: [...apDurum.satirlar.slice(0, 3), S({ blok: "B Blok", no: "1" })] });
  assert.equal(apEksik.tamam, false); assert.match((apEksik as { mesaj: string }).mesaj, /arsa payı gerekli/);
  const ap = await KA.siteKurV2(apDurum); assert.ok(ap.tamam, JSON.stringify(ap));
  const kpAp = await KP.kurulumPlaniGetir("2026-12-11");
  assert.ok(kpAp.var && kpAp.kural === "ARSA_PAYI" && kpAp.girdi!.tutarKurus === 500000 && kpAp.aylikToplamKurus === 500000, "arsa payı planı ön dolumu (yeni aktif site)");
  assert.equal(kpAp.girdi!.vade, "2026-12-05");
  assert.equal((ap as { aylikAidatToplamKurus: number }).aylikAidatToplamKurus, 500000);
  const apPlan = await db.borclandirmaPlan.findFirstOrThrow({ where: { siteId: (ap as { siteId: string }).siteId } });
  assert.equal(apPlan.yontem, "ARSA_PAYI"); assert.equal(JSON.parse(apPlan.parametre).tutarKurus, 500000); assert.equal(apPlan.vadeGunu, 5);

  console.log("\nkr2-duman: tamam");
  await db.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
