/**
 * F-1 İleri tarihli borç (docs/spec/ileri-tarihli-borc.md). Saf fonksiyon: DB yok, yan etki yok.
 * Tanım: ileri tarihli = vade > bugün (vade günü güncel borçtur, KR-04) ve kalan anapara > 0.
 * Tazminat vadeden önce işlemez (KR-04/12/14): satırlarda tazminat daima 0.
 * Toplamlar decimal.js (kurusToplam), kuruş tamsayıdır.
 */
import { tamsayiKurus } from "./hata";
import { kurusToplam } from "./para";
import { ayEkle, gunFarki, tarihAyristir, type Tarih } from "./tarih";

export type IleriKaynak = "TAHAKKUK" | "TAHMIN";

export interface IleriKalem {
  id: string;
  /** Daire kodu ("B-7"). */
  daireId: string;
  /** Sorumlu cari türü (filtre ve gösterim). */
  sorumlu?: "MALIK" | "KIRACI";
  /** Cari/kişi adı (gösterim). */
  cariAd?: string;
  kalem: string;
  donem: string;
  vade: Tarih;
  /** Özgün tutar (kuruş). */
  tutarKurus: number;
  /** Kalan anapara (kuruş); tahminde tutarKurus ile aynı. */
  kalanKurus: number;
  kaynak: IleriKaynak;
  /** Kaynak açıklaması (ör. "Asansör yenileme"). */
  ad?: string;
  taksitNo?: number;
  taksitSayisi?: number;
  /** Genel kurul karar no (dayanak). */
  kararNo?: string;
}

export interface IleriFiltre {
  /** Dahil bitiş tarihi; varsayılan bugün + 6 ay. */
  bitis?: Tarih;
  blok?: string;
  kalem?: string;
  sorumlu?: "MALIK" | "KIRACI";
  /** false ise "Tahmin" satırları dışlanır (varsayılan true). */
  tahminDahil?: boolean;
}

export interface IleriSatir extends IleriKalem {
  /** Vadeden önce daima 0 (KR-04/12/14). */
  tazminatKurus: 0;
  /** Gösterim etiketi. */
  etiket: "Vadesi gelmedi" | "Tahmin";
  /** Hücre tıklaması için: "Asansör yenileme 3/6". */
  kaynakMetni: string;
  blok: string;
  /** Vadeye kalan gün (bugün -> vade). */
  kalanGun: number;
}

export interface IleriHucre { kesinKurus: number; tahminKurus: number; toplamKurus: number }

export interface IleriMatrisSatiri {
  daireId: string;
  blok: string;
  hucreler: Record<string, IleriHucre>;
  kesinKurus: number;
  tahminKurus: number;
  toplamKurus: number;
}

export interface IleriTarihliSonuc {
  bugun: Tarih;
  bitis: Tarih;
  satirlar: IleriSatir[];
  /** Sürekli ay aralığı ("2026-12" ...); satır yoksa boş. */
  aylar: string[];
  matris: IleriMatrisSatiri[];
  sutunToplamlari: Record<string, IleriHucre>;
  /** Σ satırlar = Σ matris satırları = Σ sütunlar. */
  genelToplamKurus: number;
  kesinToplamKurus: number;
  tahminToplamKurus: number;
  /** Vadesi bugünden itibaren 30 gün içinde (bitiş dahil) olan toplam. */
  yakin30GunKurus: number;
  etkilenenDaireSayisi: number;
  bos: boolean;
  bosMesaj: string | null;
  tazminatNotu: string;
}

export const ILERI_BOS_MESAJ = "Önümüzdeki dönemde vadesi gelmemiş borç yok";
export const ILERI_TAZMINAT_NOTU = "Vadesi gelince gecikme, vade ertesi günden başlar. Vadeden önce gecikme tazminatı işlemez.";
export const ILERI_BILGI_NOTU = "Bilgi amaçlıdır; plan metni hukuki bağlayıcılık taşımaz. TASLAK — AVUKAT ONAYI BEKLİYOR.";

const donemAyi = (t: Tarih) => t.slice(0, 7);

function ayAraligi(ilk: string, son: string): string[] {
  const out: string[] = [];
  let t = `${ilk}-01`;
  while (donemAyi(t) <= son) { out.push(donemAyi(t)); t = ayEkle(t, 1); }
  return out;
}

function daireKars(a: string, b: string): number {
  const p = (s: string) => { const m = /^(.*?)-(\d+)$/.exec(s); return m ? { blok: m[1]!, no: Number(m[2]) } : { blok: s, no: 0 }; };
  const x = p(a), y = p(b);
  return x.blok.localeCompare(y.blok, "tr") || x.no - y.no || a.localeCompare(b);
}

const sifirHucre = (): IleriHucre => ({ kesinKurus: 0, tahminKurus: 0, toplamKurus: 0 });
const hucreEkle = (h: IleriHucre, k: IleriKalem) => {
  if (k.kaynak === "TAHMIN") h.tahminKurus = kurusToplam([h.tahminKurus, k.kalanKurus]);
  else h.kesinKurus = kurusToplam([h.kesinKurus, k.kalanKurus]);
  h.toplamKurus = kurusToplam([h.kesinKurus, h.tahminKurus]);
};

export function ileriTarihliBorc(kalemler: readonly IleriKalem[], bugun: Tarih, filtre: IleriFiltre = {}): IleriTarihliSonuc {
  tarihAyristir(bugun);
  const bitis = filtre.bitis ?? ayEkle(bugun, 6);
  tarihAyristir(bitis);
  const tahminDahil = filtre.tahminDahil ?? true;

  const satirlar: IleriSatir[] = [];
  for (const k of kalemler) {
    tamsayiKurus(k.tutarKurus, `ileri ${k.id} tutar`);
    tamsayiKurus(k.kalanKurus, `ileri ${k.id} kalan`);
    tarihAyristir(k.vade);
    if (k.vade <= bugun || k.vade > bitis) continue; // vade günü = güncel borç (KR-04)
    if (k.kalanKurus <= 0) continue;
    if (k.kaynak === "TAHMIN" && !tahminDahil) continue;
    const blok = k.daireId.replace(/-\d+$/, "");
    if (filtre.blok && blok !== filtre.blok) continue;
    if (filtre.kalem && k.kalem !== filtre.kalem) continue;
    if (filtre.sorumlu && k.sorumlu !== filtre.sorumlu) continue;
    const taksit = k.taksitNo && k.taksitSayisi ? ` ${k.taksitNo}/${k.taksitSayisi}` : "";
    satirlar.push({
      ...k, tazminatKurus: 0, blok,
      etiket: k.kaynak === "TAHMIN" ? "Tahmin" : "Vadesi gelmedi",
      kaynakMetni: `${k.ad ?? k.kalem}${taksit}${k.kaynak === "TAHMIN" ? " (tahmin)" : ""}`,
      kalanGun: gunFarki(bugun, k.vade),
    });
  }
  satirlar.sort((a, b) => (a.vade < b.vade ? -1 : a.vade > b.vade ? 1 : daireKars(a.daireId, b.daireId) || a.kalem.localeCompare(b.kalem) || a.id.localeCompare(b.id)));

  const aylar = satirlar.length ? ayAraligi(donemAyi(satirlar[0]!.vade), donemAyi(satirlar[satirlar.length - 1]!.vade)) : [];
  const m = new Map<string, IleriMatrisSatiri>();
  const sutun: Record<string, IleriHucre> = Object.fromEntries(aylar.map((a) => [a, sifirHucre()]));
  for (const s of satirlar) {
    let r = m.get(s.daireId);
    if (!r) { r = { daireId: s.daireId, blok: s.blok, hucreler: {}, kesinKurus: 0, tahminKurus: 0, toplamKurus: 0 }; m.set(s.daireId, r); }
    const ay = donemAyi(s.vade);
    hucreEkle((r.hucreler[ay] ??= sifirHucre()), s);
    hucreEkle(sutun[ay]!, s);
    if (s.kaynak === "TAHMIN") r.tahminKurus = kurusToplam([r.tahminKurus, s.kalanKurus]);
    else r.kesinKurus = kurusToplam([r.kesinKurus, s.kalanKurus]);
    r.toplamKurus = kurusToplam([r.kesinKurus, r.tahminKurus]);
  }
  const matris = [...m.values()].sort((a, b) => daireKars(a.daireId, b.daireId));
  const kesin = kurusToplam(satirlar.filter((s) => s.kaynak === "TAHAKKUK").map((s) => s.kalanKurus));
  const tahmin = kurusToplam(satirlar.filter((s) => s.kaynak === "TAHMIN").map((s) => s.kalanKurus));
  const yakin = kurusToplam(satirlar.filter((s) => s.kalanGun <= 30).map((s) => s.kalanKurus));
  return {
    bugun, bitis, satirlar, aylar, matris, sutunToplamlari: sutun,
    genelToplamKurus: kurusToplam([kesin, tahmin]), kesinToplamKurus: kesin, tahminToplamKurus: tahmin,
    yakin30GunKurus: yakin, etkilenenDaireSayisi: matris.length,
    bos: satirlar.length === 0, bosMesaj: satirlar.length === 0 ? ILERI_BOS_MESAJ : null, tazminatNotu: ILERI_TAZMINAT_NOTU,
  };
}

export interface OdemePlaniSatiri {
  sira: number;
  vade: Tarih;
  kalem: string;
  kaynakMetni: string;
  taksitNo?: number;
  taksitSayisi?: number;
  tutarKurus: number;
  kaynak: IleriKaynak;
  kararNo?: string;
}
export interface OdemePlani {
  daireId: string;
  satirlar: OdemePlaniSatiri[];
  toplamKurus: number;
  kesinToplamKurus: number;
  not: string;
}

/** Daire bazlı ödeme planı (vadeye göre). Ek kalan taksit ödenmişse satırı kalmaz (kalanKurus 0). */
export function odemePlani(sonuc: IleriTarihliSonuc, daireId: string): OdemePlani {
  const s = sonuc.satirlar.filter((x) => x.daireId === daireId);
  return {
    daireId,
    satirlar: s.map((x, i) => ({ sira: i + 1, vade: x.vade, kalem: x.kalem, kaynakMetni: x.kaynakMetni, taksitNo: x.taksitNo, taksitSayisi: x.taksitSayisi, tutarKurus: x.kalanKurus, kaynak: x.kaynak, kararNo: x.kararNo })),
    toplamKurus: kurusToplam(s.map((x) => x.kalanKurus)),
    kesinToplamKurus: kurusToplam(s.filter((x) => x.kaynak === "TAHAKKUK").map((x) => x.kalanKurus)),
    not: `${ILERI_TAZMINAT_NOTU} ${ILERI_BILGI_NOTU}`,
  };
}
