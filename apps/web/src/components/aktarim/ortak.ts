import type { HedefTur } from "@/lib/veri/aktarim";

export interface AlanBilgi { alan: string; ad: string; zorunlu: boolean }
export type AlanListesi = Record<HedefTur, AlanBilgi[]>;

export const TUR_BASLIK: Record<HedefTur, string> = {
  DAIRE_MALIK: "Daireler ve malikler",
  DEVIR: "Devir bakiyeleri",
  BANKA: "Banka hareketleri",
};
export const TUR_ACIKLAMA: Record<HedefTur, string> = {
  DAIRE_MALIK: "Daire listesi, arsa payı, m², malik ve kiracı adları.",
  DEVIR: "Eski yönetimden devreden daire borç ve alacakları (açılış kaydı).",
  BANKA: "Banka ekstresindeki gelen ve giden para hareketleri.",
};
export const SONUC_ETIKET: Record<HedefTur, string> = { DAIRE_MALIK: "daire", DEVIR: "devir kaydı", BANKA: "banka hareketi" };

/** "Satır 14: arsa payı sayı değil: '1/48'" -> { no: 14, metin: "arsa payı sayı değil: '1/48'" } */
export function satirAyir(mesaj: string): { no: number | null; metin: string } {
  const m = /^Satır (\d+):\s*(.*)$/.exec(mesaj);
  return m ? { no: Number(m[1]), metin: m[2]! } : { no: null, metin: mesaj };
}
