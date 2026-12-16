// DA-2: GET|POST /api/rapor/hesap-ozeti
//   GET  ?tur=daire|cari &ids=B-1,B-2 (veya ids=TUMU) &bas=YYYY-AA-GG &bit=YYYY-AA-GG &bicim=xlsx|json
//   POST { tur, ids: string[] | "TUMU", bas, bit, bicim }   (uzun id listesi için)
// xlsx: "Özet" + her daire/cari ayrı sayfa. json: yazdırma sayfası için aynı veri. İndirme DenetimIzi'ne yazılır.
import { db } from "@/lib/db";
import { aktifBaglam, YetkiHatasi } from "@/lib/oturum";
import { izinGerekli, izinKontrol } from "@/lib/yetki";
import { siteGetir } from "@/lib/veri/daireler";
import { FinansHatasi, KULLANICI } from "@/lib/veri/finans-ortak";
import { cariOzeti, cariOzetiXlsx, hesapOzeti, hesapOzetiXlsx, XLSX_MIME } from "@/lib/veri/hesap-ozeti";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const hata = (m: string, status: number) => Response.json({ hata: m }, { status });
interface Girdi { tur: string; ids: string[] | "TUMU"; bas: string; bit: string; bicim: string }

async function isle(g: Girdi): Promise<Response> {
  try {
    if (g.tur !== "daire" && g.tur !== "cari") return hata("tur daire veya cari olmalı.", 400);
    if (g.bicim !== "xlsx" && g.bicim !== "json") return hata("bicim xlsx veya json olmalı.", 400);
    await izinGerekli("okuma.mali");
    const kisiGorur = await izinKontrol(await aktifBaglam(), "okuma.kisi");
    const o = g.tur === "daire"
      ? await hesapOzeti({ daireIdler: g.ids, baslangic: g.bas, bitis: g.bit }, { kisiGorur })
      : await cariOzeti({ cariIdler: g.ids, baslangic: g.bas, bitis: g.bit }, { kisiGorur });
    if (g.bicim === "json") return Response.json(o, { headers: { "Cache-Control": "no-store" } });
    const buf = g.tur === "daire" ? await hesapOzetiXlsx(o as Awaited<ReturnType<typeof hesapOzeti>>) : await cariOzetiXlsx(o as Awaited<ReturnType<typeof cariOzeti>>);
    const siteId = (await siteGetir()).id;
    await db.denetimIzi.create({
      data: { siteId, tablo: "Rapor", kayitId: `hesap-ozeti-${g.tur}`, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ tur: g.tur, adet: g.ids === "TUMU" ? "TUMU" : g.ids.length, bas: g.bas, bit: g.bit }), neden: "Hesap özeti indirildi (kişisel veri içerebilir)" },
    });
    return new Response(new Uint8Array(buf), {
      headers: { "Content-Type": XLSX_MIME, "Content-Disposition": `attachment; filename="hesap-ozeti-${g.tur}-${g.bas}_${g.bit}.xlsx"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof YetkiHatasi) return hata(e.message, 403);
    if (e instanceof FinansHatasi || (e instanceof Error && /bulunamadı/i.test(e.message))) return hata((e as Error).message, 400);
    console.error("[api/rapor/hesap-ozeti]", e);
    return hata("Hesap özeti üretilemedi.", 500);
  }
}

const idler = (s: string | null): string[] | "TUMU" => (s === "TUMU" ? "TUMU" : (s ?? "").split(",").map((x) => x.trim()).filter(Boolean));

export async function GET(istek: Request) {
  const q = new URL(istek.url).searchParams;
  return isle({ tur: q.get("tur") ?? "daire", ids: idler(q.get("ids")), bas: q.get("bas") ?? "", bit: q.get("bit") ?? "", bicim: q.get("bicim") ?? "xlsx" });
}
export async function POST(istek: Request) {
  const g = (await istek.json().catch(() => null)) as Partial<Girdi> | null;
  if (!g || typeof g !== "object") return hata("Geçersiz istek.", 400);
  const ids = g.ids === "TUMU" ? "TUMU" : Array.isArray(g.ids) ? g.ids.map(String).slice(0, 5000) : [];
  return isle({ tur: String(g.tur ?? "daire"), ids, bas: String(g.bas ?? ""), bit: String(g.bit ?? ""), bicim: String(g.bicim ?? "xlsx") });
}
