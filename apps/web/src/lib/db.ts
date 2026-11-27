import path from "node:path";
import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { __prisma?: PrismaClient };

// Demo veritabanı: <repo>/prisma/dev.db (uygulama apps/web içinden çalışır). Yalnızca sunucuda içe aktarın.
const dbYolu = path.resolve(process.cwd(), "../../prisma/dev.db");

export const db: PrismaClient = g.__prisma ?? new PrismaClient({ datasourceUrl: `file:${dbYolu}` });
if (process.env.NODE_ENV !== "production") g.__prisma = db;
