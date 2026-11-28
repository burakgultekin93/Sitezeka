import { tarihTR } from "./bicim.js";
import { aracCalistir } from "./calistir.js";
import { istekGovdesiOlustur, type ClaudeIstemci } from "./claude.js";
import { niyetCoz, ONERI_SORULARI } from "./niyet.js";
import type { Adim, AracSonucu, AsistanVeri, Cevap } from "./tipler.js";

export interface CevapSecenek {
  demoMode: boolean;
  /** Gerçek mod: Claude istemcisi + model adı (ayardan). */
  istemci?: ClaudeIstemci;
  model?: string;
}

function derle(sonuclar: AracSonucu[], veri: AsistanVeri): Cevap {
  const adimlar: Adim[] = sonuclar.map((s) => ({ arac: s.arac, girdi: s.girdi, ozet: s.ozet }));
  const tabloSonuc = [...sonuclar].reverse().find((s) => s.tablo);
  const taslakSonuc = sonuclar.find((s) => s.taslaklar && s.taslaklar.length > 0);
  const kaynaklar: string[] = [];
  const t = tarihTR(veri.bugun);
  if (sonuclar.some((s) => s.kaynak === "hesap")) kaynaklar.push(`hesap motoru ${t}`);
  if (sonuclar.some((s) => s.kaynak === "takvim")) kaynaklar.push(`takvim motoru ${t}`);
  if (sonuclar.some((s) => s.kaynak === "veri")) kaynaklar.push(`site kayıtları ${t}`);
  // Tablo, taslak adımının yanında borç listesini göstermeli: ilk tabloyu tercih et
  const tablo = sonuclar.find((s) => s.tablo && s.arac !== "hatirlatma_taslagi")?.tablo ?? tabloSonuc?.tablo;
  const ozetler = sonuclar.map((s) => s.ozet);
  if (taslakSonuc) ozetler.push("İncele, Kopyala veya Taslak olarak kaydet; ben hiçbir şey göndermiyorum.");
  return {
    adimlar,
    cevapMetni: ozetler.join(" "),
    filtre: sonuclar.find((s) => s.arac !== "hatirlatma_taslagi")?.filtre ?? sonuclar[0]?.filtre,
    tablo,
    taslaklar: taslakSonuc?.taslaklar,
    kaynaklar,
  };
}

function desteklenmiyor(red?: string): Cevap {
  return {
    adimlar: [],
    cevapMetni: `Bunu henüz yapamıyorum.${red ? ` ${red}` : ""} Şunları deneyebilirsiniz:`,
    kaynaklar: [],
    desteklenmiyor: true,
    oneriler: ONERI_SORULARI,
  };
}

function demoCevap(soru: string, veri: AsistanVeri, demoMode = true): Cevap {
  const plan = niyetCoz(soru, veri.bugun);
  if (!plan.anlasildi || plan.adimlar.length === 0) return desteklenmiyor(plan.red);
  const bloklar = [...new Set(veri.daireler.map((d) => d.blok))].sort();
  const sonuclar: AracSonucu[] = [];
  for (const a of plan.adimlar) {
    const blok = a.girdi.blok;
    if (typeof blok === "string" && !bloklar.includes(blok)) {
      return { ...desteklenmiyor(), cevapMetni: `${blok} bloğu bu sitede yok (bloklar: ${bloklar.join(", ")}). Şunları deneyebilirsiniz:` };
    }
    const girdi = a.oncekidenDaireler ? { ...a.girdi, daireler: sonuclar[sonuclar.length - 1]?.daireKodlari ?? [] } : a.girdi;
    const s = aracCalistir(veri, a.arac, girdi, demoMode);
    if (a.arac === "hatirlatma_taslagi" && a.oncekidenDaireler && (girdi.daireler as string[]).length === 0) continue;
    sonuclar.push(s);
  }
  return derle(sonuclar, veri);
}

/** LLM metnindeki her sayı, araç çıktılarında geçmeli; aksi halde LLM metni atılır. */
export function sayilarDogru(llmMetni: string, izinli: string): boolean {
  const sayilar = llmMetni.match(/\d[\d.,]*\d|\d/g) ?? [];
  return sayilar.every((s) => izinli.includes(s));
}

async function gercekCevap(soru: string, veri: AsistanVeri, secenek: CevapSecenek): Promise<Cevap> {
  if (!secenek.istemci || !secenek.model) throw new Error("Gerçek mod için istemci ve model gerekli");
  const govde = istekGovdesiOlustur(soru, veri, { model: secenek.model });
  const sonuclar: AracSonucu[] = [];
  let metin = "";
  for (let tur = 0; tur < 4; tur++) {
    const r = await secenek.istemci(govde);
    const araclar = r.content.filter((b) => b.type === "tool_use");
    metin = r.content.filter((b) => b.type === "text").map((b) => b.text ?? "").join(" ").trim();
    if (araclar.length === 0) break;
    govde.messages.push({ role: "assistant", content: r.content });
    const donusler = araclar.map((b) => {
      const s = aracCalistir(veri, b.name ?? "", b.input ?? {}, false);
      sonuclar.push(s);
      // LLM'e yalnızca isimsiz veri gider
      return { type: "tool_result", tool_use_id: b.id, content: JSON.stringify({ ozet: s.ozet, veri: s.llmVeri }) };
    });
    govde.messages.push({ role: "user", content: donusler });
  }
  if (sonuclar.length === 0) return desteklenmiyor();
  const c = derle(sonuclar, veri);
  const izinli = sonuclar.map((s) => `${s.ozet} ${s.filtre} ${JSON.stringify(s.llmVeri)} ${JSON.stringify(s.tablo ?? "")}`).join(" ");
  if (metin && sayilarDogru(metin, izinli)) c.cevapMetni = c.taslaklar ? `${metin} İncele, Kopyala veya Taslak olarak kaydet; ben hiçbir şey göndermiyorum.` : metin;
  return c;
}

/**
 * Soru -> araç planı -> hesap/takvim motoru -> cevap. Rakamları LLM üretmez.
 * Gerçek mod başarısız olursa kural tabanlı yanıta düşer (demo asla bozulmaz).
 */
export async function cevapUret(soru: string, veri: AsistanVeri, secenek: CevapSecenek): Promise<Cevap> {
  if (secenek.demoMode) return demoCevap(soru, veri);
  try {
    return await gercekCevap(soru, veri, secenek);
  } catch {
    return { ...demoCevap(soru, veri, false), not: "AI şu an yanıt veremedi; kural tabanlı yanıt gösteriliyor." };
  }
}
