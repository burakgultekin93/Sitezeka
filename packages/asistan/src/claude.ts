import { ARAC_ADLARI } from "./calistir.js";
import { sadelestir } from "./niyet.js";
import type { AsistanVeri } from "./tipler.js";

/** Claude tool-use araç şemaları (JSON Schema). Araçlar yalnızca OKUR / taslak üretir; gönderim aracı YOKTUR. */
export const ARAC_SEMALARI = [
  {
    name: "borclu_daireler",
    description: "Borçlu daireleri hesap motorundan listeler. Blok, en az açık aidat ayı, en az tutar ve ilk N filtreleri isteğe bağlıdır.",
    input_schema: {
      type: "object",
      properties: {
        blok: { type: "string", description: "Tek harf blok kodu, ör. B" },
        minAy: { type: "integer", minimum: 0, description: "En az kaç aylık açık aidat borcu" },
        minTutarKurus: { type: "integer", minimum: 0, description: "En az toplam borç (kuruş)" },
        enCok: { type: "integer", minimum: 1, description: "Borcu en yüksek N daire" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "daire_ozeti",
    description: "Tek dairenin kalem bazlı borç özeti.",
    input_schema: { type: "object", properties: { daire: { type: "string", description: "Daire kodu, ör. B-3" } }, required: ["daire"], additionalProperties: false },
  },
  {
    name: "eksik_yukumlulukler",
    description: "Yapılmamış / yaklaşan yükümlülükler (bakım, fatura, maaş). Takvim motorundan.",
    input_schema: { type: "object", properties: { ay: { type: "string", pattern: "^\\d{4}-(0[1-9]|1[0-2])$", description: "YYYY-MM; boşsa bu ay" } }, additionalProperties: false },
  },
  {
    name: "tahsilat_ozeti",
    description: "Dönem tahakkuk/tahsilat özeti ve açık borç toplamı.",
    input_schema: { type: "object", properties: { donem: { type: "string", pattern: "^\\d{4}-(0[1-9]|1[0-2])$" } }, additionalProperties: false },
  },
  { name: "banka_bekleyen", description: "Eşleştirmesi bekleyen banka hareketleri.", input_schema: { type: "object", properties: {}, additionalProperties: false } },
  {
    name: "hatirlatma_taslagi",
    description: "Verilen daireler için, her daireye AYRI, şablon tabanlı hatırlatma TASLAĞI üretir. Hiçbir şey göndermez.",
    input_schema: {
      type: "object",
      properties: {
        daireler: { type: "array", items: { type: "string" }, description: "Daire kodları" },
        ton: { type: "string", enum: ["NAZIK", "RESMI"] },
      },
      required: ["daireler"],
      additionalProperties: false,
    },
  },
  { name: "genel_kurul_durumu", description: "Genel kurul planı ve çağrı durumu.", input_schema: { type: "object", properties: {}, additionalProperties: false } },
] as const;

export const SISTEM_ISTEMI = [
  "Sen bir site yönetim asistanısın. Türkçe, kısa ve sade yanıt ver.",
  "Rakamları ASLA kendin üretme veya hesaplama: yalnızca araç sonuçlarındaki sayıları aynen kullan.",
  "Yalnızca verilen araçları kullan. Gönderim, silme, ihtar veya icra işlemi yapamazsın; taslaklar yönetici onayına kalır.",
  "Hukuki tavsiye verme. Kişi adı, telefon gibi bilgiler sana verilmez; daireleri kodlarıyla an.",
].join(" ");

export interface ClaudeIstekGovdesi {
  model: string;
  max_tokens: number;
  system: string;
  tools: typeof ARAC_SEMALARI;
  messages: Array<{ role: "user" | "assistant"; content: unknown }>;
}
export interface ClaudeCevapBlok { type: string; text?: string; id?: string; name?: string; input?: Record<string, unknown> }
export interface ClaudeCevap { content: ClaudeCevapBlok[]; stop_reason?: string }
export type ClaudeIstemci = (govde: ClaudeIstekGovdesi) => Promise<ClaudeCevap>;

/** ONAY-05: LLM'e giden kullanıcı metninden ad/soyad, telefon, e-posta, IBAN, TCKN çıkarılır. */
export function soruMaskele(soru: string, veri: Pick<AsistanVeri, "daireler">): string {
  const adlar = new Set<string>();
  for (const d of veri.daireler) for (const t of (d.malikAd ?? "").split(/\s+/)) if (sadelestir(t).length >= 2) adlar.add(sadelestir(t));
  let s = soru
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EPOSTA]")
    .replace(/\bTR\s?\d{2}(?:\s?[0-9A-Za-z]{4}){3,7}(?:\s?\d{1,2})?\b/gi, "[IBAN]")
    .replace(/(?<!\d)(?:\+?90\s?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/g, "[TEL]")
    .replace(/(?<!\d)\d{11}(?!\d)/g, "[TCKN]");
  s = s.split(/(\s+)/).map((p) => {
    const cekirdek = sadelestir(p.split(/['’]/)[0]!.replace(/[.,;:!?]/g, ""));
    return cekirdek && adlar.has(cekirdek) ? "[AD]" : p;
  }).join("");
  return s;
}

export function istekGovdesiOlustur(
  soru: string, veri: Pick<AsistanVeri, "daireler" | "bugun">, secenek: { model: string; maxTokens?: number },
): ClaudeIstekGovdesi {
  return {
    model: secenek.model,
    max_tokens: secenek.maxTokens ?? 1024,
    system: `${SISTEM_ISTEMI} Bugünün tarihi ${veri.bugun}.`,
    tools: ARAC_SEMALARI,
    messages: [{ role: "user", content: soruMaskele(soru, veri) }],
  };
}

/** fetch tabanlı gerçek istemci (SDK yok). DEMO_MODE'da ASLA çağrılmaz. Anahtar .env'den verilir. */
export function claudeFetchIstemcisi(ayar: { apiKey: string; fetchFn?: typeof fetch; url?: string }): ClaudeIstemci {
  return async (govde) => {
    const f = ayar.fetchFn ?? fetch;
    const r = await f(ayar.url ?? "https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": ayar.apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify(govde),
    });
    if (!r.ok) throw new Error(`Claude API hatası: ${r.status}`);
    return (await r.json()) as ClaudeCevap;
  };
}

export const _aracAdlariTutarli = ARAC_SEMALARI.every((s) => (ARAC_ADLARI as string[]).includes(s.name));
