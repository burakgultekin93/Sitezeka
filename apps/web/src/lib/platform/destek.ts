// PL-K1: destek modu çekirdeği (yalnız sunucu). Platform yöneticisi bir siteye YONETICI olarak girer; site oturumu (sz_oturum) gerekmez.
// Yetki = geçerli platform çerezi + geçerli destek çerezi (aynı yönetici) + DB'de aktif PlatformYonetici + site var. Biri eksikse destek YOK.
// Giriş/çıkış PlatformIzi + sitenin DenetimIzi'ne yazılır; sonraki tüm site yazmaları "Platform: <ad>" etiketiyle iz bırakır (oturum.ts denetimKullanicisi).
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { DESTEK_COOKIE, DESTEK_MS, PLATFORM_COOKIE, destekCerezleriGecerli, destekJetonImzala } from "@/lib/platform/cerez";

export interface DestekBaglami { adminId: string; ad: string; siteId: string; siteAd: string; etiket: string }
const VARSAYILAN_NEDEN = "Platform yönetimi";
const nedenTemizle = (v: unknown) => { const n = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300) : ""; return n || VARSAYILAN_NEDEN; };

export const destekCerezSecenek = () => ({ httpOnly: true, sameSite: "lax" as const, path: "/", secure: process.env.NODE_ENV === "production", maxAge: Math.floor(DESTEK_MS / 1000) });

/** Çerez değerlerinden destek bağlamı (test edilebilir çekirdek). Geçersiz/süresi geçmiş/eşleşmeyen/pasif => null. */
export async function destekCoz(platformHam: string | undefined | null, destekHam: string | undefined | null, simdi = Date.now()): Promise<DestekBaglami | null> {
  const d = await destekCerezleriGecerli(platformHam, destekHam, simdi);
  if (!d) return null;
  const a = await db.kullanici.findUnique({ where: { id: d.k }, select: { ad: true, aktif: true, platformYonetici: { select: { aktif: true } } } });
  if (!a || !a.aktif || !a.platformYonetici?.aktif) return null;
  const site = await db.site.findUnique({ where: { id: d.s }, select: { id: true, ad: true } });
  if (!site) return null;
  return { adminId: d.k, ad: a.ad, siteId: site.id, siteAd: site.ad, etiket: `Platform: ${a.ad}` };
}

/** İstek çerezlerinden destek bağlamı; çerez bağlamı yoksa (script) null. */
export async function destekBaglami(): Promise<DestekBaglami | null> {
  let c: Awaited<ReturnType<typeof cookies>>;
  try { c = await cookies(); } catch { return null; }
  const d = c.get(DESTEK_COOKIE)?.value;
  if (!d) return null;
  return destekCoz(c.get(PLATFORM_COOKIE)?.value, d);
}

/** Giriş kaydı + jeton üretimi (çerezi çağıran action yazar). Yönetici aktif olmalı; site var olmalı. */
export async function destekGirisiKaydet(adminId: string, siteId: string, nedenHam?: unknown, simdi = Date.now()): Promise<{ jeton: string; siteAd: string }> {
  const neden = nedenTemizle(nedenHam);
  const a = await db.kullanici.findUnique({ where: { id: adminId }, select: { ad: true, aktif: true, platformYonetici: { select: { aktif: true } } } });
  if (!a || !a.aktif || !a.platformYonetici?.aktif) throw new Error("Platform yöneticisi bulunamadı.");
  const site = await db.site.findUnique({ where: { id: siteId }, select: { id: true, ad: true } });
  if (!site) throw new Error("Site bulunamadı.");
  const jeton = await destekJetonImzala(adminId, a.ad, siteId, simdi);
  if (!jeton) throw new Error("Destek girişi açılamadı (OTURUM_GIZLI).");
  await db.$transaction(async (tx) => {
    await tx.platformIzi.create({ data: { platformKullaniciId: adminId, eylem: "DESTEK_GIRIS", hedefSiteId: siteId, neden, sonraki: JSON.stringify({ siteId, sureSaat: 8 }) } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Site", kayitId: siteId, islem: "DESTEK_GIRIS", kullanici: `Platform: ${a.ad}`, kullaniciId: adminId, sonraki: JSON.stringify({ destekModu: true }), neden } });
  });
  return { jeton, siteAd: site.ad };
}

export async function destekCikisKaydet(adminId: string, siteId: string, nedenHam?: unknown): Promise<void> {
  const neden = nedenTemizle(nedenHam);
  const a = await db.kullanici.findUnique({ where: { id: adminId }, select: { ad: true } });
  const site = await db.site.findUnique({ where: { id: siteId }, select: { id: true } });
  await db.$transaction(async (tx) => {
    await tx.platformIzi.create({ data: { platformKullaniciId: adminId, eylem: "DESTEK_CIKIS", hedefSiteId: site?.id ?? null, neden } });
    if (site) await tx.denetimIzi.create({ data: { siteId, tablo: "Site", kayitId: siteId, islem: "DESTEK_CIKIS", kullanici: `Platform: ${a?.ad ?? "?"}`, kullaniciId: adminId, neden } });
  });
}
