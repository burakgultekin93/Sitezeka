import { bankaBekleyen, borcluDaireler, daireOzeti, eksikYukumlulukler, genelKurulDurumu, hatirlatmaTaslagi, tahsilatOzeti } from "./araclar.js";
import type { AracAdi, AracSonucu, AsistanVeri, Ton } from "./tipler.js";

export const ARAC_ADLARI: AracAdi[] = ["borclu_daireler", "daire_ozeti", "eksik_yukumlulukler", "tahsilat_ozeti", "banka_bekleyen", "hatirlatma_taslagi", "genel_kurul_durumu"];

const tamsayi = (v: unknown, min: number, max: number): number | undefined =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : undefined;
const metin = (v: unknown): string | undefined => (typeof v === "string" && v.length > 0 && v.length < 40 ? v : undefined);

/** Araç adı + (güvenilmeyen) girdi -> doğrulanmış çağrı. LLM çıktısı da buradan geçer. */
function temiz<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}

export function aracCalistir(veri: AsistanVeri, arac: string, girdi: Record<string, unknown>, demoMode = false): AracSonucu {
  switch (arac as AracAdi) {
    case "borclu_daireler": {
      const blok = metin(girdi.blok);
      return borcluDaireler(veri, temiz({
        blok: blok && /^[A-Za-z]$/.test(blok) ? blok.toUpperCase() : undefined,
        minAy: tamsayi(girdi.minAy ?? girdi.min_ay, 0, 120),
        minTutarKurus: tamsayi(girdi.minTutarKurus ?? girdi.min_tutar_kurus, 0, 1e12),
        enCok: tamsayi(girdi.enCok ?? girdi.en_cok, 1, 200),
      }));
    }
    case "daire_ozeti": return daireOzeti(veri, { daire: metin(girdi.daire) ?? "" });
    case "eksik_yukumlulukler": {
      const ay = metin(girdi.ay);
      return eksikYukumlulukler(veri, temiz({ ay: ay && /^\d{4}-(0[1-9]|1[0-2])$/.test(ay) ? ay : undefined }));
    }
    case "tahsilat_ozeti": {
      const d = metin(girdi.donem);
      return tahsilatOzeti(veri, { donem: d && /^\d{4}-(0[1-9]|1[0-2])$/.test(d) ? d : undefined });
    }
    case "banka_bekleyen": return bankaBekleyen(veri);
    case "genel_kurul_durumu": return genelKurulDurumu(veri);
    case "hatirlatma_taslagi": {
      const dl = Array.isArray(girdi.daireler) ? girdi.daireler.filter((x): x is string => typeof x === "string").slice(0, 100) : [];
      const ton: Ton = girdi.ton === "RESMI" ? "RESMI" : "NAZIK";
      return hatirlatmaTaslagi(veri, { daireler: dl, ton, demoMode });
    }
    default:
      throw new Error(`Bilinmeyen araç: ${arac}`);
  }
}
