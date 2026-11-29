"use server";
import { YetkiHatasi, sakinErisimi } from "@/lib/oturum";

import { Decimal, kurusaCevir } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { BUGUN, siteGetir } from "./daireler";

export interface OdemeBildirSonucu { ok: boolean; hata?: string; mesaj?: string; bildirimId?: string }

/**
 * Sakin "ödedim" bildirir. Şemada uygun tablo olmadığından DenetimIzi'ne yazılır
 * (tablo="OdemeBildirimi", islem="OLUSTUR", sonraki=JSON {tur:"ODEME_BILDIRIMI", durum:"BEKLIYOR", ...}).
 * Odeme/Tahakkuk/Mahsup'a DOKUNMAZ: bakiye yönetici onaylamadan değişmez.
 */
export async function odemeBildir(daireKod: string, tutar: string | number, tarih: string, not?: string): Promise<OdemeBildirSonucu> {
  if (!/^[A-Za-z]-\d{1,3}$/.test(daireKod)) return { ok: false, hata: "Daire kodu geçersiz." };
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
  const [blok, no] = daireKod.toUpperCase().split("-");
  const daire = await db.daire.findFirst({ where: { siteId: site.id, no: no ?? "", blok: { ad: `${blok} Blok` } } });
  if (!daire) return { ok: false, hata: "Daire bulunamadı." };

  const temizNot = (not ?? "").trim().slice(0, 300) || null;
  const kayit = await db.denetimIzi.create({
    data: {
      siteId: site.id, tablo: "OdemeBildirimi", kayitId: daire.id, islem: "OLUSTUR", kullanici: `sakin:${daireKod.toUpperCase()}`,
      sonraki: JSON.stringify({ tur: "ODEME_BILDIRIMI", durum: "BEKLIYOR", daire: daireKod.toUpperCase(), tutarKurus: kurus, tarih, not: temizNot }),
      neden: "Sakin ödeme bildirimi; yönetici onayı bekliyor",
    },
  });
  return { ok: true, bildirimId: kayit.id, mesaj: "Bildiriminiz yöneticiye iletildi. Bakiyeniz onaydan sonra güncellenir." };
}
