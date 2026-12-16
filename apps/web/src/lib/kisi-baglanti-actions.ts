"use server";
// KK-1 ekran: cari satırından kişi kartına geçiş için cari -> kişi kimliği çözümü (veri katmanında yok; yalnız okur, yazmaz).
import { db } from "@/lib/db";
import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol } from "@/lib/yetki";

/** Cari hesabın bağlı olduğu kişi (malik/kiracı carisi). Tedarikçi/personel carisinde null. Site çapraz kontrolü: siteId. */
export async function cariKisiKimligi(cariId: string): Promise<{ ok: true; kisiId: string | null } | { ok: false; hata: string }> {
  try {
    const b = await aktifBaglam();
    if (!(await izinKontrol(b, "okuma.mali"))) return { ok: false, hata: "Bu işlem için yetkiniz yok." };
    if (typeof cariId !== "string" || !cariId) return { ok: false, hata: "Hesap seçilmedi." };
    const c = await db.cariHesap.findFirst({ where: { id: cariId, siteId: b.siteId }, select: { kisiId: true } });
    return { ok: true, kisiId: c?.kisiId ?? null };
  } catch { return { ok: false, hata: "Kişi bulunamadı. Sayfayı yenileyip tekrar deneyin." }; }
}
