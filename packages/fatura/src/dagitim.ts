import { Decimal, giderDagit, type DagitimAnahtari } from "@sitezeka/hesap";

export interface OnizlemeDaire { id: string; kod?: string; arsaPayi: Decimal.Value }

export interface OnizlemeSatiri { id: string; kod?: string; payKurus: number; muaf: boolean }

export interface DagitimOnizleme {
  anahtar: DagitimAnahtari;
  toplamKurus: number;
  satirlar: OnizlemeSatiri[];
  ozet: { dahilSayisi: number; muafSayisi: number; minKurus: number; maxKurus: number; ortalamaKurus: number };
  /** Daima true; tutmazsa fonksiyon fırlatır (güvence). */
  toplamTutuyor: true;
}

/**
 * Fatura tutarının daire başı dağıtım önizlemesi. Hesap giderDagit'te (en büyük kesir, artık kuruş kuralı).
 * Hiçbir kayıt değiştirmez; onay öncesi bakiye etkilenmez.
 */
export function dagitimOnizle(
  fatura: { tutarKurus: number },
  daireler: OnizlemeDaire[],
  anahtar: DagitimAnahtari,
  muaflar: string[] = [],
): DagitimOnizleme {
  const muafKume = new Set(muaflar);
  const paylar = giderDagit(
    fatura.tutarKurus,
    daireler.map((d) => ({ id: d.id, arsaPayi: d.arsaPayi, muaf: muafKume.has(d.id) })),
    anahtar,
  );
  const satirlar: OnizlemeSatiri[] = paylar.map((p, i) => ({
    id: p.id, kod: daireler[i]?.kod, payKurus: p.payKurus, muaf: muafKume.has(p.id),
  }));
  const toplam = satirlar.reduce((s, r) => s + r.payKurus, 0);
  if (toplam !== fatura.tutarKurus) throw new Error(`Dağıtım toplamı (${toplam}) fatura tutarına (${fatura.tutarKurus}) eşit değil`);
  const dahil = satirlar.filter((r) => !r.muaf);
  const degerler = dahil.map((r) => r.payKurus);
  const ortalama = dahil.length === 0 ? 0 : new Decimal(toplam).div(dahil.length).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
  return {
    anahtar, toplamKurus: toplam, satirlar,
    ozet: {
      dahilSayisi: dahil.length, muafSayisi: satirlar.length - dahil.length,
      minKurus: degerler.length ? Math.min(...degerler) : 0, maxKurus: degerler.length ? Math.max(...degerler) : 0, ortalamaKurus: ortalama,
    },
    toplamTutuyor: true,
  };
}
