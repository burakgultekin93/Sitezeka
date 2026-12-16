// GET /sakin/[daire]/belgeler/[belgeId]/indir -> sakine açık belge (maskeli, hukuk notlu). Kapalı belge / başka daire = 404. Açma DenetimIzi'ne yazılır.
import { sakinBelgeGor } from "@/lib/veri/sakin-portal-actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_istek: Request, { params }: { params: Promise<{ daire: string; belgeId: string }> }) {
  const { daire, belgeId } = await params;
  const s = await sakinBelgeGor(decodeURIComponent(daire), belgeId);
  if (!s.ok) return Response.json({ hata: s.hata }, { status: s.durum });
  return new Response(s.icerik.html, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": `inline; filename="${s.icerik.dosyaAdi}"`, "Cache-Control": "no-store" } });
}
