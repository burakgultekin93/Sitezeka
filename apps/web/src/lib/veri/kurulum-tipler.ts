// Kurulum sihirbazının saf (veritabanından bağımsız) kuralları: adlandırma, önizleme, doğrulama.
// Hem tarayıcıda (canlı önizleme) hem sunucuda (yeniden doğrulama) kullanılır. Para: kuruş tamsayı.

import { vknDogrula } from "@/lib/dogrulama";
import type { BirimAdi, BolumTuruKodu } from "@/lib/birim";

export type YonetimTipi = "apartman" | "site";
export type Adlandirma = "harf" | "sayi";
export type ArsaPayiSecimi = "esit" | "sonra";
export type AidatYontemi = "sabit" | "arsa_payi";

/** BT-1: bölüm türü (Daire.tur) ve site birim adı (arayüz etiketi). Varsayılan KONUT / "Daire". */
export type { BolumTuruKodu, BirimAdi };

export interface BlokGirdi {
  mod: "kat" | "toplam";
  kat: number;
  katDaire: number;
  toplam: number;
}

export interface KurulumGirdi {
  siteAdi: string;
  il: string;
  ilce: string;
  tip: YonetimTipi;
  blokSayisi: number;
  adlandirma: Adlandirma;
  ayni: boolean; // tüm bloklar ilk blokla aynı
  bloklar: BlokGirdi[];
  arsaPayi: ArsaPayiSecimi;
  aidatYontem: AidatYontemi;
  aidatTL: string; // "1.250,00" biçimi; boş = sonra girilecek
  /** BT-1 (isteğe bağlı): tüm bölümlerin türü; verilmezse KONUT. ISYERI ise birimAdi varsayılanı "İşyeri". */
  bolumTuru?: BolumTuruKodu;
  birimAdi?: BirimAdi;
  /** Ticari sürüm B1: site profili (hepsi opsiyonel). IBAN BİLEREK yok: tam IBAN saklama kararı ONAY-42'de. */
  profil?: { unvan?: string; vkn?: string; vergiDairesi?: string; adres?: string };
}

export const KURULUM_LIMIT = { blokEn: 26, daireBlokEn: 500, daireToplamEn: 1000 } as const;

export const VARSAYILAN_BLOK: BlokGirdi = { mod: "kat", kat: 4, katDaire: 4, toplam: 16 };

export function varsayilanGirdi(): KurulumGirdi {
  return {
    siteAdi: "", il: "", ilce: "", tip: "apartman",
    blokSayisi: 1, adlandirma: "harf", ayni: true,
    bloklar: [{ ...VARSAYILAN_BLOK }],
    arsaPayi: "esit", aidatYontem: "sabit", aidatTL: "",
  };
}

const HARFLER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Blok adı: "A Blok" (Kalevar ile aynı düzen) ya da "1. Blok". Rastgele kod adı üretilmez. */
export function blokAdi(i: number, a: Adlandirma): string {
  return a === "harf" ? `${HARFLER[i] ?? String(i + 1)} Blok` : `${i + 1}. Blok`;
}

const tamsayi = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);

export function blokDaireSayisi(b: BlokGirdi): number {
  return b.mod === "kat" ? b.kat * b.katDaire : b.toplam;
}

/** Her blok için etkin ayar: "tümü aynı" açıksa ilk blok kopyalanır. */
export function etkinBloklar(g: KurulumGirdi): BlokGirdi[] {
  const ilk = g.bloklar[0] ?? VARSAYILAN_BLOK;
  return Array.from({ length: g.blokSayisi }, (_, i) => (g.ayni ? ilk : (g.bloklar[i] ?? ilk)));
}

export interface BlokOnizleme { ad: string; daireSayisi: number; aralik: string }

export function onizleme(g: KurulumGirdi): BlokOnizleme[] {
  return etkinBloklar(g).map((b, i) => {
    const n = blokDaireSayisi(b);
    const harf = g.adlandirma === "harf";
    const kod = HARFLER[i] ?? String(i + 1);
    const aralik = n < 1 ? "daire yok" : harf ? (n === 1 ? `${kod}-1` : `${kod}-1 … ${kod}-${n}`) : n === 1 ? "Daire 1" : `Daire 1 … ${n}`;
    return { ad: blokAdi(i, g.adlandirma), daireSayisi: Math.max(0, n), aralik };
  });
}

export function toplamDaire(g: KurulumGirdi): number {
  return onizleme(g).reduce((s, b) => s + b.daireSayisi, 0);
}

/** "1.250,50" | "1250" | "1250,5" -> kuruş. Geçersizse null. Kayan noktalı sayı kullanılmaz. */
export function tlKurus(s: string): number | null {
  let t = s.replace(/[\s₺]/g, "");
  if (t === "") return null;
  if (t.includes(",")) {
    if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(t)) return null;
    t = t.replace(/\./g, "");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, "");
  } else if (!/^\d+(\.\d{1,2})?$/.test(t)) {
    return null;
  }
  const [l, k = ""] = t.split(".").length > 1 ? t.split(".") : t.split(",");
  const kurus = Number(l) * 100 + Number(k.padEnd(2, "0"));
  return Number.isSafeInteger(kurus) ? kurus : null;
}

export type AdimHatalari = Record<string, string>;

/** Adım numarasına (1-3) göre doğrulama; boş nesne = geçerli. Mesajlar sade Türkçe. */
export function dogrula(g: KurulumGirdi, adim: 1 | 2 | 3): AdimHatalari {
  const h: AdimHatalari = {};
  if (adim === 1) {
    const ad = g.siteAdi.trim();
    if (ad.length < 2) h.siteAdi = "Site adını yazın (en az 2 harf). Örnek: Güneşli Evleri Sitesi.";
    else if (ad.length > 80) h.siteAdi = "Site adı en fazla 80 karakter olabilir.";
    if (g.il.trim().length < 2) h.il = "İli yazın. Örnek: Ankara.";
    if (g.il.trim().length > 40 || g.ilce.trim().length > 40) h.il = "İl ve ilçe en fazla 40 karakter olabilir.";
  }
  if (adim === 2) {
    if (!tamsayi(g.blokSayisi) || g.blokSayisi < 1 || g.blokSayisi > KURULUM_LIMIT.blokEn) {
      h.blokSayisi = `Blok sayısı 1 ile ${KURULUM_LIMIT.blokEn} arasında olmalı. Tek binaysa 1 yazın.`;
    } else {
      const liste = etkinBloklar(g);
      (g.ayni ? liste.slice(0, 1) : liste).forEach((b, i) => {
        const ad = g.ayni && liste.length > 1 ? "Bloklar" : blokAdi(i, g.adlandirma);
        const alan = (s: string) => `blok${i}_${s}`;
        if (b.mod === "kat") {
          if (!tamsayi(b.kat) || b.kat < 1 || b.kat > 60) h[alan("kat")] = `${ad}: kat sayısı 1 ile 60 arasında olmalı.`;
          if (!tamsayi(b.katDaire) || b.katDaire < 1 || b.katDaire > 30) h[alan("katDaire")] = `${ad}: kat başına daire sayısı 1 ile 30 arasında olmalı.`;
        } else if (!tamsayi(b.toplam) || b.toplam < 1 || b.toplam > KURULUM_LIMIT.daireBlokEn) {
          h[alan("toplam")] = `${ad}: toplam daire sayısı 1 ile ${KURULUM_LIMIT.daireBlokEn} arasında olmalı.`;
        }
      });
      if (Object.keys(h).length === 0) {
        const t = toplamDaire(g);
        if (t < 1) h.blokSayisi = "En az 1 daire olmalı; yoksa site oluşturulamaz.";
        if (t > KURULUM_LIMIT.daireToplamEn) h.blokSayisi = `Toplam daire sayısı ${KURULUM_LIMIT.daireToplamEn} değerini aşamaz (şu an ${t}). Büyük siteler için bizimle iletişime geçin.`;
      }
    }
  }
  if (adim === 3) {
    const t = g.aidatTL.trim();
    if (t !== "") {
      const k = tlKurus(t);
      if (k === null) h.aidatTL = "Tutarı rakamla yazın. Örnek: 1.250,00";
      else if (k <= 0) h.aidatTL = "Aidat tutarı sıfırdan büyük olmalı. Henüz bilmiyorsanız boş bırakın.";
      else if (k > 100_000_000) h.aidatTL = "Bu tutar çok yüksek görünüyor; lütfen kontrol edin.";
    }
    // KUR-FIX: yöntem yalnız "sabit" | "arsa_payi" (pilot:kur'da "sabir" gibi yazım hatası sessizce kabul ediliyordu).
    if (g.aidatYontem !== "sabit" && g.aidatYontem !== "arsa_payi") {
      h.aidatYontem = "Aidat yöntemi yalnız “sabit” (sabit tutar) ya da “arsa_payi” (arsa payına göre) olabilir.";
    } else if (g.aidatYontem === "arsa_payi" && g.arsaPayi !== "esit") {
      h.aidatYontem = "Arsa payına göre aidat için arsa paylarının girilmiş olması gerekir. Paylar eşitse “Eşit dağıt”ı seçin; değilse “Sabit tutar”ı seçin.";
    }
  }
  return h;
}

/** Site profili (opsiyonel alanlar; yazıldıysa geçerli olmalı). VKN: 10 hane + kontrol algoritması. */
export function profilDogrula(g: KurulumGirdi): AdimHatalari {
  const h: AdimHatalari = {};
  const p = g.profil;
  if (!p) return h;
  if (p.vkn && p.vkn.trim() !== "" && !vknDogrula(p.vkn)) h.vkn = "Vergi kimlik numarası geçersiz (10 haneli olmalı; kontrol hanesi tutmuyor).";
  if ((p.unvan ?? "").length > 120) h.unvan = "Unvan en fazla 120 karakter olabilir.";
  if ((p.vergiDairesi ?? "").length > 60) h.vergiDairesi = "Vergi dairesi en fazla 60 karakter olabilir.";
  if ((p.adres ?? "").length > 300) h.adres = "Adres en fazla 300 karakter olabilir.";
  return h;
}

export function tumunuDogrula(g: KurulumGirdi): AdimHatalari {
  return { ...dogrula(g, 1), ...dogrula(g, 2), ...dogrula(g, 3), ...profilDogrula(g) };
}

export type KurulumSonuc =
  | { tamam: true; siteId: string; blokSayisi: number; daireSayisi: number; /** ONAY-44: ek site, ödeme bekler (salt-okunur) */ ekSite?: boolean }
  | { tamam: false; mesaj: string };
