import demoCevaplar from "../demo-cevaplar.json" with { type: "json" };
import { demoAnahtar } from "./anahtar.js";
import { daireKodlariBul } from "./kurallar.js";
import { aiIstegiOlustur, type AiCevap, type AiIstek, type AiIstemci } from "./maske.js";
import { benzer, tokenlar } from "./normalize.js";
import { AI_GUVEN_TAVANI, type Baglam, type EkstreSatiri, type Oneri } from "./tipler.js";

export interface AiSecenekleri {
  demoMode: boolean;
  /** Gerçek Claude istemcisi (henüz yazılmadı). demoMode=false iken zorunlu. */
  istemci?: AiIstemci;
}

interface DemoKayit { daire: string; kalem?: string; donem?: string; guven: number; neden: string }

/** Yapay zekâya gidecek adaylar: kod, ad ya da tutar sinyali olan daireler (isim paylaşılmaz). */
function adaylariBul(s: EkstreSatiri, baglam: Baglam): string[] {
  const set = new Set(daireKodlariBul(s.aciklama, baglam.daireler));
  const tk = tokenlar(s.aciklama);
  for (const d of baglam.daireler) {
    if (d.kisiler.some((k) => [...tokenlar(k.ad), ...tokenlar(k.soyad)].some((x) => tk.some((t) => benzer(t, x))))) set.add(d.kod);
  }
  for (const a of baglam.acikTahakkuklar) if (a.tutarKurus === s.tutarKurus) set.add(a.daire);
  return [...set].sort().slice(0, 12);
}

/**
 * Kuralın bulamadığı / düşük güvenli satırlar için öneri. Hiçbir kaydı değiştirmez.
 * Dönen harita: satır sırası -> öneri (eşleşme yoksa kayıt yok). Güven her zaman AI_GUVEN_TAVANI ile kırpılır.
 */
export async function aiEslestir(
  satirlar: EkstreSatiri[],
  baglam: Baglam,
  secenek: AiSecenekleri,
): Promise<Map<number, Oneri>> {
  const sonuc = new Map<number, Oneri>();
  let cevaplar: AiCevap[];
  if (secenek.demoMode) {
    const tablo = demoCevaplar.cevaplar as Record<string, DemoKayit | null>;
    cevaplar = satirlar.flatMap((s): AiCevap[] => {
      const k = tablo[demoAnahtar(s)];
      return k ? [{ sira: s.sira, daire: k.daire, kalem: k.kalem, donem: k.donem, guven: k.guven, neden: k.neden }] : [];
    });
  } else {
    if (!secenek.istemci) throw new Error("Gerçek AI istemcisi tanımlı değil (DEMO_MODE=false için istemci gerekli).");
    const istekler: AiIstek[] = satirlar.map((s) => aiIstegiOlustur(s, baglam, adaylariBul(s, baglam)));
    cevaplar = await secenek.istemci(istekler);
  }
  const bilinen = new Set(baglam.daireler.map((d) => d.kod));
  for (const c of cevaplar) {
    if (!c.daire || !bilinen.has(c.daire)) continue;
    sonuc.set(c.sira, {
      tur: "TAHSILAT", daire: c.daire, kalem: c.kalem, donem: c.donem,
      guven: Math.max(0, Math.min(AI_GUVEN_TAVANI, Math.round(c.guven))),
      nedenler: [c.neden], kaynak: "AI",
    });
  }
  return sonuc;
}
