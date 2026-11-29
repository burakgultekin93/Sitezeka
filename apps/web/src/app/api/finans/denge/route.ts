// GET /api/finans/denge: tüm muhasebe kayıtlarının mizan dengesi (Σ borç = Σ alacak). Salt okunur; demo/QA kontrolü için JSON.
import { MuhasebeHatasi } from "@sitezeka/muhasebe";
import { raporGetir } from "@/lib/veri/rapor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const r = await raporGetir("mizan", { baslangic: "2000-01-01", bitis: "2099-12-31" });
    return Response.json({ dengeli: r.kanit.mizanDengeli === true, toplamBorcKurus: r.ozet.toplamBorc, toplamAlacakKurus: r.ozet.toplamAlacak }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof MuhasebeHatasi) return Response.json({ hata: e.message }, { status: 400 });
    console.error("[api/finans/denge]", e);
    return Response.json({ hata: "Mizan hesaplanamadı." }, { status: 500 });
  }
}
