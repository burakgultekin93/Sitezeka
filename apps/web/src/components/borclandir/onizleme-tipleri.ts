import type { Onizleme, OnizlemeSatiri } from "@/lib/veri/borclandirma";

/** BR-2: backend'in eklediği alanlar. Backend bitene kadar isteğe bağlı; bitince kaldırılır. */
export type YuvarlamaAdim = "YOK" | "KURUS_YOK" | "BES" | "ON";
export type YuvarlamaYontem = "YAKIN" | "YUKARI";
export interface YuvarlamaSecim { adim: YuvarlamaAdim; yontem: YuvarlamaYontem }

export type SatirGenis = OnizlemeSatiri & { m2?: number; arsaPayi?: number | string; hamKurus?: number; kurus?: number };
export type OnizlemeGenis = Omit<Onizleme, "satirlar"> & {
  satirlar: SatirGenis[];
  toplamHam?: number; toplam?: number; fark?: number; m2Toplam?: number;
};

export const YUVARLAMA_ADI: Record<YuvarlamaAdim, string> = { YOK: "Yok", KURUS_YOK: "Tam TL", BES: "5 TL", ON: "10 TL" };

/** "+12,40 ₺" / "-3,10 ₺" / "0,00 ₺" (yalnız biçim). */
export function farkBicim(kurus: number, para: (k: number) => string): string {
  return kurus > 0 ? `+${para(kurus)}` : para(kurus);
}
