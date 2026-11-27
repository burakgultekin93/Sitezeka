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

/** En büyük kesir yöntemi; beraberlikte büyük arsa payı, sonra dizi sırası. Toplam = tutar. */
export function giderDagit(tutarKurus: number, bolumler: DagitimBolum[], anahtar: DagitimAnahtari): DagitimPay[] {
  tamsayiKurus(tutarKurus, "tutarKurus");
  const dahil = bolumler.map((b, i) => ({ b, i })).filter((x) => !x.b.muaf);
  if (dahil.length === 0) {
    if (tutarKurus === 0) return bolumler.map((b) => ({ id: b.id, payKurus: 0 }));
    throw new HesapHatasi("Dağıtıma dahil bölüm yok");
  }
  const agirlik = (b: DagitimBolum): Decimal => {
    if (anahtar === "ESIT") return new Decimal(1);
    const a = new Decimal(b.arsaPayi);
    if (a.isNegative()) throw new HesapHatasi(`${b.id}: arsa payı negatif`);
    return a;
  };
  const toplam = dahil.reduce((s, x) => s.plus(agirlik(x.b)), new Decimal(0));
  if (toplam.isZero()) throw new HesapHatasi("Toplam arsa payı sıfır");

  const satir = dahil.map((x) => {
    const tam = new Decimal(tutarKurus).times(agirlik(x.b)).div(toplam);
    const taban = tam.floor();
    return { ...x, taban: taban.toNumber(), kesir: tam.minus(taban), pay: new Decimal(x.b.arsaPayi) };
  });
  let artik = tutarKurus - satir.reduce((s, r) => s + r.taban, 0);
  const sirali = [...satir].sort(
    (p, q) => q.kesir.comparedTo(p.kesir) || q.pay.comparedTo(p.pay) || p.i - q.i,
  );
  for (const r of sirali) {
    if (artik <= 0) break;
    r.taban += 1;
    artik -= 1;
  }
  const harita = new Map(satir.map((r) => [r.i, r.taban]));
  return bolumler.map((b, i) => ({ id: b.id, payKurus: harita.get(i) ?? 0 }));
}
