import { Decimal } from "./para";
import { HesapHatasi, tamsayiKurus } from "./hata";

export type YuvarlamaAdimi = "YOK" | "KURUS_YOK" | "BES" | "ON";
export type YuvarlamaYontemi = "YAKIN" | "YUKARI";
export interface Yuvarlama { adim: YuvarlamaAdimi; yontem: YuvarlamaYontemi }

const ADIM_KURUS: Record<YuvarlamaAdimi, number> = { YOK: 0, KURUS_YOK: 100, BES: 500, ON: 1000 };

/**
 * Bölüm tutarını TL adımına yuvarlar (kuruş girdi/çıktı). YOK = değişmez.
 * YAKIN = ROUND_HALF_UP (x,50 yukarı); YUKARI = tavan. Negatif tutar kabul edilmez. Ham > 0 iken sonuç 0 çıkarsa bir adım olur (bölüm düşmez).
 */
export function tutarYuvarla(kurus: number, adim: YuvarlamaAdimi, yontem: YuvarlamaYontemi = "YAKIN"): number {
  tamsayiKurus(kurus, "tutar");
  if (!(adim in ADIM_KURUS)) throw new HesapHatasi(`Geçersiz yuvarlama adımı: ${String(adim)}`);
  if (yontem !== "YAKIN" && yontem !== "YUKARI") throw new HesapHatasi(`Geçersiz yuvarlama yöntemi: ${String(yontem)}`);
  const a = ADIM_KURUS[adim];
  if (a === 0) return kurus;
  const oran = new Decimal(kurus).div(a);
  const n = yontem === "YUKARI" ? oran.ceil() : oran.toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const sonuc = n.times(a).toNumber();
  // Ham > 0 iken yuvarlama bölümü 0'a düşürmez: en az bir adım.
  return kurus > 0 && sonuc === 0 ? a : sonuc;
}

export function yuvarlamaEtiketi(y: Yuvarlama | undefined): string {
  if (!y || y.adim === "YOK") return "";
  const ad = y.adim === "KURUS_YOK" ? "tam TL" : y.adim === "BES" ? "5 TL" : "10 TL";
  return `Yuvarlama: ${ad}, ${y.yontem === "YUKARI" ? "yukarı" : "yakın"}`;
}
