/** ISO (YYYY-MM-DD) tarih yardımcıları; saat dilimi yok, UTC gün sayısı. */
const RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface Gun { y: number; m: number; d: number }

export function tarihCoz(s: string): Gun | null {
  const k = RE.exec(s);
  if (!k) return null;
  const y = Number(k[1]), m = Number(k[2]), d = Number(k[3]);
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return { y, m, d };
}

export function tarihKarsilastir(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0; // ISO sözlük sırası = tarih sırası (geçerliliği çağıran doğrular)
}

const sonGun = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Ay ekler; gün ay sonunu aşarsa ay sonuna çekilir (31 Aralık + 2 ay = 28/29 Şubat). */
export function ayEkle(s: string, ay: number): string {
  const g = tarihCoz(s);
  if (!g) throw new Error(`Geçersiz tarih: ${s}`);
  const toplam = g.y * 12 + (g.m - 1) + ay;
  const y = Math.floor(toplam / 12), m = (toplam % 12) + 1;
  const d = Math.min(g.d, sonGun(y, m));
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
