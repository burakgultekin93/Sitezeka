// KR-2: Kurulum v2 istemci yardımcıları. Saf, hesap içermez (doğrulama/dağıtım motoru sunucu ve packages'tadır).
import { daireKodu, type AidatKurali, type KurulumDurumu, type KurulumSatiri, type KurulumSutun } from "@/lib/veri/kurulum-v2-tipler";

export type Sutun = Exclude<KurulumSutun, "genel">;
export type SutunTur = "metin" | "blok" | "tur" | "ba";
export interface SutunTanim { k: Sutun; ad: string; kisa: string; w: number; tur: SutunTur; sag?: boolean; inputMode?: "numeric" | "decimal" | "tel" }

/** Tablo sütun sırası = yapıştırma sırası. */
export const SUTUNLAR: SutunTanim[] = [
  { k: "blok", ad: "Blok", kisa: "Blok", w: 120, tur: "blok" },
  { k: "no", ad: "Daire no", kisa: "No", w: 72, tur: "metin" },
  { k: "tur", ad: "Tür", kisa: "Tür", w: 108, tur: "tur" },
  { k: "kat", ad: "Kat", kisa: "Kat", w: 72, tur: "metin" },
  { k: "m2", ad: "m²", kisa: "m²", w: 84, tur: "metin", sag: true, inputMode: "decimal" },
  { k: "pay", ad: "Arsa payı", kisa: "Pay", w: 92, tur: "metin", sag: true, inputMode: "numeric" },
  { k: "malikAd", ad: "Malik ad soyad", kisa: "Malik ad soyad", w: 200, tur: "metin" },
  { k: "malikTel", ad: "Malik telefon", kisa: "Malik tel", w: 140, tur: "metin", inputMode: "tel" },
  { k: "malikAcilis", ad: "Malik açılış bakiyesi", kisa: "Malik açılış", w: 124, tur: "metin", sag: true, inputMode: "decimal" },
  { k: "malikBA", ad: "Malik bakiye yönü (B borç, A alacak)", kisa: "B/A", w: 76, tur: "ba" },
  { k: "kiraciAd", ad: "Kiracı ad soyad", kisa: "Kiracı ad soyad", w: 200, tur: "metin" },
  { k: "kiraciTel", ad: "Kiracı telefon", kisa: "Kiracı tel", w: 140, tur: "metin", inputMode: "tel" },
  { k: "kiraciAcilis", ad: "Kiracı açılış bakiyesi", kisa: "Kiracı açılış", w: 124, tur: "metin", sag: true, inputMode: "decimal" },
  { k: "kiraciBA", ad: "Kiracı bakiye yönü (B borç, A alacak)", kisa: "B/A", w: 76, tur: "ba" },
  { k: "aidatIstisna", ad: "Aidat istisnası", kisa: "Aidat istisnası", w: 128, tur: "metin", sag: true, inputMode: "decimal" },
];
export const SUTUN_INDEKS: Record<string, number> = Object.fromEntries(SUTUNLAR.map((s, i) => [s.k, i]));
export const TURLER = ["Konut", "İşyeri", "Depo", "Otopark", "Diğer"];
export const ORNEK_SATIR_SAYISI = 3;

export const metinDeger = (h: unknown): string => (h === null || h === undefined ? "" : String(h));

export function yeniSatir(blok: string, no: string): KurulumSatiri {
  return { blok, no, tur: "Konut" };
}

const VERI_ALANLARI: Sutun[] = ["kat", "m2", "pay", "malikAd", "malikTel", "malikAcilis", "malikBA", "kiraciAd", "kiraciTel", "kiraciAcilis", "kiraciBA", "aidatIstisna"];
/** Satır yalnız blok/no/tür taşıyorsa "boş" sayılır (otomatik üretilmiştir, kullanıcı verisi yok). */
export const satirBos = (s: KurulumSatiri): boolean => VERI_ALANLARI.every((k) => metinDeger(s[k]).trim() === "");

export function satirKodu(s: KurulumSatiri, r: number): string {
  const no = metinDeger(s.no).trim();
  if (no === "") return `Satır ${r + 1}`;
  return daireKodu(metinDeger(s.blok), no);
}

const HARFLER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const blokAdiOner = (i: number, n: number): string => (n === 1 ? "Ana Bina" : `${HARFLER[i] ?? i + 1} Blok`);

export function ornekSatirlar(): KurulumSatiri[] {
  return [
    { blok: "A Blok", no: "1", tur: "Konut", kat: "1", m2: "85", pay: "250", malikAd: "Örnek Malik Bir", malikTel: "0500 000 00 01", malikAcilis: "1.250,00", malikBA: "B", ornek: true },
    { blok: "A Blok", no: "2", tur: "Konut", kat: "1", m2: "85", pay: "250", malikAd: "Örnek Malik İki", kiraciAd: "Örnek Kiracı", kiraciTel: "0500 000 00 02", ornek: true },
    { blok: "A Blok", no: "3", tur: "İşyeri", kat: "Zemin", m2: "120", pay: "400", malikAd: "Örnek Malik Üç", malikAcilis: "300,00", malikBA: "A", ornek: true },
  ];
}

export function varsayilanDurum(bugun: string): KurulumDurumu {
  return {
    site: { ad: "", il: "", ilce: "", adres: "", acilisTarihi: `${bugun.slice(0, 8)}01`, payda: "" },
    bloklar: [{ ad: "Ana Bina", daireSayisi: undefined }],
    satirlar: [],
    aidat: { kural: "SABIT", tutarKurus: null, vadeGunu: 15 },
  };
}

/** Taslaktan (bilinmeyen biçim olabilir) güvenli durum üretir. */
export function durumuToparla(ham: unknown, bugun: string): KurulumDurumu {
  const v = varsayilanDurum(bugun);
  if (!ham || typeof ham !== "object") return v;
  const h = ham as Partial<KurulumDurumu>;
  return {
    site: { ...v.site, ...(h.site ?? {}) },
    bloklar: Array.isArray(h.bloklar) && h.bloklar.length ? h.bloklar : v.bloklar,
    satirlar: Array.isArray(h.satirlar) ? h.satirlar : [],
    aidat: { ...v.aidat, ...(h.aidat ?? {}) },
  };
}

/** Adım 1 → 2: blok x daire sayısından satırları üretir; kullanıcı verisini korur. */
export function satirlariSenkronla(d: KurulumDurumu): KurulumSatiri[] {
  const adlar = d.bloklar.map((b) => b.ad.trim());
  const gercek = d.satirlar.filter((s) => !s.ornek);
  const toplam = d.bloklar.reduce((t, b) => t + (b.daireSayisi && b.daireSayisi > 0 ? b.daireSayisi : 0), 0);
  const hepsiBos = gercek.every(satirBos);
  const uret = (): KurulumSatiri[] => d.bloklar.flatMap((b) => Array.from({ length: Math.max(0, b.daireSayisi ?? 0) }, (_, i) => yeniSatir(b.ad.trim(), String(i + 1))));
  if (hepsiBos) return toplam > 0 ? uret() : [];
  // kullanıcı verisi var: bilinmeyen bloktaki boş satırları at, eksik blok/no satırlarını sona ekle
  const kalan = gercek.filter((s) => adlar.includes(metinDeger(s.blok).trim()) || !satirBos(s));
  const var_ = new Set(kalan.map((s) => `${metinDeger(s.blok).trim()}|${metinDeger(s.no).trim()}`));
  const eklenecek = uret().filter((s) => !var_.has(`${s.blok}|${s.no}`));
  return [...kalan, ...eklenecek];
}

export function blokSayisiAyarla(d: KurulumDurumu, n: number): KurulumDurumu {
  const eski = d.bloklar;
  let bloklar = eski.slice(0, n);
  while (bloklar.length < n) bloklar.push({ ad: blokAdiOner(bloklar.length, n) });
  let satirlar = d.satirlar;
  if (n > 1 && bloklar[0]!.ad === "Ana Bina") { satirlar = blokAdiDegistir(satirlar, "Ana Bina", "A Blok"); bloklar = [{ ...bloklar[0]!, ad: "A Blok" }, ...bloklar.slice(1)]; }
  else if (n === 1 && bloklar[0]!.ad === "A Blok") { satirlar = blokAdiDegistir(satirlar, "A Blok", "Ana Bina"); bloklar = [{ ...bloklar[0]!, ad: "Ana Bina" }]; }
  return { ...d, bloklar, satirlar };
}

export function blokAdiDegistir(satirlar: KurulumSatiri[], eski: string, yeni: string): KurulumSatiri[] {
  if (eski === yeni) return satirlar;
  return satirlar.map((s) => (metinDeger(s.blok).trim() === eski ? { ...s, blok: yeni } : s));
}

// ---- Yapıştırma (TSV)
const BASLIK = /^(blok|no|daire( no)?|kapı( no)?|tür|tur|kat|m2|m²|arsa payı|pay|malik.*|kiracı.*|tel.*|b\/a|aidat.*|açılış.*|devir.*)$/i;

export function tsvAyristir(metin: string): string[][] {
  const satirlar = metin.replace(/\r\n?/g, "\n").split("\n");
  while (satirlar.length && satirlar[satirlar.length - 1] === "") satirlar.pop();
  return satirlar.map((s) => s.split("\t").map((h) => { const t = h.trim(); return t.length > 1 && t.startsWith('"') && t.endsWith('"') ? t.slice(1, -1).replace(/""/g, '"') : t; }));
}
export function baslikSatiriMi(satir: string[]): boolean {
  return satir.filter((h) => BASLIK.test(h.trim())).length >= 2;
}
export const cokHucreliMi = (metin: string): boolean => /\t|\n/.test(metin.replace(/\r?\n$/, ""));

const yonDuzelt = (h: string): string => { const n = h.trim().toLocaleLowerCase("tr"); return n.startsWith("b") ? "B" : n.startsWith("a") ? "A" : h.trim(); };

/** r, c başlangıcından TSV'yi satırlara işler. Yeni satır gerekiyorsa sayısını da döner. */
export function yapistirUygula(satirlar: KurulumSatiri[], r: number, c: number, tsv: string[][], varsayilanBlok: string): { satirlar: KurulumSatiri[]; eklenen: number } {
  const sonuc = satirlar.slice();
  const gerekli = r + tsv.length;
  const eklenen = Math.max(0, gerekli - sonuc.length);
  for (let i = 0; i < eklenen; i++) sonuc.push(yeniSatir(varsayilanBlok, ""));
  tsv.forEach((h, i) => {
    const kopya: KurulumSatiri = { ...sonuc[r + i]! };
    h.forEach((deger, j) => {
      const sut = SUTUNLAR[c + j];
      if (!sut) return;
      (kopya as unknown as Record<string, unknown>)[sut.k] = sut.tur === "ba" ? yonDuzelt(deger) : deger;
    });
    sonuc[r + i] = kopya;
  });
  return { satirlar: sonuc, eklenen };
}

/** Payları eşitle: payda ÷ daire sayısı (tam sayı); artık son satıra. Payda yoksa daire sayısı payda olur (1'er pay). */
export function paylariEsitle(satirlar: KurulumSatiri[], payda: number | null): { satirlar: KurulumSatiri[]; payda: number; artik: number } {
  const gercekIdx = satirlar.map((s, i) => (s.ornek ? -1 : i)).filter((i) => i >= 0);
  const n = gercekIdx.length;
  if (n === 0) return { satirlar, payda: payda ?? 0, artik: 0 };
  const p = payda && payda >= n ? payda : n;
  const taban = Math.floor(p / n);
  const artik = p - taban * n;
  const sonuc = satirlar.slice();
  gercekIdx.forEach((i, sira) => { sonuc[i] = { ...sonuc[i]!, pay: String(sira === n - 1 ? taban + artik : taban) }; });
  return { satirlar: sonuc, payda: p, artik };
}

export const AIDAT_ADI: Record<AidatKurali, string> = {
  SABIT: "Sabit tutar (her daire aynı)",
  ARSA_PAYI: "Arsa payına göre (aylık toplam bölünür)",
  M2: "m²'ye göre (aylık toplam bölünür)",
  SONRA: "Sonra belirleyeceğim",
};

export function saatMetni(an: Date = new Date()): string {
  return new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(an);
}
export const sayiBicim = (n: number): string => n.toLocaleString("tr-TR");
