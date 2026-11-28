import path from "node:path";
import { PrismaClient } from "@prisma/client";

/** Yalnız e2e: adı "E2E-" ile başlayan test sitelerini (ve bağlı kayıtlarını) siler. Kalevar'a dokunmaz. */
export async function e2eSiteleriniSil(): Promise<number> {
  const db = new PrismaClient({ datasourceUrl: `file:${path.resolve(process.cwd(), "../../prisma/dev.db")}` });
  try {
    const siteler = await db.site.findMany({ where: { ad: { startsWith: "E2E-" } }, select: { id: true } });
    for (const { id: siteId } of siteler) {
      const w = { siteId };
      await db.$transaction([
        db.denetimIzi.deleteMany({ where: w }), db.cariHesap.deleteMany({ where: w }), db.kasaHesap.deleteMany({ where: w }),
        db.daireKisi.deleteMany({ where: w }), db.daire.deleteMany({ where: w }), db.aidatGrubu.deleteMany({ where: w }),
        db.blok.deleteMany({ where: w }), db.kalem.deleteMany({ where: w }), db.siteAyar.deleteMany({ where: w }),
        db.site.delete({ where: { id: siteId } }),
      ]);
    }
    return siteler.length;
  } finally {
    await db.$disconnect();
  }
}
