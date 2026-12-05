// GET /api/rapor/[tur]?baslangic=&bitis=&bicim=xlsx|docx  (V2-05). İndirme DenetimIzi'ne yazılır (spec §9.5, §10.10).
import { MuhasebeHatasi } from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { YetkiHatasi, yetkiKontrol } from "@/lib/oturum";
import { siteGetir } from "@/lib/veri/daireler";
import { KULLANICI } from "@/lib/veri/finans-ortak";
import { raporGetir, raporTuruMu } from "@/lib/veri/rapor";
import { raporuDocx } from "@/lib/veri/rapor-belge";
import { DOCX_MIME, raporDosyaAdi, raporuXlsx, XLSX_MIME } from "@/lib/veri/rapor-excel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

export async function GET(istek: Request, { params }: { params: Promise<{ tur: string }> }) {
  const { tur } = await params;
  if (!raporTuruMu(tur)) return hata(`Geçersiz rapor türü: ${tur}`, 404);
  const q = new URL(istek.url).searchParams;
  const bicim = q.get("bicim") ?? "xlsx";
  if (bicim !== "xlsx" && bicim !== "docx") return hata("bicim xlsx veya docx olmalı.", 400);
  if (bicim === "docx" && tur !== "denetim" && tur !== "faaliyet") return hata("docx yalnız denetim ve faaliyet raporu için.", 400);
  const baslangic = q.get("baslangic") ?? "";
  const bitis = q.get("bitis") ?? "";
  try {
    await yetkiKontrol(["YONETICI", "DENETCI", "KURUL_UYESI", "KULLANICI"]);
    const rapor = await raporGetir(tur, { baslangic, bitis, kasaId: q.get("kasaId") ?? undefined, cariIdleri: q.get("cariIdleri")?.split(",").filter(Boolean) });
    const buffer = bicim === "xlsx" ? await raporuXlsx(rapor) : (await raporuDocx(tur as "denetim" | "faaliyet", rapor)).buffer;
    const siteId = (await siteGetir()).id;
    await db.denetimIzi.create({
      data: { siteId, tablo: "Rapor", kayitId: tur, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ tur, baslangic, bitis, bicim }), neden: "Rapor indirildi (kişisel veri içerebilir)" },
    });
    const ad = raporDosyaAdi(rapor, tur, bicim);
    return new Response(new Uint8Array(buffer), {
      headers: { "Content-Type": bicim === "xlsx" ? XLSX_MIME : DOCX_MIME, "Content-Disposition": `attachment; filename="${ad}"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof YetkiHatasi) return hata(e.message, 403);
    if (e instanceof MuhasebeHatasi) return hata(e.message, 400);
    console.error("[api/rapor]", e);
    return hata("Rapor üretilemedi.", 500);
  }
}
