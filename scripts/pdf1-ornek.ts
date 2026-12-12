// PDF-1 örnek PDF'leri üretir: demo-ekran/pdf1/ornek-kiraci.pdf ve ornek-malik-borclu.pdf. Geçici DB; yalnız demo verisi (DEMO_MODE).
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/pdf1-ornek.ts
import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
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
async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-pdf1-ornek-")), "ornek.db");
  const env = { ...process.env, DATABASE_URL: `file:${dbDosya}` } as Record<string, string | undefined>;
  delete env.NODE_OPTIONS; delete env.TSX_TSCONFIG_PATH;
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const V = await import("../apps/web/src/lib/veri/hesap-durumu");
  const { daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const { hesapDurumuPdf } = await import("../apps/web/src/lib/hesap-durumu-pdf");
  const daireler = await daireleriGetir();
  // Kiracı örneği: vadesi geçmiş açık kalemi olmayan (tek sayfa beklenir) kiracılı daire.
  const kiracilar = daireler.filter((d) => d.kiraci !== null);
  let kiraci = kiracilar[0]!;
  for (const d of kiracilar) { if ((await V.hesapDurumuVeri(d.id, "KIRACI", { kisiGorur: true })).acikKalemler.length === 0) { kiraci = d; break; } }
  const borclu = daireler.find((d) => d.bakiye.vadesiGelmisKurus > 0)!;
  const cikti = join(KOK, "demo-ekran/pdf1");
  mkdirSync(cikti, { recursive: true });
  writeFileSync(join(cikti, "ornek-kiraci.pdf"), await hesapDurumuPdf(await V.hesapDurumuVeri(kiraci.id, "KIRACI", { kisiGorur: true })));
  writeFileSync(join(cikti, "ornek-malik-borclu.pdf"), await hesapDurumuPdf(await V.hesapDurumuVeri(borclu.id, "MALIK", { kisiGorur: true })));
  console.log("yazıldı:", cikti, "kiracı:", kiraci.id, "borçlu:", borclu.id);
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
