// P0-5: sakin ödeme bildirimi (OdemeBildirimi tablosu). Servis katmanı: DB yazımı burada, hesap mevcut tahsilat servisinde (tahsilatTx).
// İlke: bildirim bakiyeyi DEĞİŞTİRMEZ. Para ancak yöneticinin onay action'ıyla (bildirimOnayla) tahsilat olur; AI/sistem sessiz para işlemi yapmaz.
// Karar tek yönlüdür: BEKLIYOR -> ONAYLANDI | REDDEDILDI (guarded updateMany: aynı bildirim iki kez işlenemez). Hiçbir kayıt silinmez.
// Para kuruş Int; toplam/oran işleminde decimal.js (Float yok). Her sorgu siteId ile filtrelenir.
import { daireKodlariBul, type DaireBilgi } from "@sitezeka/eslestirme";
import { daireKodu as kodUret } from "@/lib/daire-kod";
import { Decimal } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { paraBicim } from "@/lib/format";
import { izinGerekli } from "@/lib/yetki";
import { BUGUN, siteGetir } from "./daireler";
import { FinansHatasi, KULLANICI, gun, iso, tutarDogrula, tarihDogrulaF, yeniTx, type Istemci } from "./finans-ortak";
import { tahsilatTx, type TahsilatGirdi, type TahsilatSonuc } from "./tahsilat";

export type BildirimDurumu = "BEKLIYOR" | "ONAYLANDI" | "REDDEDILDI";

export interface BildirimOzet {
  id: string;
  daireKod: string;
  tutarKurus: number;
  /** Sakinin bildirdiği ödeme tarihi (YYYY-MM-DD). */
  tarih: string;
  not: string | null;
  bildiren: string;
  olusturma: string;
  durum: BildirimDurumu;
  /** Seçilen/otomatik eşleşen banka hareketi (yalnız kapanmış bildirimde dolu). */
  bankaHareketId: string | null;
  makbuzNo: string | null;
  redNedeni: string | null;
}

export interface EslesmeAdayi {
  bankaHareketId: string;
  tarih: string;
  aciklama: string;
  tutarKurus: number;
  /** 0-100. Tutar+tarih = 50; açıklamada daire kodu +40; aynı gün +10. */
  puan: number;
  nedenler: string[];
  aciklamadaDaireKodu: boolean;
}

export interface EslesmeOnerisi {
  bildirimId: string;
  daireKod: string;
  tutarKurus: number;
  tarih: string;
  adaylar: EslesmeAdayi[];
  /** Net eşleşme: tutar + tarih (±3 gün) + açıklamada DOĞRU daire kodu olan tek aday. Yine de yönetici onaylar. */
  net: EslesmeAdayi | null;
}

export interface BildirimOnaySecenek {
  bankaHareketId?: string;
  /** Banka hareketi yoksa havale/EFT tahsilatının gireceği banka hesabı (varsayılan: ilk aktif banka hesabı). */
  kasaId?: string;
}

export interface BildirimOnaySonuc {
  bildirimId: string;
  odemeId: string;
  makbuzNo: string;
  fisNo: number;
  avansKurus: number;
  mahsupToplamKurus: number;
  kalanBorcKurus: number;
  bankaHareketId: string | null;
  tahsilat: TahsilatSonuc;
}

export const ESLESME_TARIH_TOLERANSI_GUN = 3;

const daireKodu = (d: { no: string; blok: { ad: string } }) => kodUret(d.blok.ad, d.no);
const GUN_MS = 86_400_000;
const gunFarki = (a: string, b: string) => Math.abs(Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / GUN_MS));

type Satir = Awaited<ReturnType<typeof db.odemeBildirimi.findFirstOrThrow>> & { daire: { no: string; blok: { ad: string } } };

function ozet(b: Satir): BildirimOzet {
  return {
    id: b.id, daireKod: daireKodu(b.daire), tutarKurus: b.tutarKurus, tarih: iso(b.tarih), not: b.not, bildiren: b.bildiren, olusturma: b.olusturma.toISOString(),
    durum: b.durum as BildirimDurumu, bankaHareketId: b.bankaHareketId, makbuzNo: b.makbuzNo, redNedeni: b.redNedeni,
  };
}

// ---------------------------------------------------------------- oluşturma (sakin portalı)
/** Sakin bildirimi: yalnız OdemeBildirimi + DenetimIzi yazar; Odeme/Tahakkuk/Mahsup/yevmiye'ye DOKUNMAZ. */
export async function bildirimOlustur(siteId: string, g: { daireId: string; tutarKurus: number; tarih: string; not?: string | null; bildiren: string }): Promise<{ id: string }> {
  tutarDogrula(g.tutarKurus);
  tarihDogrulaF(g.tarih);
  const daire = await db.daire.findFirst({ where: { id: g.daireId, siteId } });
  if (!daire) throw new FinansHatasi("Daire bulunamadı.");
  const not = (g.not ?? "").trim().slice(0, 300) || null;
  return db.$transaction(async (tx) => {
    const b = await tx.odemeBildirimi.create({ data: { siteId, daireId: daire.id, tutarKurus: g.tutarKurus, tarih: gun(g.tarih), not, bildiren: g.bildiren } });
    await tx.denetimIzi.create({
      data: { siteId, tablo: "OdemeBildirimi", kayitId: b.id, islem: "OLUSTUR", kullanici: g.bildiren, sonraki: JSON.stringify({ durum: "BEKLIYOR", tutarKurus: g.tutarKurus, tarih: g.tarih }), neden: "Sakin ödeme bildirimi; yönetici onayı bekliyor" },
    });
    return { id: b.id };
  }, yeniTx);
}

// ---------------------------------------------------------------- okuma
/** Bekleyen bildirimler (eskiden yeniye). */
export async function bildirimKuyrugu(siteId: string): Promise<BildirimOzet[]> {
  const l = await db.odemeBildirimi.findMany({ where: { siteId, durum: "BEKLIYOR" }, include: { daire: { include: { blok: true } } }, orderBy: [{ olusturma: "asc" }, { id: "asc" }] });
  return l.map((b) => ozet(b as Satir));
}

/** Menü rozeti ve panel için: bekleyen bildirim sayısı (tek kaynak). */
export async function bekleyenBildirimSayisi(siteId: string): Promise<number> {
  return db.odemeBildirimi.count({ where: { siteId, durum: "BEKLIYOR" } });
}

async function bildirimYukle(c: Istemci | typeof db, siteId: string, bildirimId: string): Promise<Satir> {
  const b = await c.odemeBildirimi.findFirst({ where: { id: bildirimId, siteId }, include: { daire: { include: { blok: true } } } });
  if (!b) throw new FinansHatasi("Ödeme bildirimi bulunamadı.");
  return b as Satir;
}

/**
 * Banka hareketlerinden eşleşme önerisi: tutar birebir + tarih ±3 gün (zorunlu); açıklamada daire kodu varsa güven artar.
 * Yalnız eşleşmemiş (Odeme'si olmayan, YENI/ONERI/ASKIDA) gelen (+) hareketler. Öneri bağlayıcı değildir; onay yöneticidedir.
 */
export async function eslesmeOnerisi(bildirimId: string): Promise<EslesmeOnerisi> {
  const site = await siteGetir();
  const siteId = site.id;
  const b = await bildirimYukle(db, siteId, bildirimId);
  const kod = daireKodu(b.daire);
  const tarih = iso(b.tarih);
  const tum = await db.daire.findMany({ where: { siteId }, include: { blok: true } });
  const baglam: DaireBilgi[] = tum.map((d) => { const k = daireKodu(d); const [blok, no] = k.split("-") as [string, string]; return { kod: k, blok, no, kisiler: [] }; });
  const alt = gun(new Date(Date.parse(`${tarih}T00:00:00Z`) - ESLESME_TARIH_TOLERANSI_GUN * GUN_MS).toISOString().slice(0, 10));
  const ust = gun(new Date(Date.parse(`${tarih}T00:00:00Z`) + ESLESME_TARIH_TOLERANSI_GUN * GUN_MS).toISOString().slice(0, 10));
  const hareketler = await db.bankaHareket.findMany({
    where: { siteId, tutarKurus: b.tutarKurus, durum: { in: ["YENI", "ONERI", "ASKIDA"] }, odeme: null, tarih: { gte: alt, lte: ust } },
    orderBy: [{ tarih: "asc" }, { id: "asc" }],
  });
  // Başka bekleyen bildirime zaten bağlanmış hareket önerilmez (bağ yalnız onayda kurulur; yine de kapanmış bildirimdeki bağ düşülür).
  const bagli = new Set((await db.odemeBildirimi.findMany({ where: { siteId, bankaHareketId: { not: null } }, select: { bankaHareketId: true } })).map((x) => x.bankaHareketId));
  const adaylar: EslesmeAdayi[] = hareketler.filter((h) => !bagli.has(h.id)).map((h) => {
    const nedenler = [`Tutar birebir aynı (${paraBicim(h.tutarKurus)}).`];
    const fark = gunFarki(iso(h.tarih), tarih);
    nedenler.push(fark === 0 ? "Aynı gün." : `Tarih farkı ${fark} gün (en çok ${ESLESME_TARIH_TOLERANSI_GUN}).`);
    let puan = new Decimal(50);
    if (fark === 0) puan = puan.plus(10);
    const kodlar = daireKodlariBul(h.aciklama, baglam);
    const dogru = kodlar.includes(kod);
    if (dogru) { puan = puan.plus(40); nedenler.push(`Açıklamada daire kodu var (${kod}).`); }
    else if (kodlar.length) nedenler.push(`Açıklamada başka daire kodu var (${kodlar.join(", ")}); doğrulayın.`);
    else nedenler.push("Açıklamada daire kodu yok; yalnız tutar ve tarihe göre eşleşti, doğrulayın.");
    return { bankaHareketId: h.id, tarih: iso(h.tarih), aciklama: h.aciklama, tutarKurus: h.tutarKurus, puan: puan.toNumber(), nedenler, aciklamadaDaireKodu: dogru };
  }).sort((x, y) => y.puan - x.puan || (x.tarih < y.tarih ? -1 : 1));
  const kodlu = adaylar.filter((a) => a.aciklamadaDaireKodu);
  const net = kodlu.length === 1 ? kodlu[0]! : null;
  return { bildirimId, daireKod: kod, tutarKurus: b.tutarKurus, tarih, adaylar, net };
}

// ---------------------------------------------------------------- onay / red (yalnız yönetici)
/**
 * Onay: tek transaction'da (1) bildirimi BEKLIYOR'dan ONAYLANDI'ya çeker (başka istek aynı anda onaylayamaz),
 * (2) mevcut tahsilat servisiyle Odeme + mahsup (motor) + TAHSILAT fişi + Makbuz yazar, (3) banka hareketini ONAYLI/eşleşmiş işaretler.
 * Banka hareketi seçilirse: tutar bildirimle birebir olmalı, hareket başka ödemeye bağlı olmamalı; tahsilat tarihi = hareket tarihi.
 */
export async function bildirimOnayla(bildirimId: string, sec: BildirimOnaySecenek = {}, bugun: string = BUGUN): Promise<BildirimOnaySonuc> {
  await izinGerekli("tahsilat.gir");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction(async (tx) => {
    const b = await bildirimYukle(tx, siteId, bildirimId);
    if (b.durum !== "BEKLIYOR") throw new FinansHatasi(`Bu bildirim zaten işlenmiş (${b.durum === "ONAYLANDI" ? "onaylandı" : "reddedildi"}); ikinci kez onaylanamaz.`);
    const kod = daireKodu(b.daire);
    let tarih = iso(b.tarih);
    let kasaId = sec.kasaId;
    let hareket: (NonNullable<Awaited<ReturnType<typeof tx.bankaHareket.findFirst>>> & { odeme: unknown }) | null = null;
    if (sec.bankaHareketId) {
      hareket = await tx.bankaHareket.findFirst({ where: { id: sec.bankaHareketId, siteId }, include: { odeme: true } });
      if (!hareket) throw new FinansHatasi("Banka hareketi bulunamadı.");
      if (hareket.durum === "ONAYLI" || hareket.odeme) throw new FinansHatasi("Bu banka hareketi zaten bir tahsilata bağlı; aynı hareket iki kez tahsilat olmaz.");
      if (hareket.tutarKurus !== b.tutarKurus) throw new FinansHatasi("Banka hareketinin tutarı bildirimle aynı değil; farklı tutarda onay yapılmaz (bildirimi reddedip banka ekranından işleyin).");
      const baska = await tx.odemeBildirimi.findFirst({ where: { siteId, bankaHareketId: hareket.id } });
      if (baska) throw new FinansHatasi("Bu banka hareketi başka bir ödeme bildirimine bağlanmış.");
      tarih = iso(hareket.tarih);
      kasaId = hareket.kasaHesapId ?? kasaId;
    }
    if (tarih > bugun) throw new FinansHatasi(`İleri tarihli tahsilat girilemez (en geç ${bugun}).`);
    if (!kasaId) {
      const banka = await tx.kasaHesap.findFirst({ where: { siteId, tur: "BANKA", aktif: true }, orderBy: { sira: "asc" } });
      if (!banka) throw new FinansHatasi("Aktif banka hesabı yok; tahsilat kaydedilemez.");
      kasaId = banka.id;
    }
    // Kilit: yalnız BEKLIYOR olan bildirim kapanabilir.
    const kilit = await tx.odemeBildirimi.updateMany({ where: { id: b.id, siteId, durum: "BEKLIYOR" }, data: { durum: "ONAYLANDI", kararZamani: new Date(), kararVeren: KULLANICI } });
    if (kilit.count !== 1) throw new FinansHatasi("Bu bildirim zaten işlenmiş; ikinci kez onaylanamaz.");

    const girdi: TahsilatGirdi = {
      daireKod: kod, tutarKurus: b.tutarKurus, tarih, kasaId, odeyenSifat: "MALIK", adinaOdenen: "MALIK", yontem: "HAVALE_EFT",
      aciklama: `Ödeme bildirimi${hareket ? ` (banka: ${hareket.aciklama.slice(0, 60)})` : ""}${b.not ? ` — ${b.not.slice(0, 80)}` : ""}`,
    };
    const t = await tahsilatTx(tx, siteId, girdi, bugun, { kaynak: hareket ? "BANKA" : "MANUEL", bankaHareketId: hareket?.id, neden: "Sakin ödeme bildirimi, yönetici onayı" });
    if (hareket) {
      await tx.bankaHareket.update({ where: { id: hareket.id }, data: { durum: "ONAYLI", oneriDaireId: b.daireId, guven: "1", neden: "Ödeme bildirimi onayı: yönetici eşleştirdi." } });
      await tx.denetimIzi.create({ data: { siteId, tablo: "BankaHareket", kayitId: hareket.id, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ durum: hareket.durum }), sonraki: JSON.stringify({ durum: "ONAYLI", odemeId: t.odemeId, bildirimId: b.id }), neden: "Ödeme bildirimi onayıyla eşleşti" } });
    }
    await tx.odemeBildirimi.update({ where: { id: b.id }, data: { odemeId: t.odemeId, bankaHareketId: hareket?.id ?? null, makbuzNo: t.makbuzNo } });
    await tx.denetimIzi.create({
      data: { siteId, tablo: "OdemeBildirimi", kayitId: b.id, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "BEKLIYOR" }), sonraki: JSON.stringify({ durum: "ONAYLANDI", odemeId: t.odemeId, makbuzNo: t.makbuzNo, fisNo: t.fisNo, bankaHareketId: hareket?.id ?? null, tutarKurus: b.tutarKurus }), neden: "Yönetici onayı: tahsilat kaydedildi" },
    });
    return { bildirimId: b.id, odemeId: t.odemeId, makbuzNo: t.makbuzNo, fisNo: t.fisNo, avansKurus: t.avansKurus, mahsupToplamKurus: t.mahsupToplamKurus, kalanBorcKurus: t.kalanBorcKurus, bankaHareketId: hareket?.id ?? null, tahsilat: t };
  }, yeniTx);
}

/** Red: bakiye/tahsilat değişmez; neden zorunlu (en az 3 karakter); kayıt silinmez, REDDEDILDI olur. */
export async function bildirimReddet(bildirimId: string, neden: string): Promise<{ bildirimId: string }> {
  await izinGerekli("tahsilat.gir");
  const n = (neden ?? "").trim();
  if (n.length < 3) throw new FinansHatasi("Red nedeni zorunlu (en az 3 karakter).");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction(async (tx) => {
    const b = await bildirimYukle(tx, siteId, bildirimId);
    if (b.durum !== "BEKLIYOR") throw new FinansHatasi(`Bu bildirim zaten işlenmiş (${b.durum === "ONAYLANDI" ? "onaylandı" : "reddedildi"}).`);
    const r = await tx.odemeBildirimi.updateMany({ where: { id: b.id, siteId, durum: "BEKLIYOR" }, data: { durum: "REDDEDILDI", kararZamani: new Date(), kararVeren: KULLANICI, redNedeni: n.slice(0, 300) } });
    if (r.count !== 1) throw new FinansHatasi("Bu bildirim zaten işlenmiş.");
    await tx.denetimIzi.create({
      data: { siteId, tablo: "OdemeBildirimi", kayitId: b.id, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "BEKLIYOR" }), sonraki: JSON.stringify({ durum: "REDDEDILDI", tutarKurus: b.tutarKurus }), neden: n.slice(0, 300) },
    });
    return { bildirimId: b.id };
  }, yeniTx);
}
