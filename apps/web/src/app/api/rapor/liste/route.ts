// DA-2: GET|POST /api/rapor/liste
//   GET  ?ekran=daireler|cari &ids=a,b (yoksa filtredeki tümü) &durum=AKTIF_MALIK|... &bakiye=BORCLU|ALACAKLI|BORCSUZ|MIN:<kuruş> &arama= &bicim=xlsx|json
//   POST { ekran, ids?: string[], durum?, bakiye?, arama?, bicim }
// json: yazdırma sayfası için aynı tablo ({baslik,dosya,notlar,sutunlar,satirlar}); xlsx: aynı tablo Excel. Tutarlar kuruş (Int).
// ids: daireler için daire kodu/dbId (eski malik/kiracı sekmesinde kisiId), cari için cariId.
import { db } from "@/lib/db";
import { aktifBaglam, YetkiHatasi } from "@/lib/oturum";
import { izinGerekli, izinKontrol } from "@/lib/yetki";
import { siteGetir } from "@/lib/veri/daireler";
import { FinansHatasi, KULLANICI } from "@/lib/veri/finans-ortak";
import { listeXlsx, XLSX_MIME } from "@/lib/veri/hesap-ozeti";
import { bakiyeFiltreCoz, listeTablosu, type ListeEkran } from "@/lib/veri/liste-filtre";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const hata = (m: string, status: number) => Response.json({ hata: m }, { status });
interface Girdi { ekran: string; ids?: string[]; durum?: string; bakiye?: string; arama?: string; bicim: string }
const temiz = (s: string) => s.replace(/[^A-Za-z0-9._-]+/g, "-").slice(0, 60) || "liste";

async function isle(g: Girdi): Promise<Response> {
  try {
    if (g.ekran !== "daireler" && g.ekran !== "cari") return hata("ekran daireler veya cari olmalı.", 400);
    if (g.bicim !== "xlsx" && g.bicim !== "json") return hata("bicim xlsx veya json olmalı.", 400);
    await izinGerekli("okuma.mali");
    const kisiGorur = await izinKontrol(await aktifBaglam(), "okuma.kisi");
    const t = await listeTablosu({ ekran: g.ekran as ListeEkran, ids: g.ids?.length ? g.ids : undefined, durum: g.durum || undefined, bakiye: bakiyeFiltreCoz(g.bakiye), arama: g.arama || undefined }, { kisiGorur });
    if (g.bicim === "json") return Response.json(t, { headers: { "Cache-Control": "no-store" } });
    const buf = await listeXlsx(t);
    const siteId = (await siteGetir()).id;
    await db.denetimIzi.create({
      data: { siteId, tablo: "Rapor", kayitId: `liste-${g.ekran}`, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ ekran: g.ekran, durum: g.durum, bakiye: g.bakiye, secilen: g.ids?.length ?? "TUMU", satir: t.satirlar.length }), neden: "Liste Excel'i indirildi (kişisel veri içerebilir)" },
    });
    return new Response(new Uint8Array(buf), {
      headers: { "Content-Type": XLSX_MIME, "Content-Disposition": `attachment; filename="${temiz(t.dosya)}.xlsx"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof YetkiHatasi) return hata(e.message, 403);
    if (e instanceof FinansHatasi) return hata(e.message, 400);
    console.error("[api/rapor/liste]", e);
    return hata("Liste üretilemedi.", 500);
  }
}

export async function GET(istek: Request) {
  const q = new URL(istek.url).searchParams;
  const ids = q.get("ids")?.split(",").map((x) => x.trim()).filter(Boolean);
  return isle({ ekran: q.get("ekran") ?? "", ids, durum: q.get("durum") ?? undefined, bakiye: q.get("bakiye") ?? undefined, arama: q.get("arama") ?? undefined, bicim: q.get("bicim") ?? "xlsx" });
}
export async function POST(istek: Request) {
  const g = (await istek.json().catch(() => null)) as Partial<Girdi> | null;
  if (!g || typeof g !== "object") return hata("Geçersiz istek.", 400);
  return isle({ ekran: String(g.ekran ?? ""), ids: Array.isArray(g.ids) ? g.ids.map(String).slice(0, 5000) : undefined, durum: g.durum ? String(g.durum) : undefined, bakiye: g.bakiye ? String(g.bakiye) : undefined, arama: g.arama ? String(g.arama) : undefined, bicim: String(g.bicim ?? "xlsx") });
}
