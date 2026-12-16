import { HesapHatasi } from "./hata";

/** Tarih = "YYYY-MM-DD" (saat dilimsiz takvim günü). Tüm işlemler UTC gün bazında. */
export type Tarih = string;

export function tarihAyristir(t: Tarih): { y: number; m: number; d: number } {
  const mt = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (!mt) throw new HesapHatasi(`Geçersiz tarih: ${t}`);
  const y = Number(mt[1]);
  const m = Number(mt[2]);
  const d = Number(mt[3]);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new HesapHatasi(`Geçersiz tarih: ${t}`);
  }
  return { y, m, d };
}

function gunNo(t: Tarih): number {
  const { y, m, d } = tarihAyristir(t);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** b - a (gün). Vade günü dahil değil, ödeme günü dahil: gunFarki(vade, odeme). */
export function gunFarki(a: Tarih, b: Tarih): number {
  return gunNo(b) - gunNo(a);
}

function pad(n: number, w = 2): string {
  return String(n).padStart(w, "0");
}

/** Takvim ayı ekle; ay sonuna kırpar (31 Ocak + 1 ay = 28/29 Şubat). */
export function ayEkle(t: Tarih, n: number): Tarih {
  const { y, m, d } = tarihAyristir(t);
  const toplamAy = y * 12 + (m - 1) + n;
  const yy = Math.floor(toplamAy / 12);
  const mm = (toplamAy % 12) + 1;
  const sonGun = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  return `${pad(yy, 4)}-${pad(mm)}-${pad(Math.min(d, sonGun))}`;
}

/** Vadeye n ay eklendiğinde sonuç <= odeme olan en büyük n (>=0). */
export function tamAySayisi(vade: Tarih, odeme: Tarih): number {
  if (gunFarki(vade, odeme) <= 0) return 0;
  let n = 0;
  while (ayEkle(vade, n + 1) <= odeme) n++;
  return n;
}

/** BR-3: "YYYY-AA" dönemine n ay ekler (yıl geçişi dahil; Aralık 2026 + 1 = 2027-01). */
export function donemEkle(donem: string, n: number): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(donem);
  if (!m) throw new Error(`Geçersiz dönem: ${donem}`);
  const toplam = Number(m[1]) * 12 + (Number(m[2]) - 1) + n;
  return `${pad(Math.floor(toplam / 12), 4)}-${pad((toplam % 12) + 1)}`;
}

/** BR-3: iki dönem arasındaki ay farkı (b - a). */
export function donemFarki(a: string, b: string): number {
  const x = (d: string) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5)) - 1;
  return x(b) - x(a);
}
