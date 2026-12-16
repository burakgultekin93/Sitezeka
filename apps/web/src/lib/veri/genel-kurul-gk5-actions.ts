"use server";
// GK-5 yazma işlemleri: tebliğ kanıtı, gündem dışı öneri (dilek-temenni), ibra edilenlerin işaretlenmesi. İzin: ayar.degistir. DenetimIzi'ne yazılır.
import { gundemDisiOneri, tebligKaydiDogrula, type CagriYontemi } from "@sitezeka/genel-kurul";
import { db } from "@/lib/db";
import { izinMesaji } from "@/lib/yetki";
import { siteGetir } from "./daireler";
import { toplantiGetir } from "./genel-kurul";
import type { IslemSonucu } from "./genel-kurul-actions";

/** Çağrı tebliğ kaydı (malik başına tek kayıt; yeniden girilirse güncellenir, önceki değer iz kaydında kalır). */
export async function tebligKaydet(girdi: { kisiId: string; yontem: string; tarih: string; ekler?: string[] }): Promise<IslemSonucu> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
  const site = await siteGetir();
  const [t, ayar, malik] = await Promise.all([
    toplantiGetir(),
    db.siteAyar.findUnique({ where: { siteId: site.id }, select: { planElektronikCagri: true } }),
    db.daireKisi.findFirst({ where: { siteId: site.id, kisiId: girdi.kisiId, rol: "MALIK", bitis: null } }),
  ]);
  if (!malik) return { ok: false, hata: "Malik bulunamadı." };
  const ekler = (girdi.ekler ?? []).map((e) => e.trim()).filter(Boolean);
  const d = tebligKaydiDogrula({ malikId: girdi.kisiId, yontem: girdi.yontem as CagriYontemi, tarih: girdi.tarih, ekler }, ayar?.planElektronikCagri === true, t.birinciTarih);
  if (!d.ok) return { ok: false, hata: d.hata };
  const veri = { daireId: malik.daireId, yontem: girdi.yontem, tarih: new Date(`${girdi.tarih}T00:00:00.000Z`), ekler: JSON.stringify(ekler) };
  const onceki = await db.cagriTebligi.findUnique({ where: { toplantiId_kisiId: { toplantiId: t.id, kisiId: girdi.kisiId } } });
  const k = await db.cagriTebligi.upsert({
    where: { toplantiId_kisiId: { toplantiId: t.id, kisiId: girdi.kisiId } },
    create: { siteId: site.id, toplantiId: t.id, kisiId: girdi.kisiId, ...veri }, update: veri,
  });
  await db.denetimIzi.create({ data: { siteId: site.id, tablo: "CagriTebligi", kayitId: k.id, islem: onceki ? "DUZELT" : "OLUSTUR", kullanici: "demo-yonetici", onceki: onceki ? JSON.stringify({ yontem: onceki.yontem, tarih: onceki.tarih }) : null, sonraki: JSON.stringify({ yontem: girdi.yontem, tarih: girdi.tarih }) } });
  return { ok: true, mesaj: d.uyarilar.join(" ") || "Tebliğ kaydı alındı." };
}

/** Gündem dışı öneri: karar üretmez; "dilek ve temenni" olarak kaydedilir. */
export async function gundemDisiOneriKaydet(metin: string): Promise<IslemSonucu> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
  const o = gundemDisiOneri(metin);
  if ("hata" in o) return { ok: false, hata: o.hata };
  const site = await siteGetir();
  const t = await toplantiGetir();
  const k = await db.dilekTemenni.create({ data: { siteId: site.id, toplantiId: t.id, metin: o.metin } });
  await db.denetimIzi.create({ data: { siteId: site.id, tablo: "DilekTemenni", kayitId: k.id, islem: "OLUSTUR", kullanici: "demo-yonetici", sonraki: JSON.stringify({ tur: o.tur }) } });
  return { ok: true, mesaj: o.not };
}

/** İbra maddesinde oy kullanamayacak (ibra edilen yönetici/denetçi) bölümleri işaretler. */
export async function ibraEdilenleriAyarla(gundemId: string, daireKodlari: string[]): Promise<IslemSonucu> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { ok: false, hata: y }; }
  const site = await siteGetir();
  const t = await toplantiGetir();
  if (!t.gundem.some((g) => g.id === gundemId)) return { ok: false, hata: "Gündem maddesi bulunamadı" };
  const idler: string[] = [];
  for (const kod of daireKodlari) {
    const [blok, no] = kod.split("-");
    const d = await db.daire.findFirst({ where: { siteId: site.id, no: no ?? "", blok: { ad: `${blok} Blok` } } });
    if (!d) return { ok: false, hata: `Daire bulunamadı: ${kod}` };
    idler.push(d.id);
  }
  await db.gundemMaddesi.updateMany({ where: { id: gundemId, siteId: site.id }, data: { ibra: true, ibraEdilenDaireIds: JSON.stringify(idler) } });
  await db.denetimIzi.create({ data: { siteId: site.id, tablo: "GundemMaddesi", kayitId: gundemId, islem: "DUZELT", kullanici: "demo-yonetici", sonraki: JSON.stringify({ ibra: true, daireler: daireKodlari }), neden: "İbra edilen bölümler oy kullanamaz (ONAY-60)" } });
  return { ok: true, mesaj: `${idler.length} bölüm bu maddede oy kullanamaz olarak işaretlendi.` };
}
