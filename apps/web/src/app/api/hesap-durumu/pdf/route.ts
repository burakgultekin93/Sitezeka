// PDF-1: GET /api/hesap-durumu/pdf?daire=A-2&rol=MALIK|KIRACI[&bas=&bit=]  -> tek PDF (indirme DenetimIzi'ne yazılır).
import { YetkiHatasi } from "@/lib/oturum";
import { FinansHatasi } from "@/lib/veri/finans-ortak";
import { pdfUret } from "@/lib/veri/hesap-durumu-uretim";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const hata = (m: string, status: number) => Response.json({ hata: m }, { status });

export async function GET(istek: Request) {
  const q = new URL(istek.url).searchParams;
  try {
    const rol = q.get("rol") === "KIRACI" ? "KIRACI" : "MALIK";
    const [p] = await pdfUret([{ daire: q.get("daire") ?? "", rol }], { baslangic: q.get("bas") || undefined, bitis: q.get("bit") || undefined });
    return new Response(new Uint8Array(p!.veri), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${p!.ad}"`, "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof YetkiHatasi) return hata(e.message, 403);
    if (e instanceof FinansHatasi) return hata(e.message, 400);
    console.error("[api/hesap-durumu/pdf]", e);
    return hata("PDF hazırlanamadı.", 500);
  }
}
