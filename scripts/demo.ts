// pnpm demo — hazırla + next build + next start (port 3000)
import { spawnSync } from "node:child_process";
import { adim, calistir, dur, KOK, tamam } from "./demo-ortak";

const dev = spawnSync("pgrep", ["-fl", "next dev"], { encoding: "utf8" });
if (dev.stdout.trim()) {
  console.warn(`\n! Çalışan 'next dev' bulundu:\n${dev.stdout}\n  Aynı anda build .next klasörünü bozar (bilinen sorun). Önce dev sunucusunu kapatın, sonra tekrar deneyin.`);
  if (process.env.DEMO_ZORLA !== "1") dur("Devam edilmedi (zorlamak için DEMO_ZORLA=1).");
}
calistir("pnpm", ["demo:hazirla"]);
adim("next build");
calistir("pnpm", ["--filter", "@sitezeka/web", "build"], { DEMO_MODE: "true" });
adim("next start -p 3000  (durdurmak: Ctrl+C)");
tamam("Adres: http://localhost:3000");
const r = spawnSync("pnpm", ["--filter", "@sitezeka/web", "exec", "next", "start", "-p", "3000"], { cwd: KOK, stdio: "inherit", env: { ...process.env, DEMO_MODE: "true" } });
process.exit(r.status ?? 0);
