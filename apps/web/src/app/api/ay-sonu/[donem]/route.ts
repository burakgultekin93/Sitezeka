// GET /api/ay-sonu/[donem]?onay=1  -> yazdırılabilir HTML (PDF: tarayıcıdan yazdır). F-3.
// POST { onay: true, sablon?: string[] } -> yönetici düzenlemeli (yer tutucu şablonlu) paket. Onay yoksa 400. İndirme DenetimIzi'ne yazılır.
import { YetkiHatasi, yetkiKontrol } from "@/lib/oturum";
import { AySonuHatasi } from "@/lib/veri/ay-sonu";
import { ayPaketiBelge } from "@/lib/veri/ay-sonu-belge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

async function uret(donem: string, onay: boolean, sablon?: string[]) {
  try {
    await yetkiKontrol(["YONETICI", "DENETCI", "KULLANICI"]);
    const b = await ayPaketiBelge(donem, { onay, ...(sablon ? { duzenlenmisSablon: sablon } : {}) });
    return new Response(b.html, {
      headers: { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": `inline; filename="${b.dosyaAdi}"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof YetkiHatasi) return hata(e.message, 403);
    if (e instanceof AySonuHatasi) return hata(e.message, 400);
    if (e instanceof Error && /^(Onay verilmeden|Düzenlenen metin)/.test(e.message)) return hata(e.message, 400);
    console.error("[api/ay-sonu]", e);
    return hata("Paket üretilemedi.", 500);
  }
}

export async function GET(istek: Request, { params }: { params: Promise<{ donem: string }> }) {
  const { donem } = await params;
  return uret(donem, new URL(istek.url).searchParams.get("onay") === "1");
}

export async function POST(istek: Request, { params }: { params: Promise<{ donem: string }> }) {
  const { donem } = await params;
  const g = (await istek.json().catch(() => null)) as { onay?: unknown; sablon?: unknown } | null;
  const sablon = Array.isArray(g?.sablon) && g!.sablon.every((x) => typeof x === "string") ? (g!.sablon as string[]) : undefined;
  return uret(donem, g?.onay === true, sablon);
}
