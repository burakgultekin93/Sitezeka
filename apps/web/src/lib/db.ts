import path from "node:path";
import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { __prisma?: PrismaClient };

// Demo veritabanı: <repo>/prisma/dev.db (uygulama apps/web içinden çalışır). Yalnızca sunucuda içe aktarın.
// Test izolasyonu: DATABASE_URL=file:... verilmişse (örn. pnpm test:e2e:izole -> prisma/e2e.db) o dosya kullanılır; göreli yol prisma/ klasörüne göredir.
const env = process.env.DATABASE_URL;
const dbYolu = env?.startsWith("file:") ? path.resolve(process.cwd(), "../../prisma", env.slice(5)) : path.resolve(process.cwd(), "../../prisma/dev.db");

export const db: PrismaClient = g.__prisma ?? new PrismaClient({ datasourceUrl: `file:${dbYolu}` });
if (process.env.NODE_ENV !== "production") g.__prisma = db;
