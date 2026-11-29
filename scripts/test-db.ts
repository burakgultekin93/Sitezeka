// Test izolasyonu: verilen SQLite dosyasında sıfırdan migrate deploy + seed (dev.db'ye DOKUNMAZ).
// Kullanım: pnpm exec tsx scripts/test-db.ts [dosya]   (varsayılan: e2e.db; göreli yol prisma/ klasörüne göredir)
//   ör. tsx scripts/test-db.ts e2e.db      -> prisma/e2e.db
//       tsx scripts/test-db.ts /abs/yol/v2.db
// Çıktı: son satır "DATABASE_URL=file:<mutlak yol>" (başka scriptlerin kullanması için).
import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const arg = process.argv[2] ?? "e2e.db";
const dosya = isAbsolute(arg) ? arg : resolve(KOK, "prisma", arg);
if (resolve(dosya) === resolve(KOK, "prisma", "dev.db")) {
  console.error("✖ test-db.ts dev.db üzerinde çalışmaz (demo verisi için pnpm demo:sifirla).");
  process.exit(1);
}
for (const ek of ["", "-journal", "-wal", "-shm"]) if (existsSync(dosya + ek)) rmSync(dosya + ek);

const env = { ...process.env, DATABASE_URL: `file:${dosya}` };
function calistir(komut: string, args: string[]) {
  const r = spawnSync(komut, args, { cwd: KOK, stdio: "inherit", env });
  if (r.status !== 0) {
    console.error(`✖ Başarısız: ${komut} ${args.join(" ")}`);
    process.exit(1);
  }
}
console.log(`▶ Test veritabanı: ${dosya}`);
calistir("pnpm", ["exec", "prisma", "migrate", "deploy"]);
calistir("pnpm", ["exec", "tsx", "prisma/seed.ts"]);
console.log(`✔ Hazır. DATABASE_URL=file:${dosya}`);
