import path from "node:path";
import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { __prisma?: PrismaClient };

// Demo veritabanı: <repo>/prisma/dev.db (uygulama apps/web içinden çalışır). Yalnızca sunucuda içe aktarın.
// Test izolasyonu: DATABASE_URL=file:... verilmişse (örn. pnpm test:e2e:izole -> prisma/e2e.db) o dosya kullanılır; göreli yol prisma/ klasörüne göredir.
const env = process.env.DATABASE_URL;
export const dbYolu = env?.startsWith("file:") ? path.resolve(process.cwd(), "../../prisma", env.slice(5)) : path.resolve(process.cwd(), "../../prisma/dev.db");

/**
 * V2-09: DenetimIzi'ne yazılırken oturumdaki kullanıcı (kullaniciId + kullanici adı) otomatik eklenir.
 * Oturum yoksa (demo/script) kayıt olduğu gibi yazılır. Interactive transaction içinde de geçerlidir.
 */
async function kullaniciEkle(veri: unknown): Promise<void> {
  const v = veri as Record<string, unknown> | undefined;
  if (!v || !("siteId" in v) || v.kullaniciId) return;
  const { denetimKullanicisi } = await import("./oturum");
  const k = await denetimKullanicisi().catch(() => null);
  if (k) { v.kullaniciId = k.id; v.kullanici = k.ad; }
}

function uret(): PrismaClient {
  const temel = new PrismaClient({ datasourceUrl: `file:${dbYolu}` });
  return temel.$extends({
    query: {
      denetimIzi: {
        async create({ args, query }) { await kullaniciEkle(args.data); return query(args); },
        async createMany({ args, query }) {
          for (const s of Array.isArray(args.data) ? args.data : [args.data]) await kullaniciEkle(s);
          return query(args);
        },
      },
    },
  }) as unknown as PrismaClient;
}

export const db: PrismaClient = g.__prisma ?? uret();
if (process.env.NODE_ENV !== "production") g.__prisma = db;
