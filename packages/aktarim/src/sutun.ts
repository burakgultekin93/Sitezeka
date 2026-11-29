import { ALANLAR, BICIMLER, YOK_SAYILAN_BASLIKLAR, type AlanTanim, type Bicim, type HedefTur } from "./alanlar";
import { mesafe, metin, norm } from "./ayristir";

export interface AlanEsleme { alan: string; sutun: number; baslik: string; guven: number; gerekce: string }
export interface YoksayilanSutun { sutun: number; baslik: string; neden: string }
export interface SutunTahmini {
  eslemeler: AlanEsleme[];
  eksikZorunlu: string[]; // alan adı (ad)
  yoksayilan: YoksayilanSutun[];
  uyarilar: string[];
  bicim: Bicim;
  bicimEtiketi?: string; // "doğrulanmadı"
}
/** alan → sütun indeksi */
export type Esleme = Record<string, number>;

export const ESIK = 0.6;

export function eslemeSozlugu(t: SutunTahmini): Esleme {
  return Object.fromEntries(t.eslemeler.map((e) => [e.alan, e.sutun]));
}

const yoksayTokenlar = YOK_SAYILAN_BASLIKLAR.map(norm);
export const yoksayilacakBaslikMi = (b: string) => {
  const n = norm(b);
  if (!n) return false;
  return yoksayTokenlar.includes(n) || /\b(tckn|tc kimlik|tc no)\b/.test(n) || n === "tc";
};

function puan(baslikNorm: string, a: AlanTanim): { guven: number; gerekce: string } | null {
  let en: { guven: number; gerekce: string } | null = null;
  const dene = (guven: number, gerekce: string) => { if (!en || guven > en.guven) en = { guven, gerekce }; };
  const bt = baslikNorm.split(" ");
  for (const sy of [a.ad, ...a.esAnlamlilar]) {
    const s = norm(sy);
    if (!s) continue;
    if (baslikNorm === s) dene(1, s === norm(a.ad) ? "başlık birebir" : "eş anlamlı birebir");
    else {
      const st = s.split(" ");
      if (st.length > 1 && st.every((t) => bt.includes(t))) dene(0.8, "eş anlamlı ifadeyi içeriyor");
      else if (st.length === 1 && st[0]!.length >= 3 && bt.includes(st[0]!) && bt.length <= 3) dene(0.65, "eş anlamlı sözcüğü içeriyor");
      else if (s.length >= 4 && Math.abs(s.length - baslikNorm.length) <= 2 && mesafe(s, baslikNorm) <= (s.length >= 8 ? 2 : 1)) dene(0.6, "benzer yazım");
    }
  }
  return en;
}

/**
 * Başlık satırından alan eşleştirmesi (kural tabanlı, AI yok). Her eşleşme güven + gerekçe taşır.
 * Önce birebir/eş anlamlı, sonra "içeriyor", belirsizse benzerlik. Bir sütun yalnız bir alana gider.
 * TCKN benzeri sütunlar yok sayılır ve uyarılır.
 */
export function sutunTahmin(baslikSatiri: unknown[], hedefTur: HedefTur, bicim: Bicim = "DIGER"): SutunTahmini {
  const basliklar = baslikSatiri.map(metin);
  const yoksayilan: YoksayilanSutun[] = [];
  const adaylar: (AlanEsleme & { sira: number })[] = [];
  basliklar.forEach((b, i) => {
    if (!b) return;
    if (yoksayilacakBaslikMi(b)) { yoksayilan.push({ sutun: i, baslik: b, neden: "TC kimlik numarası alınmaz (kişisel veri minimizasyonu); sütun yok sayıldı" }); return; }
    const bn = norm(b);
    ALANLAR[hedefTur].forEach((a, sira) => {
      const p = puan(bn, a);
      if (p && p.guven >= ESIK) adaylar.push({ alan: a.alan, sutun: i, baslik: b, guven: p.guven, gerekce: p.gerekce, sira });
    });
  });
  adaylar.sort((x, y) => y.guven - x.guven || x.sira - y.sira || x.sutun - y.sutun);
  const alanAlindi = new Set<string>(), sutunAlindi = new Set<number>();
  const eslemeler: AlanEsleme[] = [];
  for (const c of adaylar) {
    if (alanAlindi.has(c.alan) || sutunAlindi.has(c.sutun)) continue;
    alanAlindi.add(c.alan); sutunAlindi.add(c.sutun);
    eslemeler.push({ alan: c.alan, sutun: c.sutun, baslik: c.baslik, guven: c.guven, gerekce: c.gerekce });
  }
  eslemeler.sort((a, b) => a.sutun - b.sutun);
  const uyarilar: string[] = [];
  for (const y of yoksayilan) uyarilar.push(`'${y.baslik}': ${y.neden}.`);
  for (const e of eslemeler.filter((x) => x.guven < 0.8)) uyarilar.push(`'${e.baslik}' sütunu "${ALANLAR[hedefTur].find((a) => a.alan === e.alan)!.ad}" olarak eşleştirildi (güven %${Math.round(e.guven * 100)}, ${e.gerekce}); kontrol edin.`);
  const eksikZorunlu = ALANLAR[hedefTur].filter((a) => a.zorunlu && !alanAlindi.has(a.alan)).map((a) => a.ad);
  const b = bicim === "DIGER" ? undefined : BICIMLER[bicim];
  return { eslemeler, eksikZorunlu, yoksayilan, uyarilar, bicim, bicimEtiketi: b?.dogrulandi === false ? b.etiket : undefined };
}

/** İlk 10 dolu satır içinde en çok eşleşen başlık satırını bulur (indeks). */
export function baslikSatiriTahmin(satirlar: unknown[][], hedefTur: HedefTur): number {
  let en = -1, enPuan = 0;
  for (let i = 0; i < Math.min(satirlar.length, 10); i++) {
    const t = sutunTahmin(satirlar[i]!, hedefTur);
    const p = t.eslemeler.reduce((s, e) => s + e.guven, 0);
    if (p > enPuan) { enPuan = p; en = i; }
  }
  if (en >= 0) return en;
  const ilk = satirlar.findIndex((r) => r.some((h) => metin(h) !== ""));
  return ilk < 0 ? 0 : ilk;
}
