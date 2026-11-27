import { normalize } from "./normalize.js";
import type { EkstreSatiri } from "./tipler.js";

/** Demo cevap anahtarı: tarih|tutar|normalize açıklama */
export function demoAnahtar(s: Pick<EkstreSatiri, "tarih" | "tutarKurus" | "aciklama">): string {
  return `${s.tarih}|${s.tutarKurus}|${normalize(s.aciklama)}`;
}
