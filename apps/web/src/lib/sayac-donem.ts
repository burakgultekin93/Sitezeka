// Sayaç ekranı dönem listesi (saf). Canlı dönem = bugünün ayı; sekmeler: canlı dönem + geriye 12 ay + okuması olan dönemler.
// Demo (sabit bugün 2026-11-28): Kasım kapanmış sayılır, canlı deneme dönemi bir sonraki aydır (2026-12); demo senaryosu bozulmaz.

const AY = /^\d{4}-(0[1-9]|1[0-2])$/;
export const donemGecerli = (d: string | undefined): d is string => !!d && AY.test(d);

/** "2026-12" + n ay. */
export function donemEkle(donem: string, n: number): string {
  const t = Number(donem.slice(0, 4)) * 12 + (Number(donem.slice(5, 7)) - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
}

export function sayacDonemleri(bugun: string, demo: boolean, okumaDonemleri: string[] = []): { donemler: string[]; canli: string } {
  const buAy = bugun.slice(0, 7);
  const canli = demo ? donemEkle(buAy, 1) : buAy;
  const kume = new Set<string>([canli]);
  for (let i = 1; i <= 12; i++) kume.add(donemEkle(canli, -i));
  for (const d of okumaDonemleri) if (donemGecerli(d)) kume.add(d);
  return { donemler: [...kume].sort(), canli };
}
