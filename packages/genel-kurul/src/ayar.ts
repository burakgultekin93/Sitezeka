import type { Ayar } from "./tipler.js";

/** Site ayarı (SiteAyar) alanlarının genel kurul karşılığı. */
export interface GenelKurulSiteAyari {
  genelKurulPeriyot: "YILLIK" | "IKI_YILLIK";
  nisapModu: "KANUNI" | "SABIT_SAYI" | "OZEL_ORAN";
  nisapSabitSayi: number | null;
  nisapOzelYuzde: number | null;
}

export const NISAP_UYARISI = "Yönetim planınızda yazılı olmalı. TASLAK — AVUKAT ONAYI BEKLİYOR; emredici kanun hükümleri saklıdır.";
export const PERIYOT_UYARISI = "Kanun olağan toplantıyı yılda bir öngörür; 2 yılda bir seçimi yönetim planınıza dayanmalıdır. TASLAK — AVUKAT ONAYI BEKLİYOR; emredici kanun hükümleri saklıdır.";

export const VARSAYILAN_GENEL_KURUL_AYARI: GenelKurulSiteAyari = { genelKurulPeriyot: "YILLIK", nisapModu: "KANUNI", nisapSabitSayi: null, nisapOzelYuzde: null };

/**
 * Ayar girdisini doğrular. toplamBolum = sitedeki bağımsız bölüm sayısı (SABIT_SAYI üst sınırı). Saf; hata metni kullanıcıya gösterilir.
 * Kullanılmayan alanlar null'a çekilir (KANUNI iken sabit sayı/oran saklanmaz).
 */
export function genelKurulAyariDogrula(g: Partial<GenelKurulSiteAyari> | null | undefined, toplamBolum: number): { ok: true; ayar: GenelKurulSiteAyari } | { ok: false; hata: string } {
  const periyot = g?.genelKurulPeriyot;
  if (periyot !== "YILLIK" && periyot !== "IKI_YILLIK") return { ok: false, hata: "Olağan toplantı sıklığı: her yıl ya da 2 yılda bir seçin." };
  const mod = g?.nisapModu;
  if (mod === "KANUNI") return { ok: true, ayar: { genelKurulPeriyot: periyot, nisapModu: "KANUNI", nisapSabitSayi: null, nisapOzelYuzde: null } };
  if (mod === "SABIT_SAYI") {
    const n = g?.nisapSabitSayi;
    if (typeof n !== "number" || !Number.isInteger(n) || n < 1) return { ok: false, hata: "Yönetim planındaki sayıyı 1 ya da daha büyük bir tam sayı olarak yazın." };
    if (n > toplamBolum) return { ok: false, hata: `Sayı, sitedeki toplam bölüm sayısından (${toplamBolum}) fazla olamaz.` };
    return { ok: true, ayar: { genelKurulPeriyot: periyot, nisapModu: "SABIT_SAYI", nisapSabitSayi: n, nisapOzelYuzde: null } };
  }
  if (mod === "OZEL_ORAN") {
    const y = g?.nisapOzelYuzde;
    if (typeof y !== "number" || !Number.isInteger(y) || y < 1 || y > 100) return { ok: false, hata: "Oran 1 ile 100 arasında tam sayı olmalı (ör. 40 = yüzde 40)." };
    return { ok: true, ayar: { genelKurulPeriyot: periyot, nisapModu: "OZEL_ORAN", nisapSabitSayi: null, nisapOzelYuzde: y } };
  }
  return { ok: false, hata: "Toplantı nisabı seçimi geçersiz." };
}

/** Site ayarı -> nisapHesapla ayarı (yalnız nisap alanları; diğer ayarlar varsayılan kalır). */
export function nisapAyariOlustur(a: Partial<GenelKurulSiteAyari> | null | undefined): Partial<Ayar> {
  if (a?.nisapModu === "SABIT_SAYI" && a.nisapSabitSayi) return { toplantiNisabiModu: "SABIT_SAYI", toplantiNisabiSayi: a.nisapSabitSayi };
  if (a?.nisapModu === "OZEL_ORAN" && a.nisapOzelYuzde) return { toplantiNisabiModu: "OZEL_ORAN", toplantiNisabiYuzde: a.nisapOzelYuzde };
  return { toplantiNisabiModu: "KANUNI" };
}
