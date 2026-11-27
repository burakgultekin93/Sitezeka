import Decimal from "decimal.js";
import { FATURA_ALANLARI, FATURA_TURLERI, type FaturaAlani, type FaturaGorseli, type FaturaTaslagi, type FaturaTuru } from "./tipler.js";
import { tarihCoz } from "./tarih.js";

/** Claude'a gidecek istek (Messages API gövdesi). Model adı koda gömülü değil: ayardan gelir. */
export interface FaturaAiIstek {
  model: string;
  max_tokens: number;
  messages: Array<{
    role: "user";
    content: Array<
      | { type: "image"; source: { type: "base64"; media_type: string; data: string } }
      | { type: "document"; source: { type: "base64"; media_type: string; data: string } }
      | { type: "text"; text: string }
    >;
  }>;
}

/** İstemci ham (parse edilmemiş) JSON nesnesi döner; doğrulamayı faturaYanitiDogrula yapar. */
export type FaturaAiIstemci = (istek: FaturaAiIstek) => Promise<unknown>;

export const FATURA_ISTEMI = [
  "Ekli belge bir Türkçe site/apartman gideri faturasıdır. Yalnızca aşağıdaki JSON nesnesini döndür, başka metin yazma.",
  'Alanlar: {"tedarikci": string|null, "faturaTuru": "ELEKTRIK"|"SU"|"DOGALGAZ"|"DIGER"|null,',
  '"donemBaslangic": "YYYY-MM-DD"|null, "donemBitis": "YYYY-MM-DD"|null, "sonOdemeTarihi": "YYYY-MM-DD"|null,',
  '"tutar": string|null (ödenecek toplam, nokta ondalık, örn "1234.56"), "aboneNo": string|null,',
  '"alanGuven": {"tedarikci":0-100,"faturaTuru":0-100,"donem":0-100,"sonOdemeTarihi":0-100,"tutar":0-100,"aboneNo":0-100}, "notlar": string[]}.',
  "Emin değilsen alanı null yap ve güveni düşük ver. Tahmin etme, uydurma.",
].join("\n");

function base64(b: Uint8Array): string {
  return Buffer.from(b).toString("base64");
}

export function faturaAiIstegiOlustur(gorsel: FaturaGorseli, ayar: { model: string; maxTokens?: number }): FaturaAiIstek {
  if (!ayar.model) throw new Error("Claude model adı ayarı gerekli (sabit yazılmaz).");
  const mime = gorsel.mime ?? "image/png";
  const veri = { type: "base64" as const, media_type: mime, data: base64(gorsel.icerik) };
  const parca = mime === "application/pdf" ? ({ type: "document", source: veri } as const) : ({ type: "image", source: veri } as const);
  return {
    model: ayar.model,
    max_tokens: ayar.maxTokens ?? 1024,
    messages: [{ role: "user", content: [parca, { type: "text", text: FATURA_ISTEMI }] }],
  };
}

export class FaturaYanitHatasi extends Error {}

const nesne = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const metinVeyaNull = (x: unknown, ad: string): string | null => {
  if (x === null || x === undefined) return null;
  if (typeof x !== "string") throw new FaturaYanitHatasi(`${ad} metin olmalı`);
  const t = x.trim();
  return t === "" ? null : t;
};
const tarihVeyaNull = (x: unknown, ad: string): string | null => {
  const t = metinVeyaNull(x, ad);
  if (t === null) return null;
  if (!tarihCoz(t)) throw new FaturaYanitHatasi(`${ad} geçerli YYYY-MM-DD değil`);
  return t;
};

/** Tutar string ("1234.56") -> kuruş Int (Decimal, ROUND_HALF_UP). Sayı (float) tipi reddedilir. */
export function tutarMetniniKurusaCevir(s: string): number {
  const t = s.trim();
  if (!/^\d+([.,]\d{1,2})?$/.test(t)) throw new FaturaYanitHatasi(`tutar biçimi geçersiz: "${s}"`);
  return new Decimal(t.replace(",", ".")).times(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

/** Claude yanıtını elle doğrular (şema paketi yok). Geçersizse FaturaYanitHatasi fırlatır. */
export function faturaYanitiDogrula(ham: unknown): { taslak: Omit<FaturaTaslagi, "uyarilar">; notlar: string[] } {
  if (!nesne(ham)) throw new FaturaYanitHatasi("yanıt nesne değil");
  const tur = metinVeyaNull(ham.faturaTuru, "faturaTuru");
  if (tur !== null && !FATURA_TURLERI.includes(tur as FaturaTuru)) throw new FaturaYanitHatasi(`faturaTuru geçersiz: ${tur}`);
  const tutarMetin = ham.tutar === undefined ? null : ham.tutar;
  if (tutarMetin !== null && typeof tutarMetin !== "string") throw new FaturaYanitHatasi("tutar string olmalı (float yasak)");
  const guven: Partial<Record<FaturaAlani, number>> = {};
  if (ham.alanGuven !== undefined) {
    if (!nesne(ham.alanGuven)) throw new FaturaYanitHatasi("alanGuven nesne olmalı");
    for (const a of FATURA_ALANLARI) {
      const g = ham.alanGuven[a];
      if (g === undefined || g === null) continue;
      if (typeof g !== "number" || !Number.isFinite(g)) throw new FaturaYanitHatasi(`alanGuven.${a} sayı olmalı`);
      guven[a] = Math.max(0, Math.min(100, Math.round(g)));
    }
  }
  const notlar = Array.isArray(ham.notlar) ? ham.notlar.filter((n): n is string => typeof n === "string") : [];
  return {
    taslak: {
      tedarikci: metinVeyaNull(ham.tedarikci, "tedarikci"),
      faturaTuru: tur as FaturaTuru | null,
      donemBaslangic: tarihVeyaNull(ham.donemBaslangic, "donemBaslangic"),
      donemBitis: tarihVeyaNull(ham.donemBitis, "donemBitis"),
      sonOdemeTarihi: tarihVeyaNull(ham.sonOdemeTarihi, "sonOdemeTarihi"),
      tutarKurus: tutarMetin === null ? null : tutarMetniniKurusaCevir(tutarMetin),
      aboneNo: metinVeyaNull(ham.aboneNo, "aboneNo"),
      alanGuven: guven,
    },
    notlar,
  };
}
