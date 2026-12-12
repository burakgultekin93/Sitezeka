// Ticari sürüm B3: arayüz için abonelik özeti (F2 üst bant, kilit ekranı, ödeme ekranı bunu okur). Yalnız OKUR (+ süre dolmuşsa SURESI_DOLDU geçişi).
// Yalnız aktif sitenin aboneliği; başka site döndürmez. Tutar/fiyat yok (B4).
import { siteAboneligi, type SiteAbonelikOzeti } from "@/lib/abonelik-kilit";
import { ODEME_YOLU } from "@/lib/abonelik";
import { aktifSiteId } from "@/lib/oturum";

export interface AbonelikOzeti extends SiteAbonelikOzeti { siteId: string; odemeYolu: string; saltOkunur: boolean }

/** Aktif sitenin abonelik özeti; aboneliği olmayan (eski) sitede null. */
export async function aktifAbonelikOzeti(): Promise<AbonelikOzeti | null> {
  const siteId = await aktifSiteId();
  const o = await siteAboneligi(siteId);
  return o ? { ...o, siteId, odemeYolu: ODEME_YOLU, saltOkunur: !o.yazmaIzni } : null;
}
