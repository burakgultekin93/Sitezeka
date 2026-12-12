// ONAY-63: kesinleşmemiş (AKTIF/ITIRAZLI) cezai şart tahakkukları otomatik mahsuba girmez; avans aynen kalır.
import type { db } from "../db";

type Istemci = Pick<typeof db, "cezaKarari">;

export async function cezaMahsupDisiSeti(c: Istemci, siteId: string, daireId?: string): Promise<Set<string>> {
  const l = await c.cezaKarari.findMany({
    where: { siteId, ...(daireId ? { daireId } : {}), durum: { in: ["AKTIF", "ITIRAZLI"] }, tahakkukId: { not: null } },
    select: { tahakkukId: true },
  });
  return new Set(l.map((x) => x.tahakkukId!));
}
