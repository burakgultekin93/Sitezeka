// KI-1: kural ihlali ve cezai şart — veri/eylem ÇEKİRDEĞİ. Server action sarmalayıcıları: ihlal-actions.ts. Spec: docs/spec/kural-ihlali.md.
// TASLAK — AVUKAT ONAYI BEKLİYOR. Kurallar: kayıt silinmez (iptal = ters fiş + IPTAL durumu); her eylem DenetimIzi; her sorgu siteId ile;
// ceza = Tahakkuk(CEZAI_SART) + 120/602 fişi; mahsupta en son, gecikme tazminatı işlemez (bakiyeHesapla, packages/hesap); AI ve sistem kendiliğinden ceza kesmez.
// KVKK: tanık/foto yalnız yönetici; sakin görünümü (sakinIhlalGorunumu) foto/tanık/başka daire içermez; belgelerde gerçek ad yok (daire kodu).
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  aktarimHatasi, cezaKarariKontrol, DAYANAK_TURLERI, HesapHatasi, IHLAL_TUR_AD, ihlalTuruDogrula, cezaItirazSonTarihi, cezaItirazSuredeMi,
  kesinlesmeHatasi, muhatapSec, VARSAYILAN_ITIRAZ_GUN, cezaItirazKalanGun, type CezaMuhatap, type DayanakTuru, type IhlalTuru,
} from "@sitezeka/hesap";
import {
  basvuruTaslagi, bilgiMetni, cezaBildirimi, itirazCevabi, kisaEtiket, metindenDocx, tutanakBelgesi, uyariYazisi, ihtarYazisi, IhlalMetinHatasi,
  type BilgiMetniGirdi, type IhlalBelgeVeri,
} from "@sitezeka/genel-kurul";
import { borclandirmaFisi, tersFis } from "@sitezeka/muhasebe";
import { bugun } from "@/lib/bugun";
import { daireKodu, kodNorm } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { aktifSiteId, denetimKullanicisi } from "@/lib/oturum";
import { defterEsitle } from "./borclandirma";
import { mahsupYenile } from "./tahsilat";
import { fisDonustur } from "./cari";
import { FinansHatasi, fisYaz, gecerliTarih, gun, iso, kilitGetir, yeniTx, type Istemci } from "./finans-ortak";
import { BulunamadiHatasi } from "./sakin-erisim";
import { planKoku } from "./yonetim-plani";

export const CEZAI_SART_AD = "Cezai şart (kural ihlali bedeli)";
export const IHLAL_MODUL_AD = "Kural ihlali ve cezai şart";
const FOTO_UZANTILARI = ["jpg", "jpeg", "png"] as const;
export const FOTO_MAKS_BOYUT = 5 * 1024 * 1024;
export const FOTO_MAKS_ADET = 10;

// ---------------------------------------------------------------- tipler
export interface IhlalAyari { ihlalModulu: boolean; uyariZorunlu: boolean; cezaUstSinirKurus: number | null; itirazGun: number }
export interface CezaOzet {
  id: string; ihlalId: string; durum: "AKTIF" | "ITIRAZLI" | "KESINLESTI" | "IPTAL"; tutarKurus: number; dayanakTuru: DayanakTuru; ypMadde: string | null;
  kararTarihi: string; kararNo: string | null; muhatap: CezaMuhatap; bilgiMetni: string; kisaEtiket: string; uyariAtlandi: boolean;
  bildirimTarihi: string; itirazGun: number; itirazSonTarih: string; itirazAcik: boolean; tahakkukId: string | null; fisId: string | null; tersFisId: string | null;
}
export interface AdimOzet { id: string; tur: "UYARI" | "IHTAR" | "CEZA" | "ITIRAZ" | "SONUC"; tarih: string; cezaId: string | null; sonuc: string | null; gerekce: string | null; sureGun: number | null; atlama: boolean; yontem: string | null; olusturan: string | null }
export interface IhlalOzet {
  id: string; daireKod: string; tur: IhlalTuru; turAd: string; tarih: string; yer: string; durum: string; tutanakNo: string | null;
  uyariSayisi: number; ihtarSayisi: number; ceza: CezaOzet | null;
}
export interface FotoBilgisi { id: string; ad: string; boyut: number }
export interface IhlalDetay extends IhlalOzet {
  saat: string | null; aciklama: string; ihlalEden: string; tutanakTutan: string | null; taniklar: string[]; fotolar: FotoBilgisi[];
  adimlar: AdimOzet[]; cezalar: CezaOzet[]; kapanis: string | null;
  /** UI düğme durumları (sunucu kuralı yine eylemde uygulanır). */
  izin: { cezaKesilebilir: boolean; cezaKesHatalari: string[]; aktarilabilir: boolean; aktarimHatasi: string | null };
}
export interface IhlalGirdisi {
  daireKod: string; tur: string; tarih: string; saat?: string; yer: string; aciklama: string; ihlalEden?: "MALIK" | "KIRACI" | "MISAFIR";
  taniklar?: string[];
  /** Varsayılan true: tutanak no hemen verilir. false: sonradan tutanakNoVer ile (tutanaksız ceza kararı yoktur, R-04). */
  tutanakOlustur?: boolean;
}
export interface CezaKesGirdisi {
  ihlalId: string; dayanakTuru: string; ypMadde?: string; kararTarihi: string; kararNo?: string; tutarKurus: number; muhatap?: "MALIK" | "KIRACI";
  gerekce?: string;
  /** Yönetim planında sabit tutar varsa (üst sınır = bu tutar). */
  planTutarKurus?: number;
  /** uyariZorunlu açıkken uyarısız geçiş için gerekçe (DenetimIzi'ne yazılır). */
  uyariAtlaGerekce?: string;
  /** Boşsa vade = bildirim günü + itiraz süresi. */
  vade?: string;
}
export interface CezaKesSonuc {
  cezaId: string; tahakkukId: string; fisNo: number; bilgiMetni: string; kisaEtiket: string; itirazSonTarih: string; uyariAtlandi: boolean;
  bildirimMetni: string; bildirimAlicilari: CezaMuhatap[]; ekFisSayisi: number;
}
export type BelgeTuru = "UYARI" | "IHTAR" | "CEZA_BILDIRIMI" | "ITIRAZ_KABUL" | "ITIRAZ_RET" | "TUTANAK" | "BASVURU";
export const BELGE_TURLERI: BelgeTuru[] = ["UYARI", "IHTAR", "CEZA_BILDIRIMI", "ITIRAZ_KABUL", "ITIRAZ_RET", "TUTANAK", "BASVURU"];
export interface IhlalBelgesi { tur: BelgeTuru; metin: string; baslik: string; dosyaAd: string; indirUrl: string }

// ---------------------------------------------------------------- yardımcılar
const sha = (m: string) => createHash("sha256").update(m).digest("hex");
const kim = async () => (await denetimKullanicisi())?.ad ?? "yonetici";
const metinGerekli = (m: unknown, ad: string, min = 1) => {
  const s = String(m ?? "").trim();
  if (s.length < min) throw new FinansHatasi(min > 1 ? `${ad} en az ${min} karakter olmalı.` : `${ad} zorunlu.`);
  return s;
};
const hataCevir = <T>(f: () => T): T => {
  try { return f(); } catch (e) { if (e instanceof HesapHatasi || e instanceof IhlalMetinHatasi) throw new FinansHatasi(e.message); throw e; }
};

async function iz(tx: Istemci, siteId: string, tablo: string, kayitId: string, islem: string, neden: string, onceki?: unknown, sonraki?: unknown) {
  await tx.denetimIzi.create({
    data: { siteId, tablo, kayitId, islem, kullanici: await kim(), onceki: onceki === undefined ? null : JSON.stringify(onceki), sonraki: sonraki === undefined ? null : JSON.stringify(sonraki), neden },
  });
}

export async function ayarGetir(siteId: string, c: Pick<Istemci, "siteAyar"> = db): Promise<IhlalAyari> {
  const a = await c.siteAyar.findUniqueOrThrow({ where: { siteId }, select: { ihlalModulu: true, uyariZorunlu: true, cezaUstSinirKurus: true, itirazGun: true } });
  return a;
}
async function modulAcik(siteId: string, c: Pick<Istemci, "siteAyar"> = db): Promise<IhlalAyari> {
  const a = await ayarGetir(siteId, c);
  if (!a.ihlalModulu) throw new FinansHatasi(`"${IHLAL_MODUL_AD}" modülü kapalı; önce ayarlardan açın.`);
  return a;
}

async function daireCoz(siteId: string, kod: string): Promise<{ id: string; kod: string }> {
  const k = kodNorm(String(kod ?? ""));
  const l = await db.daire.findMany({ where: { siteId }, include: { blok: true } });
  const d = l.find((x) => daireKodu(x.blok.ad, x.no) === k);
  if (!d) throw new FinansHatasi("Bağımsız bölüm bulunamadı.");
  return { id: d.id, kod: k };
}
/** Sakin portalı: olmayan daire = sakinSarmala'nın 404'ü (varlık sızdırma yok). */
async function daireCozSakin(siteId: string, kod: string) {
  try { return await daireCoz(siteId, kod); } catch (e) { if (e instanceof FinansHatasi) throw new BulunamadiHatasi(); throw e; }
}
async function daireKodlari(siteId: string): Promise<Map<string, string>> {
  const l = await db.daire.findMany({ where: { siteId }, include: { blok: true } });
  return new Map(l.map((d) => [d.id, daireKodu(d.blok.ad, d.no)]));
}

type CezaSatiri = Awaited<ReturnType<typeof db.cezaKarari.findMany>>[number];
function cezaOzetle(c: CezaSatiri): CezaOzet {
  const dt = c.dayanakTuru as DayanakTuru;
  return {
    id: c.id, ihlalId: c.ihlalId, durum: c.durum, tutarKurus: c.tutarKurus, dayanakTuru: dt, ypMadde: c.ypMadde, kararTarihi: iso(c.kararTarihi), kararNo: c.kararNo,
    muhatap: c.muhatap as CezaMuhatap, bilgiMetni: c.bilgiMetni, kisaEtiket: kisaEtiket(dt), uyariAtlandi: c.uyariAtlandi, bildirimTarihi: iso(c.bildirimTarihi),
    itirazGun: c.itirazGun, itirazSonTarih: iso(c.itirazSonTarih), itirazAcik: c.durum === "ITIRAZLI", tahakkukId: c.tahakkukId, fisId: c.fisId, tersFisId: c.tersFisId,
  };
}
/** Listede gösterilecek karar: aktif (iptal olmayan) varsa o, yoksa en son. */
const guncelCeza = (l: CezaSatiri[]): CezaSatiri | null => {
  const s = [...l].sort((a, b) => b.olusturma.getTime() - a.olusturma.getTime());
  return s.find((x) => x.durum !== "IPTAL") ?? s[0] ?? null;
};

// ---------------------------------------------------------------- ayar
export async function ihlalAyariOku(): Promise<IhlalAyari> {
  return ayarGetir(await aktifSiteId());
}
export async function ihlalAyariYaz(g: Partial<IhlalAyari>): Promise<IhlalAyari> {
  const siteId = await aktifSiteId();
  const veri: Partial<IhlalAyari> = {};
  if (g.ihlalModulu !== undefined) veri.ihlalModulu = !!g.ihlalModulu;
  if (g.uyariZorunlu !== undefined) veri.uyariZorunlu = !!g.uyariZorunlu;
  if (g.cezaUstSinirKurus !== undefined) {
    if (g.cezaUstSinirKurus !== null && (!Number.isInteger(g.cezaUstSinirKurus) || g.cezaUstSinirKurus <= 0)) throw new FinansHatasi("Ceza üst sınırı kuruş cinsinden 0'dan büyük tam sayı olmalı (boş = sınır yok).");
    veri.cezaUstSinirKurus = g.cezaUstSinirKurus;
  }
  if (g.itirazGun !== undefined) {
    if (!Number.isInteger(g.itirazGun) || g.itirazGun < 1 || g.itirazGun > 365) throw new FinansHatasi("İtiraz süresi 1-365 gün arasında tam sayı olmalı.");
    veri.itirazGun = g.itirazGun;
  }
  return db.$transaction(async (tx) => {
    const onceki = await ayarGetir(siteId, tx);
    await tx.siteAyar.update({ where: { siteId }, data: veri });
    const sonraki = await ayarGetir(siteId, tx);
    await iz(tx, siteId, "SiteAyar", siteId, "DUZELT", "Kural ihlali ayarı değişti", onceki, sonraki);
    return sonraki;
  }, yeniTx);
}

// ---------------------------------------------------------------- listele / detay
export async function ihlalListele(filtre: { daireKod?: string; durum?: string } = {}): Promise<{ ayar: IhlalAyari; ihlaller: IhlalOzet[] }> {
  const siteId = await aktifSiteId();
  const ayar = await ayarGetir(siteId);
  const kodlar = await daireKodlari(siteId);
  const daireId = filtre.daireKod ? (await daireCoz(siteId, filtre.daireKod)).id : undefined;
  const l = await db.ihlalKaydi.findMany({
    where: { siteId, ...(daireId ? { daireId } : {}), ...(filtre.durum ? { durum: filtre.durum } : {}) },
    include: { cezalar: true, adimlar: { select: { tur: true } } }, orderBy: [{ tarih: "desc" }, { olusturma: "desc" }],
  });
  return {
    ayar,
    ihlaller: l.map((x) => {
      const c = guncelCeza(x.cezalar);
      return {
        id: x.id, daireKod: kodlar.get(x.daireId) ?? "?", tur: x.tur, turAd: IHLAL_TUR_AD[x.tur], tarih: iso(x.tarih), yer: x.yer, durum: x.durum, tutanakNo: x.tutanakNo,
        uyariSayisi: x.adimlar.filter((a) => a.tur === "UYARI").length, ihtarSayisi: x.adimlar.filter((a) => a.tur === "IHTAR").length, ceza: c ? cezaOzetle(c) : null,
      };
    }),
  };
}

async function ihlalGetir(siteId: string, ihlalId: string, c: Pick<Istemci, "ihlalKaydi"> = db) {
  const x = await c.ihlalKaydi.findFirst({ where: { id: String(ihlalId ?? ""), siteId }, include: { cezalar: true, adimlar: { orderBy: { olusturma: "asc" } } } });
  if (!x) throw new FinansHatasi("İhlal kaydı bulunamadı.");
  return x;
}

export async function ihlalDetay(ihlalId: string): Promise<IhlalDetay> {
  const siteId = await aktifSiteId();
  const x = await ihlalGetir(siteId, ihlalId);
  const kodlar = await daireKodlari(siteId);
  const ayar = await ayarGetir(siteId);
  const g = guncelCeza(x.cezalar);
  const aktifCeza = x.cezalar.find((c) => c.durum !== "IPTAL") ?? null;
  const uyariSayisi = x.adimlar.filter((a) => a.tur === "UYARI").length;
  // UI için ön kontrol: tutar/dayanak alanları ekranda girildiği için burada yalnız sıra/tutanak/uyarı/aktif ceza kuralları denetlenir.
  const hatalar: string[] = [];
  if (x.durum !== "ACIK") hatalar.push("İhlal kaydı açık değil.");
  if (!ayar.ihlalModulu) hatalar.push("Modül kapalı.");
  if (!x.tutanakNo) hatalar.push("Tutanak olmadan ceza kararı verilemez (R-04).");
  if (aktifCeza) hatalar.push("Bu ihlal için zaten geçerli bir ceza var (R-03).");
  if (ayar.uyariZorunlu && uyariSayisi < 1) hatalar.push("Ceza öncesi yazılı uyarı gerekli; atlamak için gerekçe girin (R-09).");
  const ah = aktifCeza ? aktarimHatasi(aktifCeza.durum) : "Aktarılacak ceza yok.";
  return {
    id: x.id, daireKod: kodlar.get(x.daireId) ?? "?", tur: x.tur, turAd: IHLAL_TUR_AD[x.tur], tarih: iso(x.tarih), yer: x.yer, durum: x.durum, tutanakNo: x.tutanakNo,
    uyariSayisi, ihtarSayisi: x.adimlar.filter((a) => a.tur === "IHTAR").length, ceza: g ? cezaOzetle(g) : null,
    saat: x.saat, aciklama: x.aciklama, ihlalEden: x.ihlalEden, tutanakTutan: x.tutanakTutan, taniklar: JSON.parse(x.taniklar) as string[],
    fotolar: (JSON.parse(x.fotolar) as { id: string; ad: string; boyut: number }[]).map((f) => ({ id: f.id, ad: f.ad, boyut: f.boyut })),
    kapanis: x.kapanis ? iso(x.kapanis) : null,
    adimlar: x.adimlar.map((a) => ({ id: a.id, tur: a.tur, tarih: iso(a.tarih), cezaId: a.cezaId, sonuc: a.sonuc, gerekce: a.gerekce, sureGun: a.sureGun, atlama: a.atlama, yontem: a.yontem, olusturan: a.olusturan })),
    cezalar: x.cezalar.sort((a, b) => a.olusturma.getTime() - b.olusturma.getTime()).map(cezaOzetle),
    izin: { cezaKesilebilir: hatalar.length === 0, cezaKesHatalari: hatalar, aktarilabilir: !ah, aktarimHatasi: ah },
  };
}

// ---------------------------------------------------------------- kaydet / tutanak / foto
async function tutanakNoUret(tx: Istemci, siteId: string, yil: string): Promise<string> {
  const n = await tx.ihlalKaydi.count({ where: { siteId, tutanakNo: { startsWith: `IHL-${yil}-` } } });
  return `IHL-${yil}-${String(n + 1).padStart(4, "0")}`;
}

export async function ihlalKaydet(g: IhlalGirdisi): Promise<{ ihlalId: string; tutanakNo: string | null; daireKod: string }> {
  const siteId = await aktifSiteId();
  await modulAcik(siteId);
  const tur = hataCevir(() => ihlalTuruDogrula(g.tur));
  const d = await daireCoz(siteId, g.daireKod);
  if (!gecerliTarih(g.tarih)) throw new FinansHatasi("İhlal tarihi geçerli bir tarih olmalı (YYYY-AA-GG).");
  if (g.tarih > bugun()) throw new FinansHatasi("İhlal tarihi gelecekte olamaz.");
  if (g.saat !== undefined && g.saat !== "" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(g.saat)) throw new FinansHatasi("Saat SS:DD biçiminde olmalı.");
  const yer = metinGerekli(g.yer, "İhlal yeri");
  const aciklama = metinGerekli(g.aciklama, "Açıklama", 3);
  const ihlalEden = g.ihlalEden ?? "MALIK";
  if (!["MALIK", "KIRACI", "MISAFIR"].includes(ihlalEden)) throw new FinansHatasi("İhlal eden MALIK, KIRACI veya MISAFIR olmalı.");
  const taniklar = (g.taniklar ?? []).map((t) => String(t).trim()).filter(Boolean);
  const kullanici = await kim();
  return db.$transaction(async (tx) => {
    const tutanakNo = g.tutanakOlustur === false ? null : await tutanakNoUret(tx, siteId, bugun().slice(0, 4));
    const k = await tx.ihlalKaydi.create({
      data: { siteId, daireId: d.id, tur, tarih: gun(g.tarih), saat: g.saat || null, yer, aciklama, ihlalEden, tutanakNo, tutanakTutan: tutanakNo ? kullanici : null, taniklar: JSON.stringify(taniklar), olusturan: kullanici },
    });
    await iz(tx, siteId, "IhlalKaydi", k.id, "OLUSTUR", "İhlal kaydı açıldı", undefined, { daire: d.kod, tur, tarih: g.tarih, tutanakNo, tanikSayisi: taniklar.length });
    return { ihlalId: k.id, tutanakNo, daireKod: d.kod };
  }, yeniTx);
}

/** Tutanak no yoksa verir; varsa aynısını döner (idempotent). */
export async function tutanakNoVer(ihlalId: string): Promise<{ tutanakNo: string }> {
  const siteId = await aktifSiteId();
  await modulAcik(siteId);
  const kullanici = await kim();
  return db.$transaction(async (tx) => {
    const x = await ihlalGetir(siteId, ihlalId, tx);
    if (x.tutanakNo) return { tutanakNo: x.tutanakNo };
    if (x.durum === "IPTAL") throw new FinansHatasi("İptal edilmiş ihlal kaydına tutanak verilemez.");
    const no = await tutanakNoUret(tx, siteId, bugun().slice(0, 4));
    await tx.ihlalKaydi.update({ where: { id: x.id }, data: { tutanakNo: no, tutanakTutan: kullanici } });
    await iz(tx, siteId, "IhlalKaydi", x.id, "DUZELT", "Tutanak numarası verildi", { tutanakNo: null }, { tutanakNo: no });
    return { tutanakNo: no };
  }, yeniTx);
}

function fotoUzanti(ad: string, b: Buffer): "jpg" | "png" {
  const uz = path.extname(ad).slice(1).toLowerCase();
  if (!(FOTO_UZANTILARI as readonly string[]).includes(uz)) throw new FinansHatasi("Yalnız JPG veya PNG fotoğraf yüklenebilir.");
  const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (!((uz === "png" && png) || ((uz === "jpg" || uz === "jpeg") && jpg))) throw new FinansHatasi("Dosya içeriği uzantısıyla uyuşmuyor; geçerli bir JPG veya PNG yükleyin.");
  return uz === "png" ? "png" : "jpg";
}
const fotoDizini = () => path.join(planKoku(), "ihlal-dosyalari");

/** FormData: "dosya" (File). Yalnız ihlali gösteren çerçeve; yüz/plaka/başka kişi maskeleme uyarısı arayüzde gösterilir. Sakine gösterilmez. */
export async function ihlalFotoEkle(ihlalId: string, fd: FormData): Promise<{ foto: FotoBilgisi; fotoSayisi: number }> {
  const siteId = await aktifSiteId();
  await modulAcik(siteId);
  const dosya = fd.get("dosya");
  if (!(dosya instanceof File)) throw new FinansHatasi("Dosya seçilmedi.");
  if (dosya.size === 0) throw new FinansHatasi("Dosya boş.");
  if (dosya.size > FOTO_MAKS_BOYUT) throw new FinansHatasi(`Fotoğraf çok büyük (en çok ${FOTO_MAKS_BOYUT / 1024 / 1024} MB).`);
  const x = await ihlalGetir(siteId, ihlalId);
  if (x.durum === "IPTAL") throw new FinansHatasi("İptal edilmiş ihlal kaydına dosya eklenemez.");
  const mevcut = JSON.parse(x.fotolar) as { id: string; yol: string; ad: string; boyut: number }[];
  if (mevcut.length >= FOTO_MAKS_ADET) throw new FinansHatasi(`En çok ${FOTO_MAKS_ADET} fotoğraf eklenebilir.`);
  const tampon = Buffer.from(await dosya.arrayBuffer());
  const uz = fotoUzanti(dosya.name, tampon);
  const id = randomUUID();
  const goreli = `ihlal-dosyalari/${siteId}/${id}.${uz}`;
  const tam = path.join(planKoku(), goreli);
  await mkdir(path.dirname(tam), { recursive: true, mode: 0o700 });
  await writeFile(tam, tampon, { mode: 0o600 });
  const yeni = { id, yol: goreli, ad: path.basename(dosya.name).slice(0, 80), boyut: dosya.size };
  try {
    await db.$transaction(async (tx) => {
      const g = await ihlalGetir(siteId, ihlalId, tx);
      const l = [...(JSON.parse(g.fotolar) as unknown[]), yeni];
      await tx.ihlalKaydi.update({ where: { id: g.id }, data: { fotolar: JSON.stringify(l) } });
      await iz(tx, siteId, "IhlalKaydi", g.id, "DUZELT", "İhlale fotoğraf eklendi", { fotoSayisi: l.length - 1 }, { fotoSayisi: l.length, fotoId: id, boyutByte: dosya.size });
    }, yeniTx);
  } catch (e) { await unlink(tam).catch(() => undefined); throw e; }
  return { foto: { id, ad: yeni.ad, boyut: yeni.boyut }, fotoSayisi: mevcut.length + 1 };
}

/** Yönetici önizlemesi için fotoğraf (base64). Sakin portalı bu fonksiyonu çağırmaz. */
export async function ihlalFotoOku(ihlalId: string, fotoId: string): Promise<{ ad: string; mime: string; base64: string }> {
  const siteId = await aktifSiteId();
  const x = await ihlalGetir(siteId, ihlalId);
  const f = (JSON.parse(x.fotolar) as { id: string; yol: string; ad: string }[]).find((y) => y.id === fotoId);
  if (!f) throw new FinansHatasi("Fotoğraf bulunamadı.");
  const tam = path.resolve(planKoku(), f.yol);
  if (!tam.startsWith(path.resolve(fotoDizini(), siteId) + path.sep)) throw new FinansHatasi("Fotoğraf yolu geçersiz.");
  const b = await readFile(tam).catch(() => { throw new FinansHatasi("Fotoğraf dosyası bulunamadı."); });
  return { ad: f.ad, mime: tam.endsWith(".png") ? "image/png" : "image/jpeg", base64: b.toString("base64") };
}

// ---------------------------------------------------------------- belge verisi
async function belgeVerisi(siteId: string, x: Awaited<ReturnType<typeof ihlalGetir>>, ek: { ceza?: CezaSatiri | null; yoneticiAdi?: string; tarih?: string } = {}): Promise<IhlalBelgeVeri> {
  const site = await db.site.findUniqueOrThrow({ where: { id: siteId }, select: { ad: true } });
  const kodlar = await daireKodlari(siteId);
  const uyarilar = x.adimlar.filter((a) => a.tur === "UYARI");
  const ihtar = x.adimlar.filter((a) => a.tur === "IHTAR").at(-1);
  const c = ek.ceza ?? null;
  return {
    tarih: ek.tarih ?? bugun(), siteAdi: site.ad, daireKodu: kodlar.get(x.daireId) ?? "?", ihlalTarihi: iso(x.tarih), ihlalYeri: x.yer, ihlalAciklamasi: x.aciklama,
    tutanakNo: x.tutanakNo ?? "________", ihlalTuruAdi: IHLAL_TUR_AD[x.tur], yoneticiAdi: ek.yoneticiAdi,
    uyariTarihi: uyarilar.length ? iso(uyarilar[uyarilar.length - 1]!.tarih) : undefined, sureGun: ihtar?.sureGun ?? undefined,
    fotoSayisi: (JSON.parse(x.fotolar) as unknown[]).length, tanikSayisi: (JSON.parse(x.taniklar) as unknown[]).length, gorevli: x.tutanakTutan ?? undefined,
    ...(c ? { dayanakTuru: c.dayanakTuru as DayanakTuru, ypMadde: c.ypMadde, kararTarihi: iso(c.kararTarihi), kararNo: c.kararNo ?? undefined, tutarKurus: c.tutarKurus, itirazGun: c.itirazGun } : {}),
  };
}

function bilgiGirdisi(siteAdi: string, x: { tarih: Date; yer: string; aciklama: string }, g: { dayanakTuru: DayanakTuru; ypMadde?: string | null; kararTarihi: string; tutarKurus: number }): BilgiMetniGirdi {
  return { siteAdi, dayanakTuru: g.dayanakTuru, ypMadde: g.ypMadde, kararTarihi: g.kararTarihi, ihlalTarihi: iso(x.tarih), ihlalYeri: x.yer, ihlalAciklamasi: x.aciklama, tutarKurus: g.tutarKurus };
}

// ---------------------------------------------------------------- uyarı / ihtar
async function adimYaz(tip: "UYARI" | "IHTAR", ihlalId: string, g: { sureGun?: number; yontem?: string; tarih?: string }) {
  const siteId = await aktifSiteId();
  await modulAcik(siteId);
  const tarih = g.tarih ?? bugun();
  if (!gecerliTarih(tarih)) throw new FinansHatasi("Tarih geçerli olmalı (YYYY-AA-GG).");
  if (tip === "IHTAR" && g.sureGun !== undefined && (!Number.isInteger(g.sureGun) || g.sureGun < 1 || g.sureGun > 90)) throw new FinansHatasi("İhtar süresi 1-90 gün arasında tam sayı olmalı.");
  const kullanici = await kim();
  return db.$transaction(async (tx) => {
    const x = await ihlalGetir(siteId, ihlalId, tx);
    if (x.durum !== "ACIK") throw new FinansHatasi("İhlal kaydı açık değil; uyarı/ihtar verilemez.");
    if (!x.tutanakNo) throw new FinansHatasi("Önce tutanak numarası verin (uyarı/ihtar yazısı tutanağa atıf yapar).");
    const sureGun = tip === "IHTAR" ? g.sureGun ?? 15 : null;
    const veri = await belgeVerisi(siteId, x, { tarih });
    const metin = hataCevir(() => (tip === "UYARI" ? uyariYazisi(veri) : ihtarYazisi({ ...veri, sureGun: sureGun ?? 15 })));
    const a = await tx.ihlalAdimi.create({
      data: { siteId, ihlalId: x.id, tur: tip, tarih: gun(tarih), sureGun, yontem: tip === "IHTAR" ? g.yontem?.trim() || null : null, metin, metinHash: sha(metin), olusturan: kullanici },
    });
    await iz(tx, siteId, "IhlalAdimi", a.id, "OLUSTUR", tip === "UYARI" ? "Yazılı uyarı verildi (tutarsız)" : "İhtar verildi", undefined, { ihlalId: x.id, tur: tip, tarih, sureGun, yontem: a.yontem, hash: a.metinHash });
    return { adimId: a.id, metin, belge: belgeBilgisi(tip === "UYARI" ? "UYARI" : "IHTAR", x.id) };
  }, yeniTx);
}
export const uyariVer = (ihlalId: string, g: { tarih?: string } = {}) => adimYaz("UYARI", ihlalId, g);
export const ihtarVer = (ihlalId: string, g: { sureGun?: number; yontem?: string; tarih?: string } = {}) => adimYaz("IHTAR", ihlalId, g);

// ---------------------------------------------------------------- ceza kes (tahakkuk yazar)
export async function cezaKes(g0: CezaKesGirdisi): Promise<CezaKesSonuc> {
  // Dayanak YOK ve karar tarihi boşsa ceza kesim tarihi (bugün) kullanılır.
  const g: CezaKesGirdisi = g0.dayanakTuru === "YOK" && !String(g0.kararTarihi ?? "").trim() ? { ...g0, kararTarihi: bugun() } : g0;
  const siteId = await aktifSiteId();
  const ayar = await modulAcik(siteId);
  if (!(DAYANAK_TURLERI as readonly string[]).includes(g.dayanakTuru)) throw new FinansHatasi(`Geçersiz dayanak türü: ${g.dayanakTuru}.`);
  const dayanak = g.dayanakTuru as DayanakTuru;
  if (!gecerliTarih(g.kararTarihi)) throw new FinansHatasi("Karar tarihi geçerli olmalı (YYYY-AA-GG).");
  const bg = bugun();
  if (g.kararTarihi > bg) throw new FinansHatasi("Karar tarihi gelecekte olamaz.");
  if (g.vade !== undefined && !gecerliTarih(g.vade)) throw new FinansHatasi("Vade geçerli bir tarih olmalı.");
  const kullanici = await kim();

  return db.$transaction(async (tx) => {
    const x = await ihlalGetir(siteId, g.ihlalId, tx);
    if (x.durum !== "ACIK") throw new FinansHatasi("İhlal kaydı açık değil (kapanmış/iptal); ceza kesilemez.");
    const uyariSayisi = x.adimlar.filter((a) => a.tur === "UYARI").length;
    const kontrol = cezaKarariKontrol({
      tutarKurus: g.tutarKurus, dayanakTuru: dayanak, ypMadde: g.ypMadde, tutanakNo: x.tutanakNo, aktifCezaVar: x.cezalar.some((c) => c.durum !== "IPTAL"),
      uyariSayisi, uyariAtlaGerekce: g.uyariAtlaGerekce, planTutarKurus: g.planTutarKurus, ayar: { uyariZorunlu: ayar.uyariZorunlu, cezaUstSinirKurus: ayar.cezaUstSinirKurus },
    });
    if (kontrol.hatalar.length) throw new FinansHatasi(kontrol.hatalar.join(" "));

    const cariler = await tx.cariHesap.findMany({ where: { siteId, daireId: x.daireId, aktif: true, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } } });
    const malik = cariler.find((c) => c.tur === "UYE_MALIK");
    const kiraci = cariler.find((c) => c.tur === "UYE_KIRACI" && !c.kapanis);
    const m = hataCevir(() => muhatapSec({ muhatap: g.muhatap, malikCariVar: !!malik, kiraciCariVar: !!kiraci }));
    const cari = m.muhatap === "KIRACI" ? kiraci! : malik!;

    const site = await tx.site.findUniqueOrThrow({ where: { id: siteId }, select: { ad: true } });
    const bilgi = hataCevir(() => bilgiMetni(bilgiGirdisi(site.ad, x, { dayanakTuru: dayanak, ypMadde: g.ypMadde, kararTarihi: g.kararTarihi, tutarKurus: g.tutarKurus }), { yazdirma: true }));
    const itirazSon = hataCevir(() => cezaItirazSonTarihi(bg, ayar.itirazGun));
    const vade = g.vade ?? itirazSon;

    let kalem = await tx.kalem.findUnique({ where: { siteId_kod: { siteId, kod: "CEZAI_SART" } } });
    if (!kalem) kalem = await tx.kalem.create({ data: { siteId, kod: "CEZAI_SART", ad: CEZAI_SART_AD } });
    const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = await kilitGetir(tx, siteId);

    const ceza = await tx.cezaKarari.create({
      data: {
        siteId, ihlalId: x.id, daireId: x.daireId, dayanakTuru: dayanak, ypMadde: dayanak === "YP_MADDESI" ? String(g.ypMadde).trim() : null, kararTarihi: gun(g.kararTarihi),
        kararNo: g.kararNo?.trim() || null, tutarKurus: g.tutarKurus, muhatap: m.muhatap, cariId: cari.id, gerekce: g.gerekce?.trim() || null, bilgiMetni: bilgi,
        uyariAtlandi: kontrol.uyariAtlandi, bildirimTarihi: gun(bg), itirazGun: ayar.itirazGun, itirazSonTarih: gun(itirazSon), olusturan: kullanici,
      },
    });
    const aciklama = `Kural ihlali bedeli (${x.tutanakNo})`;
    const t = await tx.tahakkuk.create({
      data: { siteId, daireId: x.daireId, kalemId: kalem.id, donem: g.kararTarihi.slice(0, 7), tutarKurus: g.tutarKurus, vade: gun(vade), cariId: cari.id, aciklama },
    });
    const fis = borclandirmaFisi({ siteId, tarih: g.kararTarihi, kalem: "CEZAI_SART", aciklama, kaynakTur: "CezaKarari", kaynakId: ceza.id, paylar: [{ cariId: cari.id, tutarKurus: g.tutarKurus }] });
    const yazilan = await fisYaz(tx, siteId, fis, kilit);
    await tx.tahakkuk.update({ where: { id: t.id }, data: { fisId: yazilan.id } });
    await tx.cezaKarari.update({ where: { id: ceza.id }, data: { tahakkukId: t.id, fisId: yazilan.id } });

    const veri = await belgeVerisi(siteId, x, { ceza: ceza, tarih: bg });
    const bildirim = hataCevir(() => cezaBildirimi(veri));
    await tx.ihlalAdimi.create({
      data: { siteId, ihlalId: x.id, cezaId: ceza.id, tur: "CEZA", tarih: gun(bg), gerekce: g.uyariAtlaGerekce?.trim() || g.gerekce?.trim() || null, atlama: kontrol.uyariAtlandi, metin: bildirim, metinHash: sha(bildirim), olusturan: kullanici },
    });
    if (x.kapanis) {
      await tx.ihlalKaydi.update({ where: { id: x.id }, data: { kapanis: null } }); // T-05: iptal sonrası yeniden karar
      await iz(tx, siteId, "IhlalKaydi", x.id, "DUZELT", "Ceza kararıyla ihlal yeniden açıldı (kapanış kaldırıldı)", { kapanis: iso(x.kapanis) }, { kapanis: null });
    }
    await iz(tx, siteId, "CezaKarari", ceza.id, "OLUSTUR", "Ceza kararı verildi ve tahakkuk işlendi", undefined, {
      ihlalId: x.id, tutarKurus: g.tutarKurus, dayanak, ypMadde: g.ypMadde ?? null, muhatap: m.muhatap, tahakkukId: t.id, fisNo: yazilan.no, tutanakNo: x.tutanakNo, bildirimAlicilari: m.bildirimAlicilari,
    });
    await iz(tx, siteId, "Tahakkuk", t.id, "OLUSTUR", "Cezai şart tahakkuku", undefined, { kalem: "CEZAI_SART", tutarKurus: g.tutarKurus, vade, cezaId: ceza.id });
    if (kontrol.uyariAtlandi) {
      await iz(tx, siteId, "IhlalKaydi", x.id, "UYARI_ATLA", `Uyarı adımı atlandı: ${g.uyariAtlaGerekce!.trim()}`, { uyariSayisi }, { cezaId: ceza.id });
    }
    const ek = await defterEsitle(tx, siteId, [x.daireId], bg, ceza.id, ayarSatiri, kilit, "CezaKarari");
    return {
      cezaId: ceza.id, tahakkukId: t.id, fisNo: yazilan.no, bilgiMetni: bilgi, kisaEtiket: kisaEtiket(dayanak), itirazSonTarih: itirazSon, uyariAtlandi: kontrol.uyariAtlandi,
      bildirimMetni: bildirim, bildirimAlicilari: m.bildirimAlicilari, ekFisSayisi: ek,
    };
  }, yeniTx);
}

// ---------------------------------------------------------------- itiraz
async function itirazYaz(siteId: string, cezaId: string, g: { gerekce: string; kaynak: "SAKIN" | "YONETICI"; sureAsimiKabul?: boolean; daireId?: string }) {
  const gerekce = metinGerekli(g.gerekce, "İtiraz gerekçesi", 3);
  const bg = bugun();
  const kullanici = g.kaynak === "SAKIN" ? "sakin" : await kim();
  return db.$transaction(async (tx) => {
    const c = await tx.cezaKarari.findFirst({ where: { id: String(cezaId ?? ""), siteId, ...(g.daireId ? { daireId: g.daireId } : {}) } });
    if (!c) throw new FinansHatasi("Ceza kaydı bulunamadı.");
    if (c.durum === "ITIRAZLI") throw new FinansHatasi("Bu karar için zaten açık bir itiraz var.");
    if (c.durum !== "AKTIF") throw new FinansHatasi(c.durum === "IPTAL" ? "İptal edilmiş karara itiraz kaydedilemez." : "Kesinleşmiş karara itiraz kaydedilemez; yargı yolu için avukata danışın.");
    const sureIcinde = cezaItirazSuredeMi(iso(c.bildirimTarihi), bg, c.itirazGun);
    if (!sureIcinde && !(g.kaynak === "YONETICI" && g.sureAsimiKabul)) {
      throw new FinansHatasi(`İtiraz süresi doldu (son gün ${iso(c.itirazSonTarih)}).${g.kaynak === "YONETICI" ? " Yönetici olarak süre aşımını bilinçli kabul edecekseniz onaylayın." : " Yargı yolu açıktır; ayrıntı için yönetime ya da avukatınıza danışın."}`);
    }
    const a = await tx.ihlalAdimi.create({ data: { siteId, ihlalId: c.ihlalId, cezaId: c.id, tur: "ITIRAZ", tarih: gun(bg), sonuc: g.kaynak, gerekce, olusturan: kullanici } });
    await tx.cezaKarari.update({ where: { id: c.id }, data: { durum: "ITIRAZLI" } });
    await iz(tx, siteId, "CezaKarari", c.id, "DUZELT", `İtiraz kaydedildi (${g.kaynak === "SAKIN" ? "sakin portalı" : "yönetici adına"})`, { durum: "AKTIF" }, { durum: "ITIRAZLI", adimId: a.id, sureAsimi: !sureIcinde });
    return { adimId: a.id, cezaId: c.id, sureAsimi: !sureIcinde };
  }, yeniTx);
}
/** Yönetici adına itiraz kaydı (sakin yazılı/sözlü itiraz etti). Süre aşımı yalnız sureAsimiKabul=true ile. */
export async function itirazKaydet(cezaId: string, g: { gerekce: string; sureAsimiKabul?: boolean }) {
  const siteId = await aktifSiteId();
  await modulAcik(siteId);
  return itirazYaz(siteId, cezaId, { gerekce: g.gerekce, kaynak: "YONETICI", sureAsimiKabul: g.sureAsimiKabul });
}
/** Sakin portalı itirazı: yalnız KENDİ dairesinin kararı, yalnız süre içinde (çağıran sakinSarmala ile daire erişimini doğrular). */
export async function sakinItirazYaz(daireKod: string, cezaId: string, gerekce: string) {
  const siteId = await aktifSiteId();
  const d = await daireCozSakin(siteId, daireKod);
  return itirazYaz(siteId, cezaId, { gerekce, kaynak: "SAKIN", daireId: d.id });
}

// ---------------------------------------------------------------- sonuçlandır (kesinleşti / iptal = ters kayıt)
export interface SonucGirdisi { sonuc: "KESINLESTI" | "IPTAL"; gerekce: string }
export interface SonucSonuc { cezaId: string; durum: "KESINLESTI" | "IPTAL"; tersFisNo: number | null; cevapMetni: string | null; ekFisSayisi: number }

export async function cezaSonuclandir(cezaId: string, g: SonucGirdisi): Promise<SonucSonuc> {
  const r = await sonuclandirYaz(cezaId, g);
  // İtiraz cevabı (kabul/ret) yalnız itiraz varsa; metin kayıttan üretilir (yazmaz).
  const cevap = r.itirazVar
    ? (await ihlalBelgeMetni(r.ihlalId, g.sonuc === "IPTAL" ? "ITIRAZ_KABUL" : "ITIRAZ_RET", { cezaId: r.cezaId, gerekce: g.gerekce.trim() })).metin
    : null;
  return { cezaId: r.cezaId, durum: r.durum, tersFisNo: r.tersFisNo, cevapMetni: cevap, ekFisSayisi: r.ekFisSayisi };
}

async function sonuclandirYaz(cezaId: string, g: SonucGirdisi) {
  const siteId = await aktifSiteId();
  await modulAcik(siteId);
  if (g.sonuc !== "KESINLESTI" && g.sonuc !== "IPTAL") throw new FinansHatasi("Sonuç KESINLESTI veya IPTAL olmalı.");
  const gerekce = metinGerekli(g.gerekce, g.sonuc === "IPTAL" ? "İptal gerekçesi" : "Gerekçe", 3);
  const bg = bugun();
  const kullanici = await kim();
  return db.$transaction(async (tx) => {
    const c = await tx.cezaKarari.findFirst({ where: { id: String(cezaId ?? ""), siteId } });
    if (!c) throw new FinansHatasi("Ceza kaydı bulunamadı.");
    if (c.durum === "IPTAL") throw new FinansHatasi("Bu karar zaten iptal edilmiş.");
    const x = await ihlalGetir(siteId, c.ihlalId, tx);
    const itirazVar = c.durum === "ITIRAZLI";

    if (g.sonuc === "KESINLESTI") {
      if (c.durum === "KESINLESTI") throw new FinansHatasi("Bu karar zaten kesinleşmiş.");
      const h = kesinlesmeHatasi({ bildirimTarihi: iso(c.bildirimTarihi), bugun: bg, itirazGun: c.itirazGun, itirazVar, sonucGerekce: gerekce });
      if (h) throw new FinansHatasi(h);
      await tx.cezaKarari.update({ where: { id: c.id }, data: { durum: "KESINLESTI", kapanis: gun(bg) } });
      await tx.ihlalKaydi.update({ where: { id: x.id }, data: { durum: "KAPANDI", kapanis: gun(bg) } });
      await iz(tx, siteId, "IhlalKaydi", x.id, "DUZELT", "Ceza kesinleşti; ihlal kapandı", { durum: x.durum }, { durum: "KAPANDI", kapanis: bg });
      await tx.ihlalAdimi.create({ data: { siteId, ihlalId: x.id, cezaId: c.id, tur: "SONUC", tarih: gun(bg), sonuc: "KESINLESTI", gerekce, olusturan: kullanici } });
      await iz(tx, siteId, "CezaKarari", c.id, "DUZELT", itirazVar ? "İtiraz reddedildi; karar kesinleşti" : "İtiraz süresi doldu; karar kesinleşti", { durum: c.durum }, { durum: "KESINLESTI", gerekce });
      // ONAY-63: kesinleşen ceza artık otomatik mahsuba girer; avans varsa düşer (DB mahsup + defter 340/120).
      const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
      const kilit = await kilitGetir(tx, siteId);
      await mahsupYenile(tx, siteId, [c.daireId], ayarSatiri);
      const ek = await defterEsitle(tx, siteId, [c.daireId], bg, c.id, ayarSatiri, kilit, "CezaKarari");
      return { cezaId: c.id, ihlalId: x.id, itirazVar, durum: "KESINLESTI" as const, tersFisNo: null, ekFisSayisi: ek };
    }

    // IPTAL = ters kayıt
    if (!c.tahakkukId || !c.fisId) throw new FinansHatasi("Cezanın tahakkuk/fiş bağı eksik; iptal edilemedi.");
    const mahsuplu = await tx.mahsup.count({ where: { siteId, durum: "AKTIF", tahakkukId: c.tahakkukId } });
    if (mahsuplu) throw new FinansHatasi("Bu cezaya ödeme mahsup edilmiş; iptal edilemez. Önce ilgili tahsilatı düzeltin (iptal/ters kayıt), sonra tekrar deneyin.");
    const fisRow = await tx.yevmiyeFis.findFirst({ where: { id: c.fisId, siteId }, include: { satirlar: true } });
    if (!fisRow) throw new FinansHatasi("Ceza fişi bulunamadı.");
    if (fisRow.durum !== "AKTIF") throw new FinansHatasi(`Ceza fişi zaten ters edilmiş (durum: ${fisRow.durum}).`);
    const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const kilit = await kilitGetir(tx, siteId);
    let ters;
    try { ters = tersFis(fisDonustur(fisRow), `Ceza iptali: ${gerekce}`, bg, { kilitTarihi: kilit }).ters; }
    catch (e) { throw new FinansHatasi((e as Error).message); }
    ters.kaynakTur = "CezaKarari"; ters.kaynakId = c.id; ters.siteId = siteId;
    const yazilan = await fisYaz(tx, siteId, ters, kilit);
    await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
    await tx.tahakkuk.update({ where: { id: c.tahakkukId }, data: { durum: "IPTAL" } });
    await tx.cezaKarari.update({ where: { id: c.id }, data: { durum: "IPTAL", tersFisId: yazilan.id, kapanis: gun(bg) } });
    await tx.ihlalKaydi.update({ where: { id: x.id }, data: { kapanis: gun(bg) } }); // ihlal açık kalır: yeniden karar mümkün (R-03)
    await iz(tx, siteId, "IhlalKaydi", x.id, "DUZELT", "Ceza iptal edildi; ihlal açık kalır (kapanış tarihi işlendi)", { kapanis: null }, { kapanis: bg });
    await tx.ihlalAdimi.create({ data: { siteId, ihlalId: x.id, cezaId: c.id, tur: "SONUC", tarih: gun(bg), sonuc: "IPTAL", gerekce, olusturan: kullanici } });
    await iz(tx, siteId, "Tahakkuk", c.tahakkukId, "IPTAL", "Ceza iptali (ters kayıt)", { durum: "AKTIF", tutarKurus: c.tutarKurus }, { durum: "IPTAL", tersFisNo: yazilan.no }, );
    await iz(tx, siteId, "CezaKarari", c.id, "IPTAL", gerekce, { durum: c.durum }, { durum: "IPTAL", tersFisNo: yazilan.no });
    const ek = await defterEsitle(tx, siteId, [x.daireId], bg, c.id, ayarSatiri, kilit, "CezaKarari");
    return { cezaId: c.id, ihlalId: x.id, itirazVar, durum: "IPTAL" as const, tersFisNo: yazilan.no, ekFisSayisi: ek };
  }, yeniTx);
}
/** Ceza kaydı yokken ihlal kaydını geçersiz kılar (silme yok). Aktif ceza varsa önce cezayı iptal edin. */
export async function ihlalIptalEt(ihlalId: string, gerekce: string): Promise<{ ihlalId: string }> {
  const siteId = await aktifSiteId();
  await modulAcik(siteId);
  const gk = metinGerekli(gerekce, "İptal gerekçesi", 3);
  const kullanici = await kim();
  return db.$transaction(async (tx) => {
    const x = await ihlalGetir(siteId, ihlalId, tx);
    if (x.durum === "IPTAL") throw new FinansHatasi("İhlal kaydı zaten iptal edilmiş.");
    if (x.cezalar.some((c) => c.durum !== "IPTAL")) throw new FinansHatasi("Geçerli bir ceza var; önce cezayı iptal edin.");
    await tx.ihlalKaydi.update({ where: { id: x.id }, data: { durum: "IPTAL", kapanis: gun(bugun()) } });
    await tx.ihlalAdimi.create({ data: { siteId, ihlalId: x.id, tur: "SONUC", tarih: gun(bugun()), sonuc: "IHLAL_IPTAL", gerekce: gk, olusturan: kullanici } });
    await iz(tx, siteId, "IhlalKaydi", x.id, "IPTAL", gk, { durum: x.durum }, { durum: "IPTAL" });
    return { ihlalId: x.id };
  }, yeniTx);
}

// ---------------------------------------------------------------- hukuk dosyasına aktar
/** Yalnız KESINLESTI ve açık itiraz yok (R-11). Ayrı konu="CEZA" HukukDosyasi'nı ICRA_HAZIRLIK aşamasında taslak açar (aidat hukuk akışını etkilemez); takip başlatmaz, avukat yürütür. */
export async function hukukaAktar(cezaId: string, g: { not?: string; avukatAd?: string } = {}): Promise<{ dosyaId: string }> {
  const siteId = await aktifSiteId();
  await modulAcik(siteId);
  const bg = bugun();
  const kullanici = await kim();
  const kodlar = await daireKodlari(siteId);
  return db.$transaction(async (tx) => {
    const c = await tx.cezaKarari.findFirst({ where: { id: String(cezaId ?? ""), siteId }, include: { ihlal: true } });
    if (!c) throw new FinansHatasi("Ceza kaydı bulunamadı.");
    const h = aktarimHatasi(c.durum);
    if (h) throw new FinansHatasi(h);
    const acik = await tx.hukukDosyasi.findFirst({ where: { siteId, daireId: c.daireId, konu: "CEZA", durum: "AKTIF", tur: { not: "KAPANDI" } } });
    if (acik) throw new FinansHatasi(`Bu bölümde açık ceza hukuk dosyası var (${acik.tur}); önce onu kapatın ya da avukata iletin.`);
    const kod = kodlar.get(c.daireId) ?? "?";
    const cari = c.cariId ? await tx.cariHesap.findFirst({ where: { id: c.cariId, siteId } }) : null;
    const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
    // borcAnlik: hukuk ekranlarının beklediği biçim; tek kalem CEZAI_SART, tazminat 0 (açılış anı; değişmez).
    const borcAnlik = {
      hesapTarihi: bg, daireKod: kod,
      ayar: { gecikmeYontemi: ayarSatiri.gecikmeYontemi, gecikmeOraniAylik: ayarSatiri.gecikmeOraniAylik, gecikmeBolen: ayarSatiri.gecikmeBolen, mahsupSirasi: ayarSatiri.mahsupSirasi, tazminatSirasi: ayarSatiri.tazminatSirasi },
      kalemler: [{ borcId: c.tahakkukId ?? c.id, donem: iso(c.kararTarihi).slice(0, 7), kalem: "CEZAI_SART", kalemAd: CEZAI_SART_AD, vade: iso(c.itirazSonTarih), tutarKurus: c.tutarKurus, odenenKurus: 0, kalanAnaparaKurus: c.tutarKurus, tazminatKurus: 0, toplamKurus: c.tutarKurus, gecikmeGun: 0 }],
      kalemOzeti: { CEZAI_SART: { anaparaKurus: c.tutarKurus, tazminatKurus: 0, toplamKurus: c.tutarKurus } },
      toplamTutarKurus: c.tutarKurus, toplamOdenenKurus: 0, toplamAnaparaKurus: c.tutarKurus, toplamTazminatKurus: 0, genelToplamKurus: c.tutarKurus,
      kaynak: "KURAL_IHLALI", cezaId: c.id, ihlalId: c.ihlalId, tutanakNo: c.ihlal.tutanakNo, dayanakTuru: c.dayanakTuru,
    };
    const not = `KURAL İHLALİ / CEZAİ ŞART DOSYASI (${c.ihlal.tutanakNo}). Bu bir taslaktır; ihlal bedeli için takip önerilmez, avukat değerlendirir.${g.not ? " " + g.not.trim() : ""}`;
    const d = await tx.hukukDosyasi.create({
      data: { siteId, daireId: c.daireId, cariId: cari?.id ?? null, konu: "CEZA", tur: "ICRA_HAZIRLIK", acilis: gun(bg), borcAnlik: JSON.stringify(borcAnlik), avukatAd: g.avukatAd?.trim() || null, not },
    });
    await iz(tx, siteId, "HukukDosyasi", d.id, "OLUSTUR", "Kural ihlali cezası hukuk dosyasına aktarıldı (taslak)", undefined, { cezaId: c.id, ihlalId: c.ihlalId, tutarKurus: c.tutarKurus, tur: "ICRA_HAZIRLIK", aktaran: kullanici });
    return { dosyaId: d.id };
  }, yeniTx);
}

// ---------------------------------------------------------------- belgeler (TASLAK)
function belgeBilgisi(tur: BelgeTuru, ihlalId: string, ek: Record<string, string> = {}): IhlalBelgesi {
  const q = new URLSearchParams({ ihlal: ihlalId, tur, ...ek });
  return { tur, metin: "", baslik: BELGE_BASLIK[tur], dosyaAd: `ihlal-${tur.toLowerCase().replace(/_/g, "-")}-${bugun()}.docx`, indirUrl: `/api/ihlal/belge?${q}` };
}
const BELGE_BASLIK: Record<BelgeTuru, string> = {
  UYARI: "Yazılı uyarı (tutarsız)", IHTAR: "İhtar", CEZA_BILDIRIMI: "Kural ihlali ve cezai şart bildirimi", ITIRAZ_KABUL: "İtiraz cevabı (kabul)",
  ITIRAZ_RET: "İtiraz cevabı (ret)", TUTANAK: "İhlal tutanağı", BASVURU: "Belediye / kolluk başvuru taslağı",
};

export interface BelgeSecenek { cezaId?: string; kurum?: string; gerekce?: string }
/** Belge metnini üretir (veritabanına yazmaz). Ad-soyad içermez; yönetici adı yalnız oturumdaki kullanıcı adıdır (belge çıktısında). */
export async function ihlalBelgeMetni(ihlalId: string, tur: BelgeTuru, s: BelgeSecenek = {}): Promise<IhlalBelgesi> {
  if (!BELGE_TURLERI.includes(tur)) throw new FinansHatasi("Geçersiz belge türü.");
  const siteId = await aktifSiteId();
  const x = await ihlalGetir(siteId, ihlalId);
  const ceza = s.cezaId ? x.cezalar.find((c) => c.id === s.cezaId) : guncelCeza(x.cezalar);
  if (["CEZA_BILDIRIMI", "ITIRAZ_KABUL", "ITIRAZ_RET"].includes(tur) && !ceza) throw new FinansHatasi("Bu belge için ceza kararı gerekli.");
  const yonetici = (await denetimKullanicisi())?.ad;
  const v = await belgeVerisi(siteId, x, { ceza, yoneticiAdi: yonetici });
  const metin = hataCevir(() => {
    switch (tur) {
      case "UYARI": return uyariYazisi(v);
      case "IHTAR": return ihtarYazisi(v);
      case "CEZA_BILDIRIMI": return cezaBildirimi(v);
      case "ITIRAZ_KABUL": return itirazCevabi(v, { sonuc: "KABUL", gerekce: s.gerekce ?? "" });
      case "ITIRAZ_RET": return itirazCevabi(v, { sonuc: "RET", gerekce: s.gerekce ?? "" });
      case "TUTANAK": return tutanakBelgesi(v);
      case "BASVURU": return basvuruTaslagi(v, s.kurum ?? "");
    }
  });
  const b = belgeBilgisi(tur, x.id, { ...(s.cezaId ? { ceza: s.cezaId } : {}), ...(s.kurum ? { kurum: s.kurum } : {}), ...(s.gerekce ? { gerekce: s.gerekce } : {}) });
  return { ...b, metin };
}
export async function ihlalBelgeDocx(ihlalId: string, tur: BelgeTuru, s: BelgeSecenek = {}): Promise<{ buffer: Buffer; dosyaAd: string }> {
  const b = await ihlalBelgeMetni(ihlalId, tur, s);
  return { buffer: await metindenDocx([b.metin], b.baslik), dosyaAd: b.dosyaAd };
}

// ---------------------------------------------------------------- sakin portalı görünümü (KVKK: yalnız kendi bölümü; foto/tanık YOK)
export interface SakinCezaSatiri {
  cezaId: string; ihlalTuru: string; ihlalTarihi: string; yer: string; tutarKurus: number; durum: "AKTIF" | "ITIRAZLI" | "KESINLESTI" | "IPTAL";
  dayanakTuru: DayanakTuru; kisaEtiket: string; bilgiMetni: string; kararTarihi: string; tutanakOzeti: string;
  itiraz: { dugmeGorunur: boolean; acik: boolean; sonTarih: string; kalanGun: number; neden: string | null };
}
export async function sakinIhlalGorunumu(daireKod: string): Promise<{ cezalar: SakinCezaSatiri[] }> {
  const siteId = await aktifSiteId();
  const d = await daireCozSakin(siteId, daireKod);
  const bg = bugun();
  const l = await db.cezaKarari.findMany({ where: { siteId, daireId: d.id }, include: { ihlal: true }, orderBy: { olusturma: "desc" } });
  return {
    cezalar: l.map((c) => {
      const sonTarih = iso(c.itirazSonTarih);
      const surede = cezaItirazSuredeMi(iso(c.bildirimTarihi), bg, c.itirazGun);
      const neden = c.durum === "AKTIF" ? (surede ? null : "İtiraz süresi doldu") : c.durum === "ITIRAZLI" ? "İtirazınız incelemede" : c.durum === "KESINLESTI" ? "Karar kesinleşti" : "Karar iptal edildi";
      return {
        cezaId: c.id, ihlalTuru: IHLAL_TUR_AD[c.ihlal.tur], ihlalTarihi: iso(c.ihlal.tarih), yer: c.ihlal.yer, tutarKurus: c.tutarKurus, durum: c.durum,
        dayanakTuru: c.dayanakTuru as DayanakTuru, kisaEtiket: kisaEtiket(c.dayanakTuru as DayanakTuru), bilgiMetni: c.bilgiMetni, kararTarihi: iso(c.kararTarihi),
        tutanakOzeti: `Tutanak ${c.ihlal.tutanakNo ?? "-"} — ${IHLAL_TUR_AD[c.ihlal.tur]} — ${iso(c.ihlal.tarih)} — ${c.ihlal.yer}`,
        itiraz: { dugmeGorunur: c.durum === "AKTIF" && surede, acik: c.durum === "ITIRAZLI", sonTarih, kalanGun: cezaItirazKalanGun(iso(c.bildirimTarihi), bg, c.itirazGun), neden },
      };
    }),
  };
}

export { VARSAYILAN_ITIRAZ_GUN };
