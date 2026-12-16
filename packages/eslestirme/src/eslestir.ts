import { aiEslestir, type AiSecenekleri } from "./ai.js";
import { kuralEslestir } from "./kurallar.js";
import { YUKSEK_ESIK, type Baglam, type EkstreSatiri, type Oneri, type SatirSonucu } from "./tipler.js";

export function durumBelirle(o: Oneri | null): SatirSonucu["durum"] {
  if (!o) return "ESLESMEDI";
  return o.guven >= YUKSEK_ESIK ? "ONERI_YUKSEK" : "ONERI_DUSUK";
}

/** Yalnızca kural (AI yok). */
export function eslestirKural(satirlar: EkstreSatiri[], baglam: Baglam): SatirSonucu[] {
  return satirlar.map((satir) => {
    const oneri = kuralEslestir(satir, baglam);
    return { satir, oneri, durum: durumBelirle(oneri) };
  });
}

/**
 * Tüm satırlar: önce kural; tahsilat satırında kural yoksa/yüksek değilse AI.
 * AI önerisi yalnızca kuraldan daha yüksek güvenliyse geçer. Kayıt değiştirmez.
 */
export async function eslestir(
  satirlar: EkstreSatiri[],
  baglam: Baglam,
  ai: AiSecenekleri,
): Promise<SatirSonucu[]> {
  const kural = eslestirKural(satirlar, baglam);
  const aiyeGidecek = kural
    .filter((r) => r.satir.tutarKurus > 0 && r.durum !== "ONERI_YUKSEK" && r.oneri?.tur !== "FAIZ_GELIRI")
    .map((r) => r.satir);
  if (aiyeGidecek.length === 0) return kural;
  // RP4-7: AI istemcisi yoksa (DEMO_MODE=false ve anahtar tanımsız) ya da çağrı hata verirse kural önerisiyle devam edilir; ekran kırılmaz.
  if (!ai.demoMode && !ai.istemci) return kural;
  let aiSonuc: Awaited<ReturnType<typeof aiEslestir>>;
  try { aiSonuc = await aiEslestir(aiyeGidecek, baglam, ai); } catch { return kural; }
  return kural.map((r) => {
    const a = aiSonuc.get(r.satir.sira);
    if (!a || (r.oneri && r.oneri.guven >= a.guven)) return r;
    return { ...r, oneri: a, durum: durumBelirle(a) };
  });
}
