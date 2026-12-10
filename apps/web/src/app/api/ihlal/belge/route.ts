import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol } from "@/lib/yetki";
import { BELGE_TURLERI, ihlalBelgeDocx, type BelgeTuru } from "@/lib/veri/ihlal";
import { FinansHatasi } from "@/lib/veri/finans-ortak";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** KI-1: kural ihlali belgeleri (TASLAK — AVUKAT ONAYI BEKLİYOR) docx. ?ihlal=&tur=UYARI|IHTAR|CEZA_BILDIRIMI|ITIRAZ_KABUL|ITIRAZ_RET|TUTANAK|BASVURU[&ceza=&kurum=&gerekce=]. İzin: "ihlal". */
export async function GET(istek: Request) {
  const q = new URL(istek.url).searchParams;
  const ihlal = q.get("ihlal"), tur = q.get("tur") as BelgeTuru | null;
  if (!ihlal || !tur || !BELGE_TURLERI.includes(tur)) return Response.json({ hata: "ihlal ve geçerli tur gerekli", gecerli: BELGE_TURLERI }, { status: 400 });
  try {
    if (!(await izinKontrol(await aktifBaglam(), "ihlal"))) return Response.json({ hata: "Yetkiniz yok." }, { status: 403 });
    const c = await ihlalBelgeDocx(ihlal, tur, { cezaId: q.get("ceza") ?? undefined, kurum: q.get("kurum") ?? undefined, gerekce: q.get("gerekce") ?? undefined });
    return new Response(new Uint8Array(c.buffer), { headers: { "Content-Type": DOCX_MIME, "Content-Disposition": `attachment; filename="${c.dosyaAd}"`, "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ hata: e instanceof Error ? e.message : "Belge üretilemedi" }, { status: e instanceof FinansHatasi ? 400 : 500 });
  }
}
