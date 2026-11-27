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
};
