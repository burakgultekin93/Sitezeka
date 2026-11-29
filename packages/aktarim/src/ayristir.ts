// Saf ayrıştırıcılar. Float yok: tutarlar rakam dizgesinden doğrudan kuruş (tam sayı) olarak okunur.
export const INT32_MAX = 2_147_483_647;

/** Küçük harf, Türkçe karakter sadeleştirme, noktalama → boşluk. */
export function norm(s: unknown): string {
  return String(s ?? "")
    .replace(/İ/g, "i").replace(/I/g, "ı")
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c").replace(/â/g, "a").replace(/î/g, "i").replace(/û/g, "u")
    .replace(/²/g, "2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export const bosMu = (v: unknown) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");
export const metin = (v: unknown) => (bosMu(v) ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).trim());

export type Ayristirma<T> = ({ ok: true } & T) | { ok: false; neden: string; oneri?: string };

interface Ondalik { negatif: boolean; tam: string; kesir: string }

/** "1.234,56" / "1234.56" / "1,234.56" / "1.234" (binlik) → {tam, kesir}. Belirsizlikte Türkçe okuma. */
function ondalikOku(ham: string): Ondalik | null {
  let s = ham.replace(/\s+/g, "");
  let negatif = false;
  if (/^[-−–]/.test(s)) { negatif = true; s = s.slice(1); }
  else if (/^\(.*\)$/.test(s)) { negatif = true; s = s.slice(1, -1); }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  if (/[.,]$/.test(s) || /^[.,]/.test(s) && !/^[.,]\d{1,2}$/.test(s)) return null;
  const nokta = (s.match(/\./g) ?? []).length, virgul = (s.match(/,/g) ?? []).length;
  const binlikGrup = (ayirac: string) => new RegExp(`^\\d{1,3}(\\${ayirac}\\d{3})+$`).test(s);
  if (nokta && virgul) {
    const son = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
    const dec = s[son]!, bin = dec === "." ? "," : ".";
    const tamKisim = s.slice(0, son), kesir = s.slice(son + 1);
    if (tamKisim.includes(dec) || !new RegExp(`^\\d{1,3}(\\${bin}\\d{3})*$`).test(tamKisim) || !/^\d+$/.test(kesir)) return null;
    return { negatif, tam: tamKisim.split(bin).join(""), kesir };
  }
  const ay = nokta ? "." : virgul ? "," : "";
  if (!ay) return { negatif, tam: s, kesir: "" };
  if (binlikGrup(ay)) return { negatif, tam: s.split(ay).join(""), kesir: "" };
  const parcalar = s.split(ay);
  if (parcalar.length !== 2 || !/^\d*$/.test(parcalar[0]!) || !/^\d+$/.test(parcalar[1]!)) return null;
  return { negatif, tam: parcalar[0] || "0", kesir: parcalar[1]! };
}

export interface Para { kurus: number; isaret: 1 | -1; yon: "B" | "A" | null }

/**
 * Para: `1.234,56`, `1234.56`, `₺ 1.234,56 (B)`, `100,00 ₺ (A)`, `-5`.
 * kurus = mutlak değer; isaret = girişteki işaret; yon = (B)/(A) ya da negatifse "A" (açık yön yoksa).
 * Açık yön + negatif işaret çelişkisi hatadır. En çok 2 kuruş hanesi.
 */
export function paraAyristir(girdi: unknown): Ayristirma<Para> {
  if (bosMu(girdi)) return { ok: false, neden: "boş" };
  let s = typeof girdi === "number" ? (Number.isFinite(girdi) && !/e/i.test(String(girdi)) ? String(girdi) : "") : String(girdi);
  if (!s) return { ok: false, neden: "sayı değil" };
  let yon: "B" | "A" | null = null;
  const y = s.match(/\(\s*([BA])\s*\)\s*$/i) ?? s.match(/\s([BA])\s*$/i) ?? s.match(/(?:^|\s)(borç|borc|alacak)\s*$/i);
  if (y) {
    const k = y[1]!.toLocaleLowerCase("tr");
    yon = k === "b" || k.startsWith("bor") ? "B" : "A";
    s = s.slice(0, y.index);
  }
  s = s.replace(/₺|TRY|TL/gi, "").trim();
  const o = ondalikOku(s);
  if (!o) return { ok: false, neden: "sayı değil" };
  if (o.kesir.length > 2 && /[1-9]/.test(o.kesir.slice(2))) return { ok: false, neden: "en fazla 2 kuruş hanesi olabilir" };
  const kesir = (o.kesir + "00").slice(0, 2);
  const tam = o.tam.replace(/^0+(?=\d)/, "");
  if (tam.length > 10) return { ok: false, neden: "tutar çok büyük" };
  const kurus = Number(tam) * 100 + Number(kesir);
  if (!Number.isSafeInteger(kurus) || kurus > INT32_MAX) return { ok: false, neden: "tutar çok büyük" };
  const isaret = o.negatif ? -1 : 1;
  if (o.negatif && yon === "B") return { ok: false, neden: "negatif tutar ile (B) birlikte olamaz" };
  if (o.negatif && yon === "A") return { ok: false, neden: "negatif tutar ile (A) birlikte olamaz" };
  return { ok: true, kurus, isaret, yon: yon ?? (o.negatif ? "A" : null) };
}

/** Ondalıklı sayı (m² gibi): {tam, kesir} yerine yüzde-bir hassasiyette tam sayı değil, yarım-yukarı yuvarlanmış tam sayı + ondalık var mı. */
export function tamsayiAyristir(girdi: unknown, yuvarla = false): Ayristirma<{ deger: number; yuvarlandi: boolean }> {
  if (bosMu(girdi)) return { ok: false, neden: "boş" };
  const s = typeof girdi === "number" ? (Number.isFinite(girdi) ? String(girdi) : "") : String(girdi);
  const o = s && !/e/i.test(s) ? ondalikOku(s) : null;
  if (!o) return { ok: false, neden: "sayı değil" };
  if (o.negatif) return { ok: true, deger: -(Number(o.tam)), yuvarlandi: false };
  const kesirVar = /[1-9]/.test(o.kesir);
  if (kesirVar && !yuvarla) return { ok: false, neden: "tam sayı değil" };
  let deger = Number(o.tam);
  if (kesirVar && o.kesir[0]! >= "5") deger += 1; // ROUND_HALF_UP
  if (!Number.isSafeInteger(deger) || deger > INT32_MAX) return { ok: false, neden: "çok büyük" };
  return { ok: true, deger, yuvarlandi: kesirVar };
}

const gecerliTarih = (y: number, a: number, g: number) => {
  const d = new Date(Date.UTC(y, a - 1, g));
  return d.getUTCFullYear() === y && d.getUTCMonth() === a - 1 && d.getUTCDate() === g;
};
const iki = (n: number) => String(n).padStart(2, "0");

/** gg.aa.yyyy · gg/aa/yyyy · yyyy-aa-gg · Excel seri sayısı · Date. Çıktı YYYY-AA-GG. */
export function tarihAyristir(girdi: unknown): Ayristirma<{ tarih: string }> {
  if (bosMu(girdi)) return { ok: false, neden: "boş" };
  if (girdi instanceof Date) {
    if (Number.isNaN(girdi.getTime())) return { ok: false, neden: "tarih değil" };
    return { ok: true, tarih: girdi.toISOString().slice(0, 10) };
  }
  if (typeof girdi === "number" || (typeof girdi === "string" && /^\d{5}(\.\d+)?$/.test(girdi.trim()))) {
    const n = Math.floor(Number(girdi));
    if (n < 20000 || n > 80000) return { ok: false, neden: "tarih değil" };
    return { ok: true, tarih: new Date(Date.UTC(1899, 11, 30) + n * 86_400_000).toISOString().slice(0, 10) };
  }
  const s = String(girdi).trim();
  let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (m) { const [g, a, y] = [Number(m[1]), Number(m[2]), Number(m[3])]; if (gecerliTarih(y, a, g)) return { ok: true, tarih: `${y}-${iki(a)}-${iki(g)}` }; return { ok: false, neden: "geçersiz tarih" }; }
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/);
  if (m) { const [y, a, g] = [Number(m[1]), Number(m[2]), Number(m[3])]; if (gecerliTarih(y, a, g)) return { ok: true, tarih: `${y}-${iki(a)}-${iki(g)}` }; return { ok: false, neden: "geçersiz tarih" }; }
  return { ok: false, neden: "tarih değil" };
}

export interface ArsaPayi { pay: number; payda?: number; kesirdenOkundu: boolean }

/** Arsa payı: tam sayı pay. "1/48" kesri varsayılan olarak hata (öneri ile); kesirOku=true ise pay=1, payda=48 okunur. */
export function arsaPayiAyristir(girdi: unknown, secenek: { kesirOku?: boolean } = {}): Ayristirma<ArsaPayi> {
  if (bosMu(girdi)) return { ok: false, neden: "boş" };
  const s = String(girdi).trim();
  const k = s.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (k) {
    const pay = Number(k[1]), payda = Number(k[2]);
    if (payda <= 0 || pay <= 0 || pay > payda) return { ok: false, neden: "sayı değil" };
    if (secenek.kesirOku) return { ok: true, pay, payda, kesirdenOkundu: true };
    return { ok: false, neden: "sayı değil", oneri: `kesir olarak oku (pay=${pay}, payda=${payda})` };
  }
  const t = tamsayiAyristir(girdi);
  if (!t.ok) return t.neden === "tam sayı değil" ? { ok: false, neden: "tam sayı olmalı" } : { ok: false, neden: "sayı değil" };
  if (t.deger <= 0) return { ok: false, neden: "sıfırdan büyük olmalı" };
  return { ok: true, pay: t.deger, kesirdenOkundu: false };
}

/** Telefon: yalnız rakam; +90/90/0 öneki atılır. Geçerli: 10 hane. */
export function telefonNormalle(girdi: unknown): { deger: string; gecerli: boolean } {
  let r = metin(girdi).replace(/\D/g, "");
  if (r.startsWith("90") && r.length === 12) r = r.slice(2);
  if (r.startsWith("0") && r.length === 11) r = r.slice(1);
  return { deger: r, gecerli: r.length === 10 };
}

export const epostaGecerli = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

/** Kuruş → "1.234,56" */
export function kurusTL(k: number): string {
  const m = Math.abs(k);
  const tam = String(Math.trunc(m / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${k < 0 ? "-" : ""}${tam},${String(m % 100).padStart(2, "0")}`;
}

/** Levenshtein mesafesi (yalnız belirsiz başlıklarda). */
export function mesafe(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length]![b.length]!;
}
