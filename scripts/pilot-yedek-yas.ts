// pnpm pilot:yedek-yas [--saat 26] — son yedeğin yaşı. Eşikten eskiyse (ya da hiç yoksa) UYARI yazar, çıkış kodu 1.
// Ortam: YEDEK_DIZIN (varsayılan: <db klasörü>/yedek). Cron: yedekten sonra ve sabahları; günlük özet de aynı işlevi kullanır.
import { readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { argumanlar, dbYoluOku } from "./pilot-ortak";

export const YEDEK_ESIK_SAAT = 26;
const AD = /^sitezeka-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z\.db\.gz\.enc$/;

/** Klasördeki en yeni yedek (dosya adındaki UTC damgasına göre). Yoksa null. */
export function enYeniYedek(dizin: string): { ad: string; yol: string; zaman: Date } | null {
  let en: { ad: string; yol: string; zaman: Date } | null = null;
  let adlar: string[] = [];
  try { adlar = readdirSync(dizin); } catch { return null; }
  for (const ad of adlar) {
    const m = ad.match(AD);
    if (!m) continue;
    const zaman = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!, +m[6]!));
    if (!en || zaman > en.zaman) en = { ad, yol: join(dizin, ad), zaman };
  }
  return en;
}

export interface YedekYasi { var: boolean; ad?: string; yasSaat?: number; eski: boolean; mesaj: string }
export function yedekYasi(dizin: string, simdi = new Date(), esikSaat = YEDEK_ESIK_SAAT): YedekYasi {
  const y = enYeniYedek(dizin);
  if (!y) return { var: false, eski: true, mesaj: `UYARI: ${dizin} içinde hiç yedek yok.` };
  const yasSaat = Math.round(((simdi.getTime() - y.zaman.getTime()) / 3_600_000) * 10) / 10;
  const eski = yasSaat > esikSaat;
  return { var: true, ad: y.ad, yasSaat, eski, mesaj: eski ? `UYARI: son yedek ${yasSaat} saat önce (eşik ${esikSaat} saat): ${y.ad}` : `Son yedek ${yasSaat} saat önce: ${y.ad}` };
}

export const yedekDizini = () => resolve(process.env.YEDEK_DIZIN ?? join(dirname(dbYoluOku()), "yedek"));

if (require.main === module) {
  const { secenek } = argumanlar();
  const r = yedekYasi(yedekDizini(), new Date(), typeof secenek.saat === "string" ? Number(secenek.saat) : YEDEK_ESIK_SAAT);
  console.log(`[yedek-yas] ${r.mesaj}`);
  process.exit(r.eski ? 1 : 0);
}
