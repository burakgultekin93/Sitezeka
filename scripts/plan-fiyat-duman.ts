// Plan/PlanFiyat başlangıç verisi migration'ı duman testi (20261207140000_plan_fiyat_baslangic). Geçici DB; dev.db'ye DOKUNMAZ.
// A) Yalnız migrate deploy (seed YOK = pilot) -> fiyat dolu, 100 daire aylık = 1.665 TL. B) Demo seed'li DB'de çift kayıt yok.
// C) Migration tekrar çalışınca değişmez ve var olan (düzenlenmiş) fiyatı ezmez. D) Tablolar boşken /abonelik okuması çökmez, ilk fiyat satırı eklenir.
// Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/plan-fiyat-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temiz = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };

async function main() {
  const dir = mkdtempSync(join(tmpdir(), "sz-planfiyat-"));
  const a = join(dir, "a.db"), b = join(dir, "b.db");
  execSync("pnpm exec prisma migrate deploy", { cwd: KOK, env: temiz({ ...process.env, DATABASE_URL: `file:${a}` }), stdio: "ignore" });
  execSync(`pnpm exec tsx scripts/test-db.ts ${b}`, { cwd: KOK, env: temiz({ ...process.env, DATABASE_URL: `file:${b}` }), stdio: "ignore" });
  Object.assign(process.env, { DATABASE_URL: `file:${a}`, DEMO_MODE: "false", OTURUM_GIZLI: "plan-fiyat-duman-gizli-0123456789" });
  const { PrismaClient } = await import("@prisma/client");
  const { db } = await import("../apps/web/src/lib/db");
  const { fiyatHesapla } = await import("../packages/hesap/src/index");
  const F = await import("../apps/web/src/lib/veri/fiyat-oku");
  const AO = await import("../apps/web/src/lib/veri/abonelik-odeme");
  const Y = await import("../apps/web/src/lib/platform/ozel-yetki");
  const sql = readFileSync(join(KOK, "prisma/migrations/20261207140000_plan_fiyat_baslangic/migration.sql"), "utf8");

  adim("A. Pilot benzeri: yalnız migrate deploy");
  const f = await F.tanitimFiyatlari("PROFESYONEL");
  assert.ok(f, "fiyatOku dolu dönmeli");
  assert.equal(f.aylik.daireBasiKurus, 1800); assert.equal(f.aylik.tabanKurus, 60000);
  assert.equal(f.yillik.daireBasiKurus, 18000); assert.equal(f.yillik.tabanKurus, 600000);
  assert.equal(fiyatHesapla(100, f.aylik, "AYLIK").toplamKurus, 166500, "100 daire aylık = 1.665 TL");
  assert.equal(await db.plan.count(), 3); assert.equal(await db.planFiyat.count(), 4);

  adim("C. Migration yeniden çalışır: değişmez, düzenlenmiş fiyatı ezmez");
  await db.planFiyat.updateMany({ where: { planKodu: "PROFESYONEL", donem: "AYLIK" }, data: { daireBasiKurus: 2000 } });
  for (const s of sql.split(";\n").map((x) => x.replace(/^--.*$/gm, "").trim()).filter(Boolean)) await db.$executeRawUnsafe(s);
  assert.equal(await db.plan.count(), 3); assert.equal(await db.planFiyat.count(), 4);
  assert.equal((await db.planFiyat.findFirstOrThrow({ where: { planKodu: "PROFESYONEL", donem: "AYLIK" } })).daireBasiKurus, 2000);

  adim("D. Tablolar boş: okuma çökmez, ilk satır planla birlikte eklenir");
  await db.planFiyat.deleteMany(); await db.plan.deleteMany();
  assert.equal(await F.tanitimFiyatlari("PROFESYONEL"), null);
  assert.equal(await AO.planTutarlari("yok-site", "PROFESYONEL"), null, "fiyat yoksa null (arayüz destek metni gösterir)");
  const CLI = await import("./platform-yonetici");
  const py = await CLI.platformYoneticiOlustur(new PrismaClient({ datasourceUrl: `file:${a}` }), { eposta: "platform@ornek.test", ad: "Platform (sahte)", sifre: "Platform-Plan-Sifre-2026x" });
  const adminId = py.kullaniciId;
  const bugun = (await import("../apps/web/src/lib/bugun")).istanbulTarihi(); // HATA-TZ1: İstanbul günü
  const r = await Y.fiyatSatiriEkle(adminId, { planKodu: "PROFESYONEL", donem: "AYLIK", daireBasiKurus: "1800", tabanKurus: "60000", kademe: "[]", gecerlilikTarihi: bugun, neden: "ilk satır duman" });
  void r; assert.equal(await db.plan.count(), 1); assert.equal(await db.planFiyat.count(), 1);

  adim("B. Demo seed'li DB: migration + seed çift kayıt üretmez");
  const p = new PrismaClient({ datasourceUrl: `file:${b}` });
  assert.equal(await p.plan.count(), 3); assert.equal(await p.planFiyat.count(), 4);
  assert.equal(await p.plan.count({ where: { kod: "PROFESYONEL" } }), 1);
  await p.$disconnect();
  console.log("\nPlan/PlanFiyat duman testi: TÜM KONTROLLER GEÇTİ");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
