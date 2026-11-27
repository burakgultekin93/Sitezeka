/** Sahte demo verisi (G-16'da veritabanına geçecek). Gerçek kişi/telefon/IBAN yok. */
import type { Borc, Odeme } from "@sitezeka/hesap";

export const SITE_ADI = "Kalevar Demo Sitesi";
export const BUGUN = "2026-11-28";

export interface Daire {
  id: string; // "A-1"
  blok: "A" | "B" | "C";
  no: number;
  sakin: string;
  aidatKurus: number;
  odenenAy: number; // Haziran'dan itibaren kaç aidat ödendi
  yakitKurus: number;
  yakitOdendi: boolean;
  demirbasKurus: number;
  demirbasOdendi: boolean;
}

const sakinler = ["Deniz Yurt", "Ece Karaca", "Mert Aydoğan", "Selin Toprak", "Kaan Erdem", "Pınar Sezer", "Onur Başar", "Gül Tuncer", "Bora Işık", "Naz Koral", "Arda Ümit", "Su Demirci"];
// [blok, no, aidat, odenenAy, yakıtÖdendi, demirbaşÖdendi]
const ozet: [Daire["blok"], number, number, number, boolean, boolean][] = [
  ["A", 1, 185000, 6, true, true],
  ["A", 2, 185000, 6, true, true],
  ["A", 3, 210000, 4, false, true],
  ["A", 4, 210000, 6, true, true],
  ["B", 1, 185000, 3, false, false],
  ["B", 2, 185000, 6, true, true],
  ["B", 3, 240000, 5, true, false],
  ["B", 12, 240000, 2, false, false],
  ["C", 1, 185000, 6, true, true],
  ["C", 2, 210000, 6, false, true],
  ["C", 3, 210000, 5, true, true],
  ["C", 4, 240000, 6, true, true],
];

export const daireler: Daire[] = ozet.map(([blok, no, aidatKurus, odenenAy, yakitOdendi, demirbasOdendi], i) => ({
  id: `${blok}-${no}`,
  blok,
  no,
  sakin: sakinler[i] ?? "Sakin",
  aidatKurus,
  odenenAy,
  yakitKurus: 62500,
  yakitOdendi,
  demirbasKurus: 120000,
  demirbasOdendi,
}));

const AIDAT_VADELERI = ["2026-06-15", "2026-07-15", "2026-08-15", "2026-09-15", "2026-10-15", "2026-11-15"];

export function daireBorclariOdemeleri(d: Daire): { borclar: Borc[]; odemeler: Odeme[] } {
  const borclar: Borc[] = AIDAT_VADELERI.map((vade, i) => ({ id: `${d.id}-aidat-${i + 1}`, kalem: "AIDAT", anaparaKurus: d.aidatKurus, vade }));
  borclar.push({ id: `${d.id}-yakit-1`, kalem: "YAKIT", anaparaKurus: d.yakitKurus, vade: "2026-10-20" });
  borclar.push({ id: `${d.id}-yakit-2`, kalem: "YAKIT", anaparaKurus: d.yakitKurus, vade: "2026-11-20" });
  borclar.push({ id: `${d.id}-demirbas-1`, kalem: "DEMIRBAS", anaparaKurus: d.demirbasKurus, vade: "2026-09-30" });
  const odemeler: Odeme[] = AIDAT_VADELERI.slice(0, d.odenenAy).map((tarih) => ({ tarih, tutarKurus: d.aidatKurus }));
  if (d.yakitOdendi) odemeler.push({ tarih: "2026-11-21", tutarKurus: d.yakitKurus * 2 });
  if (d.demirbasOdendi) odemeler.push({ tarih: "2026-10-02", tutarKurus: d.demirbasKurus });
  return { borclar, odemeler };
}

export function daireBul(id: string): Daire | undefined {
  return daireler.find((d) => d.id.toLowerCase() === id.toLowerCase());
}

/** Son 6 ay: tahakkuk (borçlandırılan) ve tahsil edilen, kuruş. */
export const tahsilatSeri = [
  { ay: "2026-06", tahakkukKurus: 2540000, tahsilKurus: 2350000 },
  { ay: "2026-07", tahakkukKurus: 2540000, tahsilKurus: 2290000 },
  { ay: "2026-08", tahakkukKurus: 2540000, tahsilKurus: 2410000 },
  { ay: "2026-09", tahakkukKurus: 2900000, tahsilKurus: 2475000 },
  { ay: "2026-10", tahakkukKurus: 3150000, tahsilKurus: 2760000 },
  { ay: "2026-11", tahakkukKurus: 3150000, tahsilKurus: 2520000 },
];

export const bugunGorevleri = {
  eksikYukumluluk: 3,
  bankaEslesmeBekleyen: 12,
  eksikFatura: 2,
};
