// Rapor seti ortak tipleri ve yardımcıları (V2-05). Saf: DB yok, girdi fişler + motor çıktıları.
import { MuhasebeHatasi, tarihDogrula } from "../hata";
import { mizan } from "../defter";
import type { Fis, Tarih } from "../tipler";
import { uzlastirma, type MotorBakiye } from "../uzlastirma";

export type SutunTuru = "TUTAR" | "TARIH" | "METIN" | "SAYI" | "YUZDE";
export interface RaporSutun { anahtar: string; ad: string; tur: SutunTuru }
export type Hucre = string | number | null;
export type RaporSatiri = Record<string, Hucre>;

export interface RaporKaniti {
  /** Defterin tamamında Σborç = Σalacak. */
  mizanDengeli: boolean;
  /** Defter 120/340 bakiyeleri = hesap motoru (uzlaştırma). */
  defterMotorEsit: boolean;
}

export interface RaporDonem { baslangic?: Tarih; bitis?: Tarih }

/** RP-3b K6: raporun hesap esası. NAKIT = kasa/bankaya giren-çıkan; TAHAKKUK = doğan (6xx/7xx, fiş tarihi); ANLIK = tek tarihli durum (bakiye, bugüne göre). */
export type RaporEsasi = "NAKIT" | "TAHAKKUK" | "ANLIK";
export const ESAS_ETIKETI: Record<RaporEsasi, string> = {
  NAKIT: "Nakit esaslı (kasa/bankaya giren ve çıkan)",
  TAHAKKUK: "Tahakkuk esaslı (doğan gelir ve gider)",
  ANLIK: "Anlık durum (hesap tarihi itibarıyla bakiye)",
};

export interface Rapor {
  baslik: string;
  /** K6: hesap esası ve etiketi (ekranda başlık altında gösterilir). */
  esas: RaporEsasi;
  esasEtiketi: string;
  /** K6: verinin üretildiği an (ISO 8601 UTC); önbellekten geliyorsa önbelleğin kurulduğu an. */
  veriZamani?: string;
  /** K6: seçili dönemin BİTİŞİNDEN SONRA tarihli en son fiş tarihi (yoksa alan yok): "dönem dışında daha yeni kayıt var" uyarısı için. */
  donemDisiSonKayit?: Tarih;
  siteAdi?: string;
  uretimTarihi?: Tarih;
  donem: RaporDonem;
  sutunlar: RaporSutun[];
  satirlar: RaporSatiri[];
  /** Sütun anahtarlı toplam satırı (görünümde kalın); yoksa null. */
  toplamlar: RaporSatiri | null;
  /** Adlandırılmış özet değerleri (kuruş / sayı); testler ve Excel/Word için. */
  ozet: Record<string, number>;
  /** `satirlar` içinde kalın gösterilecek (ara toplam/başlık) satır indeksleri. */
  kalinSatirlar?: number[];
  dipnotlar: string[];
  /** Kural tabanlı açıklama paragrafları (ör. "neden gider arttı"). */
  aciklama?: string[];
  kanit: RaporKaniti;
  /** Rapora özel ek veri (belge şablonu alanları vb.). */
  ek?: Record<string, unknown>;
}

export interface KasaTanim { id: string; ad: string; hesapKod: "100" | "102" }
export interface CariTanim { cariId: string; ad: string; tur?: string; daireKod?: string }

export interface RaporBaglam {
  siteAdi?: string;
  siteAdres?: string;
  uretimTarihi?: Tarih;
  /** K6: bağlamın kurulduğu an (ISO 8601). */
  veriZamani?: string;
  hazirlayanYonetici?: string;
  yoneticiUnvan?: string;
  /** Sitenin TÜM fişleri (aktif + ters edilen + ters); fonksiyonlar dönemi kendileri süzer. */
  fisler: Fis[];
  kasalar: KasaTanim[];
  cariler: CariTanim[];
  /** Uzlaştırma kanıtı: motor (daire düzeyi) bakiyeleri. Yoksa defterMotorEsit=false (kanıt yok). */
  motorBakiyeleri?: MotorBakiye[];
  /** Uzlaştırma için cariId→daireId çevrilmiş fişler (motor daire düzeyindedir); yoksa `fisler`. */
  uzlastirmaFisleri?: Fis[];
  /** GIDER_TAHAKKUK fiş id → ödenen kuruş (GiderOdeme tablosundan). Yoksa belgeNo+firma eşleşmesi. */
  giderOdenen?: Record<string, number>;
  /** GD-1 hazırlığı: gider hesap kodu -> ana grup / alt grup (gelir-gider tablosunda kırılım sütunları). Yoksa kırılım görünmez. */
  giderGrupHaritasi?: Record<string, { grup: string; altGrup?: string }>;
  /** RP-2: GIDER_TAHAKKUK (veya doğrudan masraf) fiş id → ana/alt grup (Gider.giderGrubuId'den). Verilirse gelir-gider tablosunda gider bölümü ana grup + alt grup satırlarıyla gösterilir; haritada olmayan fiş "Sınıflandırılmamış". */
  giderFisGrubu?: Record<string, { grup: string; altGrup?: string; grupSira?: number; altSira?: number }>;
}

export const RAPOR_TASLAK_NOTU =
  "Bu rapor bilgilendirme niteliğindedir; resmî veya noter onaylı defter yerine geçmez (docs/hukuk/defter-rapor.md).";

// ---------------------------------------------------------------- tarih
const ayrisir = (t: Tarih) => ({ y: +t.slice(0, 4), m: +t.slice(5, 7), g: +t.slice(8, 10) });
const isoDen = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const ms = (t: Tarih) => Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10));
export const gunEkle = (t: Tarih, n: number): Tarih => isoDen(ms(t) + n * 86_400_000);
export const ayinSonGunu = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate();
const iso = (y: number, m: number, g: number) => `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(g).padStart(2, "0")}`;
/** Ayın 1'ine ay ekler (g=1 varsayılır). */
export function ayBasi(t: Tarih, ayFarki: number): Tarih {
  const { y, m } = ayrisir(t);
  const toplam = y * 12 + (m - 1) + ayFarki;
  return iso(Math.floor(toplam / 12), (toplam % 12 + 12) % 12 + 1, 1);
}
export const ayinSonu = (t: Tarih): Tarih => { const { y, m } = ayrisir(t); return iso(y, m, ayinSonGunu(y, m)); };

export interface TamDonem { baslangic: Tarih; bitis: Tarih }

/** Başlangıç ve bitiş zorunlu, geçerli ve sıralı olmalı. */
export function donemDogrula(d: RaporDonem): TamDonem {
  if (!d?.baslangic || !d?.bitis) throw new MuhasebeHatasi("Rapor dönemi için başlangıç ve bitiş tarihi zorunlu.");
  tarihDogrula(d.baslangic, "başlangıç");
  tarihDogrula(d.bitis, "bitiş");
  if (d.baslangic > d.bitis) throw new MuhasebeHatasi("Başlangıç tarihi bitişten sonra olamaz.");
  return { baslangic: d.baslangic, bitis: d.bitis };
}

/** Dönemdeki takvim ayı sayısı (kısmi aylar dahil). */
export function donemAySayisi(d: TamDonem): number {
  const a = ayrisir(d.baslangic), b = ayrisir(d.bitis);
  return (b.y - a.y) * 12 + (b.m - a.m) + 1;
}

/** Tam aylardan oluşan dönem için aynı sayıda önceki ay; aksi halde aynı gün sayısı kadar önceki aralık. */
export function oncekiDonem(d: TamDonem): TamDonem {
  const a = ayrisir(d.baslangic), b = ayrisir(d.bitis);
  if (a.g === 1 && b.g === ayinSonGunu(b.y, b.m)) {
    const n = donemAySayisi(d);
    return { baslangic: ayBasi(d.baslangic, -n), bitis: gunEkle(d.baslangic, -1) };
  }
  const gunSayisi = Math.round((ms(d.bitis) - ms(d.baslangic)) / 86_400_000) + 1;
  return { baslangic: gunEkle(d.baslangic, -gunSayisi), bitis: gunEkle(d.baslangic, -1) };
}

export const icinde = (t: Tarih, d: RaporDonem) => (!d.baslangic || t >= d.baslangic) && (!d.bitis || t <= d.bitis);

// ---------------------------------------------------------------- para / yüzde (saf tamsayı; float para yok)
/** 123456 -> "1.234,56 ₺" (negatif: "-1.234,56 ₺"). */
export function tlYaz(kurus: number): string {
  const m = Math.abs(kurus);
  const tam = String(Math.floor(m / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${kurus < 0 ? "-" : ""}${tam},${String(m % 100).padStart(2, "0")} ₺`;
}

/** Bundan büyük değişim yüzdesi yanıltıcıdır (%1000 ve üstü); yüzde yerine "ilk dönem" gösterilir. */
export const YUZDE_TAVAN = 1000;
/** (şimdi − önceki) / önceki, % cinsinden 1 ondalık, yarım yukarı (mutlak değerde). Önceki 0 ya da önceki çok küçük olduğundan sonuç ≥ %1000 ise null ("ilk dönem"). */
export function yuzdeDegisim(simdi: number, onceki: number): number | null {
  if (onceki === 0) return null;
  const fark = simdi - onceki;
  const pay = Math.abs(fark), payda = Math.abs(onceki);
  const onda = Math.floor((pay * 2000 + payda) / (2 * payda));
  const v = (fark < 0 ? -onda : onda) / 10;
  if (Math.abs(v) >= YUZDE_TAVAN) return null;
  return v === 0 ? 0 : v;
}
/** 18.04 -> "%18,0" */
export const yuzdeYaz = (v: number): string => `%${v.toFixed(1).replace(".", ",")}`;
/** pay/payda -> % (1 ondalık, yarım yukarı); payda 0 ise 0. */
export function oranYuzde(pay: number, payda: number): number {
  if (payda === 0) return 0;
  const onda = Math.floor((Math.abs(pay) * 2000 + Math.abs(payda)) / (2 * Math.abs(payda)));
  return (pay < 0 !== payda < 0 ? -onda : onda) / 10;
}

// ---------------------------------------------------------------- defter yardımcıları
export function kanitHesapla(b: RaporBaglam): RaporKaniti {
  const mizanDengeli = mizan(b.fisler).dengeli;
  const defterMotorEsit = b.motorBakiyeleri ? uzlastirma(b.uzlastirmaFisleri ?? b.fisler, b.motorBakiyeleri).tamam : false;
  return { mizanDengeli, defterMotorEsit };
}

/** Dönem içi fişlerde hesap bazlı net (borç − alacak). */
export function hesapNetleri(fisler: Fis[], d: RaporDonem): Map<string, number> {
  const m = new Map<string, number>();
  for (const f of fisler) {
    if (!icinde(f.tarih, d)) continue;
    for (const s of f.satirlar) m.set(s.hesapKod, (m.get(s.hesapKod) ?? 0) + s.borcKurus - s.alacakKurus);
  }
  return m;
}

export const toplamKurus = (a: { [k: string]: unknown }[], anahtar: string): number => a.reduce((s, r) => s + ((r[anahtar] as number) ?? 0), 0);

export function cariAdi(b: RaporBaglam, cariId?: string): string {
  if (!cariId) return "";
  return b.cariler.find((c) => c.cariId === cariId)?.ad ?? cariId;
}
export function cariDaire(b: RaporBaglam, cariId?: string): string {
  if (!cariId) return "";
  const c = b.cariler.find((x) => x.cariId === cariId);
  return c?.daireKod ?? "";
}

/** Dönem bitişinden sonra tarihli en son (ters olmayan) fiş tarihi; yoksa undefined. */
export function donemDisiSonKayit(b: RaporBaglam, donem: RaporDonem): Tarih | undefined {
  if (!donem.bitis) return undefined;
  let son: Tarih | undefined;
  for (const f of b.fisler) if (f.tarih > donem.bitis && (!son || f.tarih > son)) son = f.tarih;
  return son;
}

export function bosRapor(baslik: string, b: RaporBaglam, donem: RaporDonem, sutunlar: RaporSutun[], dipnotlar: string[] = [], esas: RaporEsasi = "TAHAKKUK"): Rapor {
  const son = donemDisiSonKayit(b, donem);
  return {
    baslik, esas, esasEtiketi: ESAS_ETIKETI[esas], ...(b.veriZamani ? { veriZamani: b.veriZamani } : {}), ...(son ? { donemDisiSonKayit: son } : {}),
    siteAdi: b.siteAdi, uretimTarihi: b.uretimTarihi, donem, sutunlar, satirlar: [], toplamlar: null, ozet: {},
    dipnotlar: [...dipnotlar, RAPOR_TASLAK_NOTU], kanit: kanitHesapla(b),
  };
}
