import Decimal from "decimal.js";
import "./para";
import { HesapHatasi, tamsayiKurus } from "./hata";
import type { DagitimPay } from "./dagitim";

/**
 * P6-B: m² başına birim fiyat (ör. 27,50 TL/m² => oran 2750 kuruş/m²).
 * agirlikliDagit "M2"den FARKLIDIR: orada tutar TOPLAMDIR ve paylaştırılır; burada oran BİRİM fiyattır,
 * toplam bölümlerin m²'sine göre kendiliğinden çıkar. Kuruş artığı dağıtımı yoktur.
 * Bölüm tutarı = oran × m², kuruşa ROUND_HALF_UP.
 */
export function m2BirimTutar(oranKurusPerM2: Decimal.Value, m2: Decimal.Value): number {
  const oran = new Decimal(oranKurusPerM2);
  const alan = new Decimal(m2);
  if (!oran.isFinite() || oran.isNegative() || oran.isZero()) throw new HesapHatasi("m² birim tutarı 0'dan büyük olmalı");
  if (!alan.isFinite() || alan.isNegative() || alan.isZero()) throw new HesapHatasi("m² 0'dan büyük olmalı");
  return oran.times(alan).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export interface M2Bolum {
  id: string;
  m2: Decimal.Value | null | undefined;
  muaf?: boolean;
}

/** m²'si girilmemiş (≤ 0, boş) muaf olmayan bölümlerin kimlikleri; borçlandırma bunlar varken ENGELLENİR. */
export function m2EksikBolumler(bolumler: M2Bolum[]): string[] {
  return bolumler
    .filter((b) => !b.muaf && (b.m2 === null || b.m2 === undefined || !new Decimal(b.m2).isFinite() || new Decimal(b.m2).lte(0)))
    .map((b) => b.id);
}

/** Her bölüme oran × m² (ROUND_HALF_UP). m²'si eksik bölüm varsa HesapHatasi (sessizce 0 yazılmaz). */
export function m2BirimDagit(oranKurusPerM2: Decimal.Value, bolumler: M2Bolum[]): DagitimPay[] {
  const eksik = m2EksikBolumler(bolumler);
  if (eksik.length) throw new HesapHatasi(`m² girilmemiş bölüm: ${eksik.join(", ")}`);
  return bolumler.map((b) => ({ id: b.id, payKurus: b.muaf ? 0 : m2BirimTutar(oranKurusPerM2, b.m2!) }));
}

/**
 * İşletme avansı = N × AYLIK aidat. Aylık aidat bölüm için önce kuruşa yuvarlanmış tutardır
 * (bölüme fiilen borçlandırılan aylık tutar); avans onun tam katıdır, ayrıca yuvarlama yok.
 */
export function avansTutari(aylikAidatKurus: number, aySayisi: number): number {
  tamsayiKurus(aylikAidatKurus, "aylikAidatKurus");
  if (!Number.isInteger(aySayisi) || aySayisi < 1 || aySayisi > 24) throw new HesapHatasi("Avans ay sayısı 1-24 arasında tam sayı olmalı");
  return new Decimal(aylikAidatKurus).times(aySayisi).toNumber();
}
