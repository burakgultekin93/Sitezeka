// B7: siteye özel abonelik indirimi (saf fonksiyon). Sıra: liste fiyatı (kademe + TABAN uygulanmış) -> indirim. Taban kuralı indirimden ÖNCE uygulanır;
// indirim tabanın altına inebilir ama sonuç negatif olamaz. Para kuruş Int; Decimal, ROUND_HALF_UP kuruşa.
// YUZDE: baz puan (1250 = %12,50). SABIT: ödenen dönem tutarından (aylık ödemede aylık, yıllıkta yıllık) düşen kuruş.
import { Decimal } from "./para";

export type SiteIndirimGirdisi =
  | { tur: "YUZDE"; yuzdeBp: number }
  | { tur: "SABIT"; sabitKurus: number };

export interface IndirimSonuc { listeKurus: number; indirimKurus: number; netKurus: number }

export function indirimUygula(listeKurus: number, indirim: SiteIndirimGirdisi | null | undefined): IndirimSonuc {
  const liste = Math.max(0, Math.trunc(listeKurus));
  if (!indirim) return { listeKurus: liste, indirimKurus: 0, netKurus: liste };
  let ham: Decimal;
  if (indirim.tur === "YUZDE") {
    const bp = Math.min(10000, Math.max(0, indirim.yuzdeBp));
    ham = new Decimal(liste).times(bp).div(10000).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  } else {
    ham = new Decimal(Math.max(0, Math.trunc(indirim.sabitKurus)));
  }
  const indirimKurus = Math.min(liste, ham.toNumber());
  return { listeKurus: liste, indirimKurus, netKurus: liste - indirimKurus };
}
