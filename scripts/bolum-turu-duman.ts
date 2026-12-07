// BT-1 duman testi: bağımsız bölüm türü + site birim adı.
//  1) pilot:kur --tip is_merkezi -> 31 bölüm tur=ISYERI, birimAdi="İşyeri"; varsayılan kurulum KONUT/"Daire" (davranış değişmedi)
//  2) pilot:aktar kuru çalışma (DB değişmez, ekrana kişisel veri/hücre değeri BASILMAZ) -> --uygula (Tür sütunu, kişi, DenetimIzi kaynağı)
//  3) platform: birim adı değiştir + toplu tür ayarı (neden zorunlu, PlatformIzi + site DenetimIzi, tek transaction) ve oturumsuz red
//  4) birimEtiketi yardımcısı
// Geçici DB; dev.db'ye DOKUNMAZ. Tüm veri sahte. Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/bolum-turu-duman.ts
import assert from "node:assert";
import { execSync, spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import ExcelJS from "exceljs";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };

async function main() {
  const klasor = mkdtempSync(join(tmpdir(), "sz-bt1-"));
  const dbDosya = join(klasor, "bt1.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "bt1-duman-gizli-anahtar-0123456789" });
  const { PrismaClient } = await import("@prisma/client");
  const p = new PrismaClient({ datasourceUrl: `file:${dbDosya}` });
  const K = await import("./pilot-kur");
  const { db } = await import("../apps/web/src/lib/db");
  const Y = await import("../apps/web/src/lib/platform/ozel-yetki");
  const AC = await import("../apps/web/src/app/platform/actions");
  const B = await import("../apps/web/src/lib/birim");
  const AKT = await import("./pilot-aktar");

  adim("1. kur is_merkezi: 31 işyeri");
  const tc = K.tipCoz("is_merkezi", undefined);
  assert.deepEqual(tc, { tip: "site", bolumTuru: "isyeri" });
  assert.deepEqual(K.tipCoz(undefined, "işyeri").bolumTuru, "isyeri");
  assert.throws(() => K.tipCoz("is_merkezi", "konut"));
  assert.throws(() => K.tipCoz("villa", undefined));
  const kur = await K.pilotKur(p, { siteAdi: "Ornek Is Merkezi (sahte)", il: "Ankara", ilce: "Cankaya", bloklar: [31], yoneticiAd: "Yonetici Sahte", yoneticiTel: "0555 000 00 01", ekSite: true, ...tc });
  assert.equal(kur.daireSayisi, 31);
  const site = await p.site.findUniqueOrThrow({ where: { id: kur.siteId } });
  assert.equal(site.birimAdi, "İşyeri");
  assert.equal(await p.daire.count({ where: { siteId: kur.siteId, tur: "ISYERI" } }), 31);
  assert.equal(await p.daire.count({ where: { siteId: kur.siteId, tur: { not: "ISYERI" } } }), 0);
  const kurIz = await p.denetimIzi.findFirstOrThrow({ where: { siteId: kur.siteId, tablo: "Site", islem: "OLUSTUR" } });
  assert.match(kurIz.sonraki ?? "", /ISYERI/);
  // varsayılan kurulum değişmedi
  const kon = await K.pilotKur(p, { siteAdi: "Ornek Apartman (sahte)", il: "Ankara", ilce: "Cankaya", bloklar: [3], yoneticiAd: "Yonetici Iki", yoneticiTel: "0555 000 00 02", ekSite: true });
  const siteKon = await p.site.findUniqueOrThrow({ where: { id: kon.siteId } });
  assert.equal(siteKon.birimAdi, "Daire");
  assert.equal(await p.daire.count({ where: { siteId: kon.siteId, tur: "KONUT" } }), 3);

  adim("2. aktar: kuru çalışma ve uygula (CLI)");
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Veri");
  ws.addRow(["Blok", "Daire No", "Malik Adı", "Telefon", "Tür", "m²"]);
  ws.addRow(["A Blok", "1", "Zzsahte Birinci Kisi", "5550000011", "Depo", 40]);
  ws.addRow(["A Blok", "2", "Zzsahte Ikinci Kisi", "5550000012", "", 55]); // tür boş: değişmez (ISYERI kalır)
  ws.addRow(["A Blok", "3", "Zzsahte Ucuncu Kisi", "5550000013", "Villa", 60]); // geçersiz tür -> hata
  const xlsx = join(klasor, "daireler.xlsx");
  await wb.xlsx.writeFile(xlsx);
  const cli = (...arg: string[]) => spawnSync("pnpm", ["exec", "tsx", "--tsconfig", "apps/web/tsconfig.json", "scripts/pilot-aktar.ts", ...arg], { cwd: KOK, env: temizEnv({ ...process.env }), encoding: "utf8" });
  const once = JSON.stringify(await p.daire.findMany({ where: { siteId: kur.siteId }, orderBy: { no: "asc" } }));
  const kuru = cli("--site", kur.siteId, "--tur", "daireler", "--dosya", xlsx);
  const cikti = kuru.stdout + kuru.stderr;
  assert.match(cikti, /KURU ÇALIŞMA/);
  assert.match(cikti, /hata: 1/);
  assert.match(cikti, /HATA satır 4 · TUR/);
  assert.ok(!/Zzsahte|5550000/.test(cikti), "kişisel veri ekrana basılmadı: " + cikti);
  assert.notEqual(kuru.status, 0, "hatalı satır varken uygulanamaz");
  assert.equal(JSON.stringify(await p.daire.findMany({ where: { siteId: kur.siteId }, orderBy: { no: "asc" } })), once, "kuru çalışma DB'yi değiştirmedi");
  assert.equal(await p.kisi.count({ where: { siteId: kur.siteId } }), 0);
  const kotu = cli("--site", kur.siteId, "--tur", "daireler", "--dosya", xlsx, "--uygula");
  assert.notEqual(kotu.status, 0, "hata varken --uygula reddedilir (tümü-ya-hiç)");
  assert.equal(JSON.stringify(await p.daire.findMany({ where: { siteId: kur.siteId }, orderBy: { no: "asc" } })), once);
  // hatalı satırı düzelt (satır 4 -> Konut)
  ws.getCell("E4").value = "Konut";
  await wb.xlsx.writeFile(xlsx);
  const kuru2 = cli("--site", "Ornek Is Merkezi (sahte)", "--tur", "daireler", "--dosya", xlsx);
  assert.equal(kuru2.status, 0, kuru2.stdout + kuru2.stderr);
  assert.match(kuru2.stdout, /güncellenecek: 3/); // 1: Depo+m2, 2: yalnız m2 (tür boş: değişmez), 3: Konut+m2
  assert.ok(!/Zzsahte|5550000/.test(kuru2.stdout + kuru2.stderr));
  const uyg = cli("--site", kur.siteId, "--tur", "daireler", "--dosya", xlsx, "--uygula");
  assert.equal(uyg.status, 0, uyg.stdout + uyg.stderr);
  assert.match(uyg.stdout, /TAMAM/);
  assert.ok(!/Zzsahte|5550000/.test(uyg.stdout + uyg.stderr));
  const tur = async (no: string) => (await p.daire.findFirstOrThrow({ where: { siteId: kur.siteId, no } })).tur;
  assert.equal(await tur("1"), "DEPO");
  assert.equal(await tur("2"), "ISYERI", "boş tür değişmedi");
  assert.equal(await tur("3"), "KONUT");
  assert.equal((await p.daire.findFirstOrThrow({ where: { siteId: kur.siteId, no: "2" } })).m2, 55);
  assert.equal(await p.kisi.count({ where: { siteId: kur.siteId } }), 0, "daireler türü kişi eklemez");
  const aktIz = await p.denetimIzi.findFirstOrThrow({ where: { siteId: kur.siteId, tablo: "Aktarim", islem: "OLUSTUR" } });
  assert.match(aktIz.neden ?? "", /pilot:aktar \(CLI\)/);
  // kişiler: yalnız kişi sütunları (tür/m2 yok sayılır)
  const wb2 = new ExcelJS.Workbook(); const w2 = wb2.addWorksheet("Veri");
  w2.addRow(["Blok", "Daire No", "Malik Adı", "Telefon", "Tür"]);
  w2.addRow(["A Blok", "5", "Zzsahte Bes Kisi", "5550000015", "Otopark"]);
  const kisiDosya = join(klasor, "kisiler.xlsx"); await wb2.xlsx.writeFile(kisiDosya);
  const ku = cli("--site", kur.siteId, "--tur", "kisiler", "--dosya", kisiDosya, "--uygula");
  assert.equal(ku.status, 0, ku.stdout + ku.stderr);
  assert.equal(await p.kisi.count({ where: { siteId: kur.siteId } }), 1);
  assert.equal(await tur("5"), "ISYERI", "kisiler türü bölüm türünü değiştirmez");
  assert.equal(cli("--site", "yok-site", "--tur", "daireler", "--dosya", xlsx).status, 1);
  assert.equal(cli("--site", kur.siteId, "--tur", "baska", "--dosya", xlsx).status, 1);
  const g = AKT.guvenliSatirlar([{ mesaj: "Satır 7: gizli değer 'Ad'", kod: "X", alan: "a" }]);
  assert.equal(g[0], "satır 7 · X · alan: a");

  adim("3. platform: birim adı + toplu tür (neden zorunlu, iz, tek transaction)");
  const AD = "platform-yonetici-sahte";
  await assert.rejects(Y.birimAdiDegistir(AD, { siteId: kur.siteId, birimAdi: "Bölüm", neden: "" }), /neden|Neden/i);
  await assert.rejects(Y.birimAdiDegistir(AD, { siteId: kur.siteId, birimAdi: "Villa", neden: "geçersiz değer denemesi" }));
  await assert.rejects(Y.birimAdiDegistir(AD, { siteId: kur.siteId, birimAdi: "İşyeri", neden: "aynı değer denemesi" }), /zaten/);
  assert.equal(await p.platformIzi.count({ where: { eylem: "BIRIM_ADI_DEGISTIR" } }), 0, "reddedilenler iz bırakmaz");
  await Y.birimAdiDegistir(AD, { siteId: kur.siteId, birimAdi: "Bölüm", neden: "ürün adı düzeltmesi" });
  assert.equal((await p.site.findUniqueOrThrow({ where: { id: kur.siteId } })).birimAdi, "Bölüm");
  const pi = await p.platformIzi.findFirstOrThrow({ where: { eylem: "BIRIM_ADI_DEGISTIR" } });
  assert.deepEqual([JSON.parse(pi.onceki!), JSON.parse(pi.sonraki!), pi.hedefSiteId], [{ birimAdi: "İşyeri" }, { birimAdi: "Bölüm" }, kur.siteId]);
  const di = await p.denetimIzi.findFirstOrThrow({ where: { siteId: kur.siteId, kullanici: "Platform yonetimi".replace("yonetimi", "yönetimi"), tablo: "Site", neden: "ürün adı düzeltmesi" } });
  assert.equal(JSON.parse(di.sonraki!).birimAdi, "Bölüm");

  await assert.rejects(Y.bolumTurleriTopluAyarla(AD, { siteId: kur.siteId, tur: "ISYERI", neden: "" }));
  await assert.rejects(Y.bolumTurleriTopluAyarla(AD, { siteId: kur.siteId, tur: "VILLA", neden: "geçersiz tür denemesi" }));
  const r = await Y.bolumTurleriTopluAyarla(AD, { siteId: kur.siteId, tur: "ISYERI", neden: "tüm bölümler işyeri" });
  assert.equal(r.toplam, 31); assert.equal(r.degisen, 2); // 1: DEPO, 3: KONUT
  assert.equal(await p.daire.count({ where: { siteId: kur.siteId, tur: "ISYERI" } }), 31);
  assert.equal(await p.daire.count({ where: { siteId: kon.siteId, tur: "KONUT" } }), 3, "başka siteye dokunmadı");
  await assert.rejects(Y.bolumTurleriTopluAyarla(AD, { siteId: kur.siteId, tur: "ISYERI", neden: "tekrar deneme" }), /zaten/);
  const ti = await p.platformIzi.findFirstOrThrow({ where: { eylem: "BOLUM_TURU_TOPLU" } });
  assert.equal(JSON.parse(ti.onceki!).ISYERI, 29);
  const kalan = await p.daire.count({ where: { siteId: kur.siteId } });
  assert.equal(kalan, 31, "kayıt silinmedi");
  // oturumsuz action reddi
  const red1 = await AC.birimAdiDegistirAction(kur.siteId, "Daire", "yetkisiz deneme");
  const red2 = await AC.bolumTurleriTopluAction(kur.siteId, "KONUT", "yetkisiz deneme");
  assert.ok(!red1.ok && !red2.ok);
  assert.equal((await p.site.findUniqueOrThrow({ where: { id: kur.siteId } })).birimAdi, "Bölüm");

  adim("4. birimEtiketi");
  assert.deepEqual([B.birimEtiketi({ birimAdi: "İşyeri" }).tekil, B.birimEtiketi({ birimAdi: "İşyeri" }).cogul, B.birimEtiketi({ birimAdi: "İşyeri" }).kucukCogul], ["İşyeri", "İşyerleri", "işyerleri"]);
  assert.equal(B.birimEtiketi({ birimAdi: "Bölüm" }).cogul, "Bölümler");
  assert.equal(B.birimEtiketi(null).tekil, "Daire");
  assert.equal(B.birimEtiketi({ birimAdi: "saçma" }).tekil, "Daire");
  assert.equal(B.birimEtiketi("İşyeri").yonelme, "işyerine");
  assert.equal(B.bolumTuruAdi("ISYERI"), "İşyeri");

  await db.$disconnect(); await p.$disconnect();
  console.log("\nBT-1 duman: TAMAM");
}
main().catch((e) => { console.error(e); process.exit(1); });
