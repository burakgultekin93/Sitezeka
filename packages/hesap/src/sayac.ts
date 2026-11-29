// Sayaç / yakıt hesabı (V2-08; ONAY-16). Saf fonksiyonlar: DB yok, float yok.
// Okuma değerleri Decimal (en çok 3 ondalık); veritabanında "x1000" tamsayı (milli) saklanır.
import Decimal from "decimal.js";
import "./para";
import { HesapHatasi, tamsayiKurus } from "./hata";
import { agirlikliDagit } from "./dagitim";

const ONDALIK = 3;

/** Okuma değerini (TL gibi değil, sayaç birimi) 3 ondalığa çevirir; negatif/geçersiz = hata. */
export function okumaDegeri(v: Decimal.Value, ad = "okuma"): Decimal {
  let d: Decimal;
  try {
    d = new Decimal(typeof v === "string" ? v.trim().replace(",", ".") : v);
  } catch {
    throw new HesapHatasi(`${ad}: geçersiz sayı`);
  }
  if (!d.isFinite()) throw new HesapHatasi(`${ad}: geçersiz sayı`);
  if (d.isNegative()) throw new HesapHatasi(`${ad}: negatif olamaz`);
  return d.toDecimalPlaces(ONDALIK, Decimal.ROUND_HALF_UP);
}
/** Decimal okuma -> x1000 tamsayı (DB). */
export const okumaMilli = (v: Decimal.Value): number => okumaDegeri(v).times(1000).toNumber();
/** x1000 tamsayı -> Decimal okuma. */
export const milliOkuma = (m: number): Decimal => new Decimal(m).div(1000);

export type SapmaSeviye = "HATA" | "UYARI" | "OK";
export type SapmaKod = "TERS_OKUMA" | "YUKSEK" | "DUSUK" | "OK";
export interface SapmaSonuc { seviye: SapmaSeviye; kod: SapmaKod; mesaj: string }

export interface TuketimSecenek {
  /** Önceki dönemlerin tüketimleri (en yeni sonda); son 3'ünün ortalaması karşılaştırılır. */
  gecmis?: Decimal.Value[];
  /** Yüksek sapma eşiği (kat); varsayılan 3. */
  esik?: Decimal.Value;
}

const fmt = (d: Decimal) => d.toFixed(ONDALIK).replace(/\.?0+$/, "").replace(".", ",");

/** Sapma kuralı: yeni < önceki HATA; tüketim ≥ eşik × ortalama UYARI (yüksek); ≤ %20 × ortalama UYARI (düşük). */
export function sapmaKontrol(onceki: Decimal.Value, yeni: Decimal.Value, secenek: TuketimSecenek = {}): SapmaSonuc {
  const o = okumaDegeri(onceki, "önceki okuma");
  const y = okumaDegeri(yeni, "yeni okuma");
  if (y.lt(o)) return { seviye: "HATA", kod: "TERS_OKUMA", mesaj: "Yeni okuma öncekinden küçük — sayaç sıfırlandı/değişti mi, değer yanlış mı yazıldı?" };
  const tuketim = y.minus(o);
  const esik = new Decimal(secenek.esik ?? 3);
  if (esik.lte(0)) throw new HesapHatasi("eşik 0'dan büyük olmalı");
  const gecmis = (secenek.gecmis ?? []).slice(-3).map((g, i) => okumaDegeri(g, `geçmiş ${i + 1}`));
  if (gecmis.length > 0) {
    const ort = gecmis.reduce((s, g) => s.plus(g), new Decimal(0)).div(gecmis.length);
    if (ort.gt(0)) {
      if (tuketim.gte(ort.times(esik))) {
        const kat = tuketim.div(ort).toDecimalPlaces(1, Decimal.ROUND_HALF_UP);
        return { seviye: "UYARI", kod: "YUKSEK", mesaj: `Önceki dönem ortalamasının ${kat.toFixed(1).replace(".", ",")} katı (${fmt(tuketim)} / ${fmt(ort)}) — kontrol edin.` };
      }
      if (tuketim.lte(ort.times("0.2"))) {
        return { seviye: "UYARI", kod: "DUSUK", mesaj: `Önceki dönem ortalamasının %20'si veya altında (${fmt(tuketim)} / ${fmt(ort)}) — sayaç durmuş olabilir.` };
      }
    }
  }
  return { seviye: "OK", kod: "OK", mesaj: "" };
}

export interface TuketimSonuc { tuketim: Decimal; sapma: SapmaSonuc }

/** tüketim = yeni − önceki (Decimal, 3 hane). yeni < önceki = HesapHatasi. Sapma uyarısı geçmiş verildiyse hesaplanır. */
export function tuketimHesapla(onceki: Decimal.Value, yeni: Decimal.Value, secenek: TuketimSecenek = {}): TuketimSonuc {
  const o = okumaDegeri(onceki, "önceki okuma");
  const y = okumaDegeri(yeni, "yeni okuma");
  if (y.lt(o)) throw new HesapHatasi("Yeni okuma öncekinden küçük olamaz (sayaç sıfırlandı/değişti mi?)");
  return { tuketim: y.minus(o), sapma: sapmaKontrol(o, y, secenek) };
}

// ----------------------------------------------------------------- dağıtım
export type OrtakAnahtar = "ESIT" | "ARSA_PAYI" | "M2";

export interface SayacDaire {
  id: string;
  /** Tüketim (sayaç birimi; Decimal.Value). 0 = yalnız ortak pay. */
  tuketim: Decimal.Value;
  arsaPayi?: Decimal.Value;
  m2?: Decimal.Value;
}
export interface SayacDagitGirdi {
  /** Fatura toplamı, kuruş. */
  toplamTutar: number;
  /** Ortak alan payı yüzde (0-100; ondalık olabilir, ör. "12.5"). */
  ortakAlanYuzde: Decimal.Value;
  tuketimler: SayacDaire[];
  /** Ortak payın daireler arası anahtarı; varsayılan ARSA_PAYI. */
  ortakAnahtar?: OrtakAnahtar;
}
export interface SayacPay {
  id: string;
  ortakKurus: number;
  tuketimKurus: number;
  toplamKurus: number;
  tuketim: string;
  gerekce: string;
}
export interface SayacDagitSonuc {
  satirlar: SayacPay[];
  toplamKurus: number;
  ortakToplamKurus: number;
  tuketimToplamKurus: number;
  /** Toplam tüketim 0 ise tüketim payı da ortak anahtarla dağıtıldı. */
  tuketimYok: boolean;
  uyarilar: string[];
}

const tl = (k: number) => `${Math.trunc(k / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(Math.abs(k % 100)).padStart(2, "0")} ₺`;
const ANAHTAR_AD: Record<OrtakAnahtar, string> = { ESIT: "eşit", ARSA_PAYI: "arsa payı", M2: "m²" };

/**
 * Faturayı ortak alan (%) + tüketim olarak böler; ikisi de agirlikliDagit kuruş artığı kuralıyla dağıtılır.
 * Σ daire payı = toplamTutar (kuruş farkı yok). Aynı girdi → aynı çıktı.
 */
export function sayacDagit(g: SayacDagitGirdi): SayacDagitSonuc {
  tamsayiKurus(g.toplamTutar, "toplamTutar");
  if (!Array.isArray(g.tuketimler) || g.tuketimler.length === 0) throw new HesapHatasi("Dağıtılacak daire yok");
  const yuzde = new Decimal(g.ortakAlanYuzde);
  if (!yuzde.isFinite() || yuzde.lt(0) || yuzde.gt(100)) throw new HesapHatasi("ortakAlanYuzde 0-100 arasında olmalı");
  const anahtar: OrtakAnahtar = g.ortakAnahtar ?? "ARSA_PAYI";
  const ids = new Set<string>();
  const tuk = g.tuketimler.map((d) => {
    if (ids.has(d.id)) throw new HesapHatasi(`${d.id}: birden fazla kez geçiyor`);
    ids.add(d.id);
    return { ...d, t: okumaDegeri(d.tuketim, `${d.id} tüketim`) };
  });

  const ortakToplam = new Decimal(g.toplamTutar).times(yuzde).div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
  const tuketimToplamKurus = g.toplamTutar - ortakToplam;
  const toplamTuketim = tuk.reduce((s, d) => s.plus(d.t), new Decimal(0));
  const tuketimYok = toplamTuketim.isZero();
  const uyarilar: string[] = [];

  const bolumler = tuk.map((d) => ({ id: d.id, arsaPayi: d.arsaPayi, m2: d.m2, kisiSayisi: d.t }));
  const ortakYontem = anahtar === "ESIT" ? "ESIT" : anahtar;
  // Tüketim yoksa tüm tutar ortak anahtarla gider (tutar kaybolmaz).
  const ortakDagitilacak = tuketimYok ? g.toplamTutar : ortakToplam;
  const ortakPay = ortakDagitilacak === 0
    ? bolumler.map((b) => ({ id: b.id, payKurus: 0 }))
    : agirlikliDagit(ortakDagitilacak, bolumler.map((b) => ({ ...b, kisiSayisi: undefined })), ortakYontem);
  const tuketimPay = tuketimYok ? bolumler.map((b) => ({ id: b.id, payKurus: 0 })) : agirlikliDagit(tuketimToplamKurus, bolumler, "KISI_BASI");
  if (tuketimYok && tuketimToplamKurus > 0) uyarilar.push("Toplam tüketim 0: tüm tutar ortak alan anahtarıyla dağıtıldı.");

  const satirlar: SayacPay[] = tuk.map((d, i) => {
    const o = ortakPay[i]!.payKurus;
    const t = tuketimPay[i]!.payKurus;
    const parca = [`Ortak alan (%${yuzde.toString().replace(".", ",")}${tuketimYok ? ", tüketim yok → tüm tutar" : ""}, ${ANAHTAR_AD[anahtar]}): ${tl(o)}`];
    if (!tuketimYok) parca.push(`Tüketim ${fmt(d.t)} / ${fmt(toplamTuketim)}: ${tl(t)}`);
    return { id: d.id, ortakKurus: o, tuketimKurus: t, toplamKurus: o + t, tuketim: d.t.toFixed(ONDALIK), gerekce: parca.join(" + ") };
  });
  const toplam = satirlar.reduce((s, x) => s + x.toplamKurus, 0);
  if (toplam !== g.toplamTutar) throw new HesapHatasi(`Dağıtım toplamı (${toplam}) fatura tutarına (${g.toplamTutar}) eşit değil`);
  return {
    satirlar, toplamKurus: toplam, tuketimYok, uyarilar,
    ortakToplamKurus: satirlar.reduce((s, x) => s + x.ortakKurus, 0),
    tuketimToplamKurus: satirlar.reduce((s, x) => s + x.tuketimKurus, 0),
  };
}
