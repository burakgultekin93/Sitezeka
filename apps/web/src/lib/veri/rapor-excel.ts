// Rapor -> .xlsx (exceljs). Tutarlar SAYI hücresidir (metin değil), biçim `#,##0.00 "₺"`; Excel kullanıcı yerelinde 1.234,56 ₺ gösterir.
import ExcelJS from "exceljs";
import type { Rapor, RaporSutun } from "@sitezeka/muhasebe";

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const TUTAR_FORMAT = '#,##0.00 "₺";[Red]-#,##0.00 "₺"';

const slug = (s: string) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** "kalevar-mizan-2026-11.xlsx": tek ay ise YYYY-AA, değilse başlangıç_bitiş. */
export function raporDosyaAdi(r: Rapor, tur: string, uzanti: "xlsx" | "docx"): string {
  const site = slug((r.siteAdi ?? "site").split(" ")[0] ?? "site") || "site";
  const { baslangic: b, bitis: e } = r.donem;
  const donem = !b || !e ? (e ?? b ?? "tum") : b.slice(0, 7) === e.slice(0, 7) ? b.slice(0, 7) : `${b}_${e}`;
  return `${site}-${tur}-${donem}.${uzanti}`;
}

const sayfaAdi = (baslik: string) => baslik.replace(/\s*\(.*$/, "").replace(/[:\\/?*[\]]/g, "-").slice(0, 31) || "Rapor";
const tarihHucre = (s: string) => new Date(`${s}T00:00:00.000Z`);
const tl = (k: number) => Number((k / 100).toFixed(2)); // kuruş -> sayı hücresi (2 ondalık, tam)

function hucreDegeri(s: RaporSutun, v: string | number | null | undefined): ExcelJS.CellValue {
  if ((v === null || v === undefined || v === "") && s.tur === "YUZDE" && s.ad.startsWith("Değişim")) return "ilk dönem";
  if (v === null || v === undefined || v === "") return null;
  if (s.tur === "TUTAR" && typeof v === "number") return tl(v);
  if (s.tur === "TARIH" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return tarihHucre(v);
  return v;
}
const hucreFormati = (s: RaporSutun): string | undefined =>
  s.tur === "TUTAR" ? TUTAR_FORMAT : s.tur === "TARIH" ? "dd.mm.yyyy" : s.tur === "YUZDE" ? '0.0"%"' : s.tur === "SAYI" ? "0" : undefined;

export async function raporuXlsx(r: Rapor): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Doku Yönetim";
  wb.created = new Date(`${r.uretimTarihi ?? "2026-11-28"}T00:00:00.000Z`);
  const ws = wb.addWorksheet(sayfaAdi(r.baslik), { views: [{ showGridLines: true }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const n = Math.max(1, r.sutunlar.length);
  const birlestir = (satir: number) => { if (n > 1) ws.mergeCells(satir, 1, satir, n); };

  const baslik = ws.addRow([r.baslik]);
  baslik.font = { bold: true, size: 14 };
  birlestir(baslik.number);
  const bilgi = (m: string) => { const x = ws.addRow([m]); birlestir(x.number); return x; };
  if (r.siteAdi) bilgi(r.siteAdi).font = { bold: true };
  const { baslangic, bitis } = r.donem;
  bilgi(`Dönem: ${baslangic ? baslangic.split("-").reverse().join(".") : "…"} – ${bitis ? bitis.split("-").reverse().join(".") : "…"}`);
  if (r.uretimTarihi) bilgi(`Üretim tarihi: ${r.uretimTarihi.split("-").reverse().join(".")}`);
  bilgi(`Uzlaşma: Mizan ${r.kanit.mizanDengeli ? "dengeli ✓" : "DENGESİZ ✗"} · Defter = Motor ${r.kanit.defterMotorEsit ? "✓" : "✗ (kanıt yok/fark var)"}`).font = { italic: true, color: { argb: r.kanit.mizanDengeli && r.kanit.defterMotorEsit ? "FF166534" : "FF991B1B" } };
  if (r.aciklama?.length) {
    ws.addRow([]);
    for (const a of r.aciklama) { const x = bilgi(a); x.alignment = { wrapText: true, vertical: "top" }; x.height = Math.max(18, Math.ceil(a.length / 110) * 16); }
  }
  ws.addRow([]);

  const baslikSatiri = ws.addRow(r.sutunlar.map((s) => s.ad));
  baslikSatiri.font = { bold: true, color: { argb: "FFFFFFFF" } };
  baslikSatiri.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
  baslikSatiri.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  ws.views = [{ state: "frozen", ySplit: baslikSatiri.number }];

  const kalin = new Set(r.kalinSatirlar ?? []);
  const yaz = (v: Record<string, string | number | null>, kalinMi: boolean) => {
    const satir = ws.addRow(r.sutunlar.map((s) => hucreDegeri(s, v[s.anahtar])));
    r.sutunlar.forEach((s, i) => {
      const c = satir.getCell(i + 1);
      const f = hucreFormati(s);
      if (f) c.numFmt = f;
      if (s.tur === "TUTAR" || s.tur === "YUZDE" || s.tur === "SAYI") c.alignment = { horizontal: "right" };
    });
    if (kalinMi) satir.font = { bold: true };
    return satir;
  };
  r.satirlar.forEach((v, i) => yaz(v, kalin.has(i)));
  if (r.satirlar.length === 0) { const x = ws.addRow(["Bu dönemde kayıt yok — dönemi genişletin."]); birlestir(x.number); x.font = { italic: true }; }
  if (r.toplamlar) {
    const t = yaz(r.toplamlar, true);
    t.border = { top: { style: "thin" }, bottom: { style: "double" } };
  }

  if (r.dipnotlar.length) {
    ws.addRow([]);
    const d = ws.addRow(["Dipnotlar"]);
    d.font = { bold: true };
    r.dipnotlar.forEach((m, i) => {
      const x = ws.addRow([`${i + 1}. ${m}`]);
      birlestir(x.number);
      x.alignment = { wrapText: true, vertical: "top" };
      x.height = Math.max(16, Math.ceil(m.length / 110) * 15);
    });
  }

  // Sütun genişlikleri: başlık ve içerik uzunluğuna göre (10–48)
  r.sutunlar.forEach((s, i) => {
    let en = s.ad.length + 2;
    for (const v of r.satirlar) { const x = v[s.anahtar]; en = Math.max(en, s.tur === "TUTAR" ? 16 : s.tur === "TARIH" ? 12 : String(x ?? "").length + 2); }
    ws.getColumn(i + 1).width = Math.min(48, Math.max(10, en));
  });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** HR-1: kullanıcı hareketleri -> .xlsx (metin hücreleri; değişiklikler "Alan: önceki → sonraki" satırları). */
export async function hareketlerXlsx(
  satirlar: { zamanMetni: string; kullaniciAd: string; islemEtiket: string; kayitEtiket: string; neden: string | null; degisiklikler: { alan: string; onceki: string; sonraki: string }[] }[],
  meta: { siteAdi: string; baslangic?: string; bitis?: string; toplam: number },
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Doku Yönetim";
  const ws = wb.addWorksheet("Kullanıcı hareketleri", { pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const t = ws.addRow(["Kullanıcı hareketleri"]); t.font = { bold: true, size: 14 }; ws.mergeCells(t.number, 1, t.number, 6);
  const gg = (s?: string) => (s ? s.split("-").reverse().join(".") : "…");
  const b = ws.addRow([`${meta.siteAdi} · Dönem: ${gg(meta.baslangic)} – ${gg(meta.bitis)} · ${meta.toplam} kayıt`]); ws.mergeCells(b.number, 1, b.number, 6);
  ws.addRow([]);
  const h = ws.addRow(["Zaman", "Kullanıcı", "İşlem", "Kayıt", "Neden", "Değişiklikler (önceki → sonraki)"]);
  h.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
  ws.views = [{ state: "frozen", ySplit: h.number }];
  for (const s of satirlar) {
    const r = ws.addRow([s.zamanMetni, s.kullaniciAd, s.islemEtiket, s.kayitEtiket, s.neden ?? "", s.degisiklikler.map((d) => `${d.alan}: ${d.onceki} → ${d.sonraki}`).join("\n")]);
    r.alignment = { vertical: "top", wrapText: true };
  }
  [17, 22, 22, 36, 36, 70].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  return Buffer.from(await wb.xlsx.writeBuffer());
}
