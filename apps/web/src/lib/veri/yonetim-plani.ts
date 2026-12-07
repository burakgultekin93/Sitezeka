// YP-AI Aşama 1 (B3): yönetim planı — okuma + yazma ÇEKİRDEĞİ (AI yok). Server action sarmalayıcıları: yonetim-plani-actions.ts.
// Kurallar: kayıt silinmez (yeni sürüm; eski ARSIV); karar tek yönlü; Uygula yalnız SiteAyar'daki 4 alana (gecikmeOraniAylik, gecikmeYontemi,
// tazminatSirasi, mahsupSirasi); her yazma DenetimIzi; her sorgu siteId ile. TASLAK — AVUKAT ONAYI BEKLİYOR (tavsiye metinleri hukuk analizinden).
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DESTEKLENEN_AYARLAR, kontrolListesi, oranNormallestir, ozet as uyariOzet, type AlanDegeri, type PlanAlanlari, type Uyari,
} from "@sitezeka/yonetim-plani";
import { bugun } from "@/lib/bugun";
import { db, dbYolu } from "@/lib/db";
import { aktifSiteId, denetimKullanicisi } from "@/lib/oturum";
import { FinansHatasi, gecerliTarih, iso } from "./finans-ortak";

export const YONETIM_PLANI_TUR = "YONETIM_PLANI";
/** next.config serverActions.bodySizeLimit=8mb ile uyumlu (spec 20 MB; küresel limit yükseltilmedi). */
export const YP_MAKS_BOYUT = 8 * 1024 * 1024;
const UZANTILAR = ["pdf", "docx", "jpg", "jpeg"] as const;

// ---------------------------------------------------------------- tipler
export interface PlanOzet { id: string; surum: number; kaynak: "MANUEL" | "AI"; durum: "TASLAK" | "KONTROL_EDILDI" | "ARSIV"; belgeId: string | null; olusturan: string | null; olusturma: string }
export interface OneriBilgisi { ayarAlani: string; deger: string | number; desteklenir: boolean; destekNotu: string | null; dayanakGerekli: boolean; mevcutDeger: string | null }
export interface OneriKart {
  id: string; planId: string; kuralKodu: string; risk: "YUKSEK" | "ORTA" | "DUSUK"; alanKodu: string; tavsiye: string; atif: string; dogrulandi: false; altNot: string;
  yalnizBilgi: boolean; etiket: "PLANDA_YOK" | null; oneri: OneriBilgisi | null;
  /** BEKLIYOR + desteklenir + güncel sürüm: UI'da "Uygula" düğmesi. */
  uygulanabilir: boolean;
  karar: "BEKLIYOR" | "UYGULANDI" | "YOKSAYILDI"; kararVeren: string | null; kararTarihi: string | null; gerekce: string | null;
}
export interface BelgeBilgisi { id: string; baslik: string; tarih: string; uzanti: string }
export interface OzetSayilar { yuksek: number; orta: number; dusuk: number; bekleyen: number }
export interface PlanDurumu { guncel: PlanOzet | null; alanlar: PlanAlanlari | null; belge: BelgeBilgisi | null; surumler: PlanOzet[]; oneriler: OneriKart[]; ozet: OzetSayilar }
export interface UygulaSonucu { oneri: OneriKart; mevcutOnce: string | null; yeni: string; degisti: boolean; uyarilar: string[] }

const planOzetle = (p: { id: string; surum: number; kaynak: string; durum: string; belgeId: string | null; olusturan: string | null; olusturma: Date }): PlanOzet =>
  ({ id: p.id, surum: p.surum, kaynak: p.kaynak as PlanOzet["kaynak"], durum: p.durum as PlanOzet["durum"], belgeId: p.belgeId, olusturan: p.olusturan, olusturma: p.olusturma.toISOString() });
const kim = async () => (await denetimKullanicisi())?.ad ?? "yonetici";

// ---------------------------------------------------------------- alan doğrulama (serbest metin yok; veri minimizasyonu)
type Dogrulayici = (d: unknown) => unknown;
const hata = (m: string): never => { throw new FinansHatasi(m); };
const secenek = (ad: string, kume: readonly string[]): Dogrulayici => (d) => (typeof d === "string" && kume.includes(d) ? d : hata(`${ad}: geçersiz seçenek.`));
const tamsayi = (ad: string, min: number, max: number): Dogrulayici => (d) => {
  // Form seçim kutuları sayıyı dize ("12", " 3 ") gönderebilir: yalnız ^\d+$ kabul, number'a çevrilir.
  const n = typeof d === "string" && /^\d+$/.test(d.trim()) ? Number(d.trim()) : d;
  return typeof n === "number" && Number.isInteger(n) && n >= min && n <= max ? n : hata(`${ad}: ${min}-${max} arasında tam sayı olmalı.`);
};
const oranMetni = (ad: string, yokIzin = false): Dogrulayici => (d) => {
  if (yokIzin && d === "YOK") return d;
  const n = typeof d === "string" ? oranNormallestir(d.trim(), "1", true) : null;
  return n ?? hata(`${ad}: 0 ile 1 arasında ondalık oran olmalı (örn. 0.05 = %5).`);
};
const kisaMetin = (ad: string, max: number) => (d: unknown): string => (typeof d === "string" && d.trim().length > 0 && d.trim().length <= max ? d.trim() : hata(`${ad}: 1-${max} karakter olmalı.`));
const nesne = (ad: string, d: unknown): Record<string, unknown> => (d && typeof d === "object" && !Array.isArray(d) ? (d as Record<string, unknown>) : hata(`${ad}: geçersiz değer.`));
const opsiyonel = (o: Record<string, unknown>, k: string, v: Dogrulayici): unknown => (o[k] === undefined || o[k] === "" ? undefined : v(o[k]));
const liste = (ad: string, d: unknown, max: number): unknown[] => (Array.isArray(d) && d.length <= max ? d : hata(`${ad}: en çok ${max} öğe olabilir.`));

const DEGER: Record<string, Dogrulayici> = {
  dagitimEsasi: secenek("Dağıtım esası", ["ARSA_PAYI", "ESIT", "M2", "KISI", "OZEL", "BELIRSIZ"]),
  gecikmeOrani: oranMetni("Gecikme oranı", true),
  gecikmeYontemi: secenek("Gecikme yöntemi", ["GUN", "TAM_AY", "BELIRSIZ"]),
  aidatVadeGunu: tamsayi("Aidat vade günü", 1, 31),
  odemePeriyodu: secenek("Ödeme periyodu", ["AYLIK", "UCAYLIK", "YILLIK", "DIGER"]),
  olaganToplantiAyi: (d) => { const o = nesne("Olağan toplantı", d); return { ay: opsiyonel(o, "ay", tamsayi("Toplantı ayı", 1, 12)), aralikYil: opsiyonel(o, "aralikYil", tamsayi("Toplantı aralığı (yıl)", 1, 10)) }; },
  cagriSuresiGun: tamsayi("Çağrı süresi", 0, 365),
  tebligatUsulu: (d) => liste("Tebligat usulü", d, 6).map(secenek("Tebligat usulü", ["IMZA", "TAAHHUTLU", "NOTER", "ILAN", "EPOSTA", "DIGER"])),
  toplantiNisabi: (d) => { const o = nesne("Toplantı nisabı", d); return { oran: opsiyonel(o, "oran", oranMetni("Nisap oranı")), olcut: opsiyonel(o, "olcut", secenek("Nisap ölçütü", ["SAYI", "PAY", "IKISI", "YOK"])) }; },
  yoneticiSecimi: (d) => { const o = nesne("Yönetici", d); return { tur: opsiyonel(o, "tur", secenek("Yönetici türü", ["TEK", "KURUL", "PROFESYONEL"])), sayi: opsiyonel(o, "sayi", tamsayi("Yönetici sayısı", 1, 50)), sureYil: opsiyonel(o, "sureYil", tamsayi("Görev süresi (yıl)", 1, 20)) }; },
  denetci: (d) => { const o = nesne("Denetçi", d); if (typeof o.var !== "boolean") hata("Denetçi: var/yok seçilmeli."); return { var: o.var, sayi: opsiyonel(o, "sayi", tamsayi("Denetçi sayısı", 1, 50)), sureYil: opsiyonel(o, "sureYil", tamsayi("Görev süresi (yıl)", 1, 20)) }; },
  isletmeProjesi: (d) => { const o = nesne("İşletme projesi", d); if (typeof o.var !== "boolean") hata("İşletme projesi: var/yok seçilmeli."); return { var: o.var, donem: opsiyonel(o, "donem", secenek("Dönem", ["TAKVIM", "MALI"])), itirazSuresiGun: opsiyonel(o, "itirazSuresiGun", tamsayi("İtiraz süresi", 0, 365)) }; },
  kiraciSorumlulugu: secenek("Kiracı sorumluluğu", ["MALIK", "KIRACI_KALEM", "KARISIK", "YOK"]),
  yakitIsinmaDagitimi: (d) => { const o = nesne("Yakıt/ısınma", d); return { esas: secenek("Isınma esası", ["ARSA", "M2", "SAYAC", "KARMA"])(o.esas), sabitYuzde: opsiyonel(o, "sabitYuzde", tamsayi("Sabit yüzde", 0, 100)) }; },
  muafBolumler: (d) => liste("Muaf bölümler", d, 30).map((x) => { const o = nesne("Muaf bölüm", x); return { bolum: kisaMetin("Bölüm", 40)(o.bolum), kalem: kisaMetin("Kalem", 40)(o.kalem), sayfaRef: opsiyonel(o, "sayfaRef", tamsayi("Sayfa", 1, 9999)) }; }),
  kapiciPersonel: (d) => { const o = nesne("Kapıcı/personel", d); if (typeof o.var !== "boolean") hata("Kapıcı/personel: var/yok seçilmeli."); return { var: o.var, lojman: o.lojman === undefined ? undefined : o.lojman === true }; },
  ortakAlanKurallari: (d) => liste("Ortak alan", d, 10).map(kisaMetin("Ortak alan etiketi", 30)),
  evcilHayvan: secenek("Evcil hayvan", ["SERBEST", "KISITLI", "YASAK", "YOK"]),
  mahsupHukmu: secenek("Mahsup hükmü", ["TAZMINAT_ONCE", "ANAPARA_ONCE", "ESKI_BORC", "YOK"]),
  degisiklikHukmu: (d) => { const o = nesne("Değişiklik hükmü", d); return { oran: opsiyonel(o, "oran", oranMetni("Değişiklik nisabı")) }; },
  planTarihi: (d) => (typeof d === "string" && gecerliTarih(d) ? d : hata("Plan tarihi geçerli bir tarih olmalı (YYYY-AA-GG).")),
  bolumSayisi: tamsayi("Bölüm sayısı", 1, 5000),
};
const TEMIZ = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/** Girdiyi doğrular ve temiz PlanAlanlari döner (bilinmeyen alan, geçersiz değer, serbest metin reddedilir). */
export function alanlariDogrula(girdi: unknown): PlanAlanlari {
  const g = nesne("Plan alanları", girdi);
  const cikti: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(g)) {
    if (k === "ekTadilVar" || k === "okunamiyor") { if (typeof v !== "boolean") hata(`${k}: evet/hayır olmalı.`); cikti[k] = v; continue; }
    const dog = DEGER[k];
    if (!dog) return hata(`Bilinmeyen alan: ${k}`);
    const f = nesne(k, v);
    const durum = f.durum;
    if (durum !== "BULUNDU" && durum !== "BULUNAMADI" && durum !== "BELIRSIZ") hata(`${k}: durum BULUNDU, BULUNAMADI veya BELIRSIZ olmalı.`);
    const a: Record<string, unknown> = { durum };
    if (durum === "BULUNDU") {
      if (f.deger === undefined || f.deger === null) hata(`${k}: değer girilmeli ("planda yok / emin değilim" işaretleyin).`);
      const d = dog(f.deger);
      a.deger = d && typeof d === "object" && !Array.isArray(d) ? TEMIZ(d as Record<string, unknown>) : d;
    }
    if (f.kaynakSayfa !== undefined && f.kaynakSayfa !== null) a.kaynakSayfa = tamsayi("Sayfa no", 1, 9999)(f.kaynakSayfa);
    if (f.guven !== undefined && f.guven !== null) { if (typeof f.guven !== "number" || f.guven < 0 || f.guven > 1) hata(`${k}: güven 0-1 arasında olmalı.`); a.guven = f.guven; }
    if (f.alinti !== undefined && f.alinti !== null) a.alinti = kisaMetin("Alıntı", 200)(f.alinti);
    cikti[k] = a;
  }
  return cikti as PlanAlanlari;
}

// ---------------------------------------------------------------- okuma
const AYAR_ALANLARI = ["gecikmeOraniAylik", "gecikmeYontemi", "tazminatSirasi", "mahsupSirasi"] as const;
type DestekAyar = (typeof AYAR_ALANLARI)[number];
const destekAyarMi = (a: string | null): a is DestekAyar => a !== null && (AYAR_ALANLARI as readonly string[]).includes(a) && (DESTEKLENEN_AYARLAR as readonly string[]).includes(a);
const RISK_SIRA = { YUKSEK: 0, ORTA: 1, DUSUK: 2 } as const;

type OneriSatir = Awaited<ReturnType<typeof db.yonetimPlaniOneri.findMany>>[number];
function kartla(o: OneriSatir, guncelPlanId: string | null, ayar: Record<string, string> | null): OneriKart {
  const u = JSON.parse(o.uyariJson) as Uyari;
  const oneri: OneriBilgisi | null = u.oneri
    ? { ayarAlani: u.oneri.ayarAlani, deger: u.oneri.deger, desteklenir: u.oneri.desteklenir && destekAyarMi(u.oneri.ayarAlani), destekNotu: u.oneri.destekNotu ?? null, dayanakGerekli: u.oneri.dayanakGerekli === true,
        mevcutDeger: destekAyarMi(u.oneri.ayarAlani) && ayar ? ayar[u.oneri.ayarAlani] ?? null : null }
    : null;
  return {
    id: o.id, planId: o.planId, kuralKodu: o.kuralKodu, risk: o.risk as OneriKart["risk"], alanKodu: u.alanKodu, tavsiye: u.tavsiye, atif: u.atif, dogrulandi: false, altNot: u.altNot,
    yalnizBilgi: u.yalnizBilgi === true, etiket: u.etiket ?? null, oneri,
    uygulanabilir: o.karar === "BEKLIYOR" && o.planId === guncelPlanId && !!oneri?.desteklenir && u.yalnizBilgi !== true,
    karar: o.karar, kararVeren: o.kararVeren, kararTarihi: o.kararTarihi ? o.kararTarihi.toISOString() : null, gerekce: o.gerekce,
  };
}
const ayarOku = async (siteId: string) => {
  const a = await db.siteAyar.findUnique({ where: { siteId } });
  return a ? ({ gecikmeOraniAylik: a.gecikmeOraniAylik, gecikmeYontemi: a.gecikmeYontemi, tazminatSirasi: a.tazminatSirasi, mahsupSirasi: a.mahsupSirasi } as Record<string, string>) : null;
};
const siraliKartlar = (k: OneriKart[]) => k.sort((x, y) => RISK_SIRA[x.risk] - RISK_SIRA[y.risk] || x.kuralKodu.localeCompare(y.kuralKodu));
const ozetSayilar = (k: OneriKart[]): OzetSayilar => { const b = k.filter((x) => x.karar === "BEKLIYOR"); return { yuksek: b.filter((x) => x.risk === "YUKSEK").length, orta: b.filter((x) => x.risk === "ORTA").length, dusuk: b.filter((x) => x.risk === "DUSUK").length, bekleyen: b.length }; };

/** Güncel sürüm + alanları + öneri kartları (yalnız güncel sürümün önerileri) + sürüm geçmişi. Yazma yetkisi gerekmez (okuma). */
export async function planDurumu(): Promise<PlanDurumu> {
  const siteId = await aktifSiteId();
  const planlar = await db.yonetimPlani.findMany({ where: { siteId }, orderBy: { surum: "desc" } });
  const guncel = planlar[0] ?? null;
  if (!guncel) return { guncel: null, alanlar: null, belge: null, surumler: [], oneriler: [], ozet: { yuksek: 0, orta: 0, dusuk: 0, bekleyen: 0 } };
  const belge = guncel.belgeId ? await db.siteBelgesi.findFirst({ where: { id: guncel.belgeId, siteId } }) : null;
  const ayar = await ayarOku(siteId);
  const satirlar = await db.yonetimPlaniOneri.findMany({ where: { siteId, planId: guncel.id } });
  const oneriler = siraliKartlar(satirlar.map((s) => kartla(s, guncel.id, ayar)));
  return {
    guncel: planOzetle(guncel), alanlar: JSON.parse(guncel.alanlarJson) as PlanAlanlari,
    belge: belge ? { id: belge.id, baslik: belge.baslik, tarih: iso(belge.tarih), uzanti: path.extname(belge.dosyaYolu).slice(1) } : null,
    surumler: planlar.map(planOzetle), oneriler, ozet: ozetSayilar(oneriler),
  };
}

/** Belirli (eski) sürümün alanları ve kartları: yalnız okuma. */
export async function planSurumu(surum: number): Promise<{ plan: PlanOzet; alanlar: PlanAlanlari; oneriler: OneriKart[] } | null> {
  const siteId = await aktifSiteId();
  const p = await db.yonetimPlani.findFirst({ where: { siteId, surum } });
  if (!p) return null;
  const son = await db.yonetimPlani.findFirst({ where: { siteId }, orderBy: { surum: "desc" }, select: { id: true } });
  const ayar = await ayarOku(siteId);
  const s = await db.yonetimPlaniOneri.findMany({ where: { siteId, planId: p.id } });
  return { plan: planOzetle(p), alanlar: JSON.parse(p.alanlarJson) as PlanAlanlari, oneriler: siraliKartlar(s.map((x) => kartla(x, son?.id ?? null, ayar))) };
}

// ---------------------------------------------------------------- yükleme
function bicimDogrula(ad: string, b: Buffer): string {
  const uz = path.extname(ad).slice(1).toLowerCase();
  if (!(UZANTILAR as readonly string[]).includes(uz)) throw new FinansHatasi("Yalnız PDF, DOCX veya JPG dosyası yüklenebilir.");
  const pdf = b.subarray(0, 5).toString("latin1") === "%PDF-";
  const zip = b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
  const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const uyumlu = (uz === "pdf" && pdf) || (uz === "docx" && zip) || ((uz === "jpg" || uz === "jpeg") && jpg);
  if (!uyumlu) throw new FinansHatasi("Dosya içeriği uzantısıyla uyuşmuyor; geçerli bir PDF, DOCX veya JPG yükleyin.");
  return uz === "jpeg" ? "jpg" : uz;
}
/** Plan dosyaları <kök>/yonetim-planlari/<siteId>/<uuid>.<uzantı>. Kök: YONETIM_PLANI_KOK, yoksa veritabanı dosyasının klasörü (pilot: /data). */
export const planKoku = () => (process.env.YONETIM_PLANI_KOK ? path.resolve(process.env.YONETIM_PLANI_KOK) : path.dirname(dbYolu));

/** Plan dosyasını sunucuda saklar (SiteBelgesi tur=YONETIM_PLANI, sakineAcik=false). Yeni sürüm oluşturmaz; alanlariKaydet belgeId ile bağlar. */
export async function planYukle(fd: FormData): Promise<{ belge: BelgeBilgisi }> {
  const siteId = await aktifSiteId();
  const dosya = fd.get("dosya");
  if (!(dosya instanceof File)) throw new FinansHatasi("Dosya seçilmedi.");
  if (dosya.size === 0) throw new FinansHatasi("Dosya boş.");
  if (dosya.size > YP_MAKS_BOYUT) throw new FinansHatasi(`Dosya çok büyük (en çok ${YP_MAKS_BOYUT / 1024 / 1024} MB).`);
  const tampon = Buffer.from(await dosya.arrayBuffer());
  const uz = bicimDogrula(dosya.name, tampon);
  const goreli = `yonetim-planlari/${siteId}/${randomUUID()}.${uz}`;
  const tam = path.join(planKoku(), goreli);
  await mkdir(path.dirname(tam), { recursive: true, mode: 0o700 });
  await writeFile(tam, tampon, { mode: 0o600 });
  const bugunTarih = new Date(`${bugun()}T00:00:00.000Z`);
  const kullanici = await kim();
  try {
    const b = await db.siteBelgesi.create({ data: { siteId, tur: YONETIM_PLANI_TUR, baslik: `Yönetim planı (${bugun()})`, tarih: bugunTarih, dosyaYolu: goreli, sakineAcik: false } });
    await db.denetimIzi.create({ data: { siteId, tablo: "SiteBelgesi", kayitId: b.id, islem: "OLUSTUR", kullanici, sonraki: JSON.stringify({ tur: YONETIM_PLANI_TUR, uzanti: uz, boyutByte: dosya.size, sakineAcik: false }), neden: "Yönetim planı yüklendi" } });
    return { belge: { id: b.id, baslik: b.baslik, tarih: iso(b.tarih), uzanti: uz } };
  } catch (e) { await unlink(tam).catch(() => undefined); throw e; }
}

// ---------------------------------------------------------------- alan kaydet / kontrol
async function kontrolYaz(siteId: string, plan: { id: string; surum: number; alanlarJson: string }, kullanici: string): Promise<OneriKart[]> {
  const alanlar = JSON.parse(plan.alanlarJson) as PlanAlanlari;
  const daireSayisi = await db.daire.count({ where: { siteId } });
  const uyarilar = kontrolListesi(alanlar, { daireSayisi, bugun: bugun() });
  const mevcut = new Set((await db.yonetimPlaniOneri.findMany({ where: { siteId, planId: plan.id }, select: { kuralKodu: true } })).map((x) => x.kuralKodu));
  for (const u of uyarilar) {
    if (mevcut.has(u.kod)) continue; // verilmiş karar ezilmez
    await db.yonetimPlaniOneri.create({ data: {
      siteId, planId: plan.id, kuralKodu: u.kod, risk: u.risk, alanKodu: u.alanKodu, ayarAlani: u.oneri?.ayarAlani ?? null, oneriDegeri: u.oneri ? String(u.oneri.deger) : null,
      desteklenir: !!u.oneri && u.oneri.desteklenir && destekAyarMi(u.oneri.ayarAlani) && u.yalnizBilgi !== true, uyariJson: JSON.stringify(u),
    } });
  }
  await db.yonetimPlani.updateMany({ where: { id: plan.id, siteId, durum: "TASLAK" }, data: { durum: "KONTROL_EDILDI" } });
  const o = uyariOzet(uyarilar);
  await db.denetimIzi.create({ data: { siteId, tablo: "YonetimPlani", kayitId: plan.id, islem: "DUZELT", kullanici, sonraki: JSON.stringify({ surum: plan.surum, kontrol: o }), neden: "Yönetim planı kontrol listesi çalıştırıldı" } });
  const ayar = await ayarOku(siteId);
  return siraliKartlar((await db.yonetimPlaniOneri.findMany({ where: { siteId, planId: plan.id } })).map((s) => kartla(s, plan.id, ayar)));
}

/** Yeni sürüm kaydeder (eski sürümler ARSIV'e alınır, silinmez) ve kontrol listesini çalıştırıp önerileri yazar. */
export async function alanlariKaydet(girdi: { alanlar: unknown; belgeId?: string | null }): Promise<{ plan: PlanOzet; oneriler: OneriKart[]; ozet: OzetSayilar }> {
  const siteId = await aktifSiteId();
  const alanlar = alanlariDogrula(girdi.alanlar);
  const kullanici = await kim();
  const onceki = await db.yonetimPlani.findFirst({ where: { siteId }, orderBy: { surum: "desc" } });
  let belgeId: string | null = onceki?.belgeId ?? null;
  if (girdi.belgeId !== undefined) {
    if (girdi.belgeId === null) belgeId = null;
    else {
      const b = await db.siteBelgesi.findFirst({ where: { id: String(girdi.belgeId), siteId, tur: YONETIM_PLANI_TUR }, select: { id: true } });
      if (!b) throw new FinansHatasi("Plan belgesi bulunamadı.");
      belgeId = b.id;
    }
  }
  const alanlarJson = JSON.stringify(alanlar);
  let plan;
  try {
    plan = await db.$transaction(async (tx) => {
      const son = await tx.yonetimPlani.findFirst({ where: { siteId }, orderBy: { surum: "desc" }, select: { surum: true } });
      await tx.yonetimPlani.updateMany({ where: { siteId, durum: { not: "ARSIV" } }, data: { durum: "ARSIV" } });
      const p = await tx.yonetimPlani.create({ data: { siteId, belgeId, surum: (son?.surum ?? 0) + 1, alanlarJson, kaynak: "MANUEL", durum: "TASLAK", olusturan: kullanici } });
      await tx.denetimIzi.create({ data: { siteId, tablo: "YonetimPlani", kayitId: p.id, islem: "OLUSTUR", kullanici, onceki: onceki ? JSON.stringify({ surum: onceki.surum }) : null, sonraki: JSON.stringify({ surum: p.surum, belgeId, alanlar }), neden: "Yönetim planı alanları kaydedildi (yeni sürüm)" } });
      return p;
    }, { timeout: 30_000, maxWait: 10_000 });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw new FinansHatasi("Plan aynı anda başka bir yerde kaydedildi; sayfayı yenileyip tekrar deneyin.");
    throw e;
  }
  const oneriler = await kontrolYaz(siteId, plan, kullanici);
  return { plan: planOzetle((await db.yonetimPlani.findFirstOrThrow({ where: { id: plan.id, siteId } }))), oneriler, ozet: ozetSayilar(oneriler) };
}

/** Güncel sürümü yeniden kontrol eder (kural/ayar değiştiyse yeni kartlar eklenir; karar verilmiş kartlar korunur). */
export async function kontrolEt(): Promise<{ plan: PlanOzet; oneriler: OneriKart[]; ozet: OzetSayilar }> {
  const siteId = await aktifSiteId();
  const p = await db.yonetimPlani.findFirst({ where: { siteId }, orderBy: { surum: "desc" } });
  if (!p) throw new FinansHatasi("Önce plan alanlarını kaydedin.");
  const oneriler = await kontrolYaz(siteId, p, await kim());
  return { plan: planOzetle(await db.yonetimPlani.findFirstOrThrow({ where: { id: p.id, siteId } })), oneriler, ozet: ozetSayilar(oneriler) };
}

// ---------------------------------------------------------------- karar: uygula / yoksay
function ayarDegeriDogrula(alan: DestekAyar, deger: string, dayanak: string | undefined): string {
  switch (alan) {
    case "gecikmeOraniAylik": {
      const n = oranNormallestir(deger.trim());
      if (!n) throw new FinansHatasi("Gecikme oranı 0'dan büyük, en çok 1 (%100) olmalı.");
      return n;
    }
    case "gecikmeYontemi":
      if (deger !== "GUN_BAZLI" && deger !== "TAM_AY") throw new FinansHatasi("Gecikme yöntemi geçersiz.");
      if (deger === "TAM_AY" && (!dayanak || dayanak.trim().length < 5)) throw new FinansHatasi("Tam ay yöntemi için plan/kurul dayanağı (en az 5 karakter) zorunludur.");
      return deger;
    case "tazminatSirasi":
      if (deger !== "TAZMINAT_ONCE" && deger !== "ANAPARA_ONCE") throw new FinansHatasi("Tazminat sırası geçersiz.");
      return deger;
    case "mahsupSirasi":
      if (deger !== "ESKI_BORC_ONCE" && deger !== "KALEM_SIRASI") throw new FinansHatasi("Mahsup sırası geçersiz.");
      return deger;
  }
}

async function bekleyenOneri(siteId: string, oneriId: unknown): Promise<OneriSatir> {
  if (typeof oneriId !== "string" || !oneriId) throw new FinansHatasi("Öneri bulunamadı.");
  const o = await db.yonetimPlaniOneri.findFirst({ where: { id: oneriId, siteId } }); // siteId zorunlu: başka sitenin önerisi "bulunamadı"
  if (!o) throw new FinansHatasi("Öneri bulunamadı.");
  if (o.karar !== "BEKLIYOR") throw new FinansHatasi("Bu öneriye zaten karar verildi; karar geri alınamaz.");
  return o;
}

/** Yönetici "Uygula" der: yalnız desteklenen SiteAyar alanı; eski/yeni değer + kural kodu DenetimIzi'nde. `beklenenMevcut`: ekranın gösterdiği eski değer (farklıysa reddedilir). */
export async function oneriUygula(oneriId: string, sec: { beklenenMevcut?: string; dayanak?: string } = {}): Promise<UygulaSonucu> {
  const siteId = await aktifSiteId();
  const o = await bekleyenOneri(siteId, oneriId);
  const u = JSON.parse(o.uyariJson) as Uyari;
  const son = await db.yonetimPlani.findFirst({ where: { siteId }, orderBy: { surum: "desc" }, select: { id: true, surum: true } });
  if (!son || son.id !== o.planId) throw new FinansHatasi("Bu öneri eski plan sürümüne ait; güncel sürümün önerilerini kullanın.");
  if (u.yalnizBilgi || !u.oneri) throw new FinansHatasi("Bu kart yalnız bilgidir; uygulanacak ayar yok.");
  if (!o.desteklenir || !u.oneri.desteklenir || !destekAyarMi(u.oneri.ayarAlani)) throw new FinansHatasi("Bu öneri otomatik uygulanamaz (desteklenmiyor, elle yapın); ayar değişmedi.");
  const alan: DestekAyar = u.oneri.ayarAlani;
  const dayanak = sec.dayanak?.trim();
  const yeni = ayarDegeriDogrula(alan, String(u.oneri.deger), dayanak);
  const kullanici = await kim();
  const uyarilar: string[] = [];
  const mevcutOnce = await db.$transaction(async (tx) => {
    const ayar = await tx.siteAyar.findUnique({ where: { siteId } });
    if (!ayar) throw new FinansHatasi("Site ayarı bulunamadı.");
    const mevcut = String((ayar as unknown as Record<string, unknown>)[alan]);
    if (sec.beklenenMevcut !== undefined && sec.beklenenMevcut !== mevcut) throw new FinansHatasi(`Ayar bu arada değişmiş (şimdi: ${mevcut}). Önerileri yenileyip tekrar deneyin.`);
    const degisti = mevcut !== yeni;
    const g = await tx.yonetimPlaniOneri.updateMany({ where: { id: o.id, siteId, karar: "BEKLIYOR" }, data: { karar: "UYGULANDI", kararVeren: kullanici, kararTarihi: new Date(), gerekce: dayanak ? dayanak.slice(0, 300) : null } });
    if (g.count !== 1) throw new FinansHatasi("Öneri durumu değişti; yeniden deneyin.");
    if (degisti) {
      await tx.siteAyar.update({ where: { siteId }, data: { [alan]: yeni } });
      await tx.denetimIzi.create({ data: { siteId, tablo: "SiteAyar", kayitId: ayar.id, islem: "DUZELT", kullanici, onceki: JSON.stringify({ [alan]: mevcut }), sonraki: JSON.stringify({ [alan]: yeni, kuralKodu: o.kuralKodu, planSurum: son.surum, oneriId: o.id, ...(dayanak ? { dayanak } : {}) }), neden: `Yönetim planı önerisi uygulandı (${o.kuralKodu})` } });
      if (ayar.kilitTarihi) uyarilar.push(`Dönem kilidi ${iso(ayar.kilitTarihi)} tarihinde; ayar kilitli dönemlerin geçmiş hesaplarını da etkileyebilir (ONAY-25/26). Gerekirse düzeltme kurallarını izleyin.`);
    } else uyarilar.push("Ayar zaten bu değerdeydi; değişiklik yapılmadı.");
    await tx.denetimIzi.create({ data: { siteId, tablo: "YonetimPlaniOneri", kayitId: o.id, islem: "DUZELT", kullanici, onceki: JSON.stringify({ karar: "BEKLIYOR" }), sonraki: JSON.stringify({ karar: "UYGULANDI", kuralKodu: o.kuralKodu, ayarAlani: alan, eski: mevcut, yeni, degisti }), neden: "Öneri uygulandı" } });
    return mevcut;
  }, { timeout: 30_000, maxWait: 10_000 });
  const satir = await db.yonetimPlaniOneri.findFirstOrThrow({ where: { id: o.id, siteId } });
  const kart = kartla(satir, son.id, await ayarOku(siteId));
  return { oneri: kart, mevcutOnce, yeni, degisti: mevcutOnce !== yeni, uyarilar };
}

/** "Yoksay": ayar DEĞİŞMEZ; karar tek yönlü, DenetimIzi'ne yazılır. */
export async function oneriYoksay(oneriId: string, gerekce?: string): Promise<{ oneri: OneriKart }> {
  const siteId = await aktifSiteId();
  const o = await bekleyenOneri(siteId, oneriId);
  const kullanici = await kim();
  const g = (gerekce ?? "").trim().slice(0, 300) || null;
  await db.$transaction(async (tx) => {
    const r = await tx.yonetimPlaniOneri.updateMany({ where: { id: o.id, siteId, karar: "BEKLIYOR" }, data: { karar: "YOKSAYILDI", kararVeren: kullanici, kararTarihi: new Date(), gerekce: g } });
    if (r.count !== 1) throw new FinansHatasi("Öneri durumu değişti; yeniden deneyin.");
    await tx.denetimIzi.create({ data: { siteId, tablo: "YonetimPlaniOneri", kayitId: o.id, islem: "DUZELT", kullanici, onceki: JSON.stringify({ karar: "BEKLIYOR" }), sonraki: JSON.stringify({ karar: "YOKSAYILDI", kuralKodu: o.kuralKodu, gerekce: g }), neden: "Öneri yoksayıldı (ayar değişmedi)" } });
  }, { timeout: 30_000, maxWait: 10_000 });
  const son = await db.yonetimPlani.findFirst({ where: { siteId }, orderBy: { surum: "desc" }, select: { id: true } });
  return { oneri: kartla(await db.yonetimPlaniOneri.findFirstOrThrow({ where: { id: o.id, siteId } }), son?.id ?? null, await ayarOku(siteId)) };
}
