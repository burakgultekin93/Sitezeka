// F-1 İleri tarihli borç duman testi (spec docs/spec/ileri-tarihli-borc.md §6): servisler + kilit rakamlar.
// Kendi geçici veritabanını kurar (os.tmpdir; dev.db'ye DOKUNMAZ) ve bitişte siler.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/f1-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const gecici = mkdtempSync(join(tmpdir(), "sz-f1-"));
const dbDosya = join(gecici, "f1.db");
const adim = (s: string) => console.log(`\n== ${s}`);

async function main() {
  adim("Hazırlık: geçici DB (migrate deploy + seed)");
  const env = { ...process.env, DATABASE_URL: `file:${dbDosya}`, KONTROL_OZET_YAZMA: "1" } as Record<string, string | undefined>;
  delete env.NODE_OPTIONS; delete env.TSX_TSCONFIG_PATH;
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  const { db } = await import("../apps/web/src/lib/db");
  const { BUGUN, daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const F = await import("../apps/web/src/lib/veri/ileri-tarihli");
  const { planKaydet } = await import("../apps/web/src/lib/veri/borclandirma");
  const { sakinOzeti } = await import("../apps/web/src/lib/veri/sakin");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  assert.equal(BUGUN, "2026-11-28");

  adim("Kilit rakamlar (seed, ileri tarihli servis çağrılmadan)");
  const daireler = await daireleriGetir();
  assert.equal(daireler.filter((d) => d.gecikmis).length, 16, "16 gecikmiş daire");
  assert.equal(daireler.find((d) => d.id === "B-7")!.borcKurus, 458978, "B-7 4.589,78");
  console.log("   16 gecikmiş, B-7 458978 OK");

  adim("120 net ve kontrol.ts (seed değişmemiş; servisler yalnız okur)");
  const k = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: env as NodeJS.ProcessEnv, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(k.includes("KONTROL TAMAM"), "kontrol.ts TAMAM");
  assert.ok(k.includes("120:500879,94/441182,91"), "120 borç/alacak"); // net 59.697,03
  assert.equal(50087994 - 44118291, 5969703);
  console.log("   120 net 59.697,03; K-C/K-E/K-F TAMAM");

  adim("Seed: kesin kayıt yok; taslak Aralık aidatı = 48 daire 'Tahmin'");
  const m0 = await F.ileriTarihliMatris();
  assert.equal(m0.kesinToplamKurus, 0);
  assert.equal(m0.etkilenenDaireSayisi, 48);
  // Seed ayrıca "Asansör yenileme n/6" planı taşır (KARARLAR 2026-12-04): 5 taksit varsayılan pencerede (Ocak-Mayıs 2027), hepsi Tahmin.
  const asansorSatir = m0.satirlar.filter((s) => s.ad?.startsWith("Asansör yenileme"));
  assert.equal(asansorSatir.length, 5 * 48);
  const aidatSatir = m0.satirlar.filter((s) => !s.ad?.startsWith("Asansör yenileme"));
  assert.equal(aidatSatir.length, 48);
  assert.ok(aidatSatir.every((s) => s.kaynak === "TAHMIN" && s.etiket === "Tahmin" && s.vade === "2026-12-05" && s.tazminatKurus === 0));
  assert.ok(asansorSatir.every((s) => s.kaynak === "TAHMIN" && s.etiket === "Tahmin" && s.tazminatKurus === 0));
  assert.equal(m0.genelToplamKurus, m0.tahminToplamKurus);
  assert.deepEqual(m0.aylar, ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"]);
  console.log(`   tahmin toplamı ${m0.tahminToplamKurus} kuruş, ${m0.satirlar.length} satır`);
  const sy0 = await F.yaklasanOdemeler("A-1");
  assert.equal(sy0.bos, true, "tahmin sakine gösterilmez"); assert.equal(sy0.satirlar.length, 0);

  adim("6 taksitli asansör (500,00 x 6) A-1 için tahakkuk (yalnız geçici DB)");
  const a1 = await db.daire.findFirstOrThrow({ where: { siteId: site.id, no: "1", blok: { ad: "A Blok" } } });
  const dem = await db.kalem.findFirstOrThrow({ where: { siteId: site.id, kod: "DEMIRBAS" } });
  const vadeler = ["2026-12-05", "2027-01-05", "2027-02-05", "2027-03-05", "2027-04-05", "2027-05-05"];
  for (const [i, v] of vadeler.entries()) {
    await db.tahakkuk.create({ data: { siteId: site.id, daireId: a1.id, kalemId: dem.id, donem: v.slice(0, 7), tutarKurus: 50000, vade: new Date(`${v}T00:00:00.000Z`), aciklama: `Asansör yenileme ${i + 1}/6` } });
  }
  const sy = await F.yaklasanOdemeler("A-1");
  assert.equal(sy.toplamSatir, 6); assert.equal(sy.satirlar.length, 5, "en çok 5 satır");
  assert.equal(sy.yaklasanToplamKurus, 300000, "daire toplamı 3.000,00");
  assert.equal(sy.satirlar[0]!.vade, "2026-12-05"); assert.equal(sy.satirlar[0]!.taksit, "1/6"); assert.equal(sy.satirlar[0]!.etiket, "Vadesi gelmedi");
  console.log("   yaklasanOdemeler(A-1): 5/6 satır, 3.000,00 OK");
  const sA2 = await F.yaklasanOdemeler("A-2");
  assert.equal(sA2.bos, true, "başka daire sızmaz");
  assert.equal((await F.yaklasanOdemeler("xx")).bos, true);

  adim("Matris: toplamlar, ödeme planı, Excel verisi");
  const m = await F.ileriTarihliMatris({ tahminDahil: false });
  assert.equal(m.genelToplamKurus, 300000); assert.equal(m.etkilenenDaireSayisi, 1);
  assert.equal(m.aylar.length, 6);
  assert.equal(m.matris.reduce((t, s) => t + s.toplamKurus, 0), m.genelToplamKurus);
  assert.equal(Object.values(m.sutunToplamlari).reduce((t, h) => t + h.toplamKurus, 0), m.genelToplamKurus);
  const tum = await F.ileriTarihliMatris();
  assert.equal(tum.genelToplamKurus, tum.kesinToplamKurus + tum.tahminToplamKurus);
  assert.equal(tum.matris.reduce((t, s) => t + s.toplamKurus, 0), tum.genelToplamKurus);
  const p = await F.odemePlaniDaire("A-1", { tahminDahil: false });
  assert.equal(p.satirlar.length, 6); assert.equal(p.toplamKurus, 300000); assert.ok(p.not.includes("bilgi amaçlı") || p.not.includes("Bilgi amaçlıdır"));
  const px = await F.odemePlaniExcelVerisi("A-1", { tahminDahil: false });
  assert.equal(px.satirlar.length, 6); assert.ok(px.notlar!.some((n) => n.includes("Bilgi amaçlıdır")));
  assert.equal(px.satirlar.reduce((t, r) => t + (r[6] as number), 0), 300000);
  const lx = await F.ileriTarihliExcelVerisi();
  assert.equal(lx.satirlar.length, tum.satirlar.length);
  assert.equal((await F.ileriTarihliMatris({ blok: "B", tahminDahil: false })).bos, true, "blok filtresi");
  assert.equal((await F.ileriTarihliMatris({ kalem: "DEMIRBAS", tahminDahil: false })).genelToplamKurus, 300000);
  console.log("   matris/plan/excel OK");

  adim("Borç kartına dahil değil: sakinOzeti borcKurus servis çağrısından etkilenmez");
  const oz = await sakinOzeti("A-2");
  assert.ok(oz);
  assert.equal(oz!.borcKurus, (await daireleriGetir()).find((d) => d.id === "A-2")!.borcKurus);

  adim("Aktif aylık plan: Ocak-Mayıs 2027 tahmin (Aralık taslağı zaten var)");
  await planKaydet({ ad: "Aylık aidat planı", tur: "AIDAT", yontem: "SABIT", tutarKurus: 100000, gun: 1, vadeGunu: 5, hedef: "TUMU", sorumlu: "MALIK", aktif: true });
  const mp = await F.ileriTarihliMatris({ tahminDahil: true });
  const tahminAylar = [...new Set(mp.satirlar.filter((s) => s.kaynak === "TAHMIN").map((s) => s.vade.slice(0, 7)))].sort();
  assert.deepEqual(tahminAylar, ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"]);
  assert.equal(mp.sutunToplamlari["2027-01"]!.tahminKurus, 48 * 100000 + 6_000_000, "aylık plan + asansör taksidi");
  console.log("   plan tahmini OK");

  await db.$disconnect();
}

main().then(() => { rmSync(gecici, { recursive: true, force: true }); console.log("\nF-1 DUMAN TAMAM"); }, (e) => { rmSync(gecici, { recursive: true, force: true }); console.error(e); process.exit(1); });
