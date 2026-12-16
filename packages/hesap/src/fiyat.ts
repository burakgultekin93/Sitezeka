// Abonelik fiyat hesabı (saf fonksiyon). Rakamlar kodda DEĞİL: PlanFiyat satırından (veritabanı) gelir.
// Kural (docs/spec/ticari-surum.md bölüm 6): marjinal kademe. Her kademeye düşen daireler o kademenin indirimiyle fiyatlanır;
// toplam = max(taban, Σ kademe tutarları). Para kuruş Int; Decimal ile hesaplanır, ROUND_HALF_UP kuruşa.
// YILLIK satırda daireBasiKurus/tabanKurus "yıllık" değerdir; aylığa eşdeğer = yıllık / 12.
import { Decimal } from "./para";

export interface FiyatKademe { ustDaire: number | null; indirimYuzde: number }
export interface FiyatSatiri { daireBasiKurus: number; tabanKurus: number; kademe: readonly FiyatKademe[] }
export interface FiyatSonuc {
  /** Dönem toplamı (aylık satırda ay, yıllık satırda yıl), kuruş. */
  toplamKurus: number;
  /** Taban uygulandı mı (kademeli toplam tabanın altında kaldı). */
  tabanUygulandi: boolean;
  /** Dönem toplamının aylık karşılığı: aylık satırda toplam, yıllıkta toplam/12 (kuruşa yuvarlı). */
  aylikEsdegerKurus: number;
  /** Daire başı aylık karşılık (kuruş). */
  daireBasiAylikKurus: number;
}

/** kademeJson (metin) -> kademe listesi; bozuksa boş liste (kademesiz = tam fiyat). */
export function kademeCoz(json: string | null | undefined): FiyatKademe[] {
  try {
    const v = JSON.parse(json ?? "[]");
    if (!Array.isArray(v)) return [];
    return v
      .map((k) => ({ ustDaire: k?.ustDaire == null ? null : Number(k.ustDaire), indirimYuzde: Number(k?.indirimYuzde ?? 0) }))
      .filter((k) => (k.ustDaire === null || (Number.isFinite(k.ustDaire) && k.ustDaire > 0)) && Number.isFinite(k.indirimYuzde));
  } catch { return []; }
}

export function fiyatHesapla(daire: number, satir: FiyatSatiri, donem: "AYLIK" | "YILLIK"): FiyatSonuc {
  const n = Math.max(0, Math.floor(daire));
  const sirali = [...satir.kademe].sort((a, b) => (a.ustDaire ?? Infinity) - (b.ustDaire ?? Infinity));
  let onceki = 0;
  let toplam = new Decimal(0);
  for (const k of sirali) {
    const ust = k.ustDaire ?? Infinity;
    const adet = Math.max(0, Math.min(n, ust) - onceki);
    if (adet > 0) toplam = toplam.plus(new Decimal(satir.daireBasiKurus).times(adet).times(new Decimal(100).minus(k.indirimYuzde)).div(100));
    onceki = Math.max(onceki, ust);
    if (onceki >= n) break;
  }
  if (onceki < n) toplam = toplam.plus(new Decimal(satir.daireBasiKurus).times(n - onceki)); // kademe tanımı yoksa/bitmişse tam fiyat
  const yuvarla = (d: Decimal) => d.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
  const ham = yuvarla(toplam);
  const tabanUygulandi = n > 0 && ham < satir.tabanKurus;
  const toplamKurus = n === 0 ? 0 : Math.max(ham, satir.tabanKurus);
  const aylik = donem === "YILLIK" ? yuvarla(new Decimal(toplamKurus).div(12)) : toplamKurus;
  return { toplamKurus, tabanUygulandi, aylikEsdegerKurus: aylik, daireBasiAylikKurus: n === 0 ? 0 : yuvarla(new Decimal(aylik).div(n)) };
}

/** KDV (kuruş Int, ROUND_HALF_UP kuruşa). Oran yüzde (örn. 20). Fiyat tutarı KDV hariçtir; KDV dahil = hariç + kdv. */
export function kdvHesapla(kdvHaricKurus: number, oranYuzde: number): { kdvKurus: number; kdvDahilKurus: number } {
  const kdv = new Decimal(kdvHaricKurus).times(oranYuzde).div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
  return { kdvKurus: kdv, kdvDahilKurus: kdvHaricKurus + kdv };
}
