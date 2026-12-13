// KY-B: Düzeltme talebi servisi (spec docs/spec/kullanici-yetki.md §4). Yetki kontrolü ACTION katmanında (duzeltme-actions.ts); burada iş kuralı.
// Para kayıtlarında silme/üzerine yazma YOK: onay = tek transaction'da ters fiş + yeni fiş (kayıt IPTAL damgalı kalır, yeni satır duzeltilenId ile bağlanır).
// Kurallar: genel kurulda onaylı yıl -> talep edilemez; kilitli ama onaysız dönem -> ters + yeni fiş AÇIK DÖNEMİN İLK GÜNÜNE (kilit tarihi) yazılır,
// kilitli dönem rakamları değişmez; kayıt talepten sonra değiştiyse onay engellenir; aynı kayıt için tek BEKLIYOR talep.
import type { DuzeltmeTalebi } from "@prisma/client";
import { daireKodu as kodUret } from "@/lib/daire-kod";
import { MuhasebeHatasi, borclandirmaFisi, tersFis, type Fis } from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { aktifBaglam, telefonNormallestir } from "@/lib/oturum";
import { defterEsitle } from "./borclandirma";
import { fisDonustur } from "./cari";
import { BUGUN, siteGetir } from "./daireler";
import { FinansHatasi, INT32_MAX, fisYaz, gecerliTarih, gun, iso, kasaBakiye, yeniTx, type Istemci } from "./finans-ortak";
import { giderKaydetTx } from "./gider-yonetim";
import { mahsupYenile, tahsilatIptalTx, tahsilatTx, type OdemeYontemi, type OdeyenSifat } from "./tahsilat";

export const KAYIT_TURLERI = ["ODEME", "GIDER", "BORC_SATIRI", "DAIRE_KISI"] as const;
export type KayitTuru = (typeof KAYIT_TURLERI)[number];
export type DuzeltmeDurumu = "BEKLIYOR" | "ONAYLANDI" | "REDDEDILDI";
export class DuzeltmeHatasi extends Error {}

export type AlanDegeri = string | number | null;
export interface DegisiklikSatiri { alan: string; once: AlanDegeri; sonra: AlanDegeri }
export interface AlanTanimi { alan: string; etiket: string; tip: "KURUS" | "TARIH" | "METIN" | "SIFAT" | "TELEFON" | "EPOSTA"; mevcut: AlanDegeri }

const ALANLAR: Record<KayitTuru, { alan: string; etiket: string; tip: AlanTanimi["tip"] }[]> = {
  ODEME: [{ alan: "tutarKurus", etiket: "Tutar", tip: "KURUS" }, { alan: "tarih", etiket: "Tahsilat tarihi", tip: "TARIH" }, { alan: "odeyenSifat", etiket: "Ödeyen sıfatı", tip: "SIFAT" }],
  GIDER: [{ alan: "tutarKurus", etiket: "Tutar", tip: "KURUS" }, { alan: "tarih", etiket: "Belge tarihi", tip: "TARIH" }, { alan: "vade", etiket: "Vade", tip: "TARIH" }, { alan: "belgeNo", etiket: "Belge no", tip: "METIN" }],
  BORC_SATIRI: [{ alan: "tutarKurus", etiket: "Tutar", tip: "KURUS" }, { alan: "vade", etiket: "Vade", tip: "TARIH" }],
  DAIRE_KISI: [{ alan: "ad", etiket: "Ad soyad", tip: "METIN" }, { alan: "telefon", etiket: "Telefon", tip: "TELEFON" }, { alan: "eposta", etiket: "E-posta", tip: "EPOSTA" }],
};
export const KAYIT_TURU_ADI: Record<KayitTuru, string> = { ODEME: "Tahsilat", GIDER: "Gider", BORC_SATIRI: "Borç satırı", DAIRE_KISI: "Daire/kişi bilgisi" };
const SIFATLAR = ["MALIK", "KIRACI", "DIGER"];
const GEREKCE_MIN = 10;
const RED_GEREKCE_MIN = 3;

// ---------------------------------------------------------------- kayıt okuma (tür bazlı)
interface KayitBilgisi {
  tur: KayitTuru;
  id: string;
  ozet: string;
  degerler: Record<string, AlanDegeri>;
  /** Talep anındaki durum imzası: onayda değişmişse engellenir. */
  imza: string;
  /** Genel kurul onaylı yıl denetimi için kaydın ait olduğu tarihler (YYYY-AA-GG ya da YYYY-AA). */
  tarihler: string[];
  /** Kayıt düzeltmeye uygun değilse sebepler (boş = uygun). */
  engeller: string[];
  daireId?: string;
  daireKod?: string;
  kasaHesapId?: string | null;
  tedarikciCariId?: string | null;
  /** Kilit kontrolü için fiş tarihi (para kayıtları). */
  fisTarihi?: string | null;
}

const daireKodu = (d: { blok: { ad: string }; no: string }) => kodUret(d.blok.ad, d.no);
const tlYaz = (k: number) => `${(k / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL`;

async function kayitOku(c: Istemci | typeof db, siteId: string, tur: KayitTuru, id: string): Promise<KayitBilgisi> {
  const yok = () => new DuzeltmeHatasi("Kayıt bulunamadı.");
  if (tur === "ODEME") {
    const o = await c.odeme.findFirst({ where: { id, siteId }, include: { daire: { include: { blok: true } } } });
    if (!o) throw yok();
    const degerler = { tutarKurus: o.tutarKurus, tarih: iso(o.tarih), odeyenSifat: o.odeyenSifat ?? "MALIK" };
    const engeller: string[] = [];
    if (o.durum !== "AKTIF") engeller.push("Bu ödeme iptal edilmiş; düzeltme talep edilemez.");
    if (o.bankaHareketId) engeller.push("Banka hareketinden gelen tahsilat talep ile düzeltilemez; banka eşleştirme ekranından düzeltilir.");
    if (!o.fisId) engeller.push("Bu ödemenin muhasebe fişi yok.");
    if (!o.cariId || !o.kasaHesapId) engeller.push("Ödemenin cari/kasa bilgisi eksik.");
    const fis = o.fisId ? await c.yevmiyeFis.findFirst({ where: { id: o.fisId, siteId }, select: { tarih: true } }) : null;
    const dk = daireKodu(o.daire);
    return {
      tur, id, ozet: `${dk} tahsilatı ${tlYaz(o.tutarKurus)} (${degerler.tarih})`, degerler, imza: JSON.stringify({ d: o.durum, ...degerler, f: o.fisId }),
      tarihler: [degerler.tarih], engeller, daireId: o.daireId, daireKod: dk, kasaHesapId: o.kasaHesapId, fisTarihi: fis ? iso(fis.tarih) : degerler.tarih,
    };
  }
  if (tur === "GIDER") {
    const g = await c.gider.findFirst({ where: { id, siteId } });
    if (!g) throw yok();
    const degerler = { tutarKurus: g.tutarKurus, tarih: g.belgeTarihi ? iso(g.belgeTarihi) : `${g.donem}-01`, vade: g.sonOdeme ? iso(g.sonOdeme) : null, belgeNo: g.belgeNo ?? null };
    const engeller: string[] = [];
    if (g.durum !== "ONAYLI") engeller.push(`Yalnız onaylı gider düzeltilebilir (durum: ${g.durum}).`);
    if (!g.fisId || !g.tedarikciId || !g.giderGrubuId) engeller.push("Giderin muhasebe fişi/tedarikçi/grup bilgisi eksik.");
    const odemeSayisi = await c.giderOdeme.count({ where: { siteId, giderId: g.id, durum: "AKTIF" } });
    if (odemeSayisi > 0) engeller.push("Bu gidere ödeme yapılmış; önce ödeme iptal edilmeli (iptal yalnız yönetici).");
    const dagitim = (await c.giderDagitim.count({ where: { siteId, giderId: g.id } })) + (await c.tahakkuk.count({ where: { siteId, giderId: g.id } }));
    if (dagitim > 0) engeller.push("Daireye dağıtılmış fatura bu sürümde talep ile düzeltilemez (yönetici manuel).");
    const fis = g.fisId ? await c.yevmiyeFis.findFirst({ where: { id: g.fisId, siteId }, select: { tarih: true } }) : null;
    return {
      tur, id, ozet: `${g.tedarikci} gideri ${tlYaz(g.tutarKurus)} (${degerler.tarih})`, degerler, imza: JSON.stringify({ d: g.durum, ...degerler, f: g.fisId, o: odemeSayisi }),
      tarihler: [degerler.tarih], engeller, fisTarihi: fis ? iso(fis.tarih) : degerler.tarih,
    };
  }
  if (tur === "BORC_SATIRI") {
    const t = await c.tahakkuk.findFirst({ where: { id, siteId }, include: { daire: { include: { blok: true } }, kalem: true } });
    if (!t) throw yok();
    const degerler = { tutarKurus: t.tutarKurus, vade: iso(t.vade) };
    const engeller: string[] = [];
    if (t.durum !== "AKTIF") engeller.push("Bu borç satırı iptal edilmiş; düzeltme talep edilemez.");
    if (!t.fisId || !t.cariId || !t.islemId) engeller.push("Borç satırının muhasebe fişi/cari/işlem bilgisi eksik.");
    if (t.giderId) engeller.push("Gider dağıtımından doğan borç satırı bu sürümde talep ile düzeltilemez.");
    if (!["AIDAT", "YAKIT", "DEMIRBAS", "EK_BUTCE", "DIGER"].includes(t.kalem.kod)) engeller.push(`${t.kalem.kod} kalemindeki borç satırı bu sürümde talep ile düzeltilemez.`);
    const mahsup = await c.mahsup.count({ where: { siteId, tahakkukId: t.id, durum: "AKTIF" } });
    if (mahsup > 0) engeller.push("Bu borç satırına ödeme mahsup edilmiş; önce ilgili tahsilat düzeltilmeli (iptal/ters kayıt).");
    const fis = t.fisId ? await c.yevmiyeFis.findFirst({ where: { id: t.fisId, siteId }, select: { tarih: true } }) : null;
    const dk = daireKodu(t.daire);
    return {
      tur, id, ozet: `${dk} ${t.kalem.kod} ${t.donem} borcu ${tlYaz(t.tutarKurus)}`, degerler, imza: JSON.stringify({ d: t.durum, ...degerler, f: t.fisId, m: mahsup }),
      tarihler: [t.donem], engeller, daireId: t.daireId, daireKod: dk, fisTarihi: fis ? iso(fis.tarih) : null,
    };
  }
  const k = await c.kisi.findFirst({ where: { id, siteId } });
  if (!k) throw yok();
  const degerler = { ad: k.ad, telefon: k.telefon ?? null, eposta: k.eposta ?? null };
  return { tur, id, ozet: `Kişi: ${k.ad}`, degerler, imza: JSON.stringify(degerler), tarihler: [], engeller: [] };
}

// ---------------------------------------------------------------- doğrulama
function alanDogrula(tur: KayitTuru, alan: string, sonra: unknown, bugun: string): AlanDegeri {
  const tanim = ALANLAR[tur].find((a) => a.alan === alan);
  if (!tanim) throw new DuzeltmeHatasi(`“${alan}” alanı ${KAYIT_TURU_ADI[tur]} kaydında düzeltilemez.`);
  switch (tanim.tip) {
    case "KURUS":
      if (typeof sonra !== "number" || !Number.isInteger(sonra) || sonra <= 0) throw new DuzeltmeHatasi(`${tanim.etiket} kuruş cinsinden 0'dan büyük tam sayı olmalı.`);
      if (sonra > INT32_MAX) throw new DuzeltmeHatasi(`${tanim.etiket} üst sınırı aşıyor.`);
      return sonra;
    case "TARIH":
      if (!gecerliTarih(sonra)) throw new DuzeltmeHatasi(`${tanim.etiket} geçerli bir tarih olmalı (YYYY-AA-GG).`);
      if (tur === "ODEME" && sonra > bugun) throw new DuzeltmeHatasi(`İleri tarihli tahsilat girilemez (en geç ${bugun}).`);
      return sonra;
    case "SIFAT":
      if (typeof sonra !== "string" || !SIFATLAR.includes(sonra)) throw new DuzeltmeHatasi("Ödeyen sıfatı MALIK, KIRACI ya da DIGER olmalı.");
      return sonra;
    case "TELEFON": {
      if (sonra === null || sonra === "") return null;
      const n = typeof sonra === "string" ? telefonNormallestir(sonra) : null;
      if (!n) throw new DuzeltmeHatasi("Telefon geçersiz (örn. 0555 000 00 01).");
      return `${n.slice(0, 4)} ${n.slice(4, 7)} ${n.slice(7, 9)} ${n.slice(9, 11)}`;
    }
    case "EPOSTA":
      if (sonra === null || sonra === "") return null;
      if (typeof sonra !== "string" || sonra.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sonra)) throw new DuzeltmeHatasi("E-posta geçersiz.");
      return sonra.trim();
    case "METIN": {
      if (typeof sonra !== "string") throw new DuzeltmeHatasi(`${tanim.etiket} metin olmalı.`);
      const m = sonra.trim();
      if (alan === "ad" && (m.length < 2 || m.length > 100)) throw new DuzeltmeHatasi("Ad 2-100 karakter olmalı.");
      if (alan === "belgeNo" && m.length > 40) throw new DuzeltmeHatasi("Belge no en çok 40 karakter olabilir.");
      return m === "" ? null : m;
    }
  }
}

/** Genel kurulda onaylanmış yıllar: olağan toplantı YAPILDI + hesap/bilanço/ibra gündem maddesi KABUL kararı -> toplantı yılının bir öncesi (faaliyet yılı). */
export async function onayliYillar(c: Istemci | typeof db, siteId: string): Promise<number[]> {
  const kararlar = await c.karar.findMany({
    where: { siteId, sonuc: "KABUL", toplanti: { tur: "OLAGAN", durum: "YAPILDI" } },
    include: { toplanti: true, gundem: true },
  });
  const yil = new Set<number>();
  for (const k of kararlar) if (/ibra|bilan[cç]o|hesap raporu|gelir.?gider/i.test(k.gundem.baslik)) yil.add(k.toplanti.birinciTarih.getUTCFullYear() - 1);
  return [...yil].sort();
}
function yilEngeli(yillar: number[], tarihler: (string | null)[]): string | null {
  for (const t of tarihler) {
    if (!t) continue;
    const y = Number(t.slice(0, 4));
    if (yillar.includes(y)) return `${y} yılı genel kurulda onaylanmış; bu yıla ait kayıt için düzeltme talep edilemez (yönetici manuel işlem yapmalı).`;
  }
  return null;
}

const kilitGetir = async (c: Istemci | typeof db, siteId: string): Promise<string | null> => {
  const a = await c.siteAyar.findUnique({ where: { siteId }, select: { kilitTarihi: true } });
  return a?.kilitTarihi ? iso(a.kilitTarihi) : null;
};

// ---------------------------------------------------------------- aktör
async function aktor(): Promise<{ id: string; ad: string; siteId: string }> {
  const b = await aktifBaglam();
  return { id: b.oturum?.kullaniciId ?? "demo", ad: b.oturum?.ad ?? "Demo yönetici", siteId: b.siteId };
}

// ---------------------------------------------------------------- talep oluştur
export interface TalepGirdi { kayitTuru: KayitTuru; kayitId: string; degisiklik: { alan: string; sonra: unknown }[]; gerekce: string }

export async function duzeltmeAlanlari(kayitTuru: KayitTuru, kayitId: string, kisiGorur = true): Promise<{ ozet: string; alanlar: AlanTanimi[]; engeller: string[]; bekleyenTalepId: string | null }> {
  const site = await siteGetir();
  if (!KAYIT_TURLERI.includes(kayitTuru)) throw new DuzeltmeHatasi("Kayıt türü geçersiz.");
  const k = await kayitOku(db, site.id, kayitTuru, kayitId);
  const engeller = [...k.engeller];
  const y = yilEngeli(await onayliYillar(db, site.id), k.tarihler);
  if (y) engeller.push(y);
  const bekleyen = await db.duzeltmeTalebi.findFirst({ where: { siteId: site.id, kayitTuru, kayitId, durum: "BEKLIYOR" }, select: { id: true } });
  if (bekleyen) engeller.push("Bu kayıt için zaten bekleyen bir düzeltme talebi var.");
  return { ozet: kayitTuru === "DAIRE_KISI" && !kisiGorur ? "Kişi kaydı (maskeli)" : k.ozet, alanlar: ALANLAR[kayitTuru].map((a) => ({ ...a, mevcut: kayitTuru === "DAIRE_KISI" && !kisiGorur ? maskeDeger(a.alan, k.degerler[a.alan] ?? null) : k.degerler[a.alan] ?? null })), engeller, bekleyenTalepId: bekleyen?.id ?? null };
}

export async function duzeltmeTalebiOlustur(g: TalepGirdi, bugun: string = BUGUN): Promise<{ talepId: string }> {
  if (!g || !KAYIT_TURLERI.includes(g.kayitTuru)) throw new DuzeltmeHatasi("Kayıt türü geçersiz.");
  const gerekce = (g.gerekce ?? "").trim();
  if (gerekce.length < GEREKCE_MIN) throw new DuzeltmeHatasi(`Gerekçe zorunlu (en az ${GEREKCE_MIN} karakter).`);
  if (!Array.isArray(g.degisiklik) || g.degisiklik.length === 0) throw new DuzeltmeHatasi("En az bir alan değişmeli.");
  const a = await aktor();
  const siteId = a.siteId;
  return db.$transaction(async (tx) => {
    const k = await kayitOku(tx, siteId, g.kayitTuru, g.kayitId);
    if (k.engeller.length) throw new DuzeltmeHatasi(k.engeller[0]!);
    const ye = yilEngeli(await onayliYillar(tx, siteId), k.tarihler);
    if (ye) throw new DuzeltmeHatasi(ye);
    if (await tx.duzeltmeTalebi.count({ where: { siteId, kayitTuru: g.kayitTuru, kayitId: g.kayitId, durum: "BEKLIYOR" } })) throw new DuzeltmeHatasi("Bu kayıt için zaten bekleyen bir düzeltme talebi var.");
    const satirlar: DegisiklikSatiri[] = [];
    const goruldu = new Set<string>();
    for (const d of g.degisiklik) {
      if (goruldu.has(d?.alan)) throw new DuzeltmeHatasi(`“${d.alan}” alanı birden fazla verildi.`);
      goruldu.add(d?.alan);
      const sonra = alanDogrula(g.kayitTuru, d.alan, d.sonra, bugun);
      const once = k.degerler[d.alan] ?? null;
      if (sonra !== once) satirlar.push({ alan: d.alan, once, sonra }); // sunucu "önce"yi kendi okur (istemci uyduramaz)
    }
    if (satirlar.length === 0) throw new DuzeltmeHatasi("Girilen değerler mevcut kayıtla aynı; değişiklik yok.");
    if (g.kayitTuru === "DAIRE_KISI") await kisiTelefonKontrol(tx, k, satirlar);
    const ye2 = yilEngeli(await onayliYillar(tx, siteId), satirlar.filter((s) => ["tarih", "vade"].includes(s.alan)).map((s) => (typeof s.sonra === "string" ? s.sonra : null)));
    if (ye2) throw new DuzeltmeHatasi(ye2);
    const t = await tx.duzeltmeTalebi.create({
      data: { siteId, kayitTuru: g.kayitTuru, kayitId: g.kayitId, degisiklik: JSON.stringify(satirlar), gerekce, talepEden: a.id, talepEdenAd: a.ad, kayitSurum: k.imza },
    });
    await tx.denetimIzi.create({
      data: { siteId, tablo: "DuzeltmeTalebi", kayitId: t.id, islem: "OLUSTUR", kullanici: a.ad, sonraki: JSON.stringify({ kayitTuru: g.kayitTuru, kayitId: g.kayitId, degisiklik: satirlar, talepEden: a.ad }), neden: gerekce },
    });
    return { talepId: t.id };
  }, yeniTx);
}

/** Telefon değişimi Kullanici.telefon benzersizliğini bozamaz: yeni numara BAŞKA bir giriş hesabına aitse reddedilir. */
async function kisiTelefonKontrol(tx: Istemci, k: KayitBilgisi, satirlar: DegisiklikSatiri[]): Promise<void> {
  const s = satirlar.find((x) => x.alan === "telefon");
  if (!s || typeof s.sonra !== "string") return;
  const yeni = telefonNormallestir(s.sonra);
  const eski = typeof s.once === "string" ? telefonNormallestir(s.once) : null;
  if (!yeni || yeni === eski) return;
  if (await tx.kullanici.findUnique({ where: { telefon: yeni } })) throw new DuzeltmeHatasi("Bu telefon başka bir giriş hesabına ait; kişi telefonu bu numaraya düzeltilemez.");
}

// ---------------------------------------------------------------- liste / detay
export interface TalepOzet {
  id: string; kayitTuru: KayitTuru; kayitTuruAdi: string; kayitId: string; ozet: string; durum: DuzeltmeDurumu;
  degisiklik: DegisiklikSatiri[]; gerekce: string; talepEden: string; talepEdenId: string; talepTarihi: string;
  kararVeren: string | null; kararGerekcesi: string | null; kararTarihi: string | null; uygulananFisIdleri: string[];
}

function maskeDeger(alan: string, v: AlanDegeri): AlanDegeri {
  if (typeof v !== "string") return v;
  if (alan === "telefon") { const n = telefonNormallestir(v); return n ? `${n.slice(0, 4)} *** ** ${n.slice(9, 11)}` : "***"; }
  if (alan === "eposta") return v.replace(/^(.).*(@.*)$/, "$1***$2");
  if (alan === "ad") return v.split(" ").map((p) => (p ? `${p[0]}***` : p)).join(" ");
  return v;
}

async function talepDonustur(siteId: string, t: DuzeltmeTalebi, kisiGorur: boolean): Promise<TalepOzet> {
  const tur = t.kayitTuru as KayitTuru;
  let ozet = "(kayıt okunamadı)";
  try { ozet = (await kayitOku(db, siteId, tur, t.kayitId)).ozet; } catch { /* kayıt silinemez; yine de savunmacı */ }
  let degisiklik = JSON.parse(t.degisiklik) as DegisiklikSatiri[];
  if (tur === "DAIRE_KISI" && !kisiGorur) { // KVKK: okuma.kisi yoksa kişi değerleri maskeli
    degisiklik = degisiklik.map((s) => ({ alan: s.alan, once: maskeDeger(s.alan, s.once), sonra: maskeDeger(s.alan, s.sonra) }));
    ozet = "Kişi kaydı (maskeli)";
  }
  return {
    id: t.id, kayitTuru: tur, kayitTuruAdi: KAYIT_TURU_ADI[tur], kayitId: t.kayitId, ozet, durum: t.durum as DuzeltmeDurumu, degisiklik, gerekce: t.gerekce,
    talepEden: t.talepEdenAd, talepEdenId: t.talepEden, talepTarihi: t.talepTarihi.toISOString(), kararVeren: t.kararVerenAd, kararGerekcesi: t.kararGerekcesi,
    kararTarihi: t.kararTarihi?.toISOString() ?? null, uygulananFisIdleri: t.uygulananFisIdleri ? (JSON.parse(t.uygulananFisIdleri) as string[]) : [],
  };
}

/** tumu=true (duzeltme.karar): site talepleri; false: yalnız çağıranın kendi talepleri ("Taleplerim"). */
export async function duzeltmeTalepleri(secenek: { tumu: boolean; kisiGorur: boolean; durum?: DuzeltmeDurumu }): Promise<TalepOzet[]> {
  const a = await aktor();
  const l = await db.duzeltmeTalebi.findMany({
    where: { siteId: a.siteId, ...(secenek.tumu ? {} : { talepEden: a.id }), ...(secenek.durum ? { durum: secenek.durum } : {}) },
    orderBy: { talepTarihi: "desc" },
  });
  return Promise.all(l.map((t) => talepDonustur(a.siteId, t, secenek.kisiGorur)));
}

export async function duzeltmeTalebiGetir(id: string, secenek: { tumu: boolean; kisiGorur: boolean }): Promise<TalepOzet> {
  const a = await aktor();
  const t = await db.duzeltmeTalebi.findFirst({ where: { id, siteId: a.siteId, ...(secenek.tumu ? {} : { talepEden: a.id }) } });
  if (!t) throw new DuzeltmeHatasi("Talep bulunamadı.");
  return talepDonustur(a.siteId, t, secenek.kisiGorur);
}

export async function duzeltmeBekleyenSayisi(siteId?: string): Promise<number> {
  const sid = siteId ?? (await siteGetir()).id;
  return db.duzeltmeTalebi.count({ where: { siteId: sid, durum: "BEKLIYOR" } });
}

// ---------------------------------------------------------------- uygulama (tek transaction)
export interface EtkiOlcumu {
  daire?: { kod: string; alacakKurus: number; avansKurus: number };
  kasa?: { ad: string; bakiyeKurus: number };
  tedarikci?: { ad: string; odenecekKurus: number };
}
export interface YazilanFis { id: string; no: number; tur: string; tarih: string; aciklama: string; borcKurus: number; alacakKurus: number; dengeli: boolean }

async function etkiOlc(tx: Istemci, siteId: string, k: KayitBilgisi, ek: { kasaId?: string | null; tedarikciId?: string | null }): Promise<EtkiOlcumu> {
  const e: EtkiOlcumu = {};
  if (k.daireId) {
    const cariler = await tx.cariHesap.findMany({ where: { siteId, daireId: k.daireId, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] } }, select: { id: true } });
    const s = await tx.yevmiyeSatir.findMany({ where: { siteId, cariId: { in: cariler.map((c) => c.id) }, hesapKod: { in: ["120", "340"] } }, select: { hesapKod: true, borcKurus: true, alacakKurus: true } });
    const net = (kod: string) => s.filter((x) => x.hesapKod === kod).reduce((t, x) => t + x.borcKurus - x.alacakKurus, 0);
    e.daire = { kod: k.daireKod ?? "", alacakKurus: net("120"), avansKurus: -net("340") };
  }
  if (ek.kasaId) {
    const ks = await tx.kasaHesap.findFirst({ where: { id: ek.kasaId, siteId } });
    if (ks) e.kasa = { ad: ks.ad, bakiyeKurus: await kasaBakiye(tx, siteId, ks.id) };
  }
  if (ek.tedarikciId) {
    const ted = await tx.tedarikci.findFirst({ where: { id: ek.tedarikciId, siteId } });
    const cari = ted ? await tx.cariHesap.findFirst({ where: { siteId, tedarikciId: ted.id } }) : null;
    if (ted && cari) {
      const g = await tx.yevmiyeSatir.aggregate({ where: { siteId, cariId: cari.id, hesapKod: { in: ["320", "335"] } }, _sum: { borcKurus: true, alacakKurus: true } });
      e.tedarikci = { ad: ted.ad, odenecekKurus: (g._sum.alacakKurus ?? 0) - (g._sum.borcKurus ?? 0) };
    }
  }
  return e;
}

const doldur = (k: KayitBilgisi, d: DegisiklikSatiri[]): Record<string, AlanDegeri> => {
  const o: Record<string, AlanDegeri> = { ...k.degerler };
  for (const s of d) o[s.alan] = s.sonra;
  return o;
};

interface UygulamaCtx { siteId: string; talepId: string; gerekce: string; bugun: string; talepEdenAd: string; kararVerenAd: string }
interface UygulamaSonucu { uyarilar: string[]; etkiOnce: EtkiOlcumu; etkiSonra: EtkiOlcumu; sonuc: Record<string, unknown> }

/** Para kaydı düzeltmesinde ters/yeni fiş tarihleri: kilitli dönemdeki kayıt -> açık dönemin ilk günü (kilit tarihi); aksi halde ters = bugün, yeni = kayıt tarihi. */
export function fisTarihleri(kilit: string | null, bugun: string, kayitFisTarihi: string | null, yeniTarih: string): { ters: string; yeni: string; kilitliKayit: boolean; uyarilar: string[] } {
  const uyarilar: string[] = [];
  const ters0 = kilit && kilit > bugun ? kilit : bugun;
  const kilitliKayit = !!kilit && !!kayitFisTarihi && kayitFisTarihi < kilit;
  let ters = kilitliKayit ? kilit! : ters0;
  let yeni = yeniTarih;
  if (kilit && yeni < kilit) {
    yeni = kilit;
    uyarilar.push(`Kilitli dönem (${kilit} öncesi): düzeltilmiş kayıt ${kilit} (açık dönemin ilk günü) tarihiyle yazılır; kilitli dönem rakamları değişmez.`);
  }
  if (kilitliKayit) { ters = kilit!; uyarilar.push(`Kayıt kilitli dönemde (${kayitFisTarihi}): ters fiş ${kilit} tarihiyle “geçmiş dönem düzeltmesi” olarak yazılır.`); }
  return { ters, yeni, kilitliKayit, uyarilar };
}

async function uygula(tx: Istemci, c: UygulamaCtx, talep: { kayitTuru: KayitTuru; kayitId: string; degisiklik: DegisiklikSatiri[] }): Promise<UygulamaSonucu> {
  const { siteId, bugun } = c;
  const k = await kayitOku(tx, siteId, talep.kayitTuru, talep.kayitId);
  if (k.engeller.length) throw new DuzeltmeHatasi(k.engeller[0]!);
  const yeniDeg = doldur(k, talep.degisiklik);
  const aciklama = `Düzeltme talebi ${c.talepId.slice(-6)}`;
  const gerekceMetni = `${aciklama}: ${c.gerekce}`;
  const kilit = await kilitGetir(tx, siteId);
  const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const uyarilar: string[] = [];
  const sonuc: Record<string, unknown> = {};

  if (talep.kayitTuru === "DAIRE_KISI") {
    const k0 = await tx.kisi.findFirstOrThrow({ where: { id: k.id, siteId } });
    const veri: Record<string, unknown> = {};
    for (const s of talep.degisiklik) veri[s.alan] = s.sonra;
    await tx.kisi.update({ where: { id: k0.id }, data: veri });
    await tx.denetimIzi.create({
      data: { siteId, tablo: "Kisi", kayitId: k0.id, islem: "DUZELT", kullanici: c.kararVerenAd, onceki: JSON.stringify(k.degerler), sonraki: JSON.stringify({ ...yeniDeg, talepEden: c.talepEdenAd, onaylayan: c.kararVerenAd, talepId: c.talepId }), neden: gerekceMetni },
    });
    return { uyarilar, etkiOnce: {}, etkiSonra: {}, sonuc: { paraEtkisi: false } };
  }

  const ek0: { kasaId?: string | null; tedarikciId?: string | null } = {};
  if (talep.kayitTuru === "ODEME") ek0.kasaId = k.kasaHesapId;
  if (talep.kayitTuru === "GIDER") ek0.tedarikciId = (await tx.gider.findFirstOrThrow({ where: { id: k.id, siteId } })).tedarikciId;
  const etkiOnce = await etkiOlc(tx, siteId, k, ek0);

  if (talep.kayitTuru === "ODEME") {
    const o = await tx.odeme.findFirstOrThrow({ where: { id: k.id, siteId } });
    const ft = fisTarihleri(kilit, bugun, k.fisTarihi ?? null, String(yeniDeg.tarih));
    uyarilar.push(...ft.uyarilar);
    const iptal = await tahsilatIptalTx(tx, siteId, o.id, gerekceMetni, bugun, ft.ters);
    const yeni = await tahsilatTx(tx, siteId, {
      cariId: o.cariId!, tutarKurus: Number(yeniDeg.tutarKurus), tarih: ft.yeni, kasaId: o.kasaHesapId!, odeyenSifat: String(yeniDeg.odeyenSifat) as OdeyenSifat,
      adinaOdenen: (o.adinaOdenen as "MALIK" | "KIRACI" | null) ?? undefined, yontem: o.yontem as OdemeYontemi, aciklama,
    }, bugun, { neden: gerekceMetni });
    await tx.odeme.update({ where: { id: yeni.odemeId }, data: { duzeltilenId: o.id } });
    Object.assign(sonuc, { eskiOdemeId: o.id, yeniOdemeId: yeni.odemeId, tersFisId: iptal.tersFisId, yeniFisId: yeni.fisId });
  } else if (talep.kayitTuru === "GIDER") {
    const g = await tx.gider.findFirstOrThrow({ where: { id: k.id, siteId } });
    const ft = fisTarihleri(kilit, bugun, k.fisTarihi ?? null, String(yeniDeg.tarih));
    uyarilar.push(...ft.uyarilar);
    const fisRow = await tx.yevmiyeFis.findFirstOrThrow({ where: { id: g.fisId!, siteId }, include: { satirlar: true } });
    if (fisRow.durum !== "AKTIF") throw new DuzeltmeHatasi(`Gider fişi zaten ters edilmiş (durum: ${fisRow.durum}).`);
    const ters = tersFis(fisDonustur(fisRow), gerekceMetni, ft.ters, { kilitTarihi: kilit }).ters;
    ters.kaynakTur = "Gider"; ters.kaynakId = g.id; ters.siteId = siteId;
    const tf = await fisYaz(tx, siteId, ters, kilit);
    await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
    await tx.gider.update({ where: { id: g.id }, data: { durum: "IPTAL" } }); // mükerrer belge no kontrolü IPTAL'i saymaz
    const yeni = await giderKaydetTx(tx, siteId, {
      tedarikciId: g.tedarikciId!, giderGrubuId: g.giderGrubuId!, tutarKurus: Number(yeniDeg.tutarKurus), tarih: String(yeniDeg.tarih),
      vade: String(yeniDeg.vade ?? yeniDeg.tarih), belgeNo: (yeniDeg.belgeNo as string | null) ?? undefined, aciklama,
    }, bugun, ft.yeni !== String(yeniDeg.tarih) ? ft.yeni : undefined);
    await tx.gider.update({ where: { id: yeni.giderId }, data: { duzeltilenId: g.id } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Gider", kayitId: g.id, islem: "IPTAL", kullanici: c.kararVerenAd, onceki: JSON.stringify({ durum: "ONAYLI", fisNo: fisRow.no }), sonraki: JSON.stringify({ durum: "IPTAL", tersFisNo: tf.no, yeniGiderId: yeni.giderId }), neden: gerekceMetni } });
    Object.assign(sonuc, { eskiGiderId: g.id, yeniGiderId: yeni.giderId, tersFisId: tf.id, yeniFisId: yeni.fisId });
    uyarilar.push(...yeni.uyarilar);
  } else {
    const t = await tx.tahakkuk.findFirstOrThrow({ where: { id: k.id, siteId }, include: { kalem: true } });
    if (!t.fisId) {
      // YK-B: vadesi gelmemiş tahakkukun muhasebe fişi henüz kesilmemiştir: ters fiş gerekmez; kayıt İPTAL edilir, yeni tahakkuk açılır
      // (vadesi gelmişse aşağıda vadeFisleTx fişi vade tarihli keser). Silme yok; denetim izi yazılır.
      await tx.tahakkuk.update({ where: { id: t.id }, data: { durum: "IPTAL" } });
      const yeniT = await tx.tahakkuk.create({
        data: {
          siteId, daireId: t.daireId, kalemId: t.kalemId, donem: t.donem, tutarKurus: Number(yeniDeg.tutarKurus), vade: gun(String(yeniDeg.vade)), cariId: t.cariId,
          islemId: t.islemId, giderId: t.giderId, aciklama: t.aciklama, duzeltilenId: t.id,
        },
      });
      await tx.denetimIzi.create({ data: { siteId, tablo: "Tahakkuk", kayitId: t.id, islem: "IPTAL", kullanici: c.kararVerenAd, onceki: JSON.stringify({ durum: "AKTIF", ...k.degerler }), sonraki: JSON.stringify({ durum: "IPTAL", fisYok: true, yeniTahakkukId: yeniT.id }), neden: gerekceMetni } });
      await (await import("./vade-fis")).vadeFisleTx(tx, siteId, bugun, c.kararVerenAd);
      await mahsupYenile(tx, siteId, [t.daireId], ayarSatiri, bugun);
      await defterEsitle(tx, siteId, [t.daireId], bugun, t.id, ayarSatiri, kilit, "Tahakkuk");
      Object.assign(sonuc, { eskiTahakkukId: t.id, yeniTahakkukId: yeniT.id });
    } else {
      // Yeni borç fişi orijinal fişin tarihinde (kilitliyse açık dönemin ilk günü); ters fiş bugün (kilitliyse kilit tarihi).
      const ft = fisTarihleri(kilit, bugun, k.fisTarihi ?? null, k.fisTarihi ?? bugun);
      uyarilar.push(...ft.uyarilar);
      const fisRow = await tx.yevmiyeFis.findFirstOrThrow({ where: { id: t.fisId!, siteId }, include: { satirlar: true } });
      if (fisRow.durum !== "AKTIF") throw new DuzeltmeHatasi(`Borçlandırma fişi ters edilmiş (durum: ${fisRow.durum}); satır düzeltilemez.`);
      const orijinal = fisDonustur(fisRow);
      const borcSatiri = orijinal.satirlar.filter((s) => s.hesapKod === "120");
      // Kısmi ters: yalnız bu satırın payı geri çevrilir (aynı fişteki diğer dairelerin payı AKTIF kalır). Fiş tek satırlıysa tam ters.
      let tersF: Fis;
      if (borcSatiri.length === 1) {
        tersF = tersFis(orijinal, gerekceMetni, ft.ters, { kilitTarihi: kilit }).ters;
        await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
      } else {
        const pay = borcSatiri.find((s) => s.cariId === t.cariId && s.borcKurus === t.tutarKurus);
        const gelir = orijinal.satirlar.find((s) => s.hesapKod !== "120" && s.alacakKurus >= t.tutarKurus);
        if (!pay || !gelir) throw new DuzeltmeHatasi("Borçlandırma fişinde bu satırın payı bulunamadı; düzeltilemez.");
        tersF = {
          siteId, tarih: ft.ters, tur: "TERS", durum: "TERS", tersiOlanFisId: orijinal.id, kaynakTur: "Tahakkuk", kaynakId: t.id,
          aciklama: `Fiş #${orijinal.no} kısmi ters kaydı (borç satırı düzeltme) — ${gerekceMetni}`,
          satirlar: [{ ...pay, borcKurus: 0, alacakKurus: pay.borcKurus }, { ...gelir, borcKurus: t.tutarKurus, alacakKurus: 0 }],
        };
      }
      tersF.kaynakTur = "Tahakkuk"; tersF.kaynakId = t.id; tersF.siteId = siteId;
      const tf = await fisYaz(tx, siteId, tersF, kilit);
      await tx.tahakkuk.update({ where: { id: t.id }, data: { durum: "IPTAL" } });
      const yeniFis = borclandirmaFisi({
        siteId, tarih: ft.yeni, kalem: t.kalem.kod, aciklama: `${t.aciklama ?? t.kalem.kod} (${t.donem}) — ${aciklama}`, kaynakTur: "Tahakkuk", kaynakId: t.id,
        paylar: [{ cariId: t.cariId!, tutarKurus: Number(yeniDeg.tutarKurus) }],
      });
      // YK-B: yeni vade ileri tarihliyse fiş şimdi kesilmez (vade gününde kesilir).
      const yf = String(yeniDeg.vade) > bugun ? null : await fisYaz(tx, siteId, yeniFis, kilit);
      const yeniT = await tx.tahakkuk.create({
        data: {
          siteId, daireId: t.daireId, kalemId: t.kalemId, donem: t.donem, tutarKurus: Number(yeniDeg.tutarKurus), vade: gun(String(yeniDeg.vade)), cariId: t.cariId,
          islemId: t.islemId, giderId: t.giderId, fisId: yf?.id ?? null, aciklama: t.aciklama, duzeltilenId: t.id,
        },
      });
      await tx.denetimIzi.create({ data: { siteId, tablo: "Tahakkuk", kayitId: t.id, islem: "IPTAL", kullanici: c.kararVerenAd, onceki: JSON.stringify({ durum: "AKTIF", ...k.degerler }), sonraki: JSON.stringify({ durum: "IPTAL", tersFisNo: tf.no, yeniTahakkukId: yeniT.id }), neden: gerekceMetni } });
      await mahsupYenile(tx, siteId, [t.daireId], ayarSatiri);
      await defterEsitle(tx, siteId, [t.daireId], bugun, t.id, ayarSatiri, kilit, "Tahakkuk");
      Object.assign(sonuc, { eskiTahakkukId: t.id, yeniTahakkukId: yeniT.id, tersFisId: tf.id, yeniFisId: yf?.id });
    }
  }

  await tx.denetimIzi.create({
    data: {
      siteId, tablo: k.tur === "ODEME" ? "Odeme" : k.tur === "GIDER" ? "Gider" : "Tahakkuk", kayitId: k.id, islem: "DUZELT", kullanici: c.kararVerenAd,
      onceki: JSON.stringify(k.degerler), sonraki: JSON.stringify({ ...yeniDeg, talepEden: c.talepEdenAd, onaylayan: c.kararVerenAd, talepId: c.talepId }), neden: gerekceMetni,
    },
  });
  const etkiSonra = await etkiOlc(tx, siteId, k, { ...ek0, tedarikciId: ek0.tedarikciId });
  return { uyarilar, etkiOnce, etkiSonra, sonuc };
}

async function fisleriTopla(tx: Istemci, siteId: string, sonFisNoOnce: number): Promise<YazilanFis[]> {
  const fisler = await tx.yevmiyeFis.findMany({ where: { siteId, no: { gt: sonFisNoOnce } }, include: { satirlar: true }, orderBy: { no: "asc" } });
  return fisler.map((f) => {
    const borc = f.satirlar.reduce((s, x) => s + x.borcKurus, 0);
    const alacak = f.satirlar.reduce((s, x) => s + x.alacakKurus, 0);
    return { id: f.id, no: f.no, tur: f.tur, tarih: iso(f.tarih), aciklama: f.aciklama, borcKurus: borc, alacakKurus: alacak, dengeli: borc === alacak && borc > 0 };
  });
}

async function talepYukle(c: Istemci, siteId: string, id: string) {
  const t = await c.duzeltmeTalebi.findFirst({ where: { id, siteId } });
  if (!t) throw new DuzeltmeHatasi("Talep bulunamadı.");
  return { t, degisiklik: JSON.parse(t.degisiklik) as DegisiklikSatiri[], tur: t.kayitTuru as KayitTuru };
}

/** Onay öncesi güvenlik: bekliyor mu, kayıt değişmemiş mi, onaylı yıl değil mi. Engel mesajı döner (null = onaylanabilir). */
async function onayEngeli(c: Istemci, siteId: string, t: { durum: string; kayitTuru: string; kayitId: string; kayitSurum: string | null }, degisiklik: DegisiklikSatiri[]): Promise<string | null> {
  if (t.durum !== "BEKLIYOR") return `Talep zaten karara bağlanmış (${t.durum}).`;
  const k = await kayitOku(c, siteId, t.kayitTuru as KayitTuru, t.kayitId);
  if (k.engeller.length) return k.engeller[0]!;
  if (t.kayitSurum && k.imza !== t.kayitSurum) return "Kayıt talep açıldıktan sonra değişti; talebi reddedip yeniden oluşturun.";
  const yillar = await onayliYillar(c, siteId);
  return yilEngeli(yillar, [...k.tarihler, ...degisiklik.filter((s) => ["tarih", "vade"].includes(s.alan)).map((s) => (typeof s.sonra === "string" ? s.sonra : null))]);
}

export interface OnizlemeSonucu {
  talep: TalepOzet;
  uygulanabilir: boolean;
  engeller: string[];
  uyarilar: string[];
  etkiOnce: EtkiOlcumu;
  etkiSonra: EtkiOlcumu;
  yazilacakFisler: YazilanFis[];
  kilitliDonemUyarisi: string | null;
}

class Geri extends Error { constructor(public veri: unknown) { super("rollback"); } }

/** Onay önizlemesi: gerçek uygulama aynı transaction mantığıyla DENENİR, sonra GERİ ALINIR (hiçbir şey kalmaz); fark/etki birebir onayla aynıdır. */
export async function duzeltmeOnizle(talepId: string, secenek: { kisiGorur: boolean }, bugun: string = BUGUN): Promise<OnizlemeSonucu> {
  const a = await aktor();
  const siteId = a.siteId;
  const { t, degisiklik, tur } = await talepYukle(db, siteId, talepId);
  const talep = await talepDonustur(siteId, t, secenek.kisiGorur);
  const engel = await onayEngeli(db, siteId, t, degisiklik);
  const bos = { talep, uygulanabilir: false, engeller: engel ? [engel] : [], uyarilar: [], etkiOnce: {}, etkiSonra: {}, yazilacakFisler: [], kilitliDonemUyarisi: null as string | null };
  if (engel) return bos;
  try {
    await db.$transaction(async (tx) => {
      const once = (await tx.siteAyar.findUniqueOrThrow({ where: { siteId }, select: { sonFisNo: true } })).sonFisNo;
      const u = await uygula(tx, { siteId, talepId, gerekce: t.gerekce, bugun, talepEdenAd: t.talepEdenAd, kararVerenAd: a.ad }, { kayitTuru: tur, kayitId: t.kayitId, degisiklik });
      const fisler = await fisleriTopla(tx, siteId, once);
      throw new Geri({ uyarilar: u.uyarilar, etkiOnce: u.etkiOnce, etkiSonra: u.etkiSonra, fisler });
    }, yeniTx);
  } catch (e) {
    if (e instanceof Geri) {
      const v = e.veri as { uyarilar: string[]; etkiOnce: EtkiOlcumu; etkiSonra: EtkiOlcumu; fisler: YazilanFis[] };
      return { ...bos, uygulanabilir: true, uyarilar: v.uyarilar, etkiOnce: v.etkiOnce, etkiSonra: v.etkiSonra, yazilacakFisler: v.fisler, kilitliDonemUyarisi: v.uyarilar.find((x) => /Kilitli|kilitli/.test(x)) ?? null };
    }
    if (e instanceof FinansHatasi || e instanceof DuzeltmeHatasi || e instanceof MuhasebeHatasi) return { ...bos, engeller: [e.message] };
    throw e;
  }
  return bos;
}

export interface OnaySonucu { talepId: string; durum: "ONAYLANDI"; fisler: YazilanFis[]; uyarilar: string[] }

export async function duzeltmeOnayla(talepId: string, bugun: string = BUGUN): Promise<OnaySonucu> {
  const a = await aktor();
  const siteId = a.siteId;
  return db.$transaction(async (tx) => {
    const { t, degisiklik, tur } = await talepYukle(tx, siteId, talepId);
    const engel = await onayEngeli(tx, siteId, t, degisiklik);
    if (engel) throw new DuzeltmeHatasi(engel);
    const once = (await tx.siteAyar.findUniqueOrThrow({ where: { siteId }, select: { sonFisNo: true } })).sonFisNo;
    const u = await uygula(tx, { siteId, talepId, gerekce: t.gerekce, bugun, talepEdenAd: t.talepEdenAd, kararVerenAd: a.ad }, { kayitTuru: tur, kayitId: t.kayitId, degisiklik });
    const fisler = await fisleriTopla(tx, siteId, once);
    if (fisler.some((f) => !f.dengeli)) throw new DuzeltmeHatasi("Düzeltme fişleri dengesiz; işlem iptal edildi.");
    // Yarış koruması: yalnız hâlâ BEKLIYOR ise karara bağla.
    const g = await tx.duzeltmeTalebi.updateMany({
      where: { id: talepId, siteId, durum: "BEKLIYOR" },
      data: { durum: "ONAYLANDI", kararVeren: a.id, kararVerenAd: a.ad, kararTarihi: new Date(), uygulananFisIdleri: JSON.stringify(fisler.map((f) => f.id)) },
    });
    if (g.count !== 1) throw new DuzeltmeHatasi("Talep başka bir işlemle karara bağlandı.");
    await tx.denetimIzi.create({
      data: { siteId, tablo: "DuzeltmeTalebi", kayitId: talepId, islem: "TALEP_ONAY", kullanici: a.ad, onceki: JSON.stringify({ durum: "BEKLIYOR" }), sonraki: JSON.stringify({ durum: "ONAYLANDI", talepEden: t.talepEdenAd, onaylayan: a.ad, fisIdleri: fisler.map((f) => f.id), ...u.sonuc }), neden: t.gerekce },
    });
    return { talepId, durum: "ONAYLANDI" as const, fisler, uyarilar: u.uyarilar };
  }, yeniTx);
}

export async function duzeltmeReddet(talepId: string, gerekce: string): Promise<{ talepId: string; durum: "REDDEDILDI" }> {
  const g = (gerekce ?? "").trim();
  if (g.length < RED_GEREKCE_MIN) throw new DuzeltmeHatasi(`Red gerekçesi zorunlu (en az ${RED_GEREKCE_MIN} karakter).`);
  const a = await aktor();
  const siteId = a.siteId;
  return db.$transaction(async (tx) => {
    const { t } = await talepYukle(tx, siteId, talepId);
    if (t.durum !== "BEKLIYOR") throw new DuzeltmeHatasi(`Talep zaten karara bağlanmış (${t.durum}).`);
    const r = await tx.duzeltmeTalebi.updateMany({ where: { id: talepId, siteId, durum: "BEKLIYOR" }, data: { durum: "REDDEDILDI", kararVeren: a.id, kararVerenAd: a.ad, kararGerekcesi: g, kararTarihi: new Date() } });
    if (r.count !== 1) throw new DuzeltmeHatasi("Talep başka bir işlemle karara bağlandı.");
    await tx.denetimIzi.create({ data: { siteId, tablo: "DuzeltmeTalebi", kayitId: talepId, islem: "TALEP_RED", kullanici: a.ad, onceki: JSON.stringify({ durum: "BEKLIYOR" }), sonraki: JSON.stringify({ durum: "REDDEDILDI", talepEden: t.talepEdenAd, reddeden: a.ad }), neden: g } });
    return { talepId, durum: "REDDEDILDI" as const };
  }, yeniTx);
}
