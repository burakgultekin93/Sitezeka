import type { Ayar, Katilim, VekaletSonucu, VekilOzeti } from "./tipler.js";
import { VARSAYILAN_AYAR } from "./tipler.js";

/**
 * Vekil başına sınır (K-19, DOĞRULANMADI): bölüm sayısı ≤ eşik (40) ise 2; aksi halde
 * floor(N*yüzde/100), en az 1 (ONAY-GK-6 yuvarlama: aşağı).
 */
export function vekilSiniri(toplamOy: number, ayar: Partial<Ayar> = {}): number {
  const a = { ...VARSAYILAN_AYAR, ...ayar };
  if (toplamOy <= a.vekaletKucukYapiEsigi) return a.vekaletKucukYapiSiniri;
  return Math.max(1, Math.floor((toplamOy * a.vekaletYuzde) / 100));
}

/**
 * Vekil sınırı kontrolü. Katılım sırası korunur; sınırı aşan vekâletler (listedeki son olanlar) düşer.
 * Hangisinin düşeceğini kullanıcı seçecekse çağıran, katilimlar dizisini istediği sırada verir.
 */
export function vekaletKontrol(katilimlar: Katilim[], toplamOy: number, ayar: Partial<Ayar> = {}): VekaletSonucu {
  const sinir = vekilSiniri(toplamOy, ayar);
  const gorulen = new Set<string>();
  const gruplar = new Map<string, string[]>();
  for (const k of katilimlar) {
    if (!k.vekilId || gorulen.has(k.daireId)) continue;
    gorulen.add(k.daireId);
    const l = gruplar.get(k.vekilId) ?? [];
    l.push(k.daireId);
    gruplar.set(k.vekilId, l);
  }
  const vekiller: VekilOzeti[] = [];
  const dusen: string[] = [];
  const hatalar: string[] = [];
  for (const [vekilId, daireler] of gruplar) {
    const sayilan = Math.min(sinir, daireler.length);
    const dusenler = daireler.slice(sayilan);
    vekiller.push({ vekilId, toplam: daireler.length, sayilan, asan: dusenler.length, dusenDaireler: dusenler });
    dusen.push(...dusenler);
    if (dusenler.length > 0) {
      hatalar.push(
        `Vekil ${vekilId}: ${daireler.length} bölüm adına vekil; sınır ${sinir}. ${dusenler.length} vekâlet sayım dışı (${dusenler.join(", ")}). ` +
          `Hangi vekâletin düşeceği kullanıcıya sorulmalıdır (K-19, kaynağı kontrol edin).`,
      );
    }
  }
  return { sinir, vekiller, dusenDaireler: dusen, hatalar };
}
