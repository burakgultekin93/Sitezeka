import Decimal from "decimal.js";
import "./para";
import { HesapHatasi, tamsayiKurus } from "./hata";

export type DagitimAnahtari = "ESIT" | "ARSA_PAYI";

export interface DagitimBolum {
  id: string; // dizi sırası = bölüm sırası (A-1 önce)
  arsaPayi: Decimal.Value;
  muaf?: boolean; // dağıtım dışı (K-08)
}

export interface DagitimPay {
  id: string;
  payKurus: number;
}

interface CekirdekBolum {
  i: number;
  id: string;
  muaf: boolean;
  agirlik: Decimal;
  oncelik: Decimal; // beraberlikte büyük olan önce (arsa payı)
}

/** Ortak çekirdek: en büyük kesir; beraberlikte büyük öncelik (arsa payı), sonra dizi sırası. Σ pay = tutar. */
function agirlikCekirdegi(tutarKurus: number, bolumler: CekirdekBolum[]): DagitimPay[] {
  tamsayiKurus(tutarKurus, "tutarKurus");
  const dahil = bolumler.filter((b) => !b.muaf);
  if (dahil.length === 0) {
    if (tutarKurus === 0) return bolumler.map((b) => ({ id: b.id, payKurus: 0 }));
    throw new HesapHatasi("Dağıtıma dahil bölüm yok");
  }
  const toplam = dahil.reduce((s, b) => s.plus(b.agirlik), new Decimal(0));
  if (toplam.isZero()) throw new HesapHatasi("Toplam ağırlık sıfır");

  const satir = dahil.map((b) => {
    const tam = new Decimal(tutarKurus).times(b.agirlik).div(toplam);
    const taban = tam.floor();
    return { b, taban: taban.toNumber(), kesir: tam.minus(taban) };
  });
  let artik = tutarKurus - satir.reduce((s, r) => s + r.taban, 0);
  const sirali = [...satir].sort(
    (p, q) => q.kesir.comparedTo(p.kesir) || q.b.oncelik.comparedTo(p.b.oncelik) || p.b.i - q.b.i,
  );
  for (const r of sirali) {
    if (artik <= 0) break;
    r.taban += 1;
    artik -= 1;
  }
  const harita = new Map(satir.map((r) => [r.b.i, r.taban]));
  return bolumler.map((b) => ({ id: b.id, payKurus: harita.get(b.i) ?? 0 }));
}

/** En büyük kesir yöntemi; beraberlikte büyük arsa payı, sonra dizi sırası. Toplam = tutar. */
export function giderDagit(tutarKurus: number, bolumler: DagitimBolum[], anahtar: DagitimAnahtari): DagitimPay[] {
  const cek: CekirdekBolum[] = bolumler.map((b, i) => {
    const pay = new Decimal(b.arsaPayi);
    let agirlik = new Decimal(1);
    if (!b.muaf && anahtar !== "ESIT") {
      if (pay.isNegative()) throw new HesapHatasi(`${b.id}: arsa payı negatif`);
      agirlik = pay;
    }
    return { i, id: b.id, muaf: !!b.muaf, agirlik, oncelik: pay };
  });
  if (!cek.some((b) => !b.muaf) && tutarKurus !== 0) tamsayiKurus(tutarKurus, "tutarKurus");
  return agirlikCekirdegi(tutarKurus, cek);
}

export type BorclandirmaYontemi = "SABIT" | "M2" | "ARSA_PAYI" | "KISI_BASI" | "ESIT";

export interface AgirlikliBolum {
  id: string; // dizi sırası = bölüm sırası
  arsaPayi?: Decimal.Value;
  m2?: Decimal.Value;
  kisiSayisi?: Decimal.Value;
  muaf?: boolean;
}

/**
 * Borçlandırma dağıtımı. ESIT/M2/ARSA_PAYI/KISI_BASI: tutarKurus TOPLAMDIR, giderDagit ile aynı
 * kuruş artığı kuralı (en büyük kesir; beraberlikte büyük arsa payı, sonra dizi sırası).
 * SABIT: tutarKurus BİRİM tutardır; muaf olmayan her bölüme aynı tutar (artık yok).
 * Gerekli alan eksik/negatif ise HesapHatasi.
 */
export function agirlikliDagit(
  tutarKurus: number,
  bolumler: AgirlikliBolum[],
  yontem: BorclandirmaYontemi,
): DagitimPay[] {
  tamsayiKurus(tutarKurus, "tutarKurus");
  if (yontem === "SABIT") {
    return bolumler.map((b) => ({ id: b.id, payKurus: b.muaf ? 0 : tutarKurus }));
  }
  const alan = { M2: "m2", ARSA_PAYI: "arsaPayi", KISI_BASI: "kisiSayisi" } as const;
  const cek: CekirdekBolum[] = bolumler.map((b, i) => {
    let agirlik = new Decimal(1);
    if (!b.muaf && yontem !== "ESIT") {
      const ad = alan[yontem];
      const v = b[ad];
      if (v === undefined || v === null) throw new HesapHatasi(`${b.id}: ${ad} eksik`);
      agirlik = new Decimal(v);
      if (agirlik.isNegative()) throw new HesapHatasi(`${b.id}: ${ad} negatif`);
    }
    return { i, id: b.id, muaf: !!b.muaf, agirlik, oncelik: new Decimal(b.arsaPayi ?? 0) };
  });
  return agirlikCekirdegi(tutarKurus, cek);
}
