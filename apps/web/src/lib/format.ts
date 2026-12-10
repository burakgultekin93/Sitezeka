/**
 * Yalnızca biçim: kuruş (tamsayı) -> "1.234,57 ₺". Aritmetik yok, float yok.
 * Hesap mantığı packages/hesap içindedir.
 */
export function paraBicim(kurus: number): string {
  if (!Number.isInteger(kurus)) throw new Error("Tutar kuruş cinsinden tamsayı olmalı");
  const eksi = kurus < 0 ? "-" : "";
  const mutlak = String(Math.abs(kurus)).padStart(3, "0");
  const lira = mutlak.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${eksi}${lira},${mutlak.slice(-2)} ₺`;
}

/** "2026-11-28" -> "28.11.2026" */
export function tarihBicim(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

/** "2026-11" veya "2026-11-28" -> "Kasım 2026" */
export function ayBicim(iso: string): string {
  const [y, m] = iso.split("-");
  return `${AYLAR[Number(m) - 1]} ${y}`;
}
export function kisaAy(iso: string): string {
  return (AYLAR[Number(iso.split("-")[1]) - 1] ?? "").slice(0, 3);
}

export const KALEM_ADI: Record<string, string> = {
  AIDAT: "Aidat",
  YAKIT: "Yakıt",
  DEMIRBAS: "Demirbaş",
  ELEKTRIK: "Elektrik",
  SU: "Su",
  DOGALGAZ: "Doğalgaz",
  DIGER: "Diğer gider",
  ISLETME_AVANSI: "İşletme avansı",
  CEZAI_SART: "Cezai şart (kural ihlali bedeli)",
};

/** Kuruş -> giriş kutusu metni "4.872,35" (₺ işareti yok). */
export function tutarMetni(kurus: number): string {
  return paraBicim(kurus).replace(" ₺", "");
}

/** "4.872,35" / "4872,35" / "4872.35" -> kuruş (tamsayı) ya da geçersizse null. Float kullanmaz. */
export function tutarMetniniCevir(metin: string): number | null {
  let m = metin.replace(/[₺\s]/g, "");
  if (m === "") return null;
  if (/,\d{1,2}$/.test(m)) m = m.replace(/\./g, "");
  else if (/\.\d{1,2}$/.test(m) && !/,/.test(m)) m = m.replace(/\.(\d{1,2})$/, ",$1");
  else m = m.replace(/\./g, "");
  const e = /^(\d{1,9})(?:,(\d{1,2}))?$/.exec(m);
  if (!e) return null;
  return Number(e[1]) * 100 + Number((e[2] ?? "").padEnd(2, "0") || "0");
}

/** 88.7 -> "%88,7" (tr-TR ondalık virgül). Yalnız biçim. */
export function yuzdeBicim(oran: number): string {
  return `%${String(oran).replace(".", ",")}`;
}
