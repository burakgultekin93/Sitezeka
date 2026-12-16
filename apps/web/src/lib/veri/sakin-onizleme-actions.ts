"use server";
// SK-1: yönetici "sakin gözüyle bak". Salt okunur; yalnız kendi sitesinin bölümü; DenetimIzi'ne kişisel veri içermeyen kayıt.
import { db } from "@/lib/db";
import { daireKodu } from "@/lib/daire-kod";
import { izinGerekli } from "@/lib/yetki";
import { YetkiHatasi } from "@/lib/oturum";

export type OnizlemeSonucu = { ok: true; yol: string } | { ok: false; hata: string };

/** daireId = Daire.id (cuid) ya da bölüm kodu. okuma.mali izni (yönetici her zaman) gerekir; başka sitenin bölümü "bulunamadı". */
export async function sakinOnizlemeAc(daireRef: string): Promise<OnizlemeSonucu> {
  try {
    const b = await izinGerekli("okuma.mali");
    const siteId = b.siteId;
    const ref = String(daireRef ?? "").trim();
    if (!ref) return { ok: false, hata: "Bölüm bulunamadı." };
    const hepsi = await db.daire.findMany({ where: { siteId }, include: { blok: true } });
    const d = hepsi.find((x) => x.id === ref) ?? hepsi.find((x) => daireKodu(x.blok.ad, x.no) === ref.toUpperCase());
    if (!d) return { ok: false, hata: "Bölüm bulunamadı." };
    const kod = daireKodu(d.blok.ad, d.no);
    await db.denetimIzi.create({ data: { siteId, tablo: "Daire", kayitId: d.id, islem: "ONIZLEME", kullanici: "yonetici", neden: "Sakin önizleme açıldı (salt okunur)" } });
    return { ok: true, yol: `/sakin/${encodeURIComponent(kod)}?onizleme=1` };
  } catch (e) {
    if (e instanceof YetkiHatasi) return { ok: false, hata: e.message };
    console.error("[sakinOnizlemeAc]", e);
    return { ok: false, hata: "Önizleme açılamadı." };
  }
}
