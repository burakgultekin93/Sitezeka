// Demo verisini baştan kurar: `pnpm demo:sifirla` ile aynı temizle + yeniden yaz akışı (prisma/seed.ts, siteId bazlı).
// Muhasebe fişleri, makbuzlar, banka onayları, faturalar dahil her şey seed'e döner. Yalnızca sunucuda ve DEMO_MODE açıkken çağırın.
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { dbYolu } from "@/lib/db";
import { veriSurumunuArtir } from "./surum-onbellek";

const calistir = promisify(execFile);

export async function demoVerisiniSifirla(): Promise<void> {
  // PIL-A: derinlemesine koruma. Gerçek (DEMO_MODE=false) kurulumda seed çalıştırmak tüm veriyi siler: KESİN kapalı.
  if (process.env.DEMO_MODE === "false") throw new Error("Demo sıfırlama DEMO_MODE=false iken kapalıdır.");
  const kok = path.resolve(process.cwd(), "../..");
  try {
    await calistir("pnpm", ["exec", "tsx", "prisma/seed.ts"], {
      cwd: kok,
      timeout: 180_000,
      maxBuffer: 4_000_000,
      env: { ...process.env, DATABASE_URL: `file:${dbYolu}` },
    });
  } catch (e) {
    console.error("[demo-sifirla]", e);
    throw new Error("Demo verisi yeniden kurulamadı.");
  } finally {
    veriSurumunuArtir(); // seed ayrı süreçte yazar: sunucu önbelleği geçersizleşsin
  }
}
