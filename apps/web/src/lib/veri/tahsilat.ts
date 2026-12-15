// Tahsilat (V2-S2; spec §6, defter-rapor §5.6). Para kuruş Int; hesap motoru/muhasebe paketleri saf, burada yalnız DB yazımı.
// Akış (tek transaction): Odeme + Mahsup (motor, ESKI_BORC_ONCE) + TAHSILAT fişi (fazla ödeme -> 340 avans) + Makbuz + DenetimIzi,
// ardından defter motorla eşitlenir (tazminat farkı, avans). İptal = ters fiş + IPTAL damgası (hiçbir kayıt silinmez).
import { cezaMahsupDisiSeti } from "./ceza-mahsup";
import { bakiyeHesapla, type AvansKapsami, type Borc } from "@sitezeka/hesap";
import { borcSorumlusu, odemeKapsami } from "./motor-esle";
import { daireKodu, kodNorm } from "@/lib/daire-kod";
import { tahsilatFisi, tazminatFarkFisi, tersFis, type Fis, type KasaRef, type TahsilatKirilim } from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { defterEsitle } from "./borclandirma";
import { fisDonustur } from "./cari";
import { BUGUN, ayarDonustur, siteGetir } from "./daireler";
import {
  FinansHatasi, KULLANICI, fisYaz, gun, iso, kasaRef, tarihDogrulaF, tutarDogrula, yeniTx, type Istemci,
} from "./finans-ortak";

export type OdeyenSifat = "MALIK" | "KIRACI" | "DIGER";
export type OdemeYontemi = "NAKIT" | "HAVALE_EFT" | "KART" | "CEK";
const SIFATLAR: OdeyenSifat[] = ["MALIK", "KIRACI", "DIGER"];
const YONTEMLER: OdemeYontemi[] = ["NAKIT", "HAVALE_EFT", "KART", "CEK"];
const YONTEM_ETIKET: Record<OdemeYontemi, string> = { NAKIT: "Nakit", HAVALE_EFT: "Havale/EFT", KART: "Kart", CEK: "Çek" };
const KALEM_AD: Record<string, string> = {
  AIDAT: "Aidat", YAKIT: "Yakıt", DEMIRBAS: "Demirbaş", ELEKTRIK: "Elektrik", SU: "Su", DOGALGAZ: "Doğalgaz", DIGER: "Diğer", EK_BUTCE: "Ek bütçe", DEVIR: "Devir", ISLETME_AVANSI: "İşletme avansı", CEZAI_SART: "Cezai şart (kural ihlali bedeli)",
};

export interface TahsilatGirdi {
  /** "B-7". daireKod ya da cariId'den biri zorunlu. */
  daireKod?: string;
  cariId?: string;
  tutarKurus: number;
  tarih: string;
  kasaId: string;
  odeyenSifat: OdeyenSifat;
  /** Ödeme hangi carinin borcu adına yapıldı (cariId verilmezse cariyi belirler; varsayılan MALIK). */
  adinaOdenen?: "MALIK" | "KIRACI";
  yontem?: OdemeYontemi;
  aciklama?: string;
}

export interface KirilimSatiri {
  tahakkukId: string;
  donem: string;
  kalemKodu: string;
  kalemAd: string;
  tur: "ANAPARA" | "TAZMINAT";
  tutarKurus: number;
  vade: string;
}

export interface TahsilatOnizleme {
  daireKod: string;
  cariId: string;
  cariAd: string;
  tutarKurus: number;
  /** Mahsup sırası açıklaması (neden). */
  neden: string;
  kirilim: KirilimSatiri[];
  mahsupToplamKurus: number;
  /** Fazla ödeme -> 340 avans. */
  avansKurus: number;
  kalanBorcKurus: number;
  uyarilar: string[];
}

export interface TahsilatSonuc {
  odemeId: string;
  makbuzId: string;
  makbuzNo: string;
  fisId: string;
  fisNo: number;
  kirilim: KirilimSatiri[];
  mahsupToplamKurus: number;
  avansKurus: number;
  /** Tahsilat sonrası hesap tarihinde motor borç bakiyesi (gecikme tazminatı dahil). */
  kalanBorcKurus: number;
  ekFisSayisi: number;
}

// ---------------------------------------------------------------- planlama (saf hesap)
interface OdemeSatiri { id: string; tarih: string; tutarKurus: number; kapsam?: AvansKapsami }
interface TahSatiri { sorumlu?: "KIRACI"; mahsupDisi?: boolean; id: string; kalem: string; tutarKurus: number; vade: string; donem: string; cariId: string }
interface Plan {
  kirilim: KirilimSatiri[];
  mahsuplar: { tahakkukId: string; tur: "ANAPARA" | "TAZMINAT"; tutarKurus: number; kalem: string; cariId: string }[];
  avansKurus: number;
  motorTazminat: Map<string, number>;
  sonrasiBorcKurus: number;
  /** Ödeme sonrası vadesi gelmemiş (Yaklaşan) borç; ödeme ona otomatik mahsup edilmez (YK-B). */
  sonrasiYaklasanKurus: number;
}

function planla(tah: TahSatiri[], odemeler: OdemeSatiri[], yeniId: string, ayar: ReturnType<typeof ayarDonustur>): Plan {
  const sirali = odemeler.map((o, i) => ({ o, i })).sort((a, b) => (a.o.tarih < b.o.tarih ? -1 : a.o.tarih > b.o.tarih ? 1 : a.i - b.i)).map((x) => x.o);
  const k = sirali.findIndex((o) => o.id === yeniId);
  if (k < 0) throw new FinansHatasi("Ödeme planlanamadı.");
  const tarih = sirali[k]!.tarih;
  const borclar: Borc[] = tah.map((t) => ({ id: t.id, kalem: t.kalem, anaparaKurus: t.tutarKurus, vade: t.vade, mahsupDisi: t.mahsupDisi, sorumlu: t.sorumlu }));
  const m = (x: OdemeSatiri) => ({ tarih: x.tarih, tutarKurus: x.tutarKurus, kapsam: x.kapsam });
  const r1 = bakiyeHesapla(borclar, sirali.slice(0, k).map(m), tarih, ayar);
  const r2 = bakiyeHesapla(borclar, sirali.slice(0, k + 1).map(m), tarih, ayar);
  const t = new Map(tah.map((x) => [x.id, x]));
  const mahsuplar = r2.mahsuplar.slice(r1.mahsuplar.length).map((x) => {
    const th = t.get(x.borcId)!;
    return { tahakkukId: x.borcId, tur: x.tur as "ANAPARA" | "TAZMINAT", tutarKurus: x.tutarKurus, kalem: th.kalem, cariId: th.cariId };
  });
  const kirilim: KirilimSatiri[] = mahsuplar.map((x) => {
    const th = t.get(x.tahakkukId)!;
    return { tahakkukId: x.tahakkukId, donem: th.donem, kalemKodu: th.kalem, kalemAd: KALEM_AD[th.kalem] ?? th.kalem, tur: x.tur, tutarKurus: x.tutarKurus, vade: th.vade };
  });
  const motorTazminat = new Map<string, number>();
  for (const b of r2.borclar) {
    const cid = t.get(b.id)!.cariId;
    motorTazminat.set(cid, (motorTazminat.get(cid) ?? 0) + b.toplamTazminatTahakkuku);
  }
  return { kirilim, mahsuplar, avansKurus: r2.alacakBakiyesiKurus - r1.alacakBakiyesiKurus, motorTazminat, sonrasiBorcKurus: r2.borcBakiyesiKurus, sonrasiYaklasanKurus: r2.yaklasanKurus };
}

const NEDEN = "Mahsup sırası: önce en eski borç (vade), her borçta önce gecikme tazminatı sonra anapara; kalan fazla ödeme peşin ödeme (avans) olarak hesaba alacak yazılır.";

// ---------------------------------------------------------------- bağlam (DB okuma)
interface DaireBaglam {
  siteId: string;
  daireId: string;
  daireKod: string;
  malikCariId: string;
  cariler: { id: string; tur: string; ad: string; kisiId: string | null; aktif: boolean; kapanis: Date | null }[];
}

export async function daireBaglami(c: Istemci | typeof db, siteId: string, girdi: { daireKod?: string; cariId?: string }): Promise<DaireBaglam> {
  let daire;
  if (girdi.cariId) {
    const cari = await c.cariHesap.findFirst({ where: { id: girdi.cariId, siteId } });
    if (!cari) throw new FinansHatasi("Cari hesap bulunamadı.");
    if ((cari.tur !== "UYE_MALIK" && cari.tur !== "UYE_KIRACI") || !cari.daireId) throw new FinansHatasi("Tahsilat yalnız üye (malik/kiracı) carisine yapılır.");
    daire = await c.daire.findFirst({ where: { id: cari.daireId, siteId }, include: { blok: true } });
  } else if (girdi.daireKod) {
    const kod = kodNorm(girdi.daireKod);
    const hepsi = await c.daire.findMany({ where: { siteId }, include: { blok: true } });
    daire = hepsi.find((d) => daireKodu(d.blok.ad, d.no) === kod || d.id === girdi.daireKod);
    if (!daire) throw new FinansHatasi(`Daire bulunamadı: ${girdi.daireKod}`);
  } else throw new FinansHatasi("Daire kodu ya da cari seçilmeli.");
  if (!daire) throw new FinansHatasi("Daire bulunamadı.");
  const cariler = await c.cariHesap.findMany({ where: { siteId, daireId: daire.id, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } } });
  const malik = cariler.find((x) => x.tur === "UYE_MALIK" && !x.kapanis) ?? cariler.find((x) => x.tur === "UYE_MALIK");
  if (!malik) throw new FinansHatasi("Dairenin malik carisi yok.");
  return { siteId, daireId: daire.id, daireKod: `${daireKodu(daire.blok.ad, daire.no)}`, malikCariId: malik.id, cariler };
}

function cariSec(b: DaireBaglam, g: { cariId?: string; adinaOdenen?: "MALIK" | "KIRACI" }) {
  if (g.cariId) {
    const c = b.cariler.find((x) => x.id === g.cariId);
    if (!c) throw new FinansHatasi("Cari bu daireye ait değil.");
    return c;
  }
  const hedef = g.adinaOdenen === "KIRACI" ? "UYE_KIRACI" : "UYE_MALIK";
  const c = b.cariler.find((x) => x.tur === hedef && !x.kapanis) ?? (hedef === "UYE_MALIK" ? b.cariler.find((x) => x.tur === hedef) : undefined);
  if (!c) throw new FinansHatasi(hedef === "UYE_KIRACI" ? "Dairede aktif kiracı carisi yok; ödemeyi malik adına kaydedin." : "Malik carisi bulunamadı.");
  return c;
}

export async function motorGirdileri(c: Istemci | typeof db, b: DaireBaglam) {
  const tah = await c.tahakkuk.findMany({ where: { siteId: b.siteId, daireId: b.daireId, durum: "AKTIF" }, include: { kalem: true } });
  const od = await c.odeme.findMany({ where: { siteId: b.siteId, daireId: b.daireId, durum: "AKTIF" } });
  const dis = await cezaMahsupDisiSeti(c, b.siteId, b.daireId);
  const kiraciSeti = new Set(b.cariler.filter((x) => x.tur === "UYE_KIRACI").map((x) => x.id)); // RP-8
  return {
    tah: tah.map((t): TahSatiri => ({ sorumlu: borcSorumlusu(t.cariId, kiraciSeti), mahsupDisi: dis.has(t.id), id: t.id, kalem: t.kalem.kod, tutarKurus: t.tutarKurus, vade: iso(t.vade), donem: t.donem, cariId: t.cariId ?? b.malikCariId })),
    od: od.map((o): OdemeSatiri => ({ id: o.id, tarih: iso(o.tarih), tutarKurus: o.tutarKurus, kapsam: odemeKapsami(o, kiraciSeti) })),
  };
}

function girdiDogrula(g: TahsilatGirdi, bugun: string): void {
  if (!g || typeof g !== "object") throw new FinansHatasi("Tahsilat bilgisi eksik.");
  tutarDogrula(g.tutarKurus);
  tarihDogrulaF(g.tarih);
  if (g.tarih > bugun) throw new FinansHatasi(`İleri tarihli tahsilat girilemez (en geç ${bugun}).`);
  if (!SIFATLAR.includes(g.odeyenSifat)) throw new FinansHatasi("Ödeyen sıfatı MALIK, KIRACI ya da DIGER olmalı.");
  if (g.adinaOdenen !== undefined && g.adinaOdenen !== "MALIK" && g.adinaOdenen !== "KIRACI") throw new FinansHatasi("Adına ödenen MALIK ya da KIRACI olmalı.");
  if (g.yontem !== undefined && !YONTEMLER.includes(g.yontem)) throw new FinansHatasi("Geçersiz ödeme yöntemi.");
  if (!g.kasaId) throw new FinansHatasi("Kasa/banka hesabı seçilmeli.");
}

// ---------------------------------------------------------------- önizleme
export async function tahsilatOnizle(g: TahsilatGirdi, bugun: string = BUGUN): Promise<TahsilatOnizleme> {
  girdiDogrula(g, bugun);
  const site = await siteGetir();
  const b = await daireBaglami(db, site.id, g);
  const cari = cariSec(b, g);
  const { tah, od } = await motorGirdileri(db, b);
  const p = planla(tah, [...od, { id: "__yeni__", tarih: g.tarih, tutarKurus: g.tutarKurus }], "__yeni__", ayarDonustur(site.ayar!));
  const uyarilar: string[] = [];
  if (tah.length === 0) uyarilar.push("Dairenin borcu yok; tutarın tamamı avans olarak yazılır.");
  if (p.avansKurus > 0) uyarilar.push(`Tutar borcu aşıyor: fazla ${(p.avansKurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺ peşin ödeme (avans) olarak hesaba alacak yazılır; sonraki borçlandırmada, vadesi geldiğinde otomatik düşer.`);
  if (p.avansKurus > 0 && p.sonrasiYaklasanKurus > 0) uyarilar.push(`Vadesi gelmemiş ${(p.sonrasiYaklasanKurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺ borç var (Yaklaşan): ödeme ona şimdi mahsup edilmez, avans olarak durur ve vade günü eski borç önce sırasıyla otomatik mahsup edilir.`);
  if (g.odeyenSifat === "KIRACI") uyarilar.push("Ödeme kiracı tarafından yapılıyor; kiracı ile malik arasındaki kira mahsubu taraflar arasındadır, site yönetimi mahsup hesaplamaz.");
  const ayniGun = od.filter((o) => o.tarih === g.tarih && o.tutarKurus === g.tutarKurus).length;
  if (ayniGun) uyarilar.push("Aynı gün aynı tutarda bir ödeme zaten kayıtlı; mükerrer giriş olmadığından emin olun.");
  const mahsup = p.kirilim.reduce((s, x) => s + x.tutarKurus, 0);
  return { daireKod: b.daireKod, cariId: cari.id, cariAd: cari.ad, tutarKurus: g.tutarKurus, neden: NEDEN, kirilim: p.kirilim, mahsupToplamKurus: mahsup, avansKurus: p.avansKurus, kalanBorcKurus: p.sonrasiBorcKurus, uyarilar };
}

// ---------------------------------------------------------------- çekirdek: ödeme -> mahsup + fiş
/** Yazılmış (aktif TAZMINAT_TAHAKKUK fişlerindeki 120) tazminat, cari bazında. */
export async function yazilmisTazminat(tx: Istemci, siteId: string, cariIdler: string[]): Promise<Map<string, number>> {
  const s = await tx.yevmiyeSatir.findMany({ where: { siteId, cariId: { in: cariIdler }, hesapKod: "120", fis: { tur: "TAZMINAT_TAHAKKUK", durum: "AKTIF" } } });
  const m = new Map<string, number>(cariIdler.map((x) => [x, 0]));
  for (const x of s) m.set(x.cariId!, (m.get(x.cariId!) ?? 0) + x.borcKurus - x.alacakKurus);
  return m;
}

interface CekirdekGirdi {
  siteId: string;
  b: DaireBaglam;
  odeme: { id: string; tarih: string; tutarKurus: number; cariId: string };
  kasa: KasaRef;
  aciklama: string;
  ayarSatiri: NonNullable<Awaited<ReturnType<typeof siteGetir>>["ayar"]>;
  kilit: string | null;
  bugun: string;
}

/**
 * DB Mahsup kayıtlarını motorla eşitler (daire düzeyi, ödemeler kronolojik): farklı olan ödemenin aktif satırları IPTAL edilir (silinmez),
 * motorun dilimi yeni satır olarak yazılır. Yeni/iptal edilen ödeme sonrası sonraki ödemelerin dağılımı da böylece doğru kalır.
 */
interface MahsupHedefi { odemeId: string; dilim: { borcId: string; tur: "TAZMINAT" | "ANAPARA"; tutarKurus: number }[]; eslesiyor: boolean; mevcut: { tahakkukId: string; tur: string; tutarKurus: number }[] }

/** Motorun (tek hesap, YK-B) ödeme başına hedef mahsup dağılımı ile DB'deki AKTIF Mahsup satırlarını karşılaştırır. YAZMAZ. */
async function mahsupPlanla(tx: Istemci | typeof db, siteId: string, b: DaireBaglam, ayarSatiri: Parameters<typeof ayarDonustur>[0], bugun: string): Promise<MahsupHedefi[]> {
  const { tah, od } = await motorGirdileri(tx, b);
  const sirali = od.map((o, i) => ({ o, i })).sort((x, y) => (x.o.tarih < y.o.tarih ? -1 : x.o.tarih > y.o.tarih ? 1 : x.i - y.i)).map((x) => x.o);
  const borclar: Borc[] = tah.map((t) => ({ id: t.id, kalem: t.kalem, anaparaKurus: t.tutarKurus, vade: t.vade, mahsupDisi: t.mahsupDisi, sorumlu: t.sorumlu }));
  const ayar = ayarDonustur(ayarSatiri);
  // YK-B: tek hesap; avans (vadesi gelmemiş borca gidemeyen fazla ödeme) borcun vade gününde mahsup edilir, mahsup kaynak ödemeye (odemeSira) yazılır.
  const hesapT = sirali.length && sirali[sirali.length - 1]!.tarih > bugun ? sirali[sirali.length - 1]!.tarih : bugun;
  const r = bakiyeHesapla(borclar, sirali.map((x) => ({ tarih: x.tarih, tutarKurus: x.tutarKurus, kapsam: x.kapsam })), hesapT, ayar);
  const out: MahsupHedefi[] = [];
  for (let i = 0; i < sirali.length; i++) {
    const dilim = r.mahsuplar.filter((m) => m.odemeSira === i).map((m) => ({ borcId: m.borcId, tur: m.tur, tutarKurus: m.tutarKurus }));
    const hedef = new Map<string, number>();
    for (const d of dilim) hedef.set(`${d.borcId}|${d.tur}`, (hedef.get(`${d.borcId}|${d.tur}`) ?? 0) + d.tutarKurus);
    const mevcut = await tx.mahsup.findMany({ where: { siteId, odemeId: sirali[i]!.id, durum: "AKTIF" } });
    const mev = new Map<string, number>();
    for (const m of mevcut) mev.set(`${m.tahakkukId}|${m.tur}`, (mev.get(`${m.tahakkukId}|${m.tur}`) ?? 0) + m.tutarKurus);
    const eslesiyor = hedef.size === mev.size && [...hedef].every(([k, v]) => mev.get(k) === v);
    out.push({ odemeId: sirali[i]!.id, dilim, eslesiyor, mevcut: mevcut.map((m) => ({ tahakkukId: m.tahakkukId, tur: m.tur, tutarKurus: m.tutarKurus })) });
  }
  return out;
}

/**
 * DB Mahsup kayıtlarını motorla eşitler (daire düzeyi): farklı olan ödemenin aktif satırları IPTAL edilir (silinmez),
 * motorun dilimi yeni satır olarak yazılır. Yeni/iptal edilen ödeme sonrası sonraki ödemelerin dağılımı da böylece doğru kalır.
 * Dönüş: dağılımı değişen ödemelerin sayısı.
 */
async function mahsupSenkronla(tx: Istemci, siteId: string, b: DaireBaglam, ayarSatiri: Parameters<typeof ayarDonustur>[0], bugun: string = BUGUN): Promise<number> {
  const plan = await mahsupPlanla(tx, siteId, b, ayarSatiri, bugun);
  let degisen = 0;
  for (const h of plan) {
    if (h.eslesiyor) continue;
    if (h.mevcut.length) await tx.mahsup.updateMany({ where: { siteId, odemeId: h.odemeId, durum: "AKTIF" }, data: { durum: "IPTAL" } });
    let sira = 1;
    for (const d of h.dilim) await tx.mahsup.create({ data: { siteId, odemeId: h.odemeId, tahakkukId: d.borcId, tur: d.tur, tutarKurus: d.tutarKurus, sira: sira++ } });
    degisen++;
  }
  return degisen;
}

/** RP-5 onarım için: bu dairelerde mahsup dağılımı motordan farklı olan ödeme kimlikleri (YAZMAZ). */
export async function mahsupFarkliOdemeler(c: Istemci | typeof db, siteId: string, daireIds: string[], ayarSatiri: Parameters<typeof ayarDonustur>[0], bugun: string = BUGUN): Promise<string[]> {
  const out: string[] = [];
  for (const id of [...new Set(daireIds)]) {
    const d = await c.daire.findFirstOrThrow({ where: { id, siteId }, include: { blok: true } });
    const b = await daireBaglami(c, siteId, { daireKod: `${daireKodu(d.blok.ad, d.no)}` });
    for (const h of await mahsupPlanla(c, siteId, b, ayarSatiri, bugun)) if (!h.eslesiyor) out.push(h.odemeId);
  }
  return out;
}

/**
 * RP-5 onarım: bir tahsilatın muhasebe fişini, DB mahsup kayıtlarına (motorla eşitlenmiş) göre yeniden kurar: eski fiş TERS fişle iptal edilir,
 * yeni TAHSILAT fişi kırılımla yazılır; Odeme.fisId yeni fişe bağlanır. Dağılım zaten aynıysa HİÇBİR ŞEY YAZMAZ (idempotent).
 * Ters ve yeni fiş tarihi: ödeme tarihi dönemi açıksa ödeme tarihi, kilitliyse bugün (ONAY-25 S-6 ilkesi).
 */
export async function tahsilatFisiYenileTx(tx: Istemci, siteId: string, odemeId: string, bugun: string, gerekce: string): Promise<{ yenilendi: boolean; eskiFisNo?: number; yeniFisNo?: number }> {
  const o = await tx.odeme.findFirst({ where: { id: odemeId, siteId, durum: "AKTIF" } });
  if (!o || !o.fisId || !o.cariId || !o.kasaHesapId) return { yenilendi: false };
  const fisRow = await tx.yevmiyeFis.findFirst({ where: { id: o.fisId, siteId }, include: { satirlar: true } });
  if (!fisRow || fisRow.durum !== "AKTIF" || fisRow.tur !== "TAHSILAT") return { yenilendi: false };
  const mahsuplar = await tx.mahsup.findMany({ where: { siteId, odemeId, durum: "AKTIF" }, include: { tahakkuk: { include: { kalem: true } } }, orderBy: { sira: "asc" } });
  const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const kilit = ayarSatiri.kilitTarihi ? iso(ayarSatiri.kilitTarihi) : null;
  const b = await daireBaglami(tx, siteId, await daireAnahtari(tx, siteId, o.daireId));
  // hedef kırılım: cari başına (kalem, tazminat?) toplamı + avans
  const gruplar = new Map<string, TahsilatKirilim[]>();
  for (const m of mahsuplar) {
    const cid = m.tahakkuk.cariId ?? b.malikCariId;
    const liste = gruplar.get(cid) ?? gruplar.set(cid, []).get(cid)!;
    const kod = m.tahakkuk.kalem.kod, taz = m.tur === "TAZMINAT";
    const mevcut = liste.find((x) => x.kalemKodu === kod && !!x.tazminat === taz);
    if (mevcut) mevcut.tutarKurus += m.tutarKurus; else liste.push({ kalemKodu: kod, tutarKurus: m.tutarKurus, tazminat: taz });
  }
  const mahsupToplam = mahsuplar.reduce((t, m) => t + m.tutarKurus, 0);
  const avans = o.tutarKurus - mahsupToplam;
  if (avans < 0) throw new FinansHatasi("Mahsup toplamı ödeme tutarını aşıyor; fiş yenilenemedi.");
  if (avans > 0 && !gruplar.has(o.cariId)) gruplar.set(o.cariId, []);
  // mevcut fişin 120/340 dağılımı ile karşılaştır
  const imza = (satirlar: { hesapKod: string; kalemKodu?: string | null; aciklama?: string | null; borcKurus: number; alacakKurus: number }[]) =>
    satirlar.filter((x) => x.hesapKod === "120" || x.hesapKod === "340").map((x) => `${x.hesapKod}|${x.kalemKodu ?? ""}|${x.aciklama === "tazminat" ? "t" : ""}|${x.alacakKurus - x.borcKurus}`).sort().join(";");
  const eskiImza = imza(fisRow.satirlar);
  const kasa = await kasaRef(tx, siteId, o.kasaHesapId);
  let fis: Fis | undefined;
  for (const [cid, kir] of gruplar) {
    const av = cid === o.cariId ? avans : 0;
    const parca = tahsilatFisi({
      tarih: iso(o.tarih), kasa, cariId: cid, tutarKurus: kir.reduce((s, x) => s + x.tutarKurus, 0) + av, kirilim: kir, avansKurus: av,
      aciklama: fisRow.aciklama, kaynakTur: "Odeme", kaynakId: odemeId, siteId,
    });
    if (!fis) fis = parca;
    else { fis.satirlar[0]!.borcKurus += parca.satirlar[0]!.borcKurus; fis.satirlar.push(...parca.satirlar.slice(1)); }
  }
  if (!fis) return { yenilendi: false };
  const yeniSatirlar = fis.satirlar.map((x) => ({ hesapKod: x.hesapKod, kalemKodu: x.kalemKodu ?? null, aciklama: x.aciklama ?? null, borcKurus: x.borcKurus, alacakKurus: x.alacakKurus }));
  if (imza(yeniSatirlar) === eskiImza) return { yenilendi: false };
  const odTarih = iso(o.tarih);
  const fisTarihi = kilit && odTarih < kilit ? bugun : odTarih;
  const ters = tersFis(fisDonustur(fisRow), gerekce, fisTarihi, { kilitTarihi: kilit }).ters;
  ters.kaynakTur = "Odeme"; ters.kaynakId = odemeId; ters.siteId = siteId;
  const tf = await fisYaz(tx, siteId, ters, kilit);
  await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
  fis.tarih = fisTarihi;
  const yf = await fisYaz(tx, siteId, fis, kilit);
  await tx.odeme.update({ where: { id: odemeId }, data: { fisId: yf.id } });
  await tx.denetimIzi.create({ data: { siteId, tablo: "Odeme", kayitId: odemeId, islem: "DUZELT", kullanici: "sistem", onceki: JSON.stringify({ fisNo: fisRow.no }), sonraki: JSON.stringify({ tersFisNo: tf.no, yeniFisNo: yf.no, avansKurus: avans }), neden: gerekce } });
  return { yenilendi: true, eskiFisNo: fisRow.no, yeniFisNo: yf.no };
}

/** Daire(ler)in DB Mahsup kayıtlarını motorla eşitler (fatura dağıtımı gibi dış akışlar yeni tahakkuk ekledikten sonra çağırır). */
export async function mahsupYenile(tx: Istemci, siteId: string, daireIds: string[], ayarSatiri: Parameters<typeof ayarDonustur>[0], bugun: string = BUGUN): Promise<number> {
  let n = 0;
  for (const id of [...new Set(daireIds)]) {
    const d = await tx.daire.findFirstOrThrow({ where: { id, siteId }, include: { blok: true } });
    n += await mahsupSenkronla(tx, siteId, await daireBaglami(tx, siteId, { daireKod: `${daireKodu(d.blok.ad, d.no)}` }), ayarSatiri, bugun);
  }
  return n;
}

async function tahsilatCekirdek(tx: Istemci, g: CekirdekGirdi): Promise<{ fisId: string; fisNo: number; kirilim: KirilimSatiri[]; avansKurus: number; ekFis: number }> {
  const { siteId, b, odeme } = g;
  const { tah, od } = await motorGirdileri(tx, b);
  const p = planla(tah, od, odeme.id, ayarDonustur(g.ayarSatiri));
  let ekFis = 0;

  // 1) Ödeme tarihine kadar işleyen tazminatın (yalnız artış) defterde yazılması — kapanan tazminat 120'de alacaklanmadan önce borçlanmış olmalı.
  const idler = [...new Set([...p.motorTazminat.keys(), odeme.cariId])];
  const yaz = await yazilmisTazminat(tx, siteId, idler);
  for (const cid of idler) {
    const motor = p.motorTazminat.get(cid) ?? 0;
    const f = tazminatFarkFisi({ tarih: odeme.tarih, cariId: cid, motorToplamTazminatKurus: motor, yazilmisTazminatKurus: yaz.get(cid) ?? 0, kaynakTur: "Odeme", kaynakId: odeme.id, siteId });
    // Azalış (geriye dönük tarihli ödeme) burada yazılmaz; sondaki defter eşitleme bugünkü tarihle düzeltir.
    if (f.satirlar.length && f.satirlar[0]!.borcKurus > 0) { await fisYaz(tx, siteId, f, g.kilit); ekFis++; }
  }

  // 2) Mahsup kayıtları (yeni ödeme + geriye dönük tarihli ise sonraki ödemelerin motorla değişen dağılımı)
  await mahsupSenkronla(tx, siteId, b, g.ayarSatiri, g.bugun);

  // 3) TAHSILAT fişi: cari başına grup (tek kasa satırı)
  const gruplar = new Map<string, TahsilatKirilim[]>();
  for (const m of p.mahsuplar) {
    const liste = gruplar.get(m.cariId) ?? gruplar.set(m.cariId, []).get(m.cariId)!;
    const mevcut = liste.find((x) => x.kalemKodu === m.kalem && !!x.tazminat === (m.tur === "TAZMINAT"));
    if (mevcut) mevcut.tutarKurus += m.tutarKurus;
    else liste.push({ kalemKodu: m.kalem, tutarKurus: m.tutarKurus, tazminat: m.tur === "TAZMINAT" });
  }
  if (p.avansKurus > 0 && !gruplar.has(odeme.cariId)) gruplar.set(odeme.cariId, []);
  const mahsupToplam = p.mahsuplar.reduce((s, x) => s + x.tutarKurus, 0);
  if (mahsupToplam + p.avansKurus !== odeme.tutarKurus) throw new FinansHatasi(`Tahsilat dağılımı tutarla uyuşmuyor (${mahsupToplam} + avans ${p.avansKurus} ≠ ${odeme.tutarKurus}).`);
  let fis: Fis | undefined;
  for (const [cid, kir] of gruplar) {
    const avans = cid === odeme.cariId ? p.avansKurus : 0;
    const parca = tahsilatFisi({
      tarih: odeme.tarih, kasa: g.kasa, cariId: cid, tutarKurus: kir.reduce((s, x) => s + x.tutarKurus, 0) + avans, kirilim: kir, avansKurus: avans,
      aciklama: g.aciklama, kaynakTur: "Odeme", kaynakId: odeme.id, siteId,
    });
    if (!fis) fis = parca;
    else {
      fis.satirlar[0]!.borcKurus += parca.satirlar[0]!.borcKurus; // aynı kasa satırı
      fis.satirlar.push(...parca.satirlar.slice(1));
    }
  }
  if (!fis) throw new FinansHatasi("Tahsilat fişi üretilemedi.");
  const yazilan = await fisYaz(tx, siteId, fis, g.kilit);
  await tx.odeme.update({ where: { id: odeme.id }, data: { fisId: yazilan.id } });

  // 4) Defteri motorla eşitle (bugüne kadar işleyen tazminat, avans)
  ekFis += await defterEsitle(tx, siteId, [b.daireId], g.bugun, odeme.id, g.ayarSatiri, g.kilit, "Odeme");
  return { fisId: yazilan.id, fisNo: yazilan.no, kirilim: p.kirilim, avansKurus: p.avansKurus, ekFis };
}

async function kalanBorc(c: Istemci | typeof db, b: DaireBaglam, ayarSatiri: Parameters<typeof ayarDonustur>[0], bugun: string): Promise<number> {
  const { tah, od } = await motorGirdileri(c, b);
  const r = bakiyeHesapla(tah.map((t) => ({ id: t.id, kalem: t.kalem, anaparaKurus: t.tutarKurus, vade: t.vade, mahsupDisi: t.mahsupDisi, sorumlu: t.sorumlu })), od.map((o) => ({ tarih: o.tarih, tutarKurus: o.tutarKurus, kapsam: o.kapsam })), bugun, ayarDonustur(ayarSatiri));
  return r.borcBakiyesiKurus;
}

// ---------------------------------------------------------------- makbuz no
export const makbuzNoMetni = (yil: number, no: number) => `${yil}-${String(no).padStart(6, "0")}`;

async function sonrakiMakbuzNo(tx: Istemci, siteId: string, yil: number): Promise<number> {
  await tx.siteAyar.update({ where: { siteId }, data: { sonMakbuzNo: { increment: 1 } } }); // yazma kilidini erken al (SQLite tek yazar)
  const son = await tx.makbuz.aggregate({ where: { siteId, yil }, _max: { no: true } });
  return (son._max.no ?? 0) + 1;
}

// ---------------------------------------------------------------- elle tahsilat
/** Tahsilat kaynağı seçenekleri (ödeme bildirimi onayı banka hareketini bağlayabilir). */
export interface TahsilatSecenek { kaynak?: "MANUEL" | "BANKA"; bankaHareketId?: string; neden?: string }

/**
 * Tahsilatın tek-transaction gövdesi (Odeme + mahsup + TAHSILAT fişi + Makbuz + DenetimIzi). Çağıran transaction'ı açar:
 * ödeme bildirimi onayı bildirim durumunu aynı transaction'da kapatır (yarım iş kalmaz).
 */
export async function tahsilatTx(tx: Istemci, siteId: string, g: TahsilatGirdi, bugun: string, sec: TahsilatSecenek = {}): Promise<TahsilatSonuc> {
  const aciklama = (g.aciklama ?? "").trim().slice(0, 200);
  {
    // YK-B: vadesi gelmiş ama fişi henüz kesilmemiş tahakkuklar ödemeden ÖNCE fişlenir (120 borçlanmadan alacaklanmasın). Dinamik import: döngüsel bağ.
    await (await import("./vade-fis")).vadeFisleTx(tx, siteId, bugun, "sistem (tahsilat öncesi)");
    const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = ayarSatiri.kilitTarihi ? iso(ayarSatiri.kilitTarihi) : null;
    const b = await daireBaglami(tx, siteId, g);
    const cari = cariSec(b, g);
    const kasaDb = await tx.kasaHesap.findFirst({ where: { id: g.kasaId, siteId } });
    const kasa = await kasaRef(tx, siteId, g.kasaId);
    const yontem: OdemeYontemi = g.yontem ?? (kasaDb!.tur === "KASA" ? "NAKIT" : "HAVALE_EFT");
    if (kasaDb!.tur === "KASA" && yontem !== "NAKIT") throw new FinansHatasi("Nakit kasaya yalnız nakit tahsilat girilir; havale/kart/çek için banka hesabını seçin.");
    const yil = Number(g.tarih.slice(0, 4));
    const adina = g.adinaOdenen ?? (cari.tur === "UYE_KIRACI" ? "KIRACI" : "MALIK");

    const makbuzNo = await sonrakiMakbuzNo(tx, siteId, yil);
    const odeme = await tx.odeme.create({
      data: {
        siteId, daireId: b.daireId, tutarKurus: g.tutarKurus, tarih: gun(g.tarih), kaynak: sec.kaynak ?? "MANUEL", cariId: cari.id, kasaHesapId: kasa.kasaHesapId,
        yontem, odeyenSifat: g.odeyenSifat, adinaOdenen: adina, ...(sec.bankaHareketId ? { bankaHareketId: sec.bankaHareketId } : {}),
      },
    });
    const fisAciklama = `Tahsilat — ${b.daireKod}${aciklama ? `: ${aciklama}` : ""}`;
    const c = await tahsilatCekirdek(tx, { siteId, b, odeme: { id: odeme.id, tarih: g.tarih, tutarKurus: g.tutarKurus, cariId: cari.id }, kasa, aciklama: fisAciklama, ayarSatiri, kilit, bugun });
    const makbuz = await tx.makbuz.create({
      data: { siteId, no: makbuzNo, yil, odemeId: odeme.id, cariId: cari.id, tarih: gun(g.tarih), tutarKurus: g.tutarKurus, yontem, kasaHesapId: kasa.kasaHesapId, odeyenSifat: g.odeyenSifat, adinaOdenen: adina },
    });
    const mahsupToplam = c.kirilim.reduce((s, x) => s + x.tutarKurus, 0);
    await tx.denetimIzi.createMany({
      data: [
        { siteId, tablo: "Odeme", kayitId: odeme.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ daire: b.daireKod, cariId: cari.id, tutarKurus: g.tutarKurus, tarih: g.tarih, kasa: kasa.ad, yontem, odeyenSifat: g.odeyenSifat, adinaOdenen: adina, fisNo: c.fisNo, avansKurus: c.avansKurus, ...(sec.bankaHareketId ? { bankaHareketId: sec.bankaHareketId } : {}) }), neden: sec.neden ?? (aciklama || "Elle tahsilat") },
        { siteId, tablo: "Makbuz", kayitId: makbuz.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ no: makbuzNoMetni(yil, makbuzNo), odemeId: odeme.id, tutarKurus: g.tutarKurus }), neden: "Tahsilat makbuzu" },
      ],
    });
    const kalan = await kalanBorc(tx, b, ayarSatiri, bugun);
    return {
      odemeId: odeme.id, makbuzId: makbuz.id, makbuzNo: makbuzNoMetni(yil, makbuzNo), fisId: c.fisId, fisNo: c.fisNo, kirilim: c.kirilim,
      mahsupToplamKurus: mahsupToplam, avansKurus: c.avansKurus, kalanBorcKurus: kalan, ekFisSayisi: c.ekFis,
    };
  }
}

export async function tahsilatKaydet(g: TahsilatGirdi, bugun: string = BUGUN): Promise<TahsilatSonuc> {
  girdiDogrula(g, bugun);
  const site = await siteGetir();
  return db.$transaction((tx) => tahsilatTx(tx, site.id, g, bugun), yeniTx);
}

// ---------------------------------------------------------------- iptal (ters fiş)
export interface TahsilatIptalSonuc { odemeId: string; makbuzNo?: string; tersFisId: string; tersFisNo: number; ekFisSayisi: number; kalanBorcKurus: number }

export async function tahsilatIptal(odemeId: string, gerekce: string, bugun: string = BUGUN): Promise<TahsilatIptalSonuc> {
  if (!gerekce || gerekce.trim().length < 3) throw new FinansHatasi("İptal gerekçesi zorunlu (en az 3 karakter).");
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction((tx) => tahsilatIptalTx(tx, siteId, odemeId, gerekce, bugun), yeniTx);
}

/**
 * tahsilatIptal gövdesi (açık transaction içinde; KY-B düzeltme talebi ters + yeni fişi tek transaction'da yazabilsin diye ayrıldı, mantık aynı).
 * tersTarih: ters fişin tarihi (varsayılan bugun; kilitli dönem düzeltmesinde açık dönemin ilk günü).
 */
export async function tahsilatIptalTx(tx: Istemci, siteId: string, odemeId: string, gerekce: string, bugun: string, tersTarih: string = bugun): Promise<TahsilatIptalSonuc> {
  {

    const o = await tx.odeme.findFirst({ where: { id: odemeId, siteId } });
    if (!o) throw new FinansHatasi("Ödeme bulunamadı.");
    if (o.durum === "IPTAL") throw new FinansHatasi("Bu ödeme zaten iptal edilmiş.");
    if (o.kaynak === "DEVIR") throw new FinansHatasi("Bu kayıt açılış (devir) alacağıdır; tahsilat gibi iptal edilmez. Düzeltme için Kurulum/Aktarım ekranından açılış aktarımı geri alınır (ters fişle).");
    if (o.bankaHareketId) throw new FinansHatasi("Banka hareketinden gelen ödeme buradan iptal edilemez; banka eşleştirme ekranından düzeltin.");
    if (!o.fisId) throw new FinansHatasi("Bu ödemenin muhasebe fişi yok; iptal edilemez.");
    const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = ayarSatiri.kilitTarihi ? iso(ayarSatiri.kilitTarihi) : null;
    const fisRow = await tx.yevmiyeFis.findFirst({ where: { id: o.fisId, siteId }, include: { satirlar: true } });
    if (!fisRow) throw new FinansHatasi("Tahsilat fişi bulunamadı.");
    if (fisRow.durum !== "AKTIF") throw new FinansHatasi(`Tahsilat fişi zaten ters edilmiş (durum: ${fisRow.durum}).`);
    const makbuz = await tx.makbuz.findUnique({ where: { odemeId } });

    const ters = tersFis(fisDonustur(fisRow), gerekce, tersTarih, { kilitTarihi: kilit }).ters;
    ters.kaynakTur = "Odeme"; ters.kaynakId = odemeId; ters.siteId = siteId;
    const yazilan = await fisYaz(tx, siteId, ters, kilit);
    await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
    await tx.odeme.update({ where: { id: odemeId }, data: { durum: "IPTAL" } });
    await tx.mahsup.updateMany({ where: { siteId, odemeId, durum: "AKTIF" }, data: { durum: "IPTAL" } });
    if (makbuz) await tx.makbuz.update({ where: { id: makbuz.id }, data: { durum: "IPTAL" } });
    await tx.denetimIzi.createMany({
      data: [
        { siteId, tablo: "Odeme", kayitId: odemeId, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "AKTIF", tutarKurus: o.tutarKurus, fisNo: fisRow.no }), sonraki: JSON.stringify({ durum: "IPTAL", tersFisNo: yazilan.no }), neden: gerekce.trim() },
        ...(makbuz ? [{ siteId, tablo: "Makbuz", kayitId: makbuz.id, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "AKTIF", no: makbuzNoMetni(makbuz.yil, makbuz.no) }), sonraki: JSON.stringify({ durum: "IPTAL", tersFisNo: yazilan.no }), neden: gerekce.trim() }] : []),
      ],
    });
    const b = await daireBaglami(tx, siteId, await daireAnahtari(tx, siteId, o.daireId));
    await mahsupSenkronla(tx, siteId, b, ayarSatiri);
    const ek = await defterEsitle(tx, siteId, [o.daireId], bugun, odemeId, ayarSatiri, kilit, "Odeme");
    return { odemeId, makbuzNo: makbuz ? makbuzNoMetni(makbuz.yil, makbuz.no) : undefined, tersFisId: yazilan.id, tersFisNo: yazilan.no, ekFisSayisi: ek, kalanBorcKurus: await kalanBorc(tx, b, ayarSatiri, bugun) };
  }
}

// ---------------------------------------------------------------- makbuz (yazdırma)
const BIRLER = ["", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz"];
const ONLAR = ["", "On", "Yirmi", "Otuz", "Kırk", "Elli", "Altmış", "Yetmiş", "Seksen", "Doksan"];
function ucBasamak(n: number): string {
  const y = Math.floor(n / 100), o = Math.floor((n % 100) / 10), b = n % 10;
  return `${y === 0 ? "" : y === 1 ? "Yüz" : `${BIRLER[y]}Yüz`}${ONLAR[o]}${BIRLER[b]}`;
}
function sayiYazi(n: number): string {
  if (n === 0) return "Sıfır";
  const gruplar: [number, string][] = [[1_000_000_000, "Milyar"], [1_000_000, "Milyon"], [1000, "Bin"], [1, ""]];
  let kalan = n;
  let s = "";
  for (const [d, ad] of gruplar) {
    const q = Math.floor(kalan / d);
    kalan %= d;
    if (q === 0) continue;
    s += d === 1000 && q === 1 ? "Bin" : `${ucBasamak(q)}${ad}`;
  }
  return s;
}
/** 123456 kuruş -> "Bin İki Yüz Otuz Dört Türk Lirası Elli Altı Kuruş" (bitişik yazım; makbuzda okunaklılık için boşluklu gösterilir). */
export function tutarYaziyla(kurus: number): string {
  const tl = Math.floor(kurus / 100), kr = kurus % 100;
  const ayir = (s: string) => s.replace(/(?<=[a-zçğıöşü])(?=[A-ZÇĞİÖŞÜ])/g, " ");
  const parcalar: string[] = [];
  if (tl > 0 || kr === 0) parcalar.push(`${ayir(sayiYazi(tl))} Türk Lirası`);
  if (kr > 0) parcalar.push(`${ayir(sayiYazi(kr))} Kuruş`);
  return parcalar.join(" ");
}

export interface MakbuzBilgi {
  makbuzNo: string;
  no: number;
  yil: number;
  durum: "AKTIF" | "IPTAL";
  tarih: string;
  siteAdi: string;
  blok: string;
  daireKod: string;
  malikAd: string;
  cariAd: string;
  odeyenSifat: OdeyenSifat | null;
  odeyenAd: string | null;
  adinaOdenen: "MALIK" | "KIRACI" | null;
  odemeSekli: string;
  yontem: OdemeYontemi;
  kasaAd: string;
  bankaRef: string | null;
  tutarKurus: number;
  tutarYazi: string;
  dagilim: { donem: string; kalemKodu: string; kalemAd: string; kapatilanTazminatKurus: number; kapatilanAnaparaKurus: number }[];
  fazlaOdemeKurus: number;
  fazlaOdemeIslemi: string | null;
  /** Bu tahsilat fişinden hemen sonra dairenin cari (120) bakiyesi. */
  kalanBorcKurus: number;
  kiraciOdemesi: boolean;
  aciklama: string | null;
  tahsilEden: string;
  fisNo: number | null;
  iptal?: { gerekce: string; tarih: string; tersFisNo: number | null };
  taslakUyarisi: string;
}

/** `no`: "2026-000123" (ya da "2026-123"). */
export async function makbuzGetir(no: string): Promise<MakbuzBilgi> {
  const m = /^(\d{4})-(\d{1,9})$/.exec((no ?? "").trim());
  if (!m) throw new FinansHatasi("Makbuz no YYYY-NNNNNN biçiminde olmalı (örn. 2026-000123).");
  const site = await siteGetir();
  const siteId = site.id;
  const mk = await db.makbuz.findFirst({ where: { siteId, yil: Number(m[1]), no: Number(m[2]) } });
  if (!mk) throw new FinansHatasi(`Makbuz bulunamadı: ${no}`);
  const odeme = await db.odeme.findFirstOrThrow({ where: { id: mk.odemeId, siteId }, include: { daire: { include: { blok: true } }, bankaHareket: true } });
  const kasa = await db.kasaHesap.findFirst({ where: { id: mk.kasaHesapId, siteId } });
  const cariler = await db.cariHesap.findMany({ where: { siteId, daireId: odeme.daireId, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } } });
  const kisiIdler = cariler.map((c) => c.kisiId).filter((x): x is string => !!x);
  const kisiler = await db.kisi.findMany({ where: { siteId, id: { in: kisiIdler } } });
  const kisiAd = (cariId: string | undefined) => kisiler.find((k) => k.id === cariler.find((c) => c.id === cariId)?.kisiId)?.ad ?? null;
  const malik = cariler.find((c) => c.tur === "UYE_MALIK");
  const kiraci = cariler.find((c) => c.tur === "UYE_KIRACI" && !c.kapanis);
  const cari = cariler.find((c) => c.id === mk.cariId);
  const mahsuplar = await db.mahsup.findMany({ where: { siteId, odemeId: odeme.id }, include: { tahakkuk: { include: { kalem: true } } }, orderBy: { sira: "asc" } });
  const dag = new Map<string, MakbuzBilgi["dagilim"][number]>();
  for (const x of mahsuplar) {
    const key = `${x.tahakkuk.donem}|${x.tahakkuk.kalem.kod}`;
    const s = dag.get(key) ?? { donem: x.tahakkuk.donem, kalemKodu: x.tahakkuk.kalem.kod, kalemAd: KALEM_AD[x.tahakkuk.kalem.kod] ?? x.tahakkuk.kalem.kod, kapatilanTazminatKurus: 0, kapatilanAnaparaKurus: 0 };
    if (x.tur === "TAZMINAT") s.kapatilanTazminatKurus += x.tutarKurus; else s.kapatilanAnaparaKurus += x.tutarKurus;
    dag.set(key, s);
  }
  const dagilim = [...dag.values()];
  const mahsupToplam = dagilim.reduce((s, x) => s + x.kapatilanAnaparaKurus + x.kapatilanTazminatKurus, 0);
  const fazla = mk.tutarKurus - mahsupToplam;
  const fis = odeme.fisId ? await db.yevmiyeFis.findFirst({ where: { id: odeme.fisId, siteId }, select: { no: true, aciklama: true } }) : null;
  // Kalan borç: tahsilat fişinden hemen sonra daire carilerinin 120 bakiyesi (fiş no sırasıyla).
  let kalan = 0;
  if (fis) {
    const s = await db.yevmiyeSatir.aggregate({ where: { siteId, hesapKod: "120", cariId: { in: cariler.map((c) => c.id) }, fis: { no: { lte: fis.no } } }, _sum: { borcKurus: true, alacakKurus: true } });
    kalan = (s._sum.borcKurus ?? 0) - (s._sum.alacakKurus ?? 0);
  }
  const sifat = (mk.odeyenSifat as OdeyenSifat | null) ?? null;
  const odeyenAd = sifat === "MALIK" ? kisiAd(malik?.id) : sifat === "KIRACI" ? kisiAd(kiraci?.id) : null;
  const sonuc: MakbuzBilgi = {
    makbuzNo: makbuzNoMetni(mk.yil, mk.no), no: mk.no, yil: mk.yil, durum: mk.durum, tarih: iso(mk.tarih), siteAdi: site.ad,
    blok: odeme.daire.blok.ad, daireKod: `${daireKodu(odeme.daire.blok.ad, odeme.daire.no)}`, malikAd: kisiAd(malik?.id) ?? malik?.ad ?? "-", cariAd: cari?.ad ?? "-",
    odeyenSifat: sifat, odeyenAd, adinaOdenen: (mk.adinaOdenen as "MALIK" | "KIRACI" | null) ?? null,
    odemeSekli: YONTEM_ETIKET[mk.yontem as OdemeYontemi] ?? mk.yontem, yontem: mk.yontem as OdemeYontemi, kasaAd: kasa?.ad ?? "-",
    bankaRef: odeme.bankaHareket?.aciklama ?? null, tutarKurus: mk.tutarKurus, tutarYazi: tutarYaziyla(mk.tutarKurus), dagilim,
    fazlaOdemeKurus: fazla > 0 ? fazla : 0, fazlaOdemeIslemi: fazla > 0 ? "alınan avans (340) olarak cari hesaba alacak yazıldı" : null,
    kalanBorcKurus: kalan, kiraciOdemesi: sifat === "KIRACI", aciklama: fis?.aciklama ?? null, tahsilEden: "Site yönetimi", fisNo: fis?.no ?? null,
    taslakUyarisi: "Site içi tahsilat makbuzudur; resmî vergi belgesi yerine geçtiği iddia edilmez.",
  };
  if (mk.durum === "IPTAL") {
    const iz = await db.denetimIzi.findFirst({ where: { siteId, tablo: "Makbuz", kayitId: mk.id, islem: "IPTAL" }, orderBy: { zaman: "desc" } });
    const ters = iz?.sonraki ? (JSON.parse(iz.sonraki) as { tersFisNo?: number }).tersFisNo ?? null : null;
    sonuc.iptal = { gerekce: iz?.neden ?? "", tarih: iz ? iso(iz.zaman) : "", tersFisNo: ters };
  }
  return sonuc;
}

export interface MakbuzOzet {
  makbuzNo: string; tarih: string; daireKod: string; tutarKurus: number; durum: "AKTIF" | "IPTAL"; odemeId: string;
  /** DZ-1 düzenleme formu için: ödeme yöntemi, ödeyen sıfatı, kasa türü, banka hareketinden mi (düzenlenemez). */
  yontem?: OdemeYontemi; odeyenSifat?: OdeyenSifat; kasaTur?: "KASA" | "BANKA"; bankaKaynakli?: boolean;
  /** DZ-2: hesabın kişisi (yalnız `kisiGorur` ile istenirse; kişi kartına bağlantı için). */
  kisiId?: string | null; kisiAd?: string | null;
}

/** Son makbuzlar (yeniden eskiye). */
export async function makbuzListesi(limit = 50, secenek: { kisiGorur?: boolean } = {}): Promise<MakbuzOzet[]> {
  const site = await siteGetir();
  const liste = await db.makbuz.findMany({ where: { siteId: site.id }, orderBy: [{ yil: "desc" }, { no: "desc" }], take: Math.min(Math.max(limit, 1), 500) });
  const odemeler = await db.odeme.findMany({ where: { siteId: site.id, id: { in: liste.map((x) => x.odemeId) } }, include: { daire: { include: { blok: true } } } });
  const kod = new Map(odemeler.map((o) => [o.id, `${daireKodu(o.daire.blok.ad, o.daire.no)}`]));
  const od = new Map(odemeler.map((o) => [o.id, o]));
  const kasalar = new Map((await db.kasaHesap.findMany({ where: { siteId: site.id }, select: { id: true, tur: true } })).map((k) => [k.id, k.tur as "KASA" | "BANKA"]));
  const cariIds = secenek.kisiGorur ? [...new Set(odemeler.map((o) => o.cariId).filter((c): c is string => !!c))] : [];
  const cariler = new Map((cariIds.length ? await db.cariHesap.findMany({ where: { siteId: site.id, id: { in: cariIds }, kisiId: { not: null } }, select: { id: true, kisiId: true, ad: true } }) : []).map((c) => [c.id, c]));
  return liste.map((x) => {
    const o = od.get(x.odemeId);
    const c = o?.cariId ? cariler.get(o.cariId) : undefined;
    return {
      kisiId: c?.kisiId ?? null, kisiAd: c?.ad ?? null,
      makbuzNo: makbuzNoMetni(x.yil, x.no), tarih: iso(x.tarih), daireKod: kod.get(x.odemeId) ?? "-", tutarKurus: x.tutarKurus, durum: x.durum, odemeId: x.odemeId,
      yontem: o?.yontem as OdemeYontemi | undefined, odeyenSifat: ((o?.odeyenSifat as OdeyenSifat | null | undefined) ?? "MALIK") as OdeyenSifat,
      kasaTur: o?.kasaHesapId ? kasalar.get(o.kasaHesapId) : undefined, bankaKaynakli: !!o?.bankaHareketId,
    };
  });
}

// ---------------------------------------------------------------- ADAPTÖR: banka eşleştirme onayı -> muhasebe
export interface BankaFisSonuc { islenen: number; atlanan: number; fisNolari: number[]; ekFisSayisi: number }

/**
 * Banka onayıyla oluşan Odeme kayıtlarını muhasebeye bağlar (spec §6 "Mevcut akışlara bağlama").
 * Çağıran: apps/web/src/app/(yonetici)/banka/actions.ts `odemeleriKaydet` — Odeme+BankaHareket güncellemesi transaction'ı
 * bittikten hemen sonra, oluşan odeme id'leriyle çağrılmalı. Idempotent: fişi olan ödeme atlanır.
 * Kasa = hareketin kasaHesapId'si (yoksa ilk aktif banka hesabı); cari = malik carisi; makbuz üretilmez (banka dekontu belgedir).
 */
export async function bankaOnayiFisle(odemeIds: string[], bugun: string = BUGUN): Promise<BankaFisSonuc> {
  const site = await siteGetir();
  const siteId = site.id;
  return db.$transaction((tx) => bankaOnayiFisleTx(tx, siteId, odemeIds, bugun), yeniTx);
}

/** Banka onayı için aktif bir banka kasası var mı? (RP4-2: yoksa onay baştan engellenir.) */
export const BANKA_KASASI_YOK_MESAJI = "Önce Kasa ve Banka ekranından banka hesabı ekleyin.";
export async function bankaKasasiVarMi(tx: Istemci, siteId: string): Promise<boolean> {
  return !!(await tx.kasaHesap.findFirst({ where: { siteId, tur: "BANKA", aktif: true }, select: { id: true } }));
}

/** bankaOnayiFisle gövdesi (açık transaction): Odeme+BankaHareket yazan işlemle AYNI transaction'da çağrılır (RP4-2). */
export async function bankaOnayiFisleTx(tx: Istemci, siteId: string, odemeIds: string[], bugun: string = BUGUN): Promise<BankaFisSonuc> {
  {
    const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = ayarSatiri.kilitTarihi ? iso(ayarSatiri.kilitTarihi) : null;
    const liste = await tx.odeme.findMany({ where: { siteId, id: { in: odemeIds }, durum: "AKTIF", fisId: null }, include: { bankaHareket: true } });
    liste.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
    const varsayilanBanka = await tx.kasaHesap.findFirst({ where: { siteId, tur: "BANKA", aktif: true }, orderBy: { sira: "asc" } });
    const fisNolari: number[] = [];
    let ek = 0;
    for (const o of liste) {
      const b = await daireBaglami(tx, siteId, await daireAnahtari(tx, siteId, o.daireId));
      const kasaId = o.bankaHareket?.kasaHesapId ?? varsayilanBanka?.id;
      if (!kasaId) throw new FinansHatasi(BANKA_KASASI_YOK_MESAJI);
      const kasa = await kasaRef(tx, siteId, kasaId);
      await tx.odeme.update({ where: { id: o.id }, data: { cariId: b.malikCariId, kasaHesapId: kasa.kasaHesapId, yontem: "HAVALE_EFT", odeyenSifat: o.odeyenSifat ?? "MALIK", adinaOdenen: o.adinaOdenen ?? "MALIK" } });
      const c = await tahsilatCekirdek(tx, {
        siteId, b, odeme: { id: o.id, tarih: iso(o.tarih), tutarKurus: o.tutarKurus, cariId: b.malikCariId }, kasa,
        aciklama: `Banka tahsilatı — ${b.daireKod}${o.bankaHareket ? `: ${o.bankaHareket.aciklama.slice(0, 80)}` : ""}`, ayarSatiri, kilit, bugun,
      });
      fisNolari.push(c.fisNo);
      ek += c.ekFis;
      await tx.denetimIzi.create({ data: { siteId, tablo: "Odeme", kayitId: o.id, islem: "DUZELT", kullanici: KULLANICI, sonraki: JSON.stringify({ fisNo: c.fisNo, kasa: kasa.ad, avansKurus: c.avansKurus }), neden: "Banka onayı muhasebeye bağlandı (TAHSILAT fişi + mahsup)" } });
    }
    return { islenen: liste.length, atlanan: odemeIds.length - liste.length, fisNolari, ekFisSayisi: ek };
  }
}

async function daireAnahtari(tx: Istemci, siteId: string, daireId: string): Promise<{ daireKod: string }> {
  const d = await tx.daire.findFirstOrThrow({ where: { id: daireId, siteId }, include: { blok: true } });
  return { daireKod: `${daireKodu(d.blok.ad, d.no)}` };
}

