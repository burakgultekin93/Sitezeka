import type { BeklenenOlay, Periyot, Yukumluluk } from "./tipler.js";
import { ayinGunSayisi, donemMetni, iso, tarihAyristir } from "./tarih.js";

const ADIM: Record<Exclude<Periyot, "MEVSIMLIK">, number> = {
  AYLIK: 1, IKI_AYLIK: 2, UC_AYLIK: 3, ALTI_AYLIK: 6, YILLIK: 12, IKI_YILLIK: 24,
};

function vadeTarihi(y: number, a: number, vg: Yukumluluk["vadeGunu"]): string {
  const son = ayinGunSayisi(y, a);
  if (vg === "SON_GUN") return iso(y, a, son);
  if (!Number.isInteger(vg) || vg < 1 || vg > 31) throw new Error(`Geçersiz vade günü: ${vg}`);
  return iso(y, a, Math.min(vg, son));
}

/**
 * Yükümlülüğün [baslangic, bitis] (dahil) aralığındaki beklenen vadelerini üretir.
 * Dönem = vade ayı. Yükümlülüğün kendi baslangic ayından önceki ve bitis tarihinden sonraki vadeler üretilmez.
 */
export function donemleriUret(yuk: Yukumluluk, baslangic: string, bitis: string): BeklenenOlay[] {
  if (yuk.aktif === false) return [];
  tarihAyristir(baslangic); tarihAyristir(bitis);
  const yb = tarihAyristir(yuk.baslangic);
  const alt = baslangic > yuk.baslangic.slice(0, 8) + "01" ? baslangic : yuk.baslangic.slice(0, 8) + "01";
  const ust = yuk.bitis && yuk.bitis < bitis ? yuk.bitis : bitis;
  if (alt > ust) return [];

  const ilkIndeks = yb.y * 12 + (yb.a - 1);
  const a0 = tarihAyristir(alt), a1 = tarihAyristir(ust);
  const bas = a0.y * 12 + (a0.a - 1), son = a1.y * 12 + (a1.a - 1);

  let aylar: ((i: number) => boolean);
  if (yuk.periyot === "MEVSIMLIK") {
    const set = new Set(yuk.aylar ?? []);
    if (set.size === 0 || [...set].some((x) => !Number.isInteger(x) || x < 1 || x > 12)) {
      throw new Error(`MEVSIMLIK periyot için geçerli aylar gerekli: ${yuk.id}`);
    }
    aylar = (i) => set.has((i % 12) + 1);
  } else {
    const adim = ADIM[yuk.periyot];
    aylar = (i) => (i - ilkIndeks) % adim === 0;
  }

  const sonuc: BeklenenOlay[] = [];
  for (let i = Math.max(bas, ilkIndeks); i <= son; i++) {
    if (!aylar(i)) continue;
    const y = Math.floor(i / 12), a = (i % 12) + 1;
    const vade = vadeTarihi(y, a, yuk.vadeGunu);
    if (vade < baslangic || vade > ust) continue;
    sonuc.push({ yukumlulukId: yuk.id, donem: donemMetni(y, a), vade });
  }
  return sonuc;
}
