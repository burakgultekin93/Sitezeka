// POST /api/liste/excel  { baslik, dosya, sutunlar, satirlar }  -> .xlsx (ortak liste "Excel" düğmesi).
// Tutarlar kuruş (tamsayı) gelir; toplam decimal.js ile alınır, hücre sayıdır.
import ExcelJS from "exceljs";
import { kurusToplam } from "@sitezeka/hesap";
import { YetkiHatasi, yetkiKontrol } from "@/lib/oturum";
import type { ListeExcelIstegi } from "@/lib/liste-excel";
import { XLSX_MIME } from "@/lib/veri/rapor-excel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TUTAR_FORMAT = '#,##0.00 "₺";[Red]-#,##0.00 "₺"';
const tl = (k: number) => Number((k / 100).toFixed(2));
const temiz = (s: string) => s.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "liste";

export async function POST(istek: Request) {
  try {
    await yetkiKontrol(["YONETICI", "DENETCI", "KURUL_UYESI", "KULLANICI"]);
    const g = (await istek.json()) as ListeExcelIstegi;
    if (!g || !Array.isArray(g.sutunlar) || !Array.isArray(g.satirlar) || g.satirlar.length > 20000) return Response.json({ hata: "Geçersiz liste." }, { status: 400 });
    const wb = new ExcelJS.Workbook();
    wb.creator = "Doku Yönetim (demo)";
    const ws = wb.addWorksheet(String(g.baslik ?? "Liste").replace(/[:\\/?*[\]]/g, "-").slice(0, 31) || "Liste");
    const b = ws.addRow([String(g.baslik ?? "Liste")]);
    b.font = { bold: true, size: 14 };
    for (const n of Array.isArray(g.notlar) ? g.notlar.slice(0, 5) : []) { const x = ws.addRow([String(n).slice(0, 300)]); x.font = { italic: true }; }
    ws.addRow([]);
    const ust = ws.addRow(g.sutunlar.map((s) => s.ad));
    ust.font = { bold: true, color: { argb: "FFFFFFFF" } };
    ust.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
    ws.views = [{ state: "frozen", ySplit: ust.number }];
    g.sutunlar.forEach((s, i) => {
      const k = ws.getColumn(i + 1);
      k.width = s.tur === "METIN" ? 28 : 16;
      if (s.tur === "TUTAR") k.numFmt = TUTAR_FORMAT;
      if (s.tur === "TARIH") k.numFmt = "dd.mm.yyyy";
    });
    for (const satir of g.satirlar) {
      ws.addRow(g.sutunlar.map((s, i) => {
        const v = satir[i];
        if (v === null || v === undefined || v === "") return null;
        if (s.tur === "TUTAR" && typeof v === "number") return tl(v);
        if (s.tur === "TARIH" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return new Date(`${v.slice(0, 10)}T00:00:00.000Z`);
        return v;
      }));
    }
    if (g.sutunlar.some((s) => s.topla)) {
      const t = ws.addRow(g.sutunlar.map((s, i) => i === 0 ? "Toplam" : s.topla ? tl(kurusToplam(g.satirlar.map((r) => (typeof r[i] === "number" ? (r[i] as number) : 0)))) : null));
      t.font = { bold: true };
    }
    const buf = await wb.xlsx.writeBuffer();
    return new Response(new Uint8Array(buf as ArrayBuffer), {
      headers: { "Content-Type": XLSX_MIME, "Content-Disposition": `attachment; filename="${temiz(g.dosya ?? "liste")}.xlsx"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof YetkiHatasi) return Response.json({ hata: e.message }, { status: 403 });
    console.error("[api/liste/excel]", e);
    return Response.json({ hata: "Excel üretilemedi." }, { status: 500 });
  }
}
