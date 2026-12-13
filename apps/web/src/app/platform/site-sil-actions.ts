"use server";
// PL-SIL (ONAY-56 A): deneme sitesi işaretleme ve kalıcı silme. Her biri platformGerekli() ile başlar.
import { revalidatePath } from "next/cache";
import { PlatformIslemHatasi } from "@/lib/platform/eylem";
import { PlatformYetkiHatasi, platformGerekli } from "@/lib/platform/oturum";
import { denemeIsaretle, denemeSiteSil } from "@/lib/platform/site-sil";
import { siteyiDevret } from "@/lib/platform/kalici-sil";

export type SiteSilSonuc = { ok: true; mesaj: string } | { ok: false; hata: string };

async function calistir(f: (adminId: string) => Promise<string>): Promise<SiteSilSonuc> {
  try {
    const o = await platformGerekli();
    const mesaj = await f(o.kullaniciId);
    revalidatePath("/platform", "layout");
    return { ok: true, mesaj };
  } catch (e) {
    if (e instanceof PlatformIslemHatasi) return { ok: false, hata: e.message };
    if (e instanceof PlatformYetkiHatasi) return { ok: false, hata: "Oturum geçersiz." };
    console.error("[platform] site silme eylemi hatası", e instanceof Error ? e.message : e);
    return { ok: false, hata: "İşlem tamamlanamadı." };
  }
}

export async function denemeIsaretleAction(siteId: string, deneme: boolean) {
  return calistir(async (a) => { const r = await denemeIsaretle(a, { siteId, deneme }); return !r.degisti ? "Değişiklik yok." : deneme ? "Site deneme olarak işaretlendi." : "Deneme işareti kaldırıldı."; });
}
export async function denemeSiteSilAction(siteId: string, onayAdi: string) {
  return calistir(async (a) => { const r = await denemeSiteSil(a, { siteId, onayAdi }); return `“${r.ad}” kalıcı silindi (silme öncesi yedek alındı).`; });
}

/** SIL-1: tek yönlü "Yöneticiye devret" (devirTarihi dolar; kayıt düzeyinde kalıcı silme kapanır). */
export async function siteyiDevretAction(siteId: string, neden: string) {
  return calistir(async (a) => { await siteyiDevret(a, { siteId, neden }); return "Site yöneticiye devredildi; kalıcı silme kapandı."; });
}
