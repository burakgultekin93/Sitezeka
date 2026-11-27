import Decimal from "decimal.js";
import "./para";
import { HesapHatasi, tamsayiKurus } from "./hata";
import { gunFarki, tamAySayisi, type Tarih } from "./tarih";

export type GecikmeYontemi = "GUN_BAZLI" | "TAM_AY";

export interface GecikmeGirdi {
  anaparaKurus: number;
  vade: Tarih;
  odeme: Tarih;
  yontem?: GecikmeYontemi; // varsayılan GUN_BAZLI
  oranAylik?: Decimal.Value; // varsayılan 0.05
  bolen?: number; // varsayılan 30
}

export interface GecikmeSonuc {
  gun: number;
  tamAy: number;
  tazminatKurus: number;
  aciklama: string;
}

export const VARSAYILAN_ORAN = "0.05";
export const VARSAYILAN_BOLEN = 30;

/** Tek dönem tazminatı (kuruş, ROUND_HALF_UP). gun/tamAy dönem uzunluğudur. */
export function donemTazminati(
  anaparaKurus: number,
  yontem: GecikmeYontemi,
  gun: number,
  tamAy: number,
  oranAylik: Decimal.Value = VARSAYILAN_ORAN,
  bolen: number = VARSAYILAN_BOLEN,
): number {
  if (anaparaKurus <= 0) return 0;
  const baz = new Decimal(anaparaKurus).times(oranAylik);
  const ham = yontem === "GUN_BAZLI" ? baz.times(Math.max(0, gun)).div(bolen) : baz.times(Math.max(0, tamAy));
  return ham.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export function gecikmeHesapla(g: GecikmeGirdi): GecikmeSonuc {
  tamsayiKurus(g.anaparaKurus, "anaparaKurus");
  const yontem = g.yontem ?? "GUN_BAZLI";
  const bolen = g.bolen ?? VARSAYILAN_BOLEN;
  if (!(bolen > 0)) throw new HesapHatasi("bolen pozitif olmalı");
  const gun = Math.max(0, gunFarki(g.vade, g.odeme));
  const tamAy = tamAySayisi(g.vade, g.odeme);
  const tazminatKurus = donemTazminati(g.anaparaKurus, yontem, gun, tamAy, g.oranAylik ?? VARSAYILAN_ORAN, bolen);
  const aciklama =
    yontem === "GUN_BAZLI"
      ? `Gün bazlı: anapara x oran / ${bolen} x ${gun} gün`
      : `Tam ay: anapara x oran x ${tamAy} tamamlanan ay`;
  return { gun, tamAy, tazminatKurus, aciklama };
}
