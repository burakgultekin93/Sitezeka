// PDF-1: toplu "hesap durumu" PDF'leri için SAF yardımcılar (veritabanı yok, hesap yok).
// Ton seçimi, yönetici eşlik mesajı metinleri ve yer tutucu doldurma, dosya adı.
// Kaynak metinler: docs/hukuk/sablonlar/borc-bilgilendirme-mektubu.md bölüm 3 (TASLAK — AVUKAT ONAYI BEKLİYOR). Metinlerde tutar, ay sayısı, "borç", "icra" sözcüğü yoktur.

export type Ton = "BILGI" | "NAZIK" | "CIDDI";
export type Rol = "MALIK" | "KIRACI";

export const TON_ADI: Record<Ton, string> = { BILGI: "Bilgilendirme", NAZIK: "Nazik", CIDDI: "Ciddi" };
export const TONLAR: Ton[] = ["BILGI", "NAZIK", "CIDDI"];
export const ROL_ADI: Record<Rol, string> = { MALIK: "Malik", KIRACI: "Kiracı" };

/** Ton: vadesi geçmiş açık aidat ay sayısı n. 0 → Bilgilendirme, 1-2 → Nazik, 3+ → Ciddi (hukuk taslağı bölüm 2; yönetici tonu satırda değiştirebilir). */
export function tonSec(gecikmisAySayisi: number): Ton {
  if (!Number.isFinite(gecikmisAySayisi) || gecikmisAySayisi <= 0) return "BILGI";
  return gecikmisAySayisi >= 3 ? "CIDDI" : "NAZIK";
}

export const VARSAYILAN_MESAJLAR: Record<Ton, string> = {
  BILGI: "Merhaba {ad}, {site} yönetimi olarak {daire} numaralı bağımsız bölümünüzün hesap durumuna ilişkin bilgilendirme belgenizi ekte paylaşıyoruz. İyi günler dileriz.",
  NAZIK: "Merhaba {ad}, {site} yönetimi olarak {daire} numaralı bağımsız bölümünüzün hesap durumuna ilişkin kısa bir hatırlatma belgesini ekte paylaşıyoruz. Ödeme yaptıysanız dikkate almayınız. Teşekkürler.",
  CIDDI: "Merhaba {ad}, {site} yönetimi olarak {daire} numaralı bağımsız bölümünüzün hesap durumuna ilişkin bilgilendirme belgenizi ekte paylaşıyoruz. Dilerseniz birlikte görüşüp bir çözüm bulabiliriz.",
};

export const MESAJ_ENCOK_UZUNLUK = 600;

/** Birinci ad (hitapta yalnız birinci ad kullanılır). Maskeli ad ("A*** Y***") gelirse hiç ad kullanılmaz. */
export function birinciAd(ad: string | null | undefined): string {
  const t = (ad ?? "").trim().split(/\s+/)[0] ?? "";
  return t.includes("*") ? "" : t;
}

/** {ad} {daire} {site} yer tutucularını doldurur. Ad yoksa "Merhaba {ad}," → "Merhaba,". */
export function mesajDoldur(metin: string, d: { ad?: string | null; daire: string; site: string }): string {
  const ad = birinciAd(d.ad);
  return metin
    .replace(/[ ]?\{ad\}(?=[,.!?]|\s|$)/g, ad ? ` ${ad}` : "")
    .replace(/\{daire\}/g, d.daire)
    .replace(/\{site\}/g, d.site)
    .replace(/\s+,/g, ",")
    .trim();
}

/** Dosya adı kişi adı içermez: A-2_malik_hesap-durumu_2026-12.pdf. Boşluk, eğik çizgi ve Türkçe karakter sadeleştirilir. */
export function dosyaAdi(daireKodu: string, rol: Rol, tarih: string): string {
  const TR_HARITA: Record<string, string> = { ı: "i", İ: "I", ğ: "g", Ğ: "G", ü: "u", Ü: "U", ş: "s", Ş: "S", ö: "o", Ö: "O", ç: "c", Ç: "C" };
  const kod = daireKodu
    .replace(/[ıİğĞüÜşŞöÖçÇ]/g, (c) => TR_HARITA[c]!)
    .replace(/[\s/\\]+/g, "-").replace(/[^A-Za-z0-9_-]/g, "").replace(/-+/g, "-");
  return `${kod || "daire"}_${rol === "MALIK" ? "malik" : "kiraci"}_hesap-durumu_${tarih.slice(0, 7)}.pdf`;
}

export const ZIP_ADI = (tarih: string) => `hesap-durumu_${tarih.slice(0, 7)}.zip`;

/** Site hesabı IBAN'ı yalnız maskeli yazılır (tam IBAN belgeye girmez). Yoksa "________". */
export function ibanMaske(iban: string | null | undefined): string {
  const t = (iban ?? "").replace(/\s+/g, "").toUpperCase();
  if (t.length < 8) return "________";
  return `${t.slice(0, 2)}** **** **** **** **** **${t.slice(-2)}`;
}

export const ESLEME_ANAHTAR = (ton: Ton) => `HD_MESAJ_${ton}`;

/** Gecikme tazminatı hesap yöntemi: tek satır dipnot. */
export function yontemNotu(yontem: string, oranAylik: string): string {
  const yuzde = (Number(oranAylik) * 100).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
  return yontem === "TAM_AY"
    ? `Gecikme tazminatı, aylık %${yuzde} oranıyla ve her gecikilen tam ay esas alınarak hesaplanır; bilgi amaçlıdır.`
    : `Gecikme tazminatı, aylık %${yuzde} oranının 30'a bölünmesiyle bulunan günlük oran ile gecikilen gün sayısı çarpılarak hesaplanır; bilgi amaçlıdır.`;
}
