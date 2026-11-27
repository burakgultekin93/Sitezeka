import { daireKoduNormalize, oncekiDonem } from "./bicim.js";
import type { AracAdi, Ton } from "./tipler.js";

export interface PlanAdimi {
  arac: AracAdi;
  girdi: Record<string, unknown>;
  /** Taslak adımı için: önceki adımın daire listesini kullan */
  oncekidenDaireler?: boolean;
}
export interface Plan { adimlar: PlanAdimi[]; anlasildi: boolean; /** Kapsam dışı eylem notu */ red?: string }

/** Küçük harf + Türkçe karakter sadeleştirme ("Şubat" -> "subat"). */
export function sadelestir(s: string): string {
  return s
    .replace(/İ/g, "i").replace(/I/g, "i")
    .toLowerCase()
    .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c")
    .replace(/\s+/g, " ").trim();
}

const AY_ADLARI = ["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"];

function donemBul(q: string, bugun: string): string {
  if (/gecen ay|onceki ay/.test(q)) return oncekiDonem(bugun.slice(0, 7));
  for (let i = 0; i < 12; i++) if (new RegExp(`\\b${AY_ADLARI[i]}`).test(q)) return `${bugun.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`;
  return bugun.slice(0, 7);
}

function daireKodlariBul(q: string): string[] {
  const kodlar: string[] = [];
  for (const m of q.matchAll(/(?<![a-z0-9])([a-z])\s?-?\s?(\d{1,3})(?![a-z0-9])/g)) {
    const k = daireKoduNormalize(`${m[1]}-${m[2]}`);
    if (k && !kodlar.includes(k)) kodlar.push(k);
  }
  return kodlar;
}

/**
 * DEMO_MODE niyet çözümleyici: deterministik, kural tabanlı. Ağ yok.
 * Çıktı yalnızca araç planıdır; hiçbir rakam üretmez.
 */
export function niyetCoz(soru: string, bugun: string): Plan {
  const q = sadelestir(soru);
  const taslakIstendi = /hatirlat|taslak|yazi|mesaj|metin|uyari|bildirim/.test(q);
  const ton: Ton = /resmi/.test(q) ? "RESMI" : "NAZIK";
  const yok: Plan = { adimlar: [], anlasildi: false };
  if (/\bgonder|\bsms\b|e-?posta|\bmail\b|whatsapp/.test(q) && !/gonderilmis|gonderilmem/.test(q)) {
    return { ...yok, red: "Mesaj gönderemem; yalnızca taslak hazırlarım." };
  }
  if (/icra|haciz|ihtar|\bdava|\bsil\b|\bsilme|\biptal/.test(q)) {
    return { ...yok, red: "İhtar, icra, silme gibi işlemler asistanın kapsamı dışında." };
  }

  if (/genel kurul/.test(q)) return { anlasildi: true, adimlar: [{ arac: "genel_kurul_durumu", girdi: {} }] };
  if (/banka|ekstre|eslesmemis|eslestirme|bekleyen (odeme|hareket)/.test(q)) return { anlasildi: true, adimlar: [{ arac: "banka_bekleyen", girdi: {} }] };
  if (/eksik|yukumluluk|yapilmayan|takvim|bakim/.test(q) && !/borc/.test(q)) {
    return { anlasildi: true, adimlar: [{ arac: "eksik_yukumlulukler", girdi: { ay: donemBul(q, bugun) } }] };
  }
  if (/tahsilat|tahsil/.test(q) && !/hatirlat/.test(q)) return { anlasildi: true, adimlar: [{ arac: "tahsilat_ozeti", girdi: { donem: donemBul(q, bugun) } }] };

  const borcIlgili = /borc|borclu|odemeyen|odememis|geciken|gecikmis|aidat/.test(q) || (taslakIstendi && /daire|blok|\bay\b|aydan/.test(q));
  const kodlar = daireKodlariBul(q);
  const blokM = /\b([a-z]) blok\w*/.exec(q) ?? /\bblok\w* ([a-z])\b/.exec(q);

  // Tek daire sorusu: "B-3 ne kadar borcu var", "B-3 için hatırlatma yaz"
  if (kodlar.length > 0 && !blokM) {
    const adimlar: PlanAdimi[] = [];
    if (!taslakIstendi) return { anlasildi: true, adimlar: [{ arac: "daire_ozeti", girdi: { daire: kodlar[0] } }] };
    adimlar.push({ arac: "daire_ozeti", girdi: { daire: kodlar[0] } });
    adimlar.push({ arac: "hatirlatma_taslagi", girdi: { daireler: kodlar, ton }, oncekidenDaireler: false });
    return { anlasildi: true, adimlar };
  }
  if (!borcIlgili) return yok;

  const girdi: Record<string, unknown> = {};
  if (blokM) girdi.blok = blokM[1]!.toUpperCase();
  const ayM = /(\d{1,2}) ?ay(?:dan| ve| ve uzeri|lik)?/.exec(q);
  if (ayM) girdi.minAy = Number(ayM[1]);
  const tutarM = /(\d[\d.]*) ?(?:tl|lira)(?: ?(?:ustu|uzeri|ustunde|den fazla|dan fazla))?/.exec(q);
  if (tutarM) girdi.minTutarKurus = Number(tutarM[1]!.replace(/\./g, "")) * 100;
  const enCokM = /en cok borc\w*(?: olan)? (?:ilk )?(\d{1,3}) ?daire|ilk (\d{1,3}) (?:borclu|daire)|(\d{1,3}) en borclu/.exec(q);
  if (enCokM) girdi.enCok = Number(enCokM[1] ?? enCokM[2] ?? enCokM[3]);
  else if (/en cok borc|en borclu/.test(q)) girdi.enCok = 5;

  const adimlar: PlanAdimi[] = [{ arac: "borclu_daireler", girdi }];
  if (taslakIstendi) adimlar.push({ arac: "hatirlatma_taslagi", girdi: { ton }, oncekidenDaireler: true });
  return { anlasildi: true, adimlar };
}

export const ONERI_SORULARI: string[] = [
  "B blokta 3 aydan fazla borcu olanları listele ve hatırlatma yazısı hazırla",
  "En çok borcu olan 5 daire hangileri?",
  "Bu ay ne eksik?",
  "Tahsilat nasıl gidiyor?",
  "B-3 ne kadar borçlu?",
  "Eşleşmeyi bekleyen banka hareketleri neler?",
  "Genel kurul durumu ne?",
];
