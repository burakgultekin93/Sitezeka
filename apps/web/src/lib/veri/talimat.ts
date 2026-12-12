// F-2 Ödeme talimatı (spec docs/spec/banka-talimati.md, ONAY-20). Taslak ödeme LİSTESİDİR: bankaya gerçek gönderim yok.
// Kurallar: para kuruş Int, toplamlar decimal.js (kurusToplam); talimat/satır silinmez (TASLAK -> ODENDI | IPTAL), her yazma DenetimIzi'ne.
// Talimat kaydı/yazdırma/Excel/iptal: yevmiye YOK. "Ödendi" onayı: mevcut gider ödeme çekirdeği (giderOdeTx) -> 320 (personel 335) B / 102 A; yeni fiş üreticisi yok.
// IBAN: ekranda yalnız maske (satırda maskesi saklanır, tam IBAN tutulmaz); yazdır/Excel çıktısında "________". Personel verisi yalnız yönetici (talimat-actions: sarY).
import { kurusToplam } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import type { ListeExcelIstegi } from "@/lib/liste-excel";
import { BUGUN, siteGetir } from "./daireler";
import { giderOdeTx, odenecekler } from "./gider-yonetim";
import { FinansHatasi, KULLANICI, gun, iso, kasaBakiye, tarihDogrulaF, tutarDogrula, yeniTx, type Istemci } from "./finans-ortak";

/** KARISIK: aynı talimatta hem tedarikçi faturası hem personel maaşı (satır başına 320/335 ayrımı tedarikçi türünden gelir). */
export type TalimatTuru = "TEDARIKCI" | "PERSONEL" | "KARISIK";
const TURLER: TalimatTuru[] = ["TEDARIKCI", "PERSONEL", "KARISIK"];
export type TalimatDurumu = "TASLAK" | "ODENDI" | "IPTAL";
export const IBAN_BOS = "________";
const TUR_ETIKET: Record<TalimatTuru, string> = { TEDARIKCI: "Tedarikçi ödemesi", PERSONEL: "Personel maaşı", KARISIK: "Tedarikçi + personel" };
export const talimatKodu = (no: number) => `T-${no}`;

/** TR** **** **** **** **** **26 (ülke kodu + son 2 hane). IBAN yoksa null. Tam IBAN hiçbir yere yazılmaz. */
export function ibanMaskele(iban: string | null | undefined): string | null {
  const t = (iban ?? "").replace(/\s+/g, "").toUpperCase();
  if (t.length < 8) return null;
  return `${t.slice(0, 2)}** **** **** **** **** **${t.slice(-2)}`;
}

/** Excel formül enjeksiyonu: "=", "+", "-", "@" (ve sekme/CR) ile başlayan metin başına ' konur. */
export function excelMetin(s: string | null | undefined): string {
  const t = String(s ?? "");
  return /^[=+\-@\t\r]/.test(t) ? `'${t}` : t;
}

// ---------------------------------------------------------------- tipler
export interface TalimatAdayi {
  giderId: string; tedarikciId: string; tedarikci: string; belgeNo: string | null; donem: string; vade: string | null;
  tutarKurus: number; kalanKurus: number; ibanMaske: string | null;
  /** Bu gider başka bir TASLAK talimatta varsa onun kodu (uyarı; engel değil). */
  acikTalimat: string | null;
}
export interface TalimatSatirGirdi { giderId: string; /** Verilmezse gider kalanı; kalanı aşamaz. */ tutarKurus?: number; aciklama?: string }
export interface TalimatGirdi { tur: TalimatTuru; kasaHesapId: string; satirlar: TalimatSatirGirdi[]; aciklama?: string; tarih?: string }
export interface TalimatSatirOzet {
  id: string; sira: number; giderId: string; aliciAd: string; ibanMaske: string | null; tutarKurus: number; aciklama: string | null; belgeNo: string | null;
  giderOdemeId: string | null; fisNo: number | null; uyari: string | null;
}
export interface TalimatOzet {
  id: string; no: number; kod: string; tur: TalimatTuru; turEtiket: string; durum: TalimatDurumu; tarih: string; odemeTarihi: string | null;
  kasaHesapId: string; kasaAd: string; aciklama: string | null; iptalNeden: string | null; satirSayisi: number; toplamKurus: number;
}
export interface TalimatDetay extends TalimatOzet { satirlar: TalimatSatirOzet[]; uyarilar: string[] }

const durumDogrula = (d: string): TalimatDurumu => (d === "ODENDI" || d === "IPTAL" ? d : "TASLAK");

// ---------------------------------------------------------------- aday seçimi
/** Ödenecek (onaylı, kalan > 0, muhasebeye bağlı) giderler; tür=PERSONEL ise yalnız personel carileri, TEDARIKCI ise yalnız firmalar. donem: "YYYY-AA". */
export async function talimatAdaylari(tur: TalimatTuru, f: { tedarikciId?: string; donem?: string } = {}): Promise<{ adaylar: TalimatAdayi[]; toplamKalanKurus: number; kasalar: { id: string; ad: string; bakiyeKurus: number }[] }> {
  if (!TURLER.includes(tur)) throw new FinansHatasi("Tür TEDARIKCI, PERSONEL ya da KARISIK olmalı.");
  const siteId = (await siteGetir()).id;
  const [liste, ted, acik, kasalar] = await Promise.all([
    odenecekler({ tedarikciId: f.tedarikciId }),
    db.tedarikci.findMany({ where: { siteId } }),
    db.bankaTalimatSatiri.findMany({ where: { siteId, talimat: { siteId, durum: "TASLAK" } }, include: { talimat: { select: { no: true } } } }),
    db.kasaHesap.findMany({ where: { siteId, tur: "BANKA", aktif: true }, orderBy: { sira: "asc" } }),
  ]);
  const gid = liste.satirlar.map((s) => s.giderId);
  const giderler = await db.gider.findMany({ where: { siteId, id: { in: gid } }, select: { id: true, donem: true } });
  const donemOf = new Map(giderler.map((g) => [g.id, g.donem]));
  const tedOf = new Map(ted.map((t) => [t.id, t]));
  const adaylar: TalimatAdayi[] = [];
  for (const s of liste.satirlar) {
    const t = tedOf.get(s.tedarikciId);
    if (!t || (tur !== "KARISIK" && (t.tur === "PERSONEL") !== (tur === "PERSONEL"))) continue;
    const donem = donemOf.get(s.giderId) ?? "";
    if (f.donem && donem !== f.donem) continue;
    const a = acik.find((x) => x.giderId === s.giderId);
    adaylar.push({
      giderId: s.giderId, tedarikciId: s.tedarikciId, tedarikci: s.tedarikci, belgeNo: s.belgeNo, donem, vade: s.vade, tutarKurus: s.tutarKurus, kalanKurus: s.kalanKurus,
      ibanMaske: ibanMaskele(t.ibanSahte), acikTalimat: a ? talimatKodu(a.talimat.no) : null,
    });
  }
  const kb = await Promise.all(kasalar.map(async (k) => ({ id: k.id, ad: k.ad, bakiyeKurus: await kasaBakiye(db as unknown as Istemci, siteId, k.id) })));
  return { adaylar, toplamKalanKurus: kurusToplam(adaylar.map((a) => a.kalanKurus)), kasalar: kb };
}

// ---------------------------------------------------------------- oluştur (TASLAK)
export async function talimatOlustur(g: TalimatGirdi, bugun: string = BUGUN): Promise<{ talimat: TalimatDetay; uyarilar: string[] }> {
  if (!TURLER.includes(g?.tur)) throw new FinansHatasi("Tür TEDARIKCI, PERSONEL ya da KARISIK olmalı.");
  if (!Array.isArray(g.satirlar) || g.satirlar.length === 0) throw new FinansHatasi("En az bir satır seçin.");
  if (g.satirlar.length > 200) throw new FinansHatasi("Bir talimatta en çok 200 satır olabilir.");
  const tarih = g.tarih ?? bugun;
  tarihDogrulaF(tarih);
  const ids = g.satirlar.map((s) => s.giderId);
  if (new Set(ids).size !== ids.length) throw new FinansHatasi("Aynı gider talimatta birden fazla seçilemez.");
  const siteId = (await siteGetir()).id;
  const aciklama = g.aciklama?.trim().slice(0, 200) || null;

  const odenecek = await odenecekler();
  const id = await db.$transaction(async (tx) => {
    const kasa = await tx.kasaHesap.findFirst({ where: { id: g.kasaHesapId, siteId } });
    if (!kasa) throw new FinansHatasi("Kaynak banka hesabı bulunamadı.");
    if (kasa.tur !== "BANKA" || kasa.hesapKod !== "102") throw new FinansHatasi("Talimat yalnız banka hesabından (102) hazırlanır.");
    if (!kasa.aktif) throw new FinansHatasi("Kaynak banka hesabı pasif.");
    const satirlar: { giderId: string; tedarikciId: string; cariId: string; aliciAd: string; tutarKurus: number; aciklama: string | null; belgeNo: string | null; ibanMaske: string | null }[] = [];
    for (const s of g.satirlar) {
      const o = odenecek.satirlar.find((x) => x.giderId === s.giderId);
      if (!o) throw new FinansHatasi("Seçilen gider ödenecek listesinde değil (onaysız, tamamen ödenmiş ya da muhasebeye bağlı değil).");
      const t = await tx.tedarikci.findFirst({ where: { id: o.tedarikciId, siteId } });
      if (!t) throw new FinansHatasi("Tedarikçi bulunamadı.");
      if (g.tur !== "KARISIK" && (t.tur === "PERSONEL") !== (g.tur === "PERSONEL")) throw new FinansHatasi(`${t.ad}: talimat türüyle uyuşmuyor (${TUR_ETIKET[g.tur]}).`);
      const cari = await tx.cariHesap.findFirst({ where: { siteId, tedarikciId: t.id } });
      if (!cari) throw new FinansHatasi(`${t.ad}: cari hesap yok.`);
      const tutar = tutarDogrula(s.tutarKurus ?? o.kalanKurus, `${t.ad} tutarı`);
      if (tutar > o.kalanKurus) throw new FinansHatasi(`${t.ad}: tutar kalan borcu aşıyor (kalan ${o.kalanKurus} kuruş).`);
      satirlar.push({
        giderId: o.giderId, tedarikciId: t.id, cariId: cari.id, aliciAd: t.ad.slice(0, 120), tutarKurus: tutar,
        aciklama: s.aciklama?.trim().slice(0, 200) || `${t.ad}${o.belgeNo ? ` ${o.belgeNo}` : ""}`.slice(0, 200), belgeNo: o.belgeNo, ibanMaske: ibanMaskele(t.ibanSahte),
      });
    }
    const son = await tx.bankaTalimati.aggregate({ where: { siteId }, _max: { no: true } });
    const no = (son._max.no ?? 0) + 1;
    const tal = await tx.bankaTalimati.create({
      data: { siteId, no, tur: g.tur, kasaHesapId: kasa.id, durum: "TASLAK", aciklama, olusturan: KULLANICI, tarih: gun(tarih),
        satirlar: { create: satirlar.map((x, i) => ({ siteId, sira: i + 1, ...x })) } },
    });
    await tx.denetimIzi.create({ data: { siteId, tablo: "BankaTalimati", kayitId: tal.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ kod: talimatKodu(no), tur: g.tur, kasa: kasa.ad, satir: satirlar.length, toplamKurus: kurusToplam(satirlar.map((x) => x.tutarKurus)) }), neden: "Ödeme talimatı (TASLAK) hazırlandı" } });
    return tal.id;
  }, yeniTx);
  const talimat = await talimatGetir(id);
  return { talimat, uyarilar: talimat.uyarilar };
}

// ---------------------------------------------------------------- okuma
async function ozetle(siteId: string, l: { id: string; no: number; tur: string; durum: string; tarih: Date; odemeTarihi: Date | null; kasaHesapId: string; aciklama: string | null; iptalNeden: string | null; satirlar: { tutarKurus: number }[] }): Promise<TalimatOzet> {
  const kasa = await db.kasaHesap.findFirst({ where: { id: l.kasaHesapId, siteId } });
  return {
    id: l.id, no: l.no, kod: talimatKodu(l.no), tur: l.tur as TalimatTuru, turEtiket: TUR_ETIKET[l.tur as TalimatTuru] ?? l.tur, durum: durumDogrula(l.durum), tarih: iso(l.tarih),
    odemeTarihi: l.odemeTarihi ? iso(l.odemeTarihi) : null, kasaHesapId: l.kasaHesapId, kasaAd: kasa?.ad ?? "—", aciklama: l.aciklama, iptalNeden: l.iptalNeden,
    satirSayisi: l.satirlar.length, toplamKurus: kurusToplam(l.satirlar.map((s) => s.tutarKurus)),
  };
}

export async function talimatListele(f: { durum?: TalimatDurumu } = {}): Promise<{ talimatlar: TalimatOzet[]; taslakToplamKurus: number }> {
  const siteId = (await siteGetir()).id;
  const l = await db.bankaTalimati.findMany({ where: { siteId, ...(f.durum ? { durum: f.durum } : {}) }, include: { satirlar: { select: { tutarKurus: true } } }, orderBy: { no: "desc" } });
  const talimatlar = await Promise.all(l.map((x) => ozetle(siteId, x)));
  return { talimatlar, taslakToplamKurus: kurusToplam(talimatlar.filter((t) => t.durum === "TASLAK").map((t) => t.toplamKurus)) };
}

export async function talimatGetir(id: string): Promise<TalimatDetay> {
  const siteId = (await siteGetir()).id;
  const l = await db.bankaTalimati.findFirst({ where: { id, siteId }, include: { satirlar: { orderBy: { sira: "asc" } } } });
  if (!l) throw new FinansHatasi("Talimat bulunamadı.");
  const ozet = await ozetle(siteId, l);
  const diger = ozet.durum === "TASLAK"
    ? await db.bankaTalimatSatiri.findMany({ where: { siteId, giderId: { in: l.satirlar.map((s) => s.giderId) }, talimat: { siteId, durum: "TASLAK", id: { not: l.id } } }, include: { talimat: { select: { no: true } } } })
    : [];
  const uyarilar: string[] = [];
  const satirlar = l.satirlar.map((s): TalimatSatirOzet => {
    const d = diger.find((x) => x.giderId === s.giderId);
    const uyari = d ? `Talimat ${talimatKodu(d.talimat.no)}'te zaten var.` : null;
    if (uyari) uyarilar.push(`${s.aliciAd}: ${uyari}`);
    return { id: s.id, sira: s.sira, giderId: s.giderId, aliciAd: s.aliciAd, ibanMaske: s.ibanMaske, tutarKurus: s.tutarKurus, aciklama: s.aciklama, belgeNo: s.belgeNo, giderOdemeId: s.giderOdemeId, fisNo: s.fisNo, uyari };
  });
  if (ozet.durum === "TASLAK") {
    const bak = await kasaBakiye(db as unknown as Istemci, siteId, l.kasaHesapId);
    if (bak < ozet.toplamKurus) uyarilar.push(`${ozet.kasaAd} bakiyesi (${bak} kuruş) talimat toplamından (${ozet.toplamKurus} kuruş) az; hesap eksiye düşer. (Engel değil.)`);
  }
  return { ...ozet, satirlar, uyarilar };
}

// ---------------------------------------------------------------- yazdır / Excel verisi
export interface TalimatYazdirVeri {
  baslik: string; siteAd: string; tarih: string; kod: string; durum: TalimatDurumu; kasaAd: string; toplamKurus: number; satirSayisi: number; ibanBos: string; not: string;
  satirlar: { sira: number; alici: string; iban: string; tutarKurus: number; paraBirimi: "TRY"; aciklama: string; belgeNo: string }[];
}
const BELGE_NOTU = "Bu belge banka talimatı DEĞİLDİR; ödeme taslak listesidir.";

/** A4 yazdırma verisi. IBAN sütunu daima "________" (yönetici elle yazar); maske bile basılmaz. */
export async function talimatYazdirVerisi(id: string): Promise<TalimatYazdirVeri> {
  const site = await siteGetir();
  const t = await talimatGetir(id);
  return {
    baslik: `Ödeme talimatı ${t.kod} — ${t.turEtiket}`, siteAd: site.ad, tarih: t.tarih, kod: t.kod, durum: t.durum, kasaAd: t.kasaAd, toplamKurus: t.toplamKurus, satirSayisi: t.satirSayisi,
    ibanBos: IBAN_BOS, not: BELGE_NOTU,
    satirlar: t.satirlar.map((s) => ({ sira: s.sira, alici: s.aliciAd, iban: IBAN_BOS, tutarKurus: s.tutarKurus, paraBirimi: "TRY", aciklama: s.aciklama ?? "", belgeNo: s.belgeNo ?? "" })),
  };
}

/**
 * Mevcut /api/liste/excel gövdesi (POST). Sütunlar: Sıra, Alıcı, IBAN (________), Tutar, Para birimi, Açıklama, Belge no; alt satır toplam.
 * Metinler formül enjeksiyonuna karşı kaçışlanır. Excel indirmesi DenetimIzi'ne yazılır (kim/ne zaman; personel verisi KVKK).
 */
export async function talimatExcelVerisi(id: string): Promise<ListeExcelIstegi> {
  const v = await talimatYazdirVerisi(id);
  const siteId = (await siteGetir()).id;
  await db.denetimIzi.create({ data: { siteId, tablo: "BankaTalimati", kayitId: id, islem: "DISA_AKTAR", kullanici: KULLANICI, sonraki: JSON.stringify({ kod: v.kod, bicim: "xlsx", satir: v.satirSayisi }), neden: "Ödeme talimatı Excel verisi alındı" } });
  return {
    baslik: excelMetin(v.baslik), dosya: `odeme-talimati-${v.kod}`,
    notlar: [excelMetin(`${v.siteAd} — ${v.tarih.split("-").reverse().join(".")} — ${v.kasaAd}`), v.not],
    sutunlar: [
      { ad: "Sıra", tur: "SAYI" }, { ad: "Alıcı", tur: "METIN" }, { ad: `IBAN (${IBAN_BOS})`, tur: "METIN" }, { ad: "Tutar", tur: "TUTAR", topla: true },
      { ad: "Para birimi", tur: "METIN" }, { ad: "Açıklama", tur: "METIN" }, { ad: "Belge no", tur: "METIN" },
    ],
    satirlar: v.satirlar.map((s) => [s.sira, excelMetin(s.alici), s.iban, s.tutarKurus, s.paraBirimi, excelMetin(s.aciklama), excelMetin(s.belgeNo)]),
  };
}

// ---------------------------------------------------------------- iptal
/** Yalnız TASLAK iptal edilir (yevmiye yok, silme yok). ODENDI talimatın ödemesi gider ödeme iptaliyle (ters fiş) geri alınır. */
export async function talimatIptal(id: string, gerekce: string): Promise<{ id: string; durum: "IPTAL" }> {
  const neden = (gerekce ?? "").trim();
  if (neden.length < 3) throw new FinansHatasi("İptal gerekçesi zorunlu (en az 3 karakter).");
  const siteId = (await siteGetir()).id;
  await db.$transaction(async (tx) => {
    const t = await tx.bankaTalimati.findFirst({ where: { id, siteId } });
    if (!t) throw new FinansHatasi("Talimat bulunamadı.");
    if (t.durum === "IPTAL") throw new FinansHatasi("Talimat zaten iptal edilmiş.");
    if (t.durum === "ODENDI") throw new FinansHatasi("Ödenmiş talimat iptal edilemez; ödeme, gider ödeme iptaliyle (ters fiş) geri alınır.");
    const c = await tx.bankaTalimati.updateMany({ where: { id, siteId, durum: "TASLAK" }, data: { durum: "IPTAL", iptalNeden: neden.slice(0, 300) } });
    if (c.count !== 1) throw new FinansHatasi("Talimat durumu değişmiş; sayfayı yenileyin.");
    await tx.denetimIzi.create({ data: { siteId, tablo: "BankaTalimati", kayitId: id, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "TASLAK" }), sonraki: JSON.stringify({ durum: "IPTAL" }), neden } });
  }, yeniTx);
  return { id, durum: "IPTAL" };
}

// ---------------------------------------------------------------- ödendi
export interface OdemeOnizleme {
  kod: string; kasaAd: string; toplamKurus: number; tarih: string; uyarilar: string[];
  /** Yevmiye önizlemesi (kayıt YAZILMAZ): her satır için B 320/335 (cari) ve toplam A 102. */
  yevmiye: { hesapKod: string; hesapAd: string; borcKurus: number; alacakKurus: number; aciklama: string }[];
}

/** Onay penceresi için: tutar, hesap, yevmiye. Hiçbir şey yazmaz. */
export async function talimatOdemeOnizleme(id: string, tarih: string = BUGUN): Promise<OdemeOnizleme> {
  tarihDogrulaF(tarih);
  const t = await talimatGetir(id);
  if (t.durum !== "TASLAK") throw new FinansHatasi(`Yalnız TASLAK talimat ödenebilir (durum: ${t.durum}).`);
  const siteId = (await siteGetir()).id;
  const gid = await db.gider.findMany({ where: { siteId, id: { in: t.satirlar.map((s) => s.giderId) } }, select: { id: true, tedarikciId: true } });
  const ted = await db.tedarikci.findMany({ where: { siteId, id: { in: gid.map((x) => x.tedarikciId ?? "") } }, select: { id: true, tur: true } });
  const personelMi = (giderId: string) => ted.find((x) => x.id === gid.find((y) => y.id === giderId)?.tedarikciId)?.tur === "PERSONEL";
  return {
    kod: t.kod, kasaAd: t.kasaAd, toplamKurus: t.toplamKurus, tarih, uyarilar: t.uyarilar,
    yevmiye: [
      ...t.satirlar.map((s) => ({ hesapKod: personelMi(s.giderId) ? "335" : "320", hesapAd: personelMi(s.giderId) ? "Personele borçlar" : "Satıcılar", borcKurus: s.tutarKurus, alacakKurus: 0, aciklama: s.aliciAd })),
      { hesapKod: "102", hesapAd: "Bankalar", borcKurus: 0, alacakKurus: t.toplamKurus, aciklama: `${t.kod} — ${t.kasaAd}` },
    ],
  };
}

export interface OdendiSonuc { talimatId: string; kod: string; toplamKurus: number; fisler: { giderId: string; giderOdemeId: string; fisId: string; fisNo: number; tutarKurus: number }[]; uyarilar: string[] }

/**
 * "Ödendi" onayı: tek transaction. Önce talimat TASLAK -> ODENDI atomik olarak alınır (updateMany koşullu; ikinci çağrı 0 satır günceller -> reddedilir),
 * sonra her satır mevcut gider ödeme çekirdeğiyle (giderOdeTx) ödenir; herhangi biri başarısız olursa her şey geri alınır.
 * onayladi=true zorunlu (sessiz para işlemi yok; çağıran onay penceresinden gelmeli).
 */
export async function talimatOdendi(id: string, g: { onayladi: boolean; tarih?: string }, bugun: string = BUGUN): Promise<OdendiSonuc> {
  if (g?.onayladi !== true) throw new FinansHatasi("Ödendi işareti için onay gerekli.");
  const tarih = g.tarih ?? bugun;
  tarihDogrulaF(tarih);
  const siteId = (await siteGetir()).id;
  return db.$transaction(async (tx) => {
    const t = await tx.bankaTalimati.findFirst({ where: { id, siteId }, include: { satirlar: { orderBy: { sira: "asc" } } } });
    if (!t) throw new FinansHatasi("Talimat bulunamadı.");
    if (t.durum === "ODENDI") throw new FinansHatasi("Bu talimat zaten ödendi olarak işaretlendi; ikinci kez ödenemez.");
    if (t.durum === "IPTAL") throw new FinansHatasi("İptal edilmiş talimat ödenemez.");
    const c = await tx.bankaTalimati.updateMany({ where: { id, siteId, durum: "TASLAK" }, data: { durum: "ODENDI", odemeTarihi: gun(tarih) } });
    if (c.count !== 1) throw new FinansHatasi("Bu talimat zaten işlenmiş; ikinci kez ödenemez.");
    const kod = talimatKodu(t.no);
    const fisler: OdendiSonuc["fisler"] = [];
    const uyarilar: string[] = [];
    for (const s of t.satirlar) {
      if (s.giderOdemeId) throw new FinansHatasi(`${s.aliciAd}: satır zaten ödenmiş.`);
      const r = await giderOdeTx(tx, siteId, { giderId: s.giderId, tutarKurus: s.tutarKurus, kasaId: t.kasaHesapId, tarih, yontem: "HAVALE_EFT" }, { referans: `TALIMAT-${t.no}` });
      await tx.bankaTalimatSatiri.update({ where: { id: s.id }, data: { giderOdemeId: r.giderOdemeId, fisNo: r.fisNo } });
      fisler.push({ giderId: s.giderId, giderOdemeId: r.giderOdemeId, fisId: r.fisId, fisNo: r.fisNo, tutarKurus: s.tutarKurus });
      uyarilar.push(...r.uyarilar);
    }
    const toplam = kurusToplam(t.satirlar.map((s) => s.tutarKurus));
    await tx.denetimIzi.create({ data: { siteId, tablo: "BankaTalimati", kayitId: id, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "TASLAK" }), sonraki: JSON.stringify({ durum: "ODENDI", tarih, toplamKurus: toplam, fisNolari: fisler.map((f) => f.fisNo) }), neden: `${kod} ödendi olarak onaylandı` } });
    return { talimatId: id, kod, toplamKurus: toplam, fisler, uyarilar: [...new Set(uyarilar)] };
  }, yeniTx);
}
