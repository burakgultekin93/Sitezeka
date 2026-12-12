// B6: platform eylemleri (aktive et, deneme uzat, askıya al, yeniden aç, ödeme onayla/reddet).
// Her eylem: NEDEN ZORUNLU (reddet/askı/uzat/aç/aktive) · tek transaction içinde durum değişikliği + PlatformIzi (+ siteye DenetimIzi) · yarış güvenli (koşullu güncelleme).
// Oturum/çerez bilmez (server action'lar app/platform/actions.ts içinde platformGerekli() çağırır); duman testi doğrudan çağırır.
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { EK_SITE_ISARETI, aktivasyonDonemi, denemeUzat } from "@/lib/abonelik";
import { fiyatHesapla } from "@sitezeka/hesap";
import { daireSayilari, kilitBirlestir } from "@/lib/abonelik-fiyat";
import { fiyatSatiri, type Donem } from "@/lib/platform/fiyat";

export class PlatformIslemHatasi extends Error {}
export const hata = (m: string): never => { throw new PlatformIslemHatasi(m); };

export function nedenDogrula(v: unknown): string {
  const n = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
  if (n.length < 3) hata("Neden yazmak zorunlu (en az 3 karakter).");
  if (n.length > 300) hata("Neden en fazla 300 karakter olabilir.");
  return n;
}
const donemDogrula = (d: unknown): Donem => (d === "AYLIK" || d === "YILLIK" ? d : hata("Dönem AYLIK ya da YILLIK olmalı."));

export async function iz(tx: Prisma.TransactionClient, adminId: string, eylem: string, siteId: string | null, neden: string, siteIzi?: { once: unknown; sonra: unknown }, hedef?: { tablo: string; kayitId: string }) {
  await tx.platformIzi.create({ data: { platformKullaniciId: adminId, eylem, hedefSiteId: siteId, neden, onceki: siteIzi ? JSON.stringify(siteIzi.once) : null, sonraki: siteIzi ? JSON.stringify(siteIzi.sonra) : null } });
  // Site tarafı: yöneticinin kendi denetim izinde "platform yönetimi" eylemi görünsün (kişi adı yok).
  if (siteId && siteIzi) {
    const a = hedef ? null : await tx.abonelik.findUnique({ where: { siteId }, select: { id: true } });
    await tx.denetimIzi.create({ data: { siteId, tablo: hedef?.tablo ?? "Abonelik", kayitId: hedef?.kayitId ?? a?.id ?? siteId, islem: "DUZELT", kullanici: "Platform yönetimi", onceki: JSON.stringify(siteIzi.once), sonraki: JSON.stringify(siteIzi.sonra), neden } });
  }
}

const ozetle = (a: { durum: string; donem: string; denemeBitis: Date | null; donemBitis: Date | null }) => ({ durum: a.durum, donem: a.donem, denemeBitis: a.denemeBitis?.toISOString() ?? null, donemBitis: a.donemBitis?.toISOString() ?? null });

/** Aktivasyon çekirdeği (tx içinde): AKTIF + dönem + fiyat kilidi + site AKTIF. Dönem hâlâ sürüyorsa mevcut bitişten devam eder. */
async function aktivasyonUygula(tx: Prisma.TransactionClient, siteId: string, donem: Donem, simdi: Date, planKodu?: string) {
  const a = await tx.abonelik.findUnique({ where: { siteId } });
  if (!a) return hata("Bu sitenin aboneliği yok.");
  if ((a.durum === "PILOT" || a.planKodu === "PILOT") && !planKodu) return hata("Pilot site ücretli plana burada çevrilmez (plan seçerek aktive edin).");
  if (a.durum === "ASKIDA") return hata("Site askıda; önce yeniden açın.");
  const plan = planKodu ?? a.planKodu;
  if (planKodu) {
    const p = await tx.plan.findUnique({ where: { kod: planKodu } });
    if (!p || !p.aktif || p.kod === "PILOT") return hata("Geçersiz plan.");
  }
  const daire = (await daireSayilari(siteId, tx)).faturalanan; // B7: faturaDaireSayisi geçersiz kılması varsa o
  const sat = await fiyatSatiri(plan, donem, simdi, tx);
  // ONAY-48: mevcut (aynı plan) kilit KORUNUR, yenilemede yeniden yazılmaz; kilit yoksa güncel fiyatla yazılır.
  const kilit = sat ? kilitBirlestir(a.fiyatKilidiJson, { planKodu: plan, donem, daire, ...sat, toplamKurus: fiyatHesapla(daire, sat, donem).toplamKurus, kilitTarihi: simdi.toISOString() }) : a.fiyatKilidiJson;
  const d = aktivasyonDonemi(simdi, donem, a.durum === "AKTIF" ? a.donemBitis : null);
  const yeni = await tx.abonelik.update({
    where: { siteId },
    data: { planKodu: plan, donem, durum: d.durum, donemBaslangic: d.donemBaslangic, donemBitis: d.donemBitis, denemeBitis: null, daireSayisiFiyatlanan: daire, fiyatKilidiJson: kilit, notPlatform: a.notPlatform === EK_SITE_ISARETI ? null : a.notPlatform },
  });
  await tx.site.update({ where: { id: siteId }, data: { durum: "AKTIF" } });
  return { once: ozetle(a), sonra: ozetle(yeni), donemBitis: d.donemBitis };
}

/** Elle aktive et (ödeme bildirimi olmadan; örn. dış kanaldan alınan ödeme). */
export async function siteAktifEt(adminId: string, g: { siteId: string; donem: unknown; neden: unknown; planKodu?: string }, simdi = new Date()) {
  const neden = nedenDogrula(g.neden), donem = donemDogrula(g.donem);
  return db.$transaction(async (tx) => {
    const r = await aktivasyonUygula(tx, g.siteId, donem, simdi, g.planKodu);
    await iz(tx, adminId, "ABONELIK_AKTIF", g.siteId, `${donem === "YILLIK" ? "1 yıl" : "1 ay"} · ${neden}`, { once: r.once, sonra: r.sonra });
    return { donemBitis: r.donemBitis };
  });
}

export async function denemeUzatEylem(adminId: string, g: { siteId: string; gun: unknown; neden: unknown }, simdi = new Date()) {
  const neden = nedenDogrula(g.neden);
  const gun = Number(g.gun);
  if (!Number.isInteger(gun) || gun < 1 || gun > 365) hata("Uzatma 1-365 gün olmalı.");
  return db.$transaction(async (tx) => {
    const a = await tx.abonelik.findUnique({ where: { siteId: g.siteId } });
    if (!a) return hata("Bu sitenin aboneliği yok.");
    const denemeTuru = a.durum === "DENEME" || (a.durum === "SURESI_DOLDU" && !a.donemBitis);
    if (!denemeTuru) return hata("Yalnız deneme süresi uzatılır (ücretli/askıda/iptal site için aktive et ya da yeniden aç).");
    const u = denemeUzat(a.denemeBitis, simdi, gun);
    const yeni = await tx.abonelik.update({ where: { siteId: g.siteId }, data: { denemeBitis: u.denemeBitis, durum: u.durum, notPlatform: a.notPlatform === EK_SITE_ISARETI ? null : a.notPlatform } });
    await iz(tx, adminId, "DENEME_UZAT", g.siteId, `+${gun} gün · ${neden}`, { once: ozetle(a), sonra: ozetle(yeni) });
    return { denemeBitis: u.denemeBitis };
  });
}

export async function siteAskiyaAl(adminId: string, g: { siteId: string; neden: unknown }) {
  const neden = nedenDogrula(g.neden);
  return db.$transaction(async (tx) => {
    const a = await tx.abonelik.findUnique({ where: { siteId: g.siteId } });
    if (!a) return hata("Bu sitenin aboneliği yok.");
    if (a.durum === "ASKIDA") return hata("Site zaten askıda.");
    const yeni = await tx.abonelik.update({ where: { siteId: g.siteId }, data: { durum: "ASKIDA" } });
    await tx.site.update({ where: { id: g.siteId }, data: { durum: "ASKIDA" } });
    await iz(tx, adminId, "ASKIYA_AL", g.siteId, neden, { once: ozetle(a), sonra: ozetle(yeni) });
  });
}

/** ASKIDA/IPTAL -> önceki mantıksal duruma: PILOT planı PILOT; dönemi olan AKTIF; denemesi olan DENEME (süresi geçmişse kilit kendiliğinden SURESI_DOLDU yapar). */
export async function siteYenidenAc(adminId: string, g: { siteId: string; neden: unknown }) {
  const neden = nedenDogrula(g.neden);
  return db.$transaction(async (tx) => {
    const a = await tx.abonelik.findUnique({ where: { siteId: g.siteId } });
    if (!a) return hata("Bu sitenin aboneliği yok.");
    if (a.durum !== "ASKIDA" && a.durum !== "IPTAL") return hata("Yalnız askıdaki ya da iptal edilmiş site yeniden açılır.");
    const hedef = a.planKodu === "PILOT" ? "PILOT" : a.donemBitis ? "AKTIF" : a.denemeBitis ? "DENEME" : "AKTIF";
    const yeni = await tx.abonelik.update({ where: { siteId: g.siteId }, data: { durum: hedef } });
    await tx.site.update({ where: { id: g.siteId }, data: { durum: "AKTIF" } });
    await iz(tx, adminId, "YENIDEN_AC", g.siteId, neden, { once: ozetle(a), sonra: ozetle(yeni) });
    return { durum: hedef };
  });
}

/** Ödeme bildirimini onayla: koşullu BEKLIYOR->ONAYLANDI (çift onay olmaz) + aboneliği aktive et; hepsi tek transaction. Not isteğe bağlı (banka teyit notu). */
export async function odemeOnayla(adminId: string, g: { odemeId: string; donem: unknown; not?: unknown }, simdi = new Date()) {
  const donem = donemDogrula(g.donem);
  const not = typeof g.not === "string" && g.not.trim() ? nedenDogrula(g.not) : "banka teyidi";
  return db.$transaction(async (tx) => {
    const o = await tx.odemeKaydi.findUnique({ where: { id: g.odemeId } });
    if (!o) return hata("Ödeme kaydı bulunamadı.");
    const k = await tx.odemeKaydi.updateMany({ where: { id: o.id, durum: "BEKLIYOR" }, data: { durum: "ONAYLANDI", onaylayan: adminId, onayTarihi: simdi } });
    if (k.count !== 1) return hata("Bu bildirim artık beklemede değil.");
    const r = await aktivasyonUygula(tx, o.siteId, donem, simdi); // hata fırlatırsa ONAYLANDI da geri alınır
    await iz(tx, adminId, "ODEME_ONAY", o.siteId, `${donem === "YILLIK" ? "1 yıl" : "1 ay"} · ${o.tutarKurus} kuruş · ${not}`, { once: r.once, sonra: r.sonra });
    return { siteId: o.siteId, donemBitis: r.donemBitis };
  });
}

export async function odemeReddet(adminId: string, g: { odemeId: string; neden: unknown }, simdi = new Date()) {
  const neden = nedenDogrula(g.neden);
  return db.$transaction(async (tx) => {
    const o = await tx.odemeKaydi.findUnique({ where: { id: g.odemeId } });
    if (!o) return hata("Ödeme kaydı bulunamadı.");
    const k = await tx.odemeKaydi.updateMany({ where: { id: o.id, durum: "BEKLIYOR" }, data: { durum: "REDDEDILDI", redNedeni: neden, onaylayan: adminId, onayTarihi: simdi } });
    if (k.count !== 1) return hata("Bu bildirim artık beklemede değil.");
    await iz(tx, adminId, "ODEME_RED", o.siteId, neden);
    return { siteId: o.siteId };
  });
}
