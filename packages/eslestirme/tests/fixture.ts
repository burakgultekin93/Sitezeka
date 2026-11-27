import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ekstreOku } from "../src/ekstre.js";
import type { AcikTahakkuk, Baglam, DaireBilgi, EkstreSatiri } from "../src/tipler.js";

const veri = join(dirname(fileURLToPath(import.meta.url)), "../../../demo-dosyalar/demo-veri");
const oku = (d: string) => JSON.parse(readFileSync(join(veri, d), "utf8"));

export const csv = readFileSync(join(veri, "banka-ekstresi.csv"), "utf8");
export const satirlar: EkstreSatiri[] = ekstreOku(csv);
export const cevap = oku("banka-ekstresi-cevap.json").satirlar as Array<{
  satir: number; tur: string; beklenenDaireId: string | null; kategori: string;
}>;

const kisiler = oku("kisiler.json").kisiler as Array<{ ad: string; soyad: string; rol: string; daireId: string }>;
const tahakkuklar = oku("tahakkuklar.json").tahakkuklar as Array<{
  id: string; daireId: string; kalemKod: string; donem: string; tutar: number;
}>;
const odemeler = oku("odemeler.json").odemeler as Array<{
  daireId: string; tarih: string; mahsup: Array<{ tahakkukId: string; tur: string; tutar: number }>;
}>;

export const daireler: DaireBilgi[] = [...new Set(tahakkuklar.map((t) => t.daireId))].map((kod) => {
  const [blok, no] = kod.split("-") as [string, string];
  return {
    kod, blok, no,
    kisiler: kisiler.filter((k) => k.daireId === kod).map((k) => ({
      ad: k.ad, soyad: k.soyad, rol: k.rol === "malik" ? ("malik" as const) : ("kiraci" as const),
    })),
  };
});

/** Satır tarihinden ÖNCE yapılmış ödemeler düşüldükten sonra kalan açık anapara (cevap anahtarı kullanılmaz). */
export function baglamKur(tarih: string): Baglam {
  const odenen = new Map<string, number>();
  for (const o of odemeler) {
    if (o.tarih >= tarih) continue;
    for (const m of o.mahsup) if (m.tur === "ANAPARA") odenen.set(m.tahakkukId, (odenen.get(m.tahakkukId) ?? 0) + m.tutar);
  }
  const acik: AcikTahakkuk[] = [];
  for (const t of tahakkuklar) {
    if (t.donem > tarih.slice(0, 7)) continue;
    const kalan = t.tutar - (odenen.get(t.id) ?? 0);
    if (kalan > 0) acik.push({ daire: t.daireId, kalem: t.kalemKod, donem: t.donem, tutarKurus: kalan });
  }
  return { daireler, acikTahakkuklar: acik };
}
