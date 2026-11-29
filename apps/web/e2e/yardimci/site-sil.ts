import path from "node:path";
import { PrismaClient } from "@prisma/client";

/**
 * Yalnız e2e: adı "E2E-" ile başlayan test sitelerini (ve bağlı kayıtlarını) siler. Kalevar'a dokunmaz.
 * Şemaya yeni siteId'li tablolar eklendikçe bozulmasın diye tablolar dinamik bulunur; yabancı anahtar sırası için çok turlu silinir.
 */
export async function e2eSiteleriniSil(): Promise<number> {
  const db = new PrismaClient({ datasourceUrl: `file:${process.env.DATABASE_URL?.startsWith("file:") ? path.resolve(process.cwd(), "../../prisma", process.env.DATABASE_URL.slice(5)) : path.resolve(process.cwd(), "../../prisma/dev.db")}` });
  try {
    const siteler = await db.site.findMany({ where: { ad: { startsWith: "E2E-" } }, select: { id: true } });
    if (siteler.length === 0) return 0;
    const tablolar = (await db.$queryRawUnsafe<{ name: string }[]>(
      "SELECT m.name AS name FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table' AND p.name = 'siteId' AND m.name <> 'Site'",
    )).map((t) => t.name);
    for (const { id: siteId } of siteler) {
      let kalan = [...tablolar];
      for (let tur = 0; tur < 12 && kalan.length > 0; tur++) {
        const basarisiz: string[] = [];
        for (const t of kalan) {
          try { await db.$executeRawUnsafe(`DELETE FROM "${t}" WHERE "siteId" = ?`, siteId); } catch { basarisiz.push(t); }
        }
        kalan = basarisiz;
      }
      await db.site.delete({ where: { id: siteId } });
    }
    return siteler.length;
  } finally {
    await db.$disconnect();
  }
}
