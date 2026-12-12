// PDF-1: POST /api/hesap-durumu/toplu { ogeler: [{daire, rol}], bas?, bit? } -> { dosyalar: [{ ad, base64 }] } (en çok 40 belge).
// Tarayıcı parçalar halinde çağırır (ilerleme göstergesi) ve ZIP'i kendisi oluşturur (fflate). Dışarı hiçbir şey gönderilmez.
import { YetkiHatasi } from "@/lib/oturum";
import { FinansHatasi } from "@/lib/veri/finans-ortak";
import { pdfUret, type UretimOgesi } from "@/lib/veri/hesap-durumu-uretim";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const hata = (m: string, status: number) => Response.json({ hata: m }, { status });

export async function POST(istek: Request) {
  const g = (await istek.json().catch(() => null)) as { ogeler?: unknown; bas?: unknown; bit?: unknown } | null;
  if (!g || !Array.isArray(g.ogeler)) return hata("Geçersiz istek.", 400);
  try {
    const ogeler: UretimOgesi[] = g.ogeler.map((o) => ({ daire: String((o as UretimOgesi)?.daire ?? ""), rol: (o as UretimOgesi)?.rol === "KIRACI" ? "KIRACI" : "MALIK" }));
    const p = await pdfUret(ogeler, { baslangic: typeof g.bas === "string" && g.bas ? g.bas : undefined, bitis: typeof g.bit === "string" && g.bit ? g.bit : undefined });
    return Response.json({ dosyalar: p.map((x) => ({ ad: x.ad, base64: x.veri.toString("base64") })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof YetkiHatasi) return hata(e.message, 403);
    if (e instanceof FinansHatasi) return hata(e.message, 400);
    console.error("[api/hesap-durumu/toplu]", e);
    return hata("PDF'ler hazırlanamadı.", 500);
  }
}
