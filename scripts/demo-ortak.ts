// Demo scriptleri için ortak yardımcılar (macOS/zsh). Yeni paket yok: yalnızca node yerleşikleri.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, appendFileSync } from "node:fs";
import { resolve } from "node:path";

export const KOK = resolve(__dirname, "..");
export const adim = (m: string) => console.log(`\n▶ ${m}`);
export const tamam = (m: string) => console.log(`✔ ${m}`);
export function dur(m: string): never {
  console.error(`\n✖ ${m}`);
  process.exit(1);
}

/** Komutu kökte çalıştırır; hata olursa durur. */
export function calistir(komut: string, args: string[], env: NodeJS.ProcessEnv = {}) {
  const r = spawnSync(komut, args, { cwd: KOK, stdio: "inherit", env: { ...process.env, ...env } });
  if (r.status !== 0) dur(`Komut başarısız: ${komut} ${args.join(" ")}`);
}

/** .env yoksa .env.example'dan kopyalar; DEMO_MODE=true ve DATABASE_URL garanti edilir (değerler yazdırılmaz). */
export function envHazirla() {
  const env = resolve(KOK, ".env");
  if (!existsSync(env)) {
    const ornek = resolve(KOK, ".env.example");
    if (!existsSync(ornek)) dur(".env ve .env.example yok.");
    copyFileSync(ornek, env);
    tamam(".env, .env.example'dan oluşturuldu");
  }
  let icerik = readFileSync(env, "utf8");
  const ekle: string[] = [];
  if (!/^DEMO_MODE=/m.test(icerik)) ekle.push("DEMO_MODE=true");
  else if (!/^DEMO_MODE=("?)true\1\s*$/m.test(icerik)) console.warn("! .env içinde DEMO_MODE true değil — demo için true olmalı (dokunulmadı).");
  if (!/^DATABASE_URL=/m.test(icerik)) ekle.push('DATABASE_URL="file:./dev.db"');
  if (ekle.length) {
    appendFileSync(env, (icerik.endsWith("\n") ? "" : "\n") + ekle.join("\n") + "\n");
    tamam(`.env'e eklendi: ${ekle.map((e) => e.split("=")[0]).join(", ")}`);
  }
}

export function kontrolCalistir() {
  adim("Kontrol (prisma/kontrol.ts)");
  calistir("pnpm", ["exec", "tsx", "prisma/kontrol.ts"]);
}

export function seedCalistir() {
  adim("Seed (demo verisi yeniden yazılır)");
  calistir("pnpm", ["exec", "tsx", "prisma/seed.ts"]);
}
