import { antetliEvrak, birlesikIhtarDocx, DOCX_MIME, HukukHatasi, kayitliBelgeDocx, vekaletname, type DocxCikti } from "@/lib/veri/hukuk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TURLER = ["ihtar", "ihtar-birlesik", "icra-on-bilgi", "vekaletname", "antetli"];

/** Hukuk belgeleri (TASLAK — AVUKAT ONAYI BEKLİYOR) docx indirme. ihtar|icra-on-bilgi: ?id= · ihtar-birlesik: ?ids=a,b · vekaletname: ?daire=&toplanti= · antetli: ?konu=&metin= */
export async function GET(istek: Request, { params }: { params: Promise<{ tur: string }> }) {
  const { tur } = await params;
  if (!TURLER.includes(tur)) return Response.json({ hata: "Geçersiz belge türü", gecerli: TURLER }, { status: 404 });
  const q = new URL(istek.url).searchParams;
  try {
    let c: DocxCikti;
    if (tur === "ihtar" || tur === "icra-on-bilgi") {
      const id = q.get("id");
      if (!id) return Response.json({ hata: "id gerekli" }, { status: 400 });
      c = await kayitliBelgeDocx(id, tur === "ihtar" ? "IHTAR" : "ICRA_ON_BILGI");
    } else if (tur === "ihtar-birlesik") {
      const ids = (q.get("ids") ?? "").split(",").filter(Boolean);
      if (!ids.length) return Response.json({ hata: "ids gerekli" }, { status: 400 });
      c = await birlesikIhtarDocx(ids);
    } else if (tur === "vekaletname") {
      const daire = q.get("daire"), toplanti = q.get("toplanti");
      if (!daire || !toplanti) return Response.json({ hata: "daire ve toplanti gerekli" }, { status: 400 });
      c = await vekaletname(daire, toplanti, { vekilAd: q.get("vekil") ?? undefined, vekilSifat: q.get("sifat") ?? undefined });
    } else {
      const konu = q.get("konu");
      if (!konu) return Response.json({ hata: "konu gerekli" }, { status: 400 });
      c = await antetliEvrak({ konu, metin: q.get("metin") ?? undefined });
    }
    return new Response(new Uint8Array(c.buffer), {
      headers: { "Content-Type": DOCX_MIME, "Content-Disposition": `attachment; filename="${c.dosyaAd}"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    const durum = e instanceof HukukHatasi ? 400 : 500;
    return Response.json({ hata: e instanceof Error ? e.message : "Belge üretilemedi" }, { status: durum });
  }
}
