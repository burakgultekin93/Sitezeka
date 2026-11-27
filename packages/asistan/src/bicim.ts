/** Kuruş -> "15.850,73 TL". Yalnızca tamsayı aritmetiği. */
export function tl(kurus: number): string {
  const neg = kurus < 0;
  const k = Math.abs(Math.trunc(kurus));
  const lira = Math.floor(k / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${neg ? "-" : ""}${lira},${String(k % 100).padStart(2, "0")} TL`;
}
export const tarihTR = (iso: string): string => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export const donemAdi = (d: string): string => `${AYLAR[Number(d.slice(5, 7)) - 1] ?? d} ${d.slice(0, 4)}`;
export function oncekiDonem(d: string): string {
  let y = Number(d.slice(0, 4)); let m = Number(d.slice(5, 7)) - 1;
  if (m < 1) { m = 12; y -= 1; }
  return `${y}-${String(m).padStart(2, "0")}`;
}
export function dogalSira(a: string, b: string): number {
  const [ab, an] = a.split("-"); const [bb, bn] = b.split("-");
  return (ab ?? "").localeCompare(bb ?? "") || Number(an) - Number(bn);
}
/** "b3", "B 3", "b-03" -> "B-3" */
export function daireKoduNormalize(s: string): string | null {
  const m = /^\s*([A-Za-z])\s*-?\s*0*(\d{1,3})\s*$/.exec(s);
  return m ? `${m[1]!.toUpperCase()}-${m[2]}` : null;
}
