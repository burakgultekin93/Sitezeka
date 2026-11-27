// pnpm demo:hazirla — .env, bağımlılık, migrasyon, seed (yalnızca demo sitesi yoksa), kontrol. Tekrar çalıştırmak güvenlidir.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import { KOK, adim, calistir, envHazirla, kontrolCalistir, seedCalistir, tamam } from "./demo-ortak";

async function demoSiteVarMi(): Promise<boolean> {
  const p = new PrismaClient();
  try {
    return (await p.site.count({ where: { ad: "Kalevar Demo Sitesi" } })) > 0;
  } catch {
    return false;
  } finally {
    await p.$disconnect();
  }
}

async function main() {
  adim(".env");
  envHazirla();
  if (!existsSync(resolve(KOK, "node_modules/.pnpm")) || !existsSync(resolve(KOK, "apps/web/node_modules"))) {
    adim("pnpm install");
    calistir("pnpm", ["install"]);
  } else tamam("Bağımlılıklar kurulu");
  adim("Prisma: generate + migrate deploy (dev.db yoksa oluşturur)");
  calistir("pnpm", ["exec", "prisma", "generate"]);
  calistir("pnpm", ["exec", "prisma", "migrate", "deploy"]);
  if (await demoSiteVarMi()) tamam("Demo verisi mevcut (seed atlandı; sıfırlamak için: pnpm demo:sifirla)");
  else seedCalistir();
  kontrolCalistir();
  tamam("Demo hazır.");
}
main();
