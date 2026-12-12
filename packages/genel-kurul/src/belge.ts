import {
  AlignmentType, Document, HeadingLevel, Packer, PageOrientation, Paragraph, Table, TableCell, TableRow, TextRun, WidthType,
} from "docx";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { sablonDoldur, type BelgeVeri } from "./sablon.js";
import type { NisapSonucu } from "./tipler.js";

export type BelgeTuru = "CAGRI" | "HAZIRUN" | "TUTANAK" | "KARAR_DEFTERI" | "DENETIM_RAPORU" | "FAALIYET_RAPORU"
  | "IHTAR" | "ICRA_ON_BILGI" | "VEKALETNAME"; // V2-10 hukuk işlemleri
export const TASLAK_BASLIK = "TASLAK — AVUKAT ONAYI BEKLİYOR";

const DOSYA: Record<BelgeTuru, string> = {
  CAGRI: "cagri.md", HAZIRUN: "hazirun.md", TUTANAK: "tutanak.md", KARAR_DEFTERI: "karar-defteri.md",
  DENETIM_RAPORU: "denetim-raporu.md", FAALIYET_RAPORU: "faaliyet-raporu.md", // V2-05 rapor seti
  IHTAR: "ihtar-toplu.md", ICRA_ON_BILGI: "icra-takip-on-bilgi.md", VEKALETNAME: "vekaletname-genel-kurul.md", // V2-10
};

export interface BelgeSecenek {
  /** Şablon klasörü; varsayılan: <repo>/docs/hukuk/sablonlar */
  sablonDizini?: string;
}

export interface BelgeSonucu {
  buffer: Buffer;
  /** Doldurulmuş düz metin (denetim/test için). */
  metin: string;
  /** Boş alan ve tutarlılık uyarıları (kabul kriteri 2). */
  uyarilar: string[];
}

const VARSAYILAN_DIZIN = resolve(dirname(fileURLToPath(import.meta.url)), "../../../docs/hukuk/sablonlar");

/** "pay/payda" ya da "pay" biçiminden payı çıkarır. */
const payOku = (s: string) => Number(String(s).split("/")[0]);

function hazirunKontrol(veri: BelgeVeri) {
  const mal = veri.malikler;
  if (!Array.isArray(mal) || !mal.length) return;
  const toplam = mal.reduce<number>((s, m) => s + payOku(String((m as BelgeVeri).arsa_payi)), 0);
  const beklenen = Number(veri.toplam_pay);
  if (Number.isFinite(beklenen) && toplam !== beklenen) {
    throw new Error(`Hazirun üretimi durduruldu: malik arsa payı toplamı (${toplam}) toplam_pay (${beklenen}) ile eşit değil.`);
  }
}

function inline(s: string, kalin = false): TextRun[] {
  return s.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((p) =>
    p.startsWith("**") && p.endsWith("**") ? new TextRun({ text: p.slice(2, -2), bold: true }) : new TextRun({ text: p, bold: kalin }),
  );
}

function tablo(satir: string[]): Table {
  const hucreler = (l: string) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  const govde = satir.filter((l) => !/^\|[\s|:-]+\|$/.test(l.trim()));
  const rows = govde.map((l, ri) =>
    new TableRow({
      tableHeader: ri === 0,
      children: hucreler(l).map((c) =>
        new TableCell({ children: [new Paragraph({ children: inline(c, ri === 0) })] })),
    }));
  return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } });
}

/** Şablonun iç taslak başlık satırını (ilk satır) ayıklar. */
function basligiAyikla(metin: string): string {
  const h = metin.split("\n");
  while (h.length && (!h[0]!.trim() || /^TASLAK\b/.test(h[0]!.trim()))) h.shift();
  return h.join("\n");
}

function paragraflar(metin: string): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  const hatlar = metin.split("\n");
  for (let i = 0; i < hatlar.length; i++) {
    const l = hatlar[i]!;
    if (!l.trim()) continue;
    if (l.trim() === TASLAK_BASLIK) continue; // şablon kaynaklarındaki iç taslak başlığı çıktıya yazılmaz
    if (i === 0 && /^TASLAK\b/.test(l.trim())) continue;
    if (l.trim().startsWith("|")) {
      const blok: string[] = [];
      while (i < hatlar.length && hatlar[i]!.trim().startsWith("|")) blok.push(hatlar[i++]!);
      i--;
      out.push(tablo(blok));
      out.push(new Paragraph({ children: [] }));
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(l);
    if (h) {
      const lv = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][h[1]!.length - 1]!;
      out.push(new Paragraph({
        heading: lv, children: [new TextRun({ text: h[2]!, bold: true })],
        alignment: h[1]!.length === 1 ? AlignmentType.CENTER : AlignmentType.LEFT, spacing: { before: 200, after: 120 },
      }));
      continue;
    }
    if (l.startsWith("> ")) { out.push(new Paragraph({ children: [new TextRun({ text: l.slice(2), italics: true })] })); continue; }
    if (l.startsWith("- ")) { out.push(new Paragraph({ children: inline(l.slice(2)), bullet: { level: 0 } })); continue; }
    out.push(new Paragraph({ children: inline(l), spacing: { after: 80 } }));
  }
  return out;
}

/**
 * Şablondan .docx üretir. Hazirunda malik arsa payı toplamı toplam_pay ile eşit değilse hata fırlatır.
 * Şablon kaynağındaki iç taslak başlığı çıktıya yazılmaz; belge içeriği değişmez.
 */
export async function belgeUretDetay(tur: BelgeTuru, veri: BelgeVeri, secenek: BelgeSecenek = {}): Promise<BelgeSonucu> {
  if (tur === "HAZIRUN") hazirunKontrol(veri);
  const dosya = resolve(secenek.sablonDizini ?? VARSAYILAN_DIZIN, DOSYA[tur]);
  const sablon = readFileSync(dosya, "utf8");
  const dolu = sablonDoldur(sablon, veri);
  const uyarilar = dolu.uyarilar;
  // GK-5: kat mülkiyeti dışı yapılarda tutanak ve karar çıktısına "bilgi amaçlı" notu eklenir (veri.bilgi_amacli_notu).
  const bilgiNotu = typeof veri.bilgi_amacli_notu === "string" ? veri.bilgi_amacli_notu.trim() : "";
  const metin = (tur === "TUTANAK" || tur === "KARAR_DEFTERI") && bilgiNotu ? `${dolu.metin}\n\n> ${bilgiNotu}\n` : dolu.metin;
  const yatay = tur === "HAZIRUN";
  const doc = new Document({
    creator: "Doku Yönetim", title: tur,
    sections: [{
      properties: yatay ? { page: { size: { orientation: PageOrientation.LANDSCAPE } } } : {},
      children: paragraflar(metin),
    }],
  });
  const buffer = Buffer.from(await Packer.toBuffer(doc));
  return { buffer, metin: basligiAyikla(metin), uyarilar };
}

/** Doldurulmuş metin(ler)den .docx. Birden çok metin verilirse her biri ayrı sayfadan başlar (toplu ihtar birleşik dosyası). */
export async function metindenDocx(metinler: string[], baslik: string): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [];
  metinler.forEach((m, i) => {
    const p = paragraflar(m);
    if (i > 0) children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
    children.push(...p);
  });
  const doc = new Document({ creator: "Doku Yönetim", title: baslik, sections: [{ children }] });
  return Buffer.from(await Packer.toBuffer(doc));
}

export async function belgeUret(tur: BelgeTuru, veri: BelgeVeri, secenek: BelgeSecenek = {}): Promise<Buffer> {
  return (await belgeUretDetay(tur, veri, secenek)).buffer;
}

const oran = (x: number, t: number) => {
  const onda = t === 0 ? 0 : Math.floor((x * 2000 + t) / (2 * t)); // yarım yukarı, onda bir hassasiyet
  return `%${Math.floor(onda / 10)},${onda % 10}`;
};

/** Nisap motoru çıktısını şablonun nisap/toplam yer tutucularına çevirir (README "Nisap / toplam alanları"). */
export function nisapAlanlari(s: NisapSonucu): BelgeVeri {
  const tn = s.toplanti;
  const durum = (b: boolean) => (b ? "Sağlandı" : "Sağlanmadı");
  return {
    toplam_oy: String(s.toplamOy), toplam_pay: String(s.toplamPay),
    hazir_oy: String(s.hazirOy), hazir_pay: String(s.hazirPay),
    hazir_oy_oran: oran(s.hazirOy, s.toplamOy), hazir_pay_oran: oran(s.hazirPay, s.toplamPay),
    gereken_oy: tn.oy ? String(tn.oy.gereken) : "—", gereken_pay: tn.pay ? String(tn.pay.gereken) : "—",
    oy_durum: tn.oy ? durum(tn.oy.saglandi) : "—", pay_durum: tn.pay ? durum(tn.pay.saglandi) : "—",
    nisap_durumu: tn.aranir ? durum(tn.saglandi) : "İkinci toplantı: nisap aranmaz",
    nisap_aciklama: tn.aciklama,
    uyarilar: s.uyarilar.map((metin) => ({ metin })),
  };
}
