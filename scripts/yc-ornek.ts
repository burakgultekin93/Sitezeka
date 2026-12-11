// YC-0: Yönetimcell (veya başka) dışa aktarım dosyalarından MASKELİ YAPI ÖRNEĞİ üretir.
// Amaç: gerçek kişisel veriyi repoya/sohbete koymadan sütun yapısını, tarih/para biçimlerini görmek.
// Kullanım (repo kökünden):  pnpm exec tsx scripts/yc-ornek.ts <klasör> [çıktı-klasörü]
// Çıktı: demo-dosyalar/yonetimcell-yapi/<dosya>.md   (orijinal dosya KOPYALANMAZ, ham değer YAZILMAZ)
//
// Maskeleme: harf -> X, rakam -> 9; boşluk/noktalama korunur. Tarih -> "GG.AA.YYYY" (saatli ise "GG.AA.YYYY SS:dd").
// Para ("1.234,56", "1.234,56 B", "-12,50 TL") -> "9.999,99" biçimi; B/A/TL ekleri korunur.
// Başlık satırı aynen yazılır (kısa metin sütun adı varsayımı; 40 karakterden uzun hücre maskelenir).
// Başlıktan ÖNCEKİ satırlar (rapor başlığı, site adı olabilir) MASKELİ yazılır.
// .xls (eski ikili biçim) okunamaz: Excel'de .xlsx olarak kaydedin.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, extname, join, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const ORNEK_SATIR = 5;
const BASLIK_UZUNLUK = 40;

// ---------------------------------------------------------------- saf maskeleme
export function tarihBicimi(s: string): string | null {
  const t = s.trim();
  const m = /^(\d{1,4})([./-])(\d{1,2})\2(\d{1,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(t);
  if (!m) return null;
  const [, a, ay, , c, sa, , sn] = m;
  const saat = sa !== undefined ? ` SS:dd${sn !== undefined ? ":ss" : ""}` : "";
  if (a!.length === 4) return `YYYY${ay}AA${ay}GG${saat}`;
  return `GG${ay}AA${ay}${c!.length === 4 ? "YYYY" : "YY"}${saat}`;
}

const PARA_RE = /^(-?\s*\d{1,3}(?:\.\d{3})*(?:,\d+)?|-?\s*\d{1,3}(?:,\d{3})*(?:\.\d+)?|-?\d+(?:[.,]\d+)?)(\s*(?:TL|₺|TRY))?(\s*[BA])?$/;

export function paraBicimi(s: string): string | null {
  const t = s.trim();
  const m = PARA_RE.exec(t);
  if (!m) return null;
  // Salt rakam (ör. daire no "12") para sayılmaz; en az bir ondalık/binlik ayracı ya da TL/B/A eki gerekir.
  if (!/[.,]/.test(m[1]!) && !m[2] && !m[3]) return null;
  return t.replace(/\d/g, "9");
}

export function metinMaskele(s: string): string {
  return s.replace(/\p{L}/gu, "X").replace(/\d/g, "9");
}

export function degerMaskele(v: unknown): string {
  if (v === null || v === undefined || v === "") return "";
  if (v instanceof Date) {
    const saatli = v.getUTCHours() !== 0 || v.getUTCMinutes() !== 0;
    return saatli ? "GG.AA.YYYY SS:dd" : "GG.AA.YYYY";
  }
  if (typeof v === "number") {
    const s = String(Math.abs(v));
    const [tam, kesir] = s.split(".");
    return `${v < 0 ? "-" : ""}${"9".repeat(tam!.length)}${kesir ? `,${"9".repeat(kesir.length)}` : ""} (sayı)`;
  }
  if (typeof v === "boolean") return "(mantıksal)";
  const s = String(v).replace(/\s+/g, " ").trim();
  return tarihBicimi(s) ?? paraBicimi(s) ?? metinMaskele(s);
}

const kacir = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

// ---------------------------------------------------------------- dosya okuma
interface Sayfa { ad: string; satirlar: unknown[][]; satirSayisi: number; sutunSayisi: number }

function csvAyristir(metin: string): unknown[][] {
  const t = metin.replace(/^﻿/, "");
  const ilk = t.split(/\r?\n/, 1)[0] ?? "";
  const ayrac = [";", "\t", ","].map((c) => [c, ilk.split(c).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const out: unknown[][] = [];
  let satir: string[] = [], h = "", tirnak = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!;
    if (tirnak) { if (c === '"' && t[i + 1] === '"') { h += '"'; i++; } else if (c === '"') tirnak = false; else h += c; }
    else if (c === '"') tirnak = true;
    else if (c === ayrac) { satir.push(h); h = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; satir.push(h); h = ""; out.push(satir); satir = []; }
    else h += c;
  }
  if (h !== "" || satir.length) { satir.push(h); out.push(satir); }
  return out.filter((r) => r.some((x) => String(x).trim() !== ""));
}

function csvOku(yol: string): Sayfa[] {
  const bayt = readFileSync(yol);
  let metin: string;
  try { metin = new TextDecoder("utf-8", { fatal: true }).decode(bayt); } catch { metin = new TextDecoder("windows-1254").decode(bayt); }
  const satirlar = csvAyristir(metin);
  return [{ ad: "(csv)", satirlar, satirSayisi: satirlar.length, sutunSayisi: Math.max(0, ...satirlar.map((r) => r.length)) }];
}

function hucre(v: unknown): unknown {
  if (v === null || v === undefined) return null;
  if (typeof v !== "object" || v instanceof Date) return v;
  const o = v as Record<string, unknown>;
  if ("result" in o) return hucre(o.result);
  if (Array.isArray(o.richText)) return (o.richText as { text: string }[]).map((r) => r.text).join("");
  if ("text" in o) return String(o.text);
  return null;
}

async function xlsxOku(yol: string): Promise<Sayfa[]> {
  const ExcelJS = createRequire(join(KOK, "apps/web/package.json"))("exceljs") as typeof import("exceljs");
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(yol);
  return wb.worksheets.map((ws) => {
    const satirlar: unknown[][] = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      if (satirlar.length >= 30) return; // başlık tespiti + örnek için yeterli
      const r: unknown[] = [];
      for (let c = 1; c <= ws.columnCount; c++) r.push(hucre(row.getCell(c).value));
      satirlar.push(r);
    });
    return { ad: ws.name, satirlar, satirSayisi: ws.actualRowCount, sutunSayisi: ws.actualColumnCount };
  });
}

// ---------------------------------------------------------------- başlık tespiti
/** Başlık satırı: ilk 3+ dolu hücreli, hücrelerin çoğu kısa metin (sayı/tarih/para değil) olan satır. */
export function baslikIndeksi(satirlar: unknown[][]): number {
  for (let i = 0; i < Math.min(satirlar.length, 15); i++) {
    const dolu = satirlar[i]!.filter((x) => x !== null && x !== "" && x !== undefined);
    if (dolu.length < 3) continue;
    const metin = dolu.filter((x) => typeof x === "string" && !tarihBicimi(x) && !paraBicimi(x) && !/^\d+$/.test(x.trim()) && x.length <= BASLIK_UZUNLUK);
    if (metin.length / dolu.length >= 0.8) return i;
  }
  return -1;
}

// ---------------------------------------------------------------- md üretimi
function sayfaMd(s: Sayfa): string {
  const o: string[] = [];
  o.push(`## Sayfa: ${kacir(s.ad)}`, "", `- Satır sayısı (boş olmayan): ${s.satirSayisi}`, `- Sütun sayısı: ${s.sutunSayisi}`);
  if (!s.satirlar.length) return [...o, "- (boş sayfa)", ""].join("\n");
  const bi = baslikIndeksi(s.satirlar);
  const tablo = (satirlar: unknown[][], f: (v: unknown) => string, etiketKoru = "") => {
    const w = Math.max(1, ...satirlar.map((r) => r.length));
    const sat = (r: unknown[]) => `| ${Array.from({ length: w }, (_, i) => kacir(f(r[i]))).join(" | ")} |`;
    return [`| ${Array.from({ length: w }, (_, i) => `S${i + 1}`).join(" | ")} |`, `|${" --- |".repeat(w)}`, ...satirlar.map(sat), etiketKoru].filter(Boolean);
  };
  if (bi < 0) {
    o.push("- Başlık satırı otomatik bulunamadı; ilk satırlar MASKELİ gösterilir.", "", "### İlk satırlar (maskeli)", "", ...tablo(s.satirlar.slice(0, ORNEK_SATIR + 1), degerMaskele), "");
    return o.join("\n");
  }
  o.push(`- Başlık satırı: dosyadaki ${bi + 1}. dolu satır`);
  if (bi > 0) o.push("", `### Başlık öncesi satırlar (${bi}; MASKELİ — rapor/site adı olabilir)`, "", ...tablo(s.satirlar.slice(0, bi), degerMaskele));
  const baslik = s.satirlar[bi]!;
  o.push("", "### Başlık (aynen)", "", ...tablo([baslik], (v) => (v === null || v === undefined ? "" : String(v).replace(/\s+/g, " ").trim())));
  const veri = s.satirlar.slice(bi + 1, bi + 1 + ORNEK_SATIR);
  o.push("", `### İlk ${veri.length} veri satırı (maskeli: harf=X, rakam=9, tarih=GG.AA.YYYY)`, "", ...tablo(veri, degerMaskele), "");
  return o.join("\n");
}

export interface Sonuc { dosya: string; cikti?: string; uyari?: string }

export async function yapiUret(klasor: string, ciktiKlasor: string): Promise<Sonuc[]> {
  if (!existsSync(klasor) || !statSync(klasor).isDirectory()) throw new Error(`Klasör bulunamadı: ${klasor}`);
  mkdirSync(ciktiKlasor, { recursive: true });
  const sonuc: Sonuc[] = [];
  for (const ad of readdirSync(klasor).sort()) {
    const uz = extname(ad).toLowerCase();
    if (![".xlsx", ".xls", ".csv"].includes(uz) || ad.startsWith("~$")) continue;
    if (uz === ".xls") { sonuc.push({ dosya: ad, uyari: "Eski .xls okunamaz: Excel'de .xlsx olarak kaydedin ve yeniden çalıştırın." }); continue; }
    try {
      const yol = join(klasor, ad);
      const sayfalar = uz === ".csv" ? csvOku(yol) : await xlsxOku(yol);
      const guvenliAd = basename(ad).replace(/[^A-Za-z0-9._-]+/g, "_");
      const md = [`# Yapı örneği: ${guvenliAd}`, "", "> MASKELİ ÇIKTI: gerçek değer yok (harf=X, rakam=9). Başlıklar aynen; başlık öncesi satırlar maskeli.", `> Üretim: scripts/yc-ornek.ts · Sayfa sayısı: ${sayfalar.length}`, "", ...sayfalar.map(sayfaMd)].join("\n");
      const cikti = join(ciktiKlasor, `${guvenliAd}.md`);
      writeFileSync(cikti, md);
      sonuc.push({ dosya: ad, cikti });
    } catch (e) {
      sonuc.push({ dosya: ad, uyari: `Okunamadı: ${(e as Error).message}` });
    }
  }
  return sonuc;
}

if (process.argv[1] && /yc-ornek(\.ts)?$/.test(process.argv[1])) {
  const [klasor, cikti] = process.argv.slice(2);
  if (!klasor) { console.error("Kullanım: pnpm exec tsx scripts/yc-ornek.ts <klasör> [çıktı-klasörü]"); process.exit(1); }
  yapiUret(resolve(klasor), resolve(cikti ?? join(KOK, "demo-dosyalar/yonetimcell-yapi"))).then((r) => {
    for (const x of r) console.log(x.cikti ? `OK    ${x.dosya} -> ${x.cikti}` : `UYARI ${x.dosya}: ${x.uyari}`);
    if (!r.length) console.log("Klasörde .xlsx/.csv dosyası bulunamadı.");
    console.log("\nÇıktıyı göndermeden önce gözle kontrol edin; orijinal dosyayı paylaşmayın.");
  }).catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
}
