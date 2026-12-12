// GET /sakin/[daire]/ekstre/pdf?baslangic=YYYY-AA-GG&bitis=YYYY-AA-GG&kalem=AIDAT,YAKIT -> yazdırılabilir ekstre (HTML; tarayıcıdan PDF kaydedilir).
// Sakin yalnız kendi dairesi; başka/olmayan daire 404. İndirme DenetimIzi'ne yazılır.
import { sakinEkstreIndir } from "@/lib/veri/sakin-portal-actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(istek: Request, { params }: { params: Promise<{ daire: string }> }) {
  const { daire } = await params;
  const q = new URL(istek.url).searchParams;
  const kalem = q.get("kalem");
  const s = await sakinEkstreIndir(decodeURIComponent(daire), {
    baslangic: q.get("baslangic") ?? undefined, bitis: q.get("bitis") ?? undefined, kalemler: kalem ? kalem.split(",").filter(Boolean) : undefined,
  });
  if (!s.ok) return Response.json({ hata: s.hata }, { status: s.durum });
  return new Response(s.belge.html, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": `inline; filename="${s.belge.dosyaAdi}"`, "Cache-Control": "no-store" } });
}
