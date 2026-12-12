"use server";
// SG-1: kendi şifresini değiştirme (oturumdaki kullanıcı). Mevcut şifre doğrulanır; yeni şifre >= 8 karakter. Şifre/özet ize ya da loga YAZILMAZ.
import { db } from "@/lib/db";
import { OturumHatasi, aktifBaglam } from "@/lib/oturum";
import { denemeYaz, girisKilidi } from "@/lib/kayit-siniri";
import { sahteSifreDogrula, sifreDogrula, sifreKuraliHatasi, sifreOzetle } from "@/lib/sifre";

export type SifreDegistirSonuc = { ok: true } | { ok: false; hata: string };

export async function sifreDegistir(g: { mevcut: string; yeni: string; yeniTekrar: string }): Promise<SifreDegistirSonuc> {
  let b;
  try { b = await aktifBaglam(); } catch (e) { if (e instanceof OturumHatasi) return { ok: false, hata: "Giriş yapmanız gerekiyor." }; throw e; }
  if (!b.oturum) return { ok: false, hata: "Demo oturumunda şifre değiştirilemez; giriş yapın." };
  const id = b.oturum.kullaniciId;
  const mevcut = typeof g?.mevcut === "string" ? g.mevcut.slice(0, 256) : "";
  const yeni = typeof g?.yeni === "string" ? g.yeni : "";
  if (!mevcut) return { ok: false, hata: "Mevcut şifrenizi yazın." };
  const kural = sifreKuraliHatasi(yeni, 8);
  if (kural) return { ok: false, hata: kural };
  if (yeni !== g.yeniTekrar) return { ok: false, hata: "Yeni şifreler aynı değil." };
  if (yeni === mevcut) return { ok: false, hata: "Yeni şifre mevcut şifreden farklı olmalı." };

  // Mevcut şifre tahmini de hız sınırına tabi (giriş kilidiyle aynı sayaç; anahtar kullanıcıya özgü).
  const anahtar = `sifre:${id}`;
  if ((await girisKilidi(anahtar)).kilitli) return { ok: false, hata: "Çok fazla hatalı deneme. Bir süre sonra tekrar deneyin." };
  const k = await db.kullanici.findUnique({ where: { id }, select: { sifreOzeti: true, sifreTuzu: true } });
  const dogru = k?.sifreOzeti && k.sifreTuzu ? await sifreDogrula(mevcut, k.sifreOzeti, k.sifreTuzu) : await sahteSifreDogrula(mevcut);
  if (!dogru) { await denemeYaz("GIRIS", anahtar, "-", "BASARISIZ"); return { ok: false, hata: "Mevcut şifre hatalı." }; }
  await denemeYaz("GIRIS", anahtar, "-", "BASARILI");

  const o = await sifreOzetle(yeni);
  await db.$transaction(async (tx) => {
    await tx.kullanici.update({ where: { id }, data: { sifreOzeti: o.ozet, sifreTuzu: o.tuz, sifreDegistirmeli: false } });
    await tx.denetimIzi.create({ data: { siteId: b.siteId, tablo: "Kullanici", kayitId: id, islem: "SIFRE_DEGISTI", kullanici: b.oturum!.ad, sonraki: JSON.stringify({ kendisi: true }), neden: "Kullanıcı kendi şifresini değiştirdi" } });
  });
  return { ok: true };
}
