"use server";
import { YetkiHatasi, sakinErisimi } from "@/lib/oturum";

import { daireKodu, kodBicimiGecerli, kodNorm } from "@/lib/daire-kod";
import { Decimal, kurusaCevir } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { BUGUN, siteGetir } from "./daireler";
import { bildirimOlustur } from "./bildirim";

export interface OdemeBildirSonucu { ok: boolean; hata?: string; mesaj?: string; bildirimId?: string }

/**
 * Sakin "ödedim" bildirir. OdemeBildirimi tablosuna (durum BEKLIYOR) + DenetimIzi'ne yazılır (P0-5; bildirim.ts).
 * Odeme/Tahakkuk/Mahsup'a DOKUNMAZ: bakiye yönetici onaylamadan değişmez.
 */
export async function odemeBildir(daireKod: string, tutar: string | number, tarih: string, not?: string): Promise<OdemeBildirSonucu> {
  const kodN = kodNorm(daireKod);
  if (!kodBicimiGecerli(kodN)) return { ok: false, hata: "Daire kodu geçersiz." };
  try { await sakinErisimi(daireKod, true); } catch (e) { if (e instanceof YetkiHatasi) return { ok: false, hata: e.message }; throw e; }
  let kurus: number;
  try {
    const t = new Decimal(typeof tutar === "string" ? tutar.trim().replace(/\./g, "").replace(",", ".") : tutar);
    if (!t.isFinite() || t.lte(0) || t.gt(1_000_000)) return { ok: false, hata: "Tutar 0'dan büyük ve makul olmalı." };
    kurus = kurusaCevir(t);
  } catch {
    return { ok: false, hata: "Tutar okunamadı." };
  }
  if (kurus <= 0) return { ok: false, hata: "Tutar en az 1 kuruş olmalı." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih) || Number.isNaN(Date.parse(`${tarih}T00:00:00Z`)) || new Date(`${tarih}T00:00:00Z`).toISOString().slice(0, 10) !== tarih) {
    return { ok: false, hata: "Tarih GG.AA.YYYY geçerli bir tarih olmalı." };
  }
  if (tarih > BUGUN) return { ok: false, hata: "Ödeme tarihi gelecekte olamaz." };

  const site = await siteGetir();
  const daire = (await db.daire.findMany({ where: { siteId: site.id }, include: { blok: true } })).find((x) => daireKodu(x.blok.ad, x.no) === kodN);
  if (!daire) return { ok: false, hata: "Daire bulunamadı." };

  const kayit = await bildirimOlustur(site.id, { daireId: daire.id, tutarKurus: kurus, tarih, not, bildiren: `sakin:${kodN}` });
  return { ok: true, bildirimId: kayit.id, mesaj: "Bildiriminiz yöneticiye iletildi. Bakiyeniz onaydan sonra güncellenir." };
}
