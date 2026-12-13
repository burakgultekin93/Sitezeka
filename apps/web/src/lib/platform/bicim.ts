// B6: yalnız biçim (hesap yok). ISO an -> İstanbul tarihi.
export const tarihTR = (iso: string | null | undefined): string => (iso ? new Date(iso).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" }) : "—");
export const tarihSaatTR = (iso: string | null | undefined): string => (iso ? new Date(iso).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "short", timeStyle: "short" }) : "—");
export const kalanMetni = (g: number | null): string => (g === null ? "—" : g === 0 ? "bugün bitiyor" : `${g} gün`);
export const EYLEM_ADI: Record<string, string> = {
  ABONELIK_AKTIF: "Aktive edildi", DENEME_UZAT: "Deneme uzatıldı", ASKIYA_AL: "Askıya alındı", YENIDEN_AC: "Yeniden açıldı",
  ODEME_ONAY: "Ödeme onaylandı", ODEME_RED: "Ödeme reddedildi", SITE_AD_DEGISTIR: "Site adı değiştirildi", FATURA_DAIRE_AYARLA: "Faturalanan daire sayısı ayarlandı", FIYAT_EKLE: "Fiyat satırı eklendi", INDIRIM_TANIMLA: "İndirim tanımlandı", INDIRIM_KALDIR: "İndirim kaldırıldı", PLATFORM_GIRIS: "Platform girişi", YONETICIYE_DEVIR: "Yöneticiye devredildi", OTOMATIK_GECIS: "Otomatik geçiş",
};
