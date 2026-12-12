// KR-2: Kurulum v2 (tek tablo) tipleri ve SAF doğrulama. Sunucu bağımlılığı yok; istemci bileşenleri de içe aktarabilir.
// Tablo doğrulayıcı packages/aktarim içindedir (tabloDogrula); burada yeniden dışa aktarılır, frontend tek yerden alır.
import { tabloDogrula, type AidatKurali, type HucreHata, type KurulumSatiri, type KurulumTablo, type TabloSonuc } from "../../../../../packages/aktarim/src/kurulum-tablo";
import { tlKurus } from "@/lib/veri/kurulum-tipler";

export { tabloDogrula, daireKodu, KURULUM_TABLO_LIMIT } from "../../../../../packages/aktarim/src/kurulum-tablo";
export type { AidatKurali, HucreHata, KurulumSatiri, KurulumTablo, TabloSonuc, HazirSatir, KurulumSutun, Devir, PaySaglik } from "../../../../../packages/aktarim/src/kurulum-tablo";

export const TASLAK_SURUM = 1;
export const TASLAK_LIMIT = { bayt: 1_048_576, satir: 2000, omurGun: 30 } as const;

/** Taslakta (ve siteKurV2'de) taşınan tüm kurulum durumu. Kişi adı/telefon içerir: yalnız sunucuda saklanır. */
export interface KurulumDurumu {
  site: {
    ad: string; il: string; ilce?: string; adres?: string;
    /** YYYY-AA-GG; zorunlu; gelecekte olamaz */
    acilisTarihi: string;
    /** Arsa payı paydası (ör. 12000); boşsa pay toplamı kullanılır */
    payda?: string | number | null;
  };
  /** Adım 1 blok adları ("A Blok", tek bina için "Ana Bina"); sırası korunur */
  bloklar: { ad: string; daireSayisi?: number }[];
  satirlar: KurulumSatiri[];
  aidat: {
    kural: AidatKurali;
    /** SABIT: daire başı aylık; ARSA_PAYI / M2: aylık TOPLAM bütçe (kuruş). SONRA: yok */
    tutarKurus?: number | null;
    /** 1-28; varsayılan 15 */
    vadeGunu?: number;
  };
}

export interface KurulumSiteHatasi { alan: "ad" | "il" | "ilce" | "adres" | "acilisTarihi" | "bloklar" | "aidatKurali" | "aidatTutar" | "vadeGunu" | "genel"; mesaj: string }

export interface KurulumDogrulamaSonucu {
  /** Adım 1-3 alan hataları (tablo dışı) */
  siteHatalari: KurulumSiteHatasi[];
  /** Tablo hücre hata/uyarıları, özetler, hazır satırlar */
  tablo: TabloSonuc;
  /** siteHatalari boş VE tablo.gecerli */
  gecerli: boolean;
  /** İlk engelleyici hata (Kur düğmesinin yanında gösterilecek tek cümle) */
  ilkHata: string | null;
}

export const VARSAYILAN_VADE_GUNU = 15;

const AIDAT_KURALLARI: AidatKurali[] = ["SABIT", "ARSA_PAYI", "M2", "SONRA"];
const gecerliGun = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00.000Z`).toISOString().slice(0, 10) === s;

/** Tabloya aidat kuralı ve blok adlarını işleyip tabloDogrula'ya verilecek girdiyi üretir. */
export function durumdanTablo(d: KurulumDurumu): KurulumTablo {
  return { satirlar: d.satirlar, payda: d.site?.payda, aidatKurali: d.aidat?.kural, blokAdlari: (d.bloklar ?? []).map((b) => b.ad).filter((a) => a && a.trim() !== "") };
}

/**
 * Kurulum durumunun tam doğrulaması (saf). `bugun` = YYYY-AA-GG (açılış tarihi gelecekte olamaz).
 * İstemci (Kur öncesi) ve sunucu (siteKurV2 içinde) aynı fonksiyonu çağırır.
 */
export function kurulumDogrula(d: KurulumDurumu, bugun: string): KurulumDogrulamaSonucu {
  const siteHatalari: KurulumSiteHatasi[] = [];
  const h = (alan: KurulumSiteHatasi["alan"], mesaj: string) => siteHatalari.push({ alan, mesaj });
  const site = d?.site ?? ({} as KurulumDurumu["site"]);
  const ad = (site.ad ?? "").trim();
  if (ad.length < 2) h("ad", "Site adını yazın (en az 2 harf). Örnek: Güneşli Evleri Sitesi.");
  else if (ad.length > 80) h("ad", "Site adı en fazla 80 karakter olabilir.");
  const il = (site.il ?? "").trim();
  if (il.length < 2) h("il", "İli yazın. Örnek: Ankara.");
  if (il.length > 40) h("il", "İl en fazla 40 karakter olabilir.");
  if ((site.ilce ?? "").trim().length > 40) h("ilce", "İlçe en fazla 40 karakter olabilir.");
  if ((site.adres ?? "").length > 300) h("adres", "Adres en fazla 300 karakter olabilir.");
  if (!site.acilisTarihi || !gecerliGun(site.acilisTarihi)) h("acilisTarihi", "Açılış (devir) tarihini seçin (eski yönetimden devraldığınız tarih).");
  else if (site.acilisTarihi > bugun) h("acilisTarihi", "Açılış tarihi gelecekte olamaz.");

  const bloklar = Array.isArray(d?.bloklar) ? d.bloklar : [];
  const blokAdlari = bloklar.map((b) => (b?.ad ?? "").trim());
  if (blokAdlari.length < 1) h("bloklar", "En az 1 blok gerekli (tek binaysa 'Ana Bina').");
  else if (blokAdlari.length > 26) h("bloklar", "En fazla 26 blok olabilir.");
  else if (blokAdlari.some((a) => a === "")) h("bloklar", "Blok adları boş olamaz.");
  else if (new Set(blokAdlari.map((a) => a.toLocaleLowerCase("tr"))).size !== blokAdlari.length) h("bloklar", "Blok adları birbirinden farklı olmalı.");

  const aidat = d?.aidat ?? ({} as KurulumDurumu["aidat"]);
  const vade = aidat.vadeGunu ?? VARSAYILAN_VADE_GUNU;
  if (!AIDAT_KURALLARI.includes(aidat.kural)) h("aidatKurali", "Aidat kuralı Sabit tutar, Arsa payına göre, m²'ye göre ya da Sonra belirleyeceğim olmalı.");
  if (!Number.isInteger(vade) || vade < 1 || vade > 28) h("vadeGunu", "Vade günü 1 ile 28 arasında olmalı.");
  const tutar = aidat.tutarKurus ?? null;
  if (tutar !== null && (!Number.isInteger(tutar) || tutar < 0 || tutar > 100_000_000)) h("aidatTutar", "Aidat tutarı geçersiz ya da çok yüksek; lütfen kontrol edin.");

  const tablo = tabloDogrula(durumdanTablo(d ?? ({ satirlar: [], aidat: {}, site: {}, bloklar: [] } as unknown as KurulumDurumu)));
  if (aidat.kural === "SABIT" && (tutar === null || tutar <= 0)) {
    // tutar yalnızca tüm daireler kendi istisnasını taşıyorsa boş olabilir
    const hepsiIstisna = tablo.satirlar.length > 0 && tablo.satirlar.every((s) => s.aidatIstisnaKurus !== null);
    if (!hepsiIstisna) h("aidatTutar", "Sabit aidat tutarını yazın (ör. 1.250,00) ya da 'Sonra belirleyeceğim'i seçin.");
  }
  if ((aidat.kural === "ARSA_PAYI" || aidat.kural === "M2") && (tutar === null || tutar <= 0)) {
    h("aidatTutar", "Aylık toplam aidat bütçesini yazın; daireler arasında oranına göre bölünür.");
  }
  const ilkTablo = tablo.hatalar[0];
  const ilkHata = siteHatalari[0]?.mesaj ?? (ilkTablo ? (ilkTablo.satir >= 0 ? `${ilkTablo.satir + 1}. satır: ${ilkTablo.mesaj}` : ilkTablo.mesaj) : null);
  return { siteHatalari, tablo, gecerli: siteHatalari.length === 0 && tablo.gecerli, ilkHata };
}

/** "1.250,00" → kuruş (aidat tutarı alanı için; v1 ile aynı ayrıştırıcı). null = geçersiz/boş. */
export const aidatTLKurus = (s: string): number | null => tlKurus(s);

export interface KurulumV2Ozet {
  siteId: string;
  blokSayisi: number;
  daireSayisi: number;
  /** oluşan Kisi kaydı sayısı (aynı kişi iki dairede = 1) */
  kisiSayisi: number;
  /** oluşan DaireKisi sayısı */
  daireKisiSayisi: number;
  malikBilgisizDaire: number;
  /** devir özeti (kuruş); açılış fişi yoksa 0 */
  devirBorcKurus: number;
  devirAlacakKurus: number;
  /** açılış fişi: yoksa null */
  acilisFisNo: number | null;
  aidatKurali: AidatKurali;
  vadeGunu: number;
  /** SABIT/ARSA_PAYI/M2: aylık toplam aidat (kuruş); SONRA: 0 */
  aylikAidatToplamKurus: number;
}

export type KurulumV2Sonuc =
  | ({ tamam: true; ekSite?: boolean } & KurulumV2Ozet)
  | { tamam: false; mesaj: string; /** tablo/alan hataları (sunucu doğrulaması) */ dogrulama?: KurulumDogrulamaSonucu };

// ---- Taslak
export interface KurulumTaslakKaydi {
  adim: number;
  surum: number;
  veri: KurulumDurumu | Record<string, unknown>;
  /** ISO; çakışma denetimi için kaydet'e geri verilir */
  guncellendi: string;
  olusturma: string;
}
export type TaslakOkuSonuc =
  | { var: false; silindi?: "SURE_DOLDU" | "SURUM_UYUMSUZ" }
  | { var: true; taslak: KurulumTaslakKaydi };
export type TaslakKaydetSonuc = { tamam: true; guncellendi: string } | { tamam: false; mesaj: string; cakisma?: boolean };
export type TaslakSilSonuc = { tamam: true; silindi: boolean } | { tamam: false; mesaj: string };
