// Telefon normalleştirme (edge/script güvenli; next/headers yok). lib/oturum.ts yeniden dışa aktarır.
/** "0555 000 00 01", "+90 555 000 00 01", "5550000001" -> "05550000001"; geçersizse null. */
export function telefonNormallestir(t: string): string | null {
  let d = String(t ?? "").replace(/\D/g, "");
  if (d.startsWith("90") && d.length === 12) d = d.slice(1);
  if (d.length === 10 && d.startsWith("5")) d = "0" + d;
  return /^05\d{9}$/.test(d) ? d : null;
}
