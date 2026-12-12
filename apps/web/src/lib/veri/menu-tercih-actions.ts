"use server";
import { aktifBaglam } from "@/lib/oturum";
import { db } from "@/lib/db";

/** UM-1: menü konumunu kullanıcı başına sunucuda saklar. Oturumsuz demo ve destek modunda kayıt yapılmaz (yalnız tarayıcı önbelleği). */
export async function menuKonumuKaydet(konum: "UST" | "SOL"): Promise<{ ok: boolean }> {
  if (konum !== "UST" && konum !== "SOL") return { ok: false };
  try {
    const b = await aktifBaglam();
    if (!b.oturum || b.destekModu) return { ok: false };
    await db.kullanici.update({ where: { id: b.oturum.kullaniciId }, data: { menuKonumu: konum } });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
