import { createHash } from "node:crypto";
import demoCevaplar from "../demo-cevaplar.json" with { type: "json" };
import { faturaAiIstegiOlustur, faturaYanitiDogrula, FaturaYanitHatasi, type FaturaAiIstemci } from "./ai.js";
import { faturaDogrula } from "./dogrula.js";
import type { FaturaGorseli, FaturaTaslagi, MevcutFatura, Uyari } from "./tipler.js";

export interface FaturaOkuSecenek {
  demoMode: boolean;
  /** Gerçek Claude istemcisi (henüz yazılmadı). demoMode=false iken zorunlu. */
  istemci?: FaturaAiIstemci;
  /** Claude model adı (ayar; sabit yazılmaz). demoMode=false iken zorunlu. */
  model?: string;
  /** Mükerrer kontrolü için mevcut faturalar. */
  mevcutFaturalar?: MevcutFatura[];
}

export function gorselHash(g: FaturaGorseli): string {
  return createHash("sha256").update(g.icerik).digest("hex");
}

type DemoKayit = Omit<FaturaTaslagi, "uyarilar"> & { ad: string; notlar?: string[] };

function demoBul(g: FaturaGorseli): DemoKayit | null {
  const tablo = demoCevaplar.cevaplar as Record<string, DemoKayit>;
  const hashle = tablo[gorselHash(g)];
  if (hashle) return hashle;
  const ad = g.ad.split(/[\\/]/).pop()?.toLowerCase();
  return Object.values(tablo).find((k) => k.ad.toLowerCase() === ad) ?? null;
}

export function okunamadiSonucu(mesaj: string): FaturaTaslagi {
  return {
    tedarikci: null, faturaTuru: null, donemBaslangic: null, donemBitis: null, sonOdemeTarihi: null,
    tutarKurus: null, aboneNo: null, alanGuven: {},
    uyarilar: [{ kod: "OKUNAMADI", seviye: "UYARI", mesaj }],
  };
}

/**
 * Fatura görselinden alanları okur; kaydı değiştirmez (taslak). Demo asla fırlatmaz.
 * Gerçek modda istemci/model yoksa fırlatır; yanıt geçersizse "okunamadı, elle girin" döner.
 */
export async function faturaOku(gorsel: FaturaGorseli, secenek: FaturaOkuSecenek): Promise<FaturaTaslagi> {
  const mevcut = secenek.mevcutFaturalar ?? [];
  let govde: Omit<FaturaTaslagi, "uyarilar">;
  const ekUyari: Uyari[] = [];

  if (secenek.demoMode) {
    const k = demoBul(gorsel);
    if (!k) return okunamadiSonucu("Fatura okunamadı, lütfen alanları elle girin (demoda örnek faturalardan birini deneyin).");
    const { ad: _ad, notlar, ...d } = k;
    govde = { ...d, alanGuven: { ...d.alanGuven } };
    for (const n of notlar ?? []) ekUyari.push({ kod: "AI_NOTU", seviye: "UYARI", mesaj: n });
  } else {
    if (!secenek.istemci) throw new Error("Gerçek AI istemcisi tanımlı değil (DEMO_MODE=false için istemci gerekli).");
    if (!secenek.model) throw new Error("Claude model adı ayarı gerekli (DEMO_MODE=false).");
    try {
      const ham = await secenek.istemci(faturaAiIstegiOlustur(gorsel, { model: secenek.model }));
      const { taslak, notlar } = faturaYanitiDogrula(ham);
      govde = taslak;
      for (const n of notlar) ekUyari.push({ kod: "AI_NOTU", seviye: "UYARI", mesaj: n });
    } catch (e) {
      if (e instanceof FaturaYanitHatasi) return okunamadiSonucu(`Yanıt doğrulanamadı (${e.message}); alanları elle girin.`);
      throw e;
    }
  }
  const sonuc: FaturaTaslagi = { ...govde, uyarilar: [] };
  sonuc.uyarilar = [...ekUyari, ...faturaDogrula(sonuc, mevcut)];
  return sonuc;
}
