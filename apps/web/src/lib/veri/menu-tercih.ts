import { aktifBaglam } from "@/lib/oturum";
import { db } from "@/lib/db";

export type MenuKonumu = "UST" | "SOL";

/**
 * UM-1 (ONAY-68/69): menü konumu. Kullanıcı seçimi (sunucuda, kullanıcı başına) varsa o; yoksa site varsayılanı:
 * demo sitede Sol, Pim 6 dahil diğer tüm sitelerde Üst. Oturumsuz demo ziyaretçi: Sol (tarayıcı önbelleği ayrıca uygulanır).
 */
export async function menuKonumuGetir(demoSite: boolean): Promise<MenuKonumu> {
  const varsayilan: MenuKonumu = demoSite ? "SOL" : "UST";
  try {
    const b = await aktifBaglam();
    if (!b.oturum || b.destekModu) return varsayilan;
    const k = await db.kullanici.findUnique({ where: { id: b.oturum.kullaniciId }, select: { menuKonumu: true } });
    return k?.menuKonumu === "UST" || k?.menuKonumu === "SOL" ? k.menuKonumu : varsayilan;
  } catch {
    return varsayilan;
  }
}
