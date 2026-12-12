"use server";
import { izinMesaji } from "@/lib/yetki";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { siteGetir } from "@/lib/veri/daireler";
import { malikListesi, toplantiGetir } from "@/lib/veri/genel-kurul";
import type { IslemSonucu } from "@/lib/veri/genel-kurul-actions";

/** Hazirundan bir bölümü çıkarır (yanlış işaretleme düzeltmesi); o bölümün oyları da silinir. Denetim izine yazılır. */
export async function katilimiKaldir(daireKod: string): Promise<IslemSonucu> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
  try {
    const site = await siteGetir();
    const [t, m] = await Promise.all([toplantiGetir(), malikListesi()]);
    const d = m.find((x) => x.kod === daireKod);
    if (!d) return { ok: false, hata: `Daire bulunamadı: ${daireKod}` };
    await db.$transaction([
      db.oy.deleteMany({ where: { toplantiId: t.id, daireId: d.daireId } }),
      db.katilim.deleteMany({ where: { toplantiId: t.id, daireId: d.daireId } }),
      db.denetimIzi.create({ data: { siteId: site.id, tablo: "Katilim", kayitId: `${t.id}:${d.daireId}`, islem: "DUZELT", kullanici: "demo-yonetici", neden: `Hazirun düzeltmesi: ${daireKod}` } }),
    ]);
    revalidatePath("/genel-kurul");
    return { ok: true };
  } catch {
    return { ok: false, hata: "Kayıt kaldırılamadı. Tekrar deneyin." };
  }
}
