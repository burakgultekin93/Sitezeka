// Kasa / banka / virman / harici gelir (V2-S2; spec §6). Bakiye daima kasa defterinden (100/102 satırları) okunur; para kuruş Int.
import { acilisFisi, hariciGelirFisi, hariciGelirHesabi, kasaDefteri as kasaDefteriMotoru, tersFis, virmanFisi, type Donem, type KasaDefteri } from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { fisDonustur } from "./cari";
import { BUGUN, siteGetir } from "./daireler";
import {
  FinansHatasi, KULLANICI, fisYaz, gun, iso, kasaBakiye, kasaRef, kilitGetir, tarihDogrulaF, tutarDogrula, yeniTx, type Istemci,
} from "./finans-ortak";

export interface KasaOzet {
  id: string;
  ad: string;
  tur: "KASA" | "BANKA";
  hesapKod: "100" | "102";
  aktif: boolean;
  sira: number;
  bakiyeKurus: number;
  /** Girilmiş açılış bakiyesi (yoksa null). */
  acilis: { tutarKurus: number; tarih: string } | null;
}
export interface KasaListesi { hesaplar: KasaOzet[]; genelToplamKurus: number }

/** Tüm kasa/banka hesapları + defterden bakiye; genel kasa durumu = aktif hesap bakiyeleri toplamı. */
export async function kasaHesaplari(): Promise<KasaListesi> {
  const site = await siteGetir();
  const siteId = site.id;
  const kasalar = await db.kasaHesap.findMany({ where: { siteId }, orderBy: { sira: "asc" } });
  const g = await db.yevmiyeSatir.groupBy({ by: ["kasaHesapId"], where: { siteId, hesapKod: { in: ["100", "102"] }, kasaHesapId: { not: null } }, _sum: { borcKurus: true, alacakKurus: true } });
  const acilisSatir = await db.yevmiyeSatir.findMany({ where: { siteId, kasaHesapId: { not: null }, fis: { tur: "ACILIS", durum: "AKTIF" } }, select: { kasaHesapId: true, borcKurus: true, alacakKurus: true, fis: { select: { tarih: true } } }, orderBy: { fis: { tarih: "asc" } } });
  const acilis = new Map<string, { tutarKurus: number; tarih: string }>();
  for (const a of acilisSatir) {
    const o = acilis.get(a.kasaHesapId!);
    acilis.set(a.kasaHesapId!, { tutarKurus: (o?.tutarKurus ?? 0) + a.borcKurus - a.alacakKurus, tarih: o?.tarih ?? iso(a.fis.tarih) });
  }
  const bak = new Map(g.map((x) => [x.kasaHesapId!, (x._sum.borcKurus ?? 0) - (x._sum.alacakKurus ?? 0)]));
  const hesaplar = kasalar.map((k): KasaOzet => ({ id: k.id, ad: k.ad, tur: k.tur, hesapKod: k.hesapKod as "100" | "102", aktif: k.aktif, sira: k.sira, bakiyeKurus: bak.get(k.id) ?? 0, acilis: acilis.get(k.id) ?? null }));
  return { hesaplar, genelToplamKurus: hesaplar.filter((h) => h.aktif).reduce((s, h) => s + h.bakiyeKurus, 0) };
}

export async function kasaHesabiEkle(g: { ad: string; tur: "KASA" | "BANKA" }): Promise<{ kasa: KasaOzet }> {
  const ad = (g?.ad ?? "").trim().slice(0, 60);
  if (ad.length < 2) throw new FinansHatasi("Hesap adı en az 2 karakter olmalı.");
  if (g.tur !== "KASA" && g.tur !== "BANKA") throw new FinansHatasi("Hesap türü KASA ya da BANKA olmalı.");
  const site = await siteGetir();
  const siteId = site.id;
  const k = await db.$transaction(async (tx) => {
    const var_ = await tx.kasaHesap.findMany({ where: { siteId } });
    if (var_.some((x) => x.ad.toLocaleLowerCase("tr") === ad.toLocaleLowerCase("tr"))) throw new FinansHatasi(`"${ad}" adlı hesap zaten var.`);
    const yeni = await tx.kasaHesap.create({ data: { siteId, ad, tur: g.tur, hesapKod: g.tur === "KASA" ? "100" : "102", sira: Math.max(0, ...var_.map((x) => x.sira)) + 1 } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "KasaHesap", kayitId: yeni.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ ad, tur: g.tur }), neden: "Kasa/banka hesabı eklendi" } });
    return yeni;
  }, yeniTx);
  return { kasa: { id: k.id, ad: k.ad, tur: k.tur, hesapKod: k.hesapKod as "100" | "102", aktif: k.aktif, sira: k.sira, bakiyeKurus: 0, acilis: null } };
}

// ---------------------------------------------------------------- açılış bakiyesi (PIL-A)
export interface KasaAcilisGirdi { kasaId: string; tutarKurus: number; tarih: string; aciklama?: string }
export interface KasaAcilisSonuc { fisId: string; fisNo: number; bakiyeKurus: number }

/**
 * Devralınan kasa/banka bakiyesi (eski yönetimden): ACILIS fişi = kasa/banka B, 500 Devir fonu A. Hesap başına TEK açılış kaydı;
 * yanlışsa ters fişle düzeltilir (kayıt silinmez). İleri tarihli olamaz.
 */
export async function kasaAcilisBakiyesi(g: KasaAcilisGirdi, bugun: string = BUGUN): Promise<KasaAcilisSonuc> {
  tutarDogrula(g?.tutarKurus, "Açılış bakiyesi");
  tarihDogrulaF(g.tarih);
  if (g.tarih > bugun) throw new FinansHatasi(`İleri tarihli açılış girilemez (en geç ${bugun}).`);
  const site = await siteGetir();
  const siteId = site.id;
  const aciklama = (g.aciklama ?? "").trim().slice(0, 200);
  return db.$transaction(async (tx) => {
    const kilit = await kilitGetir(tx, siteId);
    const kasa = await kasaRef(tx, siteId, g.kasaId);
    const var_ = await tx.yevmiyeSatir.count({ where: { siteId, kasaHesapId: kasa.kasaHesapId, fis: { tur: "ACILIS", durum: "AKTIF" } } });
    if (var_ > 0) throw new FinansHatasi(`${kasa.ad} için açılış bakiyesi zaten girilmiş. Yanlışsa düzeltme ters fişle yapılır (kayıt silinmez); destek isteyin.`);
    const fis = acilisFisi({ tarih: g.tarih, siteId, aciklama: `Açılış bakiyesi — ${kasa.ad}${aciklama ? `: ${aciklama}` : ""}`, kaynakTur: "KasaAcilis", kaynakId: kasa.kasaHesapId, kasalar: [{ kasaHesapId: kasa.kasaHesapId, hesapKod: kasa.hesapKod, tutarKurus: g.tutarKurus }] });
    const y = await fisYaz(tx, siteId, fis, kilit);
    await tx.denetimIzi.create({ data: { siteId, tablo: "YevmiyeFis", kayitId: y.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ fisNo: y.no, tur: "ACILIS", kasa: kasa.ad, tutarKurus: g.tutarKurus, tarih: g.tarih }), neden: aciklama || "Kasa/banka açılış bakiyesi" } });
    return { fisId: y.id, fisNo: y.no, bakiyeKurus: await kasaBakiye(tx, siteId, kasa.kasaHesapId) };
  }, yeniTx);
}

// ---------------------------------------------------------------- virman
export interface VirmanGirdi { kaynak: string; hedef: string; tutarKurus: number; tarih: string; aciklama?: string }
export interface VirmanSonuc { fisId: string; fisNo: number; kaynakBakiyeKurus: number; hedefBakiyeKurus: number; uyarilar: string[] }

/** kaynak/hedef: KasaHesap id. Aynı hesaba virman engellenir; kaynak bakiyesi yetmezse uyarı döner (banka ek hesabı vb. için engellenmez). */
export async function virman(g: VirmanGirdi, bugun: string = BUGUN): Promise<VirmanSonuc> {
  tutarDogrula(g?.tutarKurus);
  tarihDogrulaF(g.tarih);
  if (g.tarih > bugun) throw new FinansHatasi(`İleri tarihli virman girilemez (en geç ${bugun}).`);
  if (g.kaynak === g.hedef) throw new FinansHatasi("Aynı hesaba virman yapılamaz.");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction(async (tx) => {
    const kilit = await kilitGetir(tx, siteId);
    const kaynak = await kasaRef(tx, siteId, g.kaynak, "Kaynak");
    const hedef = await kasaRef(tx, siteId, g.hedef, "Hedef");
    const uyarilar: string[] = [];
    const once = await kasaBakiye(tx, siteId, kaynak.kasaHesapId);
    if (once < g.tutarKurus) uyarilar.push(`${kaynak.ad} bakiyesi (${once} kuruş) virman tutarından az; hesap eksiye düşer.`);
    const aciklama = (g.aciklama ?? "").trim().slice(0, 200) || `Virman: ${kaynak.ad} → ${hedef.ad}`;
    const fis = virmanFisi({ tarih: g.tarih, kaynak, hedef, tutarKurus: g.tutarKurus, aciklama, kaynakTur: "Virman", siteId });
    const y = await fisYaz(tx, siteId, fis, kilit);
    await tx.denetimIzi.create({ data: { siteId, tablo: "YevmiyeFis", kayitId: y.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ fisNo: y.no, tur: "VIRMAN", kaynak: kaynak.ad, hedef: hedef.ad, tutarKurus: g.tutarKurus, tarih: g.tarih }), neden: aciklama } });
    return { fisId: y.id, fisNo: y.no, kaynakBakiyeKurus: await kasaBakiye(tx, siteId, kaynak.kasaHesapId), hedefBakiyeKurus: await kasaBakiye(tx, siteId, hedef.kasaHesapId), uyarilar };
  }, yeniTx);
}

// ---------------------------------------------------------------- harici gelir
export type HariciGelirTuru = "KIRA" | "REKLAM" | "FAIZ" | "DIGER";
export const TUR_AD: Record<HariciGelirTuru, string> = { KIRA: "Kira", REKLAM: "Reklam", FAIZ: "Faiz", DIGER: "Diğer" };
/** ONAY-66: `tur` boşsa DIGER (602). KIRA/REKLAM/FAIZ ayrı 602 alt hesabına (6021/6022/6023) yazılır. */
export interface HariciGelirGirdi { tur?: HariciGelirTuru; tutarKurus: number; kasaId: string; tarih: string; aciklama?: string }
export interface HariciGelirSonuc { hariciGelirId: string; fisId: string; fisNo: number }

export async function hariciGelir(g: HariciGelirGirdi, bugun: string = BUGUN): Promise<HariciGelirSonuc> {
  tutarDogrula(g?.tutarKurus);
  tarihDogrulaF(g.tarih);
  if (g.tarih > bugun) throw new FinansHatasi(`İleri tarihli gelir girilemez (en geç ${bugun}).`);
  const tur: HariciGelirTuru = g.tur ?? "DIGER";
  if (!(tur in TUR_AD)) throw new FinansHatasi("Gelir türü KIRA, REKLAM, FAIZ ya da DIGER olmalı.");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction((tx) => hariciGelirTx(tx, siteId, g), yeniTx);
}

/** hariciGelir gövdesi (açık transaction; SIL-1 geri al aynı yolu kullanır). Girdi doğrulaması çağıranda. */
export async function hariciGelirTx(tx: Istemci, siteId: string, g: HariciGelirGirdi): Promise<HariciGelirSonuc> {
  const tur: HariciGelirTuru = g.tur ?? "DIGER";
  const aciklama = (g.aciklama ?? "").trim().slice(0, 200);
  {
    const kilit = await kilitGetir(tx, siteId);
    const kasa = await kasaRef(tx, siteId, g.kasaId);
    const h = await tx.hariciGelir.create({ data: { siteId, grup: TUR_AD[tur], tutarKurus: g.tutarKurus, tarih: gun(g.tarih), kasaHesapId: kasa.kasaHesapId, aciklama: aciklama || null } });
    const fis = hariciGelirFisi({ tarih: g.tarih, kasa, tutarKurus: g.tutarKurus, grup: TUR_AD[tur], tur, aciklama: `Harici gelir — ${TUR_AD[tur]}${aciklama ? `: ${aciklama}` : ""}`, kaynakTur: "HariciGelir", kaynakId: h.id, siteId });
    const y = await fisYaz(tx, siteId, fis, kilit);
    await tx.hariciGelir.update({ where: { id: h.id }, data: { fisId: y.id } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "HariciGelir", kayitId: h.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ tur, hesap: hariciGelirHesabi(tur), tutarKurus: g.tutarKurus, tarih: g.tarih, kasa: kasa.ad, fisNo: y.no }), neden: aciklama || "Harici gelir" } });
    return { hariciGelirId: h.id, fisId: y.id, fisNo: y.no };
  }
}

/** Harici gelir iptali = ters fiş (kayıt silinmez; durum IPTAL). */
export async function hariciGelirIptal(hariciGelirId: string, gerekce: string, bugun: string = BUGUN): Promise<{ tersFisId: string; tersFisNo: number }> {
  if (!gerekce || gerekce.trim().length < 3) throw new FinansHatasi("İptal gerekçesi zorunlu (en az 3 karakter).");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction((tx) => hariciGelirIptalTx(tx, siteId, hariciGelirId, gerekce, bugun), yeniTx);
}

/** hariciGelirIptal gövdesi (açık transaction; DZ-1 düzenleme ters + yeni fişi tek transaction'da yazar). tersTarih: ters fişin tarihi (varsayılan bugun). */
export async function hariciGelirIptalTx(tx: Istemci, siteId: string, hariciGelirId: string, gerekce: string, bugun: string, tersTarih: string = bugun): Promise<{ tersFisId: string; tersFisNo: number }> {
  {
    const h = await tx.hariciGelir.findFirst({ where: { id: hariciGelirId, siteId } });
    if (!h) throw new FinansHatasi("Harici gelir kaydı bulunamadı.");
    if (h.durum === "IPTAL") throw new FinansHatasi("Bu kayıt zaten iptal edilmiş.");
    if (!h.fisId) throw new FinansHatasi("Kaydın muhasebe fişi yok.");
    const kilit = await kilitGetir(tx, siteId);
    const fisRow = await tx.yevmiyeFis.findFirstOrThrow({ where: { id: h.fisId, siteId }, include: { satirlar: true } });
    if (fisRow.durum !== "AKTIF") throw new FinansHatasi(`Fiş zaten ters edilmiş (durum: ${fisRow.durum}).`);
    const ters = tersFis(fisDonustur(fisRow), gerekce, tersTarih, { kilitTarihi: kilit }).ters;
    ters.kaynakTur = "HariciGelir"; ters.kaynakId = hariciGelirId; ters.siteId = siteId;
    const y = await fisYaz(tx, siteId, ters, kilit);
    await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
    await tx.hariciGelir.update({ where: { id: h.id }, data: { durum: "IPTAL" } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "HariciGelir", kayitId: h.id, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "AKTIF", tutarKurus: h.tutarKurus, fisNo: fisRow.no }), sonraki: JSON.stringify({ durum: "IPTAL", tersFisNo: y.no }), neden: gerekce.trim() } });
    return { tersFisId: y.id, tersFisNo: y.no };
  }
}

export interface HariciGelirKaydi { id: string; tur: string; /** DZ-1: tür kodu (düzenleme formu). */ turKod: HariciGelirTuru; tutarKurus: number; tarih: string; kasaId: string; aciklama: string | null; durum: "AKTIF" | "IPTAL"; fisId: string | null }
export async function hariciGelirListesi(): Promise<HariciGelirKaydi[]> {
  const site = await siteGetir();
  const l = await db.hariciGelir.findMany({ where: { siteId: site.id }, orderBy: [{ tarih: "desc" }, { id: "desc" }] });
  return l.map((h) => ({ id: h.id, tur: h.grup, turKod: (Object.entries(TUR_AD).find(([, ad]) => ad === h.grup)?.[0] ?? "DIGER") as HariciGelirTuru, tutarKurus: h.tutarKurus, tarih: iso(h.tarih), kasaId: h.kasaHesapId, aciklama: h.aciklama, durum: h.durum, fisId: h.fisId }));
}

// ---------------------------------------------------------------- kasa defteri
/** Hesap bazlı: tarih, fiş no, açıklama, giriş, çıkış, yürüyen bakiye. Dönem öncesi hareketler açılış bakiyesine girer. */
export async function kasaDefteri(kasaId: string, donem: Donem = {}): Promise<KasaDefteri & { kasaAd: string }> {
  const site = await siteGetir();
  const siteId = site.id;
  const kasa = await db.kasaHesap.findFirst({ where: { id: kasaId, siteId } });
  if (!kasa) throw new FinansHatasi("Kasa hesabı bulunamadı.");
  const satirlar = await db.yevmiyeSatir.findMany({ where: { siteId, kasaHesapId: kasaId, hesapKod: { in: ["100", "102"] } }, select: { fisId: true } });
  const fisler = await db.yevmiyeFis.findMany({ where: { siteId, id: { in: [...new Set(satirlar.map((s) => s.fisId))] } }, include: { satirlar: true } });
  return { ...kasaDefteriMotoru(fisler.map(fisDonustur), kasaId, donem), kasaAd: kasa.ad };
}
