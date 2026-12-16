import path from "node:path";
import { belgeUret, type BelgeTuru } from "@sitezeka/genel-kurul";
import { belgeVerisiKur, ToplantiYokHatasi } from "@/lib/veri/genel-kurul";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TURLER: Record<string, BelgeTuru> = { cagri: "CAGRI", hazirun: "HAZIRUN", tutanak: "TUTANAK", "karar-defteri": "KARAR_DEFTERI" };
const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const slug = (s: string) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function GET(_istek: Request, { params }: { params: Promise<{ tur: string }> }) {
  const { tur } = await params;
  const belgeTuru = TURLER[tur];
  if (!belgeTuru) return Response.json({ hata: "Geçersiz belge türü", gecerli: Object.keys(TURLER) }, { status: 404 });
  try {
    const { veri, toplanti } = await belgeVerisiKur();
    // Şablon klasörü: Next paketlemesinde import.meta.url güvenilmez; db.ts ile aynı biçimde cwd'den.
    const buffer = await belgeUret(belgeTuru, veri, { sablonDizini: path.resolve(process.cwd(), "../../docs/hukuk/sablonlar") });
    const ad = `${slug(toplanti.siteAd.split(" ")[0] ?? "site")}-${tur}-${toplanti.birinciTarih}.docx`;
    return new Response(new Uint8Array(buffer), {
      headers: { "Content-Type": MIME, "Content-Disposition": `attachment; filename="${ad}"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof ToplantiYokHatasi) return Response.json({ hata: e.message, kod: "TOPLANTI_YOK" }, { status: 404 });
    return Response.json({ hata: e instanceof Error ? e.message : "Belge üretilemedi" }, { status: 500 });
  }
}
