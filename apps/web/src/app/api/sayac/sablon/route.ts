// GET /api/sayac/sablon → sayaç tanım şablonu (.xlsx: Bölüm, Tür, Birim, Seri no, Başlangıç okuma). SY-1.
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import { sayacListesi, sablonUret, SAYAC_XLSX_MIME } from "@/lib/veri/sayac-tanim";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await okumaYetkisi();
    const l = await sayacListesi();
    const buffer = await sablonUret(l.bolumler.slice(0, 2).map((b) => b.kod));
    return new Response(new Uint8Array(buffer), {
      headers: { "Content-Type": SAYAC_XLSX_MIME, "Content-Disposition": 'attachment; filename="sitezeka-sablon-sayac.xlsx"', "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof YetkiHatasi) return Response.json({ hata: e.message }, { status: 403 });
    return Response.json({ hata: "Şablon üretilemedi." }, { status: 500 });
  }
}
