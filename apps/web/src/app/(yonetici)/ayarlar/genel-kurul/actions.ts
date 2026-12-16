"use server";
import { revalidatePath } from "next/cache";
import { izinMesaji } from "@/lib/yetki";
import { GenelKurulAyarHatasi, genelKurulAyariKaydet } from "@/lib/veri/genel-kurul-ayar";
import type { GenelKurulSiteAyari } from "@sitezeka/genel-kurul";

export async function genelKurulAyariKaydetAction(girdi: Partial<GenelKurulSiteAyari>): Promise<{ ok: true } | { ok: false; hata: string }> {
  const y = await izinMesaji("ayar.degistir");
  if (y) return { ok: false, hata: y };
  try {
    await genelKurulAyariKaydet(girdi);
    for (const p of ["/ayarlar/genel-kurul", "/genel-kurul", "/takvim", "/panel"]) revalidatePath(p);
    return { ok: true };
  } catch (e) {
    if (e instanceof GenelKurulAyarHatasi) return { ok: false, hata: e.message };
    return { ok: false, hata: "Kaydedilemedi. Hiçbir şey değişmedi; tekrar deneyin." };
  }
}
