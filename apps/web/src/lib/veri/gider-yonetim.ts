// Tedarikçi / gider / ödenecekler (V2-S2; spec §7). Para kuruş Int. Gider tahakkuku 7xx B / 320 (personel 335) A; ödeme 320 B / kasa A.
// Gider.odenenKurus saklanmaz: Σ GiderOdeme(AKTIF) ile türetilir. Fazla ödeme engellenir (tedarikçi avansı 159: ONAY-15, şimdilik yok).
import { giderGrubuHesabi, borclandirmaFisi, giderOdemeFisi, giderTahakkukFisi, tersFis } from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { defterEsitle } from "./borclandirma";
import { fisDonustur } from "./cari";
import { mahsupYenile } from "./tahsilat";
import { BUGUN, siteGetir } from "./daireler";
import {
  FinansHatasi, KULLANICI, fisYaz, gun, iso, kasaBakiye, kasaRef, kilitGetir, tarihDogrulaF, tutarDogrula, yeniTx, type Istemci,
} from "./finans-ortak";


export interface GiderGrubuOzet { id: string; ad: string; hesapKod: string; kalemKodu: string | null }
export interface TedarikciOzet {
  id: string; ad: string; tur: "FIRMA" | "PERSONEL"; giderGrubuId: string | null; giderGrubuAd: string | null;
  cariId: string | null; aktif: boolean; vergiNoSahte: string | null;
  /** 320/335 defter bakiyesi (alacak - borç): ödenecek tutar. */
  odenecekKurus: number;
}

export async function giderGruplari(): Promise<GiderGrubuOzet[]> {
  const site = await siteGetir();
  const l = await db.giderGrubu.findMany({ where: { siteId: site.id }, orderBy: { ad: "asc" } });
  return l.map((g) => ({ id: g.id, ad: g.ad, hesapKod: g.hesapKod, kalemKodu: g.kalemKodu }));
}

/** Özel gider grubu ekler (hesap kodu ada göre 7xx; bilinmeyen ad 770 Diğer giderler). Aynı ad (büyük/küçük harf duyarsız) reddedilir. */
export async function giderGrubuEkle(g: { ad: string; kalemKodu?: "ELEKTRIK" | "SU" | "DOGALGAZ" | "YAKIT" | "DIGER" }): Promise<{ grup: GiderGrubuOzet }> {
  const ad = (g?.ad ?? "").trim().slice(0, 60);
  if (ad.length < 2) throw new FinansHatasi("Grup adı en az 2 karakter olmalı.");
  const site = await siteGetir();
  const siteId = site.id;
  const hesapKod = giderGrubuHesabi(ad);
  const id = await db.$transaction(async (tx) => {
    const mevcut = await tx.giderGrubu.findMany({ where: { siteId }, select: { ad: true } });
    if (mevcut.some((x) => x.ad.toLocaleLowerCase("tr") === ad.toLocaleLowerCase("tr"))) throw new FinansHatasi(`"${ad}" grubu zaten var.`);
    const y = await tx.giderGrubu.create({ data: { siteId, ad, hesapKod, kalemKodu: g.kalemKodu ?? null } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "GiderGrubu", kayitId: y.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ ad, hesapKod }), neden: "Gider grubu eklendi" } });
    return y.id;
  }, yeniTx);
  return { grup: (await giderGruplari()).find((x) => x.id === id)! };
}

// ---------------------------------------------------------------- tedarikçi
export async function tedarikciler(): Promise<TedarikciOzet[]> {
  const site = await siteGetir();
  const siteId = site.id;
  const [liste, gruplar, cariler] = await Promise.all([
    db.tedarikci.findMany({ where: { siteId }, orderBy: { ad: "asc" } }),
    db.giderGrubu.findMany({ where: { siteId } }),
    db.cariHesap.findMany({ where: { siteId, tur: { in: ["TEDARIKCI", "PERSONEL"] } } }),
  ]);
  const g = await db.yevmiyeSatir.groupBy({ by: ["cariId"], where: { siteId, hesapKod: { in: ["320", "335"] }, cariId: { in: cariler.map((c) => c.id) } }, _sum: { borcKurus: true, alacakKurus: true } });
  const bak = new Map(g.map((x) => [x.cariId!, (x._sum.alacakKurus ?? 0) - (x._sum.borcKurus ?? 0)]));
  return liste.map((t) => {
    const c = cariler.find((x) => x.tedarikciId === t.id);
    return {
      id: t.id, ad: t.ad, tur: t.tur as "FIRMA" | "PERSONEL", giderGrubuId: t.giderGrubuId, giderGrubuAd: gruplar.find((x) => x.id === t.giderGrubuId)?.ad ?? null,
      cariId: c?.id ?? null, aktif: t.aktif, vergiNoSahte: t.vergiNoSahte, odenecekKurus: c ? bak.get(c.id) ?? 0 : 0,
    };
  });
}

async function tedarikciOlustur(tx: Istemci, siteId: string, g: { ad: string; tur: "FIRMA" | "PERSONEL"; giderGrubuId?: string | null; vergiNoSahte?: string | null; ibanSahte?: string | null }) {
  const ted = await tx.tedarikci.create({ data: { siteId, ad: g.ad, tur: g.tur, giderGrubuId: g.giderGrubuId ?? null, vergiNoSahte: g.vergiNoSahte ?? null, ibanSahte: g.ibanSahte ?? null } });
  const cari = await tx.cariHesap.create({ data: { siteId, tur: g.tur === "PERSONEL" ? "PERSONEL" : "TEDARIKCI", tedarikciId: ted.id, ad: g.ad } });
  await tx.denetimIzi.create({ data: { siteId, tablo: "Tedarikci", kayitId: ted.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ ad: g.ad, tur: g.tur, cariId: cari.id }), neden: "Tedarikçi/personel carisi açıldı" } });
  return { ted, cari };
}

export async function tedarikciEkle(g: { ad: string; tur: "FIRMA" | "PERSONEL"; giderGrubuId?: string; vergiNoSahte?: string; ibanSahte?: string }): Promise<{ tedarikci: TedarikciOzet }> {
  const ad = (g?.ad ?? "").trim().slice(0, 100);
  if (ad.length < 2) throw new FinansHatasi("Ad en az 2 karakter olmalı.");
  if (g.tur !== "FIRMA" && g.tur !== "PERSONEL") throw new FinansHatasi("Tür FIRMA ya da PERSONEL olmalı.");
  const site = await siteGetir();
  const siteId = site.id;
  const id = await db.$transaction(async (tx) => {
    const mevcut = await tx.tedarikci.findMany({ where: { siteId }, select: { ad: true } });
    if (mevcut.some((x) => x.ad.toLocaleLowerCase("tr") === ad.toLocaleLowerCase("tr"))) throw new FinansHatasi(`"${ad}" zaten kayıtlı.`);
    if (g.giderGrubuId && !(await tx.giderGrubu.findFirst({ where: { id: g.giderGrubuId, siteId } }))) throw new FinansHatasi("Gider grubu bulunamadı.");
    const { ted } = await tedarikciOlustur(tx, siteId, { ...g, ad });
    return ted.id;
  }, yeniTx);
  const t = (await tedarikciler()).find((x) => x.id === id)!;
  return { tedarikci: t };
}

// ---------------------------------------------------------------- gider kaydı
export interface GiderGirdi {
  tedarikciId: string;
  giderGrubuId: string;
  tutarKurus: number;
  /** Belge (fatura) tarihi = tahakkuk fişi tarihi. */
  tarih: string;
  vade: string;
  belgeNo?: string;
  aciklama?: string;
}
export interface GiderSonuc { giderId: string; fisId: string; fisNo: number; uyarilar: string[] }

async function kalemBul(tx: Istemci, siteId: string, kod: string) {
  return (await tx.kalem.findUnique({ where: { siteId_kod: { siteId, kod: kod as never } } })) ?? tx.kalem.create({ data: { siteId, kod: kod as never, ad: kod } });
}

/** Aidatla karşılanan (dağıtılmayan) gider: tahakkuk fişi yazılır (ödenmemiş). Dağıtımlı fatura için faturaDagitimiFisle. */
export async function giderKaydet(g: GiderGirdi, bugun: string = BUGUN): Promise<GiderSonuc> {
  tutarDogrula(g?.tutarKurus);
  tarihDogrulaF(g.tarih, "Belge tarihi");
  tarihDogrulaF(g.vade, "Vade");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction((tx) => giderKaydetTx(tx, siteId, g, bugun), yeniTx);
}

/** giderKaydet çekirdeği (açık transaction). fisTarihi: tahakkuk fişinin tarihi (varsayılan belge tarihi; KY-B kilitli dönem düzeltmesinde açık dönemin ilk günü). */
export async function giderKaydetTx(tx: Istemci, siteId: string, g: GiderGirdi, bugun: string, fisTarihi?: string): Promise<GiderSonuc> {
  const belgeNo = (g.belgeNo ?? "").trim().slice(0, 40) || null;
  const aciklama = (g.aciklama ?? "").trim().slice(0, 200);
  {
    const kilit = await kilitGetir(tx, siteId);
    const ted = await tx.tedarikci.findFirst({ where: { id: g.tedarikciId, siteId } });
    if (!ted) throw new FinansHatasi("Tedarikçi bulunamadı.");
    if (!ted.aktif) throw new FinansHatasi("Tedarikçi pasif.");
    const cari = await tx.cariHesap.findFirst({ where: { siteId, tedarikciId: ted.id } });
    if (!cari) throw new FinansHatasi("Tedarikçinin cari hesabı yok.");
    const grup = await tx.giderGrubu.findFirst({ where: { id: g.giderGrubuId, siteId } });
    if (!grup) throw new FinansHatasi("Gider grubu bulunamadı.");
    if (belgeNo && (await tx.gider.count({ where: { siteId, tedarikciId: ted.id, belgeNo, durum: { not: "IPTAL" } } })))
      throw new FinansHatasi(`${ted.ad} için ${belgeNo} numaralı belge zaten kayıtlı (mükerrer fatura engellendi).`);
    const uyarilar: string[] = [];
    if (g.vade < g.tarih) uyarilar.push("Vade, belge tarihinden önce.");
    if (g.tarih > bugun) uyarilar.push("Belge tarihi bugünden sonra.");
    const kalem = await kalemBul(tx, siteId, grup.kalemKodu ?? "DIGER");
    const gider = await tx.gider.create({
      data: {
        siteId, kalemId: kalem.id, tedarikci: ted.ad, donem: g.tarih.slice(0, 7), tutarKurus: g.tutarKurus, sonOdeme: gun(g.vade), durum: "ONAYLI",
        tedarikciId: ted.id, giderGrubuId: grup.id, belgeNo, belgeTarihi: gun(g.tarih), belgeDosya: "AIDATTAN_KARSILANDI",
      },
    });
    const fis = giderTahakkukFisi({
      tarih: fisTarihi ?? g.tarih, giderHesapKod: grup.hesapKod, tedarikciCariId: cari.id, tutarKurus: g.tutarKurus, personel: ted.tur === "PERSONEL",
      aciklama: `${ted.ad} — ${grup.ad}${aciklama ? `: ${aciklama}` : ""}`, kaynakTur: "Gider", kaynakId: gider.id, belgeNo: belgeNo ?? undefined, karsiTaraf: ted.ad, siteId,
    });
    const y = await fisYaz(tx, siteId, fis, kilit);
    await tx.gider.update({ where: { id: gider.id }, data: { fisId: y.id } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Gider", kayitId: gider.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ tedarikci: ted.ad, grup: grup.ad, tutarKurus: g.tutarKurus, tarih: g.tarih, vade: g.vade, belgeNo, fisNo: y.no }), neden: aciklama || "Gider kaydı (tahakkuk fişi)" } });
    return { giderId: gider.id, fisId: y.id, fisNo: y.no, uyarilar };
  }
}

// ---------------------------------------------------------------- gider ödeme
export interface GiderOdeGirdi { giderId: string; tutarKurus: number; kasaId: string; tarih: string; yontem?: "NAKIT" | "HAVALE_EFT" | "KART" | "CEK" }
export interface GiderOdeSonuc { giderOdemeId: string; fisId: string; fisNo: number; odenenKurus: number; kalanKurus: number; uyarilar: string[] }

async function giderOdenen(tx: Istemci, siteId: string, giderId: string): Promise<number> {
  const a = await tx.giderOdeme.aggregate({ where: { siteId, giderId, durum: "AKTIF" }, _sum: { tutarKurus: true } });
  return a._sum.tutarKurus ?? 0;
}

/** Kısmi ödeme olabilir; toplam ödeme gider tutarını aşamaz. */
export async function giderOde(g: GiderOdeGirdi, bugun: string = BUGUN): Promise<GiderOdeSonuc> {
  tutarDogrula(g?.tutarKurus);
  tarihDogrulaF(g.tarih);
  if (g.tarih > bugun) throw new FinansHatasi(`İleri tarihli ödeme girilemez (en geç ${bugun}).`);
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction((tx) => giderOdeTx(tx, siteId, g), yeniTx);
}

/**
 * giderOde çekirdeği (açık transaction içinde). Ödeme talimatı (F-2) toplu "ödendi" onayını tek transaction'da yapabilsin diye ayrıldı;
 * mantık değişmedi. ek.referans verilirse fiş açıklamasına eklenir (ör. TALIMAT-3).
 */
export async function giderOdeTx(tx: Istemci, siteId: string, g: GiderOdeGirdi, ek: { referans?: string } = {}): Promise<GiderOdeSonuc> {
  {
    const kilit = await kilitGetir(tx, siteId);
    const gider = await tx.gider.findFirst({ where: { id: g.giderId, siteId } });
    if (!gider) throw new FinansHatasi("Gider bulunamadı.");
    if (gider.durum !== "ONAYLI") throw new FinansHatasi(`Yalnız onaylı gider ödenebilir (durum: ${gider.durum}).`);
    if (!gider.tedarikciId || !gider.fisId) throw new FinansHatasi("Gider muhasebeye bağlı değil (tedarikçi/fiş yok); önce tedarikçi bağlayın.");
    const ted = await tx.tedarikci.findFirstOrThrow({ where: { id: gider.tedarikciId, siteId } });
    const cari = await tx.cariHesap.findFirstOrThrow({ where: { siteId, tedarikciId: ted.id } });
    const kasa = await kasaRef(tx, siteId, g.kasaId);
    const kasaDb = await tx.kasaHesap.findFirstOrThrow({ where: { id: g.kasaId, siteId } });
    const yontem = g.yontem ?? (kasaDb.tur === "KASA" ? "NAKIT" : "HAVALE_EFT");
    if (kasaDb.tur === "KASA" && yontem !== "NAKIT") throw new FinansHatasi("Nakit kasadan yalnız nakit ödeme yapılır; havale/kart/çek için banka hesabını seçin.");
    const once = await giderOdenen(tx, siteId, gider.id);
    const kalan = gider.tutarKurus - once;
    if (kalan <= 0) throw new FinansHatasi("Bu gider zaten tamamen ödenmiş.");
    if (g.tutarKurus > kalan) throw new FinansHatasi(`Ödeme tutarı kalan borcu aşıyor (kalan ${kalan} kuruş). Fazla ödeme (tedarikçi avansı) şimdilik desteklenmiyor.`);
    const uyarilar: string[] = [];
    const bak = await kasaBakiye(tx, siteId, kasa.kasaHesapId);
    if (bak < g.tutarKurus) uyarilar.push(`${kasa.ad} bakiyesi (${bak} kuruş) ödeme tutarından az; hesap eksiye düşer.`);
    const fis = giderOdemeFisi({
      tarih: g.tarih, kasa, tutarKurus: g.tutarKurus, tedarikciCariId: cari.id, personel: ted.tur === "PERSONEL", giderTutarKurus: gider.tutarKurus, oncekiOdenenKurus: once,
      aciklama: `${ted.ad} ödemesi${gider.belgeNo ? ` (${gider.belgeNo})` : ""}${ek.referans ? ` — ${ek.referans}` : ""}`, kaynakTur: "GiderOdeme", belgeNo: gider.belgeNo ?? undefined, karsiTaraf: ted.ad, siteId,
    });
    const odeme = await tx.giderOdeme.create({ data: { siteId, giderId: gider.id, tutarKurus: g.tutarKurus, tarih: gun(g.tarih), kasaHesapId: kasa.kasaHesapId, yontem } });
    fis.kaynakId = odeme.id;
    const y = await fisYaz(tx, siteId, fis, kilit);
    await tx.giderOdeme.update({ where: { id: odeme.id }, data: { fisId: y.id } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "GiderOdeme", kayitId: odeme.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ giderId: gider.id, tedarikci: ted.ad, tutarKurus: g.tutarKurus, tarih: g.tarih, kasa: kasa.ad, kalanKurus: kalan - g.tutarKurus, fisNo: y.no }), neden: "Gider ödemesi" } });
    return { giderOdemeId: odeme.id, fisId: y.id, fisNo: y.no, odenenKurus: once + g.tutarKurus, kalanKurus: kalan - g.tutarKurus, uyarilar };
  }
}

/** Gider ödemesi iptali = ters fiş; GiderOdeme IPTAL (silinmez). */
export async function giderOdemeIptal(giderOdemeId: string, gerekce: string, bugun: string = BUGUN): Promise<{ tersFisId: string; tersFisNo: number; kalanKurus: number }> {
  if (!gerekce || gerekce.trim().length < 3) throw new FinansHatasi("İptal gerekçesi zorunlu (en az 3 karakter).");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction(async (tx) => {
    const o = await tx.giderOdeme.findFirst({ where: { id: giderOdemeId, siteId } });
    if (!o) throw new FinansHatasi("Gider ödemesi bulunamadı.");
    if (o.durum === "IPTAL") throw new FinansHatasi("Bu ödeme zaten iptal edilmiş.");
    if (o.bankaHareketId) throw new FinansHatasi("Banka hareketinden gelen ödeme buradan iptal edilemez.");
    if (!o.fisId) throw new FinansHatasi("Ödemenin muhasebe fişi yok.");
    const kilit = await kilitGetir(tx, siteId);
    const fisRow = await tx.yevmiyeFis.findFirstOrThrow({ where: { id: o.fisId, siteId }, include: { satirlar: true } });
    if (fisRow.durum !== "AKTIF") throw new FinansHatasi(`Fiş zaten ters edilmiş (durum: ${fisRow.durum}).`);
    const ters = tersFis(fisDonustur(fisRow), gerekce, bugun, { kilitTarihi: kilit }).ters;
    ters.kaynakTur = "GiderOdeme"; ters.kaynakId = o.id; ters.siteId = siteId;
    const y = await fisYaz(tx, siteId, ters, kilit);
    await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
    await tx.giderOdeme.update({ where: { id: o.id }, data: { durum: "IPTAL" } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "GiderOdeme", kayitId: o.id, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "AKTIF", tutarKurus: o.tutarKurus, fisNo: fisRow.no }), sonraki: JSON.stringify({ durum: "IPTAL", tersFisNo: y.no }), neden: gerekce.trim() } });
    const gider = await tx.gider.findFirstOrThrow({ where: { id: o.giderId, siteId } });
    return { tersFisId: y.id, tersFisNo: y.no, kalanKurus: gider.tutarKurus - (await giderOdenen(tx, siteId, o.giderId)) };
  }, yeniTx);
}

// ---------------------------------------------------------------- ödenecekler
export type OdenecekFiltre = { aralik?: "GECIKMIS" | "BU_HAFTA" | "BU_AY"; tedarikciId?: string };
export interface OdenecekSatiri {
  giderId: string; tedarikciId: string; tedarikci: string; giderGrubu: string | null; belgeNo: string | null; belgeTarihi: string | null;
  vade: string | null; tutarKurus: number; odenenKurus: number; kalanKurus: number; gecikmisMi: boolean; gecikmeGun: number; durum: "ODENMEDI" | "KISMI";
}
export interface OdenecekListesi { satirlar: OdenecekSatiri[]; toplamKalanKurus: number; gecikmisKalanKurus: number; muhasebeyeBaglanmamisSayisi: number }

const gunFarki = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** Onaylı ve kalan > 0 giderler, vade sırasıyla (vadesizler sonda). */
export async function odenecekler(f: OdenecekFiltre = {}, bugun: string = BUGUN): Promise<OdenecekListesi> {
  const site = await siteGetir();
  const siteId = site.id;
  const giderler = await db.gider.findMany({ where: { siteId, durum: "ONAYLI", tedarikciId: { not: null }, fisId: { not: null }, ...(f.tedarikciId ? { tedarikciId: f.tedarikciId } : {}) } });
  const baglanmamis = await db.gider.count({ where: { siteId, durum: "ONAYLI", OR: [{ tedarikciId: null }, { fisId: null }] } });
  const od = await db.giderOdeme.groupBy({ by: ["giderId"], where: { siteId, durum: "AKTIF", giderId: { in: giderler.map((x) => x.id) } }, _sum: { tutarKurus: true } });
  const odenen = new Map(od.map((x) => [x.giderId, x._sum.tutarKurus ?? 0]));
  const [ted, gr] = await Promise.all([db.tedarikci.findMany({ where: { siteId } }), db.giderGrubu.findMany({ where: { siteId } })]);
  const haftaSonu = new Date(Date.parse(`${bugun}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  let satirlar = giderler.map((x): OdenecekSatiri => {
    const o = odenen.get(x.id) ?? 0;
    const vade = x.sonOdeme ? iso(x.sonOdeme) : null;
    return {
      giderId: x.id, tedarikciId: x.tedarikciId!, tedarikci: ted.find((t) => t.id === x.tedarikciId)?.ad ?? x.tedarikci, giderGrubu: gr.find((y) => y.id === x.giderGrubuId)?.ad ?? null,
      belgeNo: x.belgeNo, belgeTarihi: x.belgeTarihi ? iso(x.belgeTarihi) : null, vade, tutarKurus: x.tutarKurus, odenenKurus: o, kalanKurus: x.tutarKurus - o,
      gecikmisMi: !!vade && vade < bugun, gecikmeGun: vade && vade < bugun ? gunFarki(vade, bugun) : 0, durum: o > 0 ? "KISMI" : "ODENMEDI",
    };
  }).filter((s) => s.kalanKurus > 0);
  satirlar.sort((a, b) => (a.vade === b.vade ? 0 : a.vade === null ? 1 : b.vade === null ? -1 : a.vade < b.vade ? -1 : 1) || a.tedarikci.localeCompare(b.tedarikci, "tr"));
  if (f.aralik === "GECIKMIS") satirlar = satirlar.filter((s) => s.gecikmisMi);
  else if (f.aralik === "BU_HAFTA") satirlar = satirlar.filter((s) => s.vade && s.vade >= bugun && s.vade <= haftaSonu);
  else if (f.aralik === "BU_AY") satirlar = satirlar.filter((s) => s.vade && s.vade.slice(0, 7) === bugun.slice(0, 7));
  return {
    satirlar, toplamKalanKurus: satirlar.reduce((s, x) => s + x.kalanKurus, 0),
    gecikmisKalanKurus: satirlar.filter((x) => x.gecikmisMi).reduce((s, x) => s + x.kalanKurus, 0), muhasebeyeBaglanmamisSayisi: baglanmamis,
  };
}

// ---------------------------------------------------------------- ADAPTÖR: fatura onayı (dağıtımlı) -> muhasebe
const KALEM_GRUP: Record<string, string> = { ELEKTRIK: "Elektrik", SU: "Su", DOGALGAZ: "Doğalgaz", YAKIT: "Yakıt" };

export interface FaturaFisSonuc {
  giderId: string; tedarikciId: string; giderFisNo: number; dagitimFisNo?: number; tahakkukSayisi: number; ekFisSayisi: number; atlandi: boolean;
}

/**
 * Fatura onayıyla oluşan Gider (+ GiderDagitim + Tahakkuk) kaydını muhasebeye bağlar:
 * tedarikçi/cari eşleşir ya da açılır; GIDER_TAHAKKUK (7xx B / 320 A) + dağıtım varsa BORCLANDIRMA (120 B / 601 A, sorumlu kuralına göre cari); defter motorla eşitlenir.
 * Çağıran: apps/web/src/app/(yonetici)/faturalar/actions.ts `faturaOnayla` — $transaction bittikten sonra, oluşan `gider.id` ile.
 * Idempotent: fişi olan gider atlanır (atlandi=true).
 */
export async function faturaDagitimiFisle(giderId: string, bugun: string = BUGUN): Promise<FaturaFisSonuc> {
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction(async (tx) => {
    const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = ayarSatiri.kilitTarihi ? iso(ayarSatiri.kilitTarihi) : null;
    const gider = await tx.gider.findFirst({ where: { id: giderId, siteId }, include: { kalem: true } });
    if (!gider) throw new FinansHatasi("Gider bulunamadı.");
    if (gider.fisId && gider.tedarikciId) return { giderId, tedarikciId: gider.tedarikciId, giderFisNo: 0, tahakkukSayisi: 0, ekFisSayisi: 0, atlandi: true };
    if (gider.durum !== "ONAYLI") throw new FinansHatasi(`Yalnız onaylı gider muhasebeye bağlanır (durum: ${gider.durum}).`);

    const grupAd = KALEM_GRUP[gider.kalem.kod] ?? "Diğer";
    const grup = (await tx.giderGrubu.findFirst({ where: { siteId, ad: grupAd } })) ?? (await tx.giderGrubu.findFirstOrThrow({ where: { siteId, ad: "Diğer" } }));
    let ted = gider.tedarikciId ? await tx.tedarikci.findFirst({ where: { id: gider.tedarikciId, siteId } }) : null;
    if (!ted) {
      const hepsi = await tx.tedarikci.findMany({ where: { siteId } });
      const norm = (s: string) => s.toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
      ted = hepsi.find((t) => norm(t.ad) === norm(gider.tedarikci)) ?? null;
    }
    let cari = ted ? await tx.cariHesap.findFirst({ where: { siteId, tedarikciId: ted.id } }) : null;
    if (!ted || !cari) {
      const y = await tedarikciOlustur(tx, siteId, { ad: gider.tedarikci, tur: "FIRMA", giderGrubuId: grup.id });
      ted = y.ted; cari = y.cari;
    }
    const belgeTarihi = iso(gider.belgeTarihi ?? gider.olusturma) < bugun ? iso(gider.belgeTarihi ?? gider.olusturma) : bugun;
    const fis = giderTahakkukFisi({
      tarih: belgeTarihi, giderHesapKod: grup.hesapKod, tedarikciCariId: cari.id, tutarKurus: gider.tutarKurus, personel: ted.tur === "PERSONEL",
      aciklama: `${ted.ad} ${gider.donem} faturası`, kaynakTur: "Gider", kaynakId: gider.id, belgeNo: gider.belgeNo ?? undefined, karsiTaraf: ted.ad, siteId,
    });
    const gf = await fisYaz(tx, siteId, fis, kilit);
    await tx.gider.update({ where: { id: gider.id }, data: { tedarikciId: ted.id, giderGrubuId: grup.id, fisId: gf.id } });

    // Dağıtım: tahakkuk -> cari (sorumlu kuralı), BORCLANDIRMA fişi
    const tah = await tx.tahakkuk.findMany({ where: { siteId, giderId: gider.id, durum: "AKTIF", fisId: null } });
    let dagitimFisNo: number | undefined;
    let ek = 0;
    if (tah.length) {
      let kural: Record<string, string> = {};
      try { kural = JSON.parse(ayarSatiri.sorumluKurallari) as Record<string, string>; } catch { /* varsayılan MALIK */ }
      const sorumlu = kural[gider.kalem.kod] ?? "MALIK";
      const cariler = await tx.cariHesap.findMany({ where: { siteId, daireId: { in: tah.map((t) => t.daireId) }, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } } });
      const cariOf = (daireId: string) => {
        const m = cariler.find((c) => c.daireId === daireId && c.tur === "UYE_MALIK" && !c.kapanis) ?? cariler.find((c) => c.daireId === daireId && c.tur === "UYE_MALIK");
        const k = cariler.find((c) => c.daireId === daireId && c.tur === "UYE_KIRACI" && !c.kapanis);
        const secilen = sorumlu === "KIRACI" ? k ?? m : sorumlu === "KIRACI_YOKSA_MALIK" ? k ?? m : m;
        if (!secilen) throw new FinansHatasi("Dairenin carisi yok; fatura dağıtımı muhasebeye bağlanamadı.");
        return secilen.id;
      };
      const paylar = tah.map((t) => ({ cariId: cariOf(t.daireId), tutarKurus: t.tutarKurus }));
      const bf = borclandirmaFisi({
        tarih: bugun, kalem: gider.kalem.kod, paylar, aciklama: `${ted.ad} ${gider.donem} faturası dağıtımı`, kaynakTur: "Gider", kaynakId: gider.id, siteId,
      });
      const y = await fisYaz(tx, siteId, bf, kilit);
      dagitimFisNo = y.no;
      for (let i = 0; i < tah.length; i++) await tx.tahakkuk.update({ where: { id: tah[i]!.id }, data: { cariId: paylar[i]!.cariId, fisId: y.id } });
      await mahsupYenile(tx, siteId, tah.map((t) => t.daireId), ayarSatiri); // mevcut ödemelerin yeni tahakkuklara mahsup dağılımı
      ek = await defterEsitle(tx, siteId, tah.map((t) => t.daireId), bugun, gider.id, ayarSatiri, kilit, "Gider");
    }
    await tx.denetimIzi.create({ data: { siteId, tablo: "Gider", kayitId: gider.id, islem: "DUZELT", kullanici: KULLANICI, sonraki: JSON.stringify({ tedarikciId: ted.id, giderFisNo: gf.no, dagitimFisNo: dagitimFisNo ?? null, tahakkukSayisi: tah.length }), neden: "Fatura onayı muhasebeye bağlandı" } });
    return { giderId, tedarikciId: ted.id, giderFisNo: gf.no, dagitimFisNo, tahakkukSayisi: tah.length, ekFisSayisi: ek, atlandi: false };
  }, yeniTx);
}
