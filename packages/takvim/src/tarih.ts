const GUN_MS = 86_400_000;

export function tarihAyristir(t: string): { y: number; a: number; g: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (!m) throw new Error(`Geçersiz tarih: ${t}`);
  const y = Number(m[1]), a = Number(m[2]), g = Number(m[3]);
  if (a < 1 || a > 12 || g < 1 || g > ayinGunSayisi(y, a)) throw new Error(`Geçersiz tarih: ${t}`);
  return { y, a, g };
}

export function ayinGunSayisi(y: number, a: number): number {
  return new Date(Date.UTC(y, a, 0)).getUTCDate();
}

export const iso = (y: number, a: number, g: number): string =>
  `${String(y).padStart(4, "0")}-${String(a).padStart(2, "0")}-${String(g).padStart(2, "0")}`;

export const donemMetni = (y: number, a: number): string => `${String(y).padStart(4, "0")}-${String(a).padStart(2, "0")}`;

export function gunFarki(bas: string, son: string): number {
  const b = tarihAyristir(bas), s = tarihAyristir(son);
  return Math.round((Date.UTC(s.y, s.a - 1, s.g) - Date.UTC(b.y, b.a - 1, b.g)) / GUN_MS);
}

export const AY_ADLARI = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
] as const;

export function donemBasligi(donem: string): string {
  const [y, a] = donem.split("-");
  return `${AY_ADLARI[Number(a) - 1]} ${y}`;
}
