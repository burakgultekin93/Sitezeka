// GET /api/aktarim/sablon?tur=DAIRE_MALIK|DEVIR|BANKA → Doku Yönetim şablonu (.xlsx; 2 örnek satır + açıklama sayfası).
import { sablonUret, XLSX_MIME } from "@/lib/veri/aktarim";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DOSYA: Record<string, string> = { DAIRE_MALIK: "sitezeka-sablon-daire-malik.xlsx", DEVIR: "sitezeka-sablon-devir-bakiyesi.xlsx", BANKA: "sitezeka-sablon-banka-hareketi.xlsx" };

export async function GET(istek: Request) {
  const tur = new URL(istek.url).searchParams.get("tur") ?? "";
  if (!(tur in DOSYA)) return Response.json({ hata: "tur DAIRE_MALIK, DEVIR veya BANKA olmalı." }, { status: 400 });
  const buffer = await sablonUret(tur as "DAIRE_MALIK" | "DEVIR" | "BANKA");
  return new Response(new Uint8Array(buffer), {
    headers: { "Content-Type": XLSX_MIME, "Content-Disposition": `attachment; filename="${DOSYA[tur]}"`, "Cache-Control": "no-store" },
  });
}
