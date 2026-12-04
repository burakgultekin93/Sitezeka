// KVKK ortak sabitler ve saf yardımcılar (istemci + sunucu; DB yok).
export const AYDINLATMA_SURUM = "0.1"; // kvkkDegerler().surum "0.1 (taslak)" ile aynı; "Sakinlere yayınla" sürümü artırır
export const RIZA_KODLARI = ["R-1", "R-2", "R-3"] as const;
export type RizaKodu = (typeof RIZA_KODLARI)[number];
export const TALEP_TURLERI = [
  { kod: "BILGI", ad: "Verilerimin işlenip işlenmediğini öğrenmek / bilgi almak" },
  { kod: "AKTARIM", ad: "Verilerimin aktarıldığı kişileri öğrenmek" },
  { kod: "DUZELTME", ad: "Eksik/yanlış verinin düzeltilmesi" },
  { kod: "SILME", ad: "Verilerimin silinmesi / yok edilmesi" },
  { kod: "ITIRAZ", ad: "İtiraz / zararın giderilmesi" },
  { kod: "DIGER", ad: "Diğer" },
] as const;
export const YANIT_SABLONLARI = ["Y-1", "Y-2", "Y-3", "Y-4", "Y-5", "Y-6"] as const;
export const YASAL_SURE_GUN = 30; // m.13 (DOĞRULANMADI; avukat teyidi)

const GUN_MS = 86_400_000;
/** alinma gününe 30 takvim günü ekler (UTC; ay sonu/şubat güvenli). */
export function sonTarihHesapla(alinma: Date, gun: number = YASAL_SURE_GUN): Date {
  const d = new Date(Date.UTC(alinma.getUTCFullYear(), alinma.getUTCMonth(), alinma.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + gun);
  return d;
}
/** Bugünden son tarihe kalan gün (geçmişse negatif). */
export function kalanGun(sonTarih: Date, bugun: Date): number {
  const a = Date.UTC(sonTarih.getUTCFullYear(), sonTarih.getUTCMonth(), sonTarih.getUTCDate());
  const b = Date.UTC(bugun.getUTCFullYear(), bugun.getUTCMonth(), bugun.getUTCDate());
  return Math.round((a - b) / GUN_MS);
}
