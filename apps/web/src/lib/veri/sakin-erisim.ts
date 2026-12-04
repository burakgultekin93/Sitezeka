// P1-1-B: sakin portalı ortak erişim sarmalayıcısı. Başka daire / olmayan daire / yetkisiz = AYNI 404 (varlık sızdırma yok; spec §7).
import { OturumHatasi, YetkiHatasi, sakinErisimi } from "@/lib/oturum";
import { FinansHatasi } from "./finans-ortak";

export class BulunamadiHatasi extends Error { constructor(m = "Bulunamadı.") { super(m); } }
export type SakinSonuc<T> = ({ ok: true } & T) | { ok: false; hata: string; durum: 400 | 404 | 500 };
export const kodGecerli = (k: string) => /^[A-Za-z]-\d{1,3}$/.test(String(k ?? ""));

/** Önce kod biçimi, sonra sakinErisimi (sakin yalnız kendi dairesi; yönetici/denetçi/demo her daire, YALNIZ OKUMA). Yetki hatası da 404 döner. */
export async function sakinSarmala<T extends object>(ad: string, daireKod: string, f: (daire: string) => Promise<T>): Promise<SakinSonuc<T>> {
  const yok: SakinSonuc<T> = { ok: false, hata: "Bulunamadı.", durum: 404 };
  if (!kodGecerli(daireKod)) return yok;
  const kod = daireKod.toUpperCase();
  try {
    await sakinErisimi(daireKod);
    return { ok: true, ...(await f(kod)) };
  } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof OturumHatasi || e instanceof BulunamadiHatasi) return yok;
    if (e instanceof FinansHatasi) return { ok: false, hata: e.message, durum: 400 };
    console.error(`[${ad}]`, e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı.", durum: 500 };
  }
}
