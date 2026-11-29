// Rapor dönem seçici: yalnız tarih dizgesi hesabı (ISO). Para/hesap yok.
export const DONEM_SECENEKLERI = [
  { v: "bu-ay", ad: "Bu ay" },
  { v: "gecen-ay", ad: "Geçen ay" },
  { v: "son-6-ay", ad: "Son 6 ay" },
  { v: "bu-yil", ad: "Bu yıl" },
  { v: "ozel", ad: "Özel" },
] as const;
export type DonemKodu = (typeof DONEM_SECENEKLERI)[number]["v"];

const iso = (y: number, m: number, d: number) => `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const ayGunSayisi = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

export function donemHesapla(kod: string | undefined, bugun: string, ozelBas?: string, ozelBit?: string): { kod: DonemKodu; baslangic: string; bitis: string } {
  const [y = 2026, m = 1] = bugun.split("-").map(Number);
  switch (kod) {
    case "gecen-ay": {
      const gy = m === 1 ? y - 1 : y, gm = m === 1 ? 12 : m - 1;
      return { kod: "gecen-ay", baslangic: iso(gy, gm, 1), bitis: iso(gy, gm, ayGunSayisi(gy, gm)) };
    }
    case "son-6-ay": {
      const t = m - 5;
      const by = t < 1 ? y - 1 : y, bm = t < 1 ? t + 12 : t;
      return { kod: "son-6-ay", baslangic: iso(by, bm, 1), bitis: bugun };
    }
    case "bu-yil": return { kod: "bu-yil", baslangic: iso(y, 1, 1), bitis: bugun };
    case "ozel": {
      const gecerli = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
      return { kod: "ozel", baslangic: gecerli(ozelBas) ? ozelBas! : iso(y, m, 1), bitis: gecerli(ozelBit) ? ozelBit! : bugun };
    }
    default: return { kod: "bu-ay", baslangic: iso(y, m, 1), bitis: bugun };
  }
}
