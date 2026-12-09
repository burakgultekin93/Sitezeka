// B6: platform paneli OKUMA katmanı. VERİ MİNİMİZASYONU (spec bölüm 8): yalnız site üst bilgisi + abonelik + ödeme kayıtları.
// Daire/kişi/finans tablolarından YALNIZ count/groupBy/max okunur; Kisi, DaireKisi, Cari, Tahakkuk satırı vb. select EDİLMEZ.
// Tek istisna: sitenin YONETICI rolündeki hesabın giriş e-postası (müşteri iletişimi; sakin değil).
import { Decimal } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { bugun, istanbulTarihi } from "@/lib/bugun";
import { abonelikDegerlendir, gunFarki, type AbonelikDurum } from "@/lib/abonelik";
import type { TutarOnerisi } from "@/lib/platform/fiyat";
import { daireSayilari, etkinIndirim, siteTutarOnerisi, type AktifIndirim, type SiteFiyati } from "@/lib/abonelik-fiyat";

export const DURUMLAR: readonly AbonelikDurum[] = ["DENEME", "AKTIF", "SURESI_DOLDU", "ASKIDA", "IPTAL", "PILOT"];
export const DURUM_ADI: Record<AbonelikDurum, string> = { DENEME: "Deneme", AKTIF: "Aktif", SURESI_DOLDU: "Süresi doldu", ASKIDA: "Askıda", IPTAL: "İptal", PILOT: "Pilot" };


interface AbonelikHam { durum: AbonelikDurum; denemeBitis: Date | null; donemBitis: Date | null; notPlatform: string | null }
function degerlendir(a: AbonelikHam | null, simdi: Date) {
  if (!a) return { durum: null as AbonelikDurum | null, kalanGun: null as number | null };
  const d = abonelikDegerlendir({ durum: a.durum, denemeBitis: a.denemeBitis, donemBitis: a.donemBitis, notPlatform: a.notPlatform }, bugun(simdi));
  return { durum: d.etkinDurum as AbonelikDurum | null, kalanGun: d.kalanGun };
}

export interface PlatformOzet {
  toplamSite: number;
  durumSayilari: Record<AbonelikDurum, number>;
  aboneliksiz: number;
  buAyYeniKayit: number;
  bekleyenOdeme: number;
  buAyOnaylananKurus: number;
}

/** İstanbul takvim ayının [başı, sonraki ay başı) aralığı (İstanbul sabit UTC+3). */
function ayAraligi(simdi: Date): { bas: Date; son: Date } {
  const [y, m] = istanbulTarihi(simdi).split("-").map(Number) as [number, number];
  const iso = (yy: number, mm: number) => new Date(`${yy}-${String(mm).padStart(2, "0")}-01T00:00:00+03:00`);
  return { bas: iso(y, m), son: m === 12 ? iso(y + 1, 1) : iso(y, m + 1) };
}

export async function platformOzet(simdi = new Date()): Promise<PlatformOzet> {
  const { bas, son } = ayAraligi(simdi);
  const [toplam, ablar, yeni, bekleyen, onayli] = await Promise.all([
    db.site.count(),
    db.abonelik.findMany({ select: { durum: true, denemeBitis: true, donemBitis: true, notPlatform: true } }),
    db.site.count({ where: { olusturma: { gte: bas, lt: son } } }),
    db.odemeKaydi.count({ where: { durum: "BEKLIYOR" } }),
    db.odemeKaydi.findMany({ where: { durum: "ONAYLANDI", onayTarihi: { gte: bas, lt: son } }, select: { tutarKurus: true } }),
  ]);
  const sayi = Object.fromEntries(DURUMLAR.map((d) => [d, 0])) as Record<AbonelikDurum, number>;
  for (const a of ablar) { const d = degerlendir(a, simdi).durum; if (d) sayi[d]++; }
  const tutar = onayli.reduce((t, o) => t.plus(o.tutarKurus), new Decimal(0)).toNumber();
  return { toplamSite: toplam, durumSayilari: sayi, aboneliksiz: toplam - ablar.length, buAyYeniKayit: yeni, bekleyenOdeme: bekleyen, buAyOnaylananKurus: tutar };
}

export interface SiteSatiri {
  id: string; ad: string; il: string | null; ilce: string | null; daireSayisi: number; kayitTarihi: string; uyeGun: number;
  durum: AbonelikDurum | null; planKodu: string | null; donem: string | null; pilot: boolean;
  bitis: string | null; kalanGun: number | null; yoneticiEposta: string[]; bekleyenOdeme: number;
  /** PL-G: sitedeki kullanıcı rolü sayısı ve yöneticilerin en son girişi (ISO). */
  kullaniciSayisi: number; sonGiris: string | null;
}

async function yoneticiEpostalari(siteIdler?: string[]): Promise<Map<string, string[]>> {
  const r = await db.kullaniciRol.findMany({
    where: { rol: "YONETICI", ...(siteIdler ? { siteId: { in: siteIdler } } : {}) },
    select: { siteId: true, kullanici: { select: { girisEposta: true } } },
  });
  const m = new Map<string, string[]>();
  for (const x of r) { const e = x.kullanici.girisEposta; if (e) m.set(x.siteId, [...(m.get(x.siteId) ?? []), e]); }
  return m;
}

export type SiteSirala = "kayit" | "ad" | "kalan";
export async function siteListesi(o: { durum?: string; sirala?: SiteSirala; ara?: string } = {}, simdi = new Date()): Promise<SiteSatiri[]> {
  const [siteler, daireler, epostalar, bekleyen, roller] = await Promise.all([
    db.site.findMany({ select: { id: true, ad: true, il: true, ilce: true, olusturma: true, pilot: true, abonelik: { select: { durum: true, planKodu: true, donem: true, denemeBitis: true, donemBitis: true, notPlatform: true } } } }),
    db.daire.groupBy({ by: ["siteId"], _count: { _all: true } }),
    yoneticiEpostalari(),
    db.odemeKaydi.groupBy({ by: ["siteId"], where: { durum: "BEKLIYOR" }, _count: { _all: true } }),
    db.kullaniciRol.findMany({ select: { siteId: true, rol: true, kullanici: { select: { sonGiris: true } } } }),
  ]);
  const ksay = new Map<string, number>();
  const sgiris = new Map<string, string>();
  for (const r of roller) {
    ksay.set(r.siteId, (ksay.get(r.siteId) ?? 0) + 1);
    const g = r.kullanici.sonGiris?.toISOString();
    if (r.rol === "YONETICI" && g && g > (sgiris.get(r.siteId) ?? "")) sgiris.set(r.siteId, g);
  }
  const dsay = new Map(daireler.map((d) => [d.siteId, d._count._all]));
  const bsay = new Map(bekleyen.map((d) => [d.siteId, d._count._all]));
  const bugunT = istanbulTarihi(simdi);
  let satirlar: SiteSatiri[] = siteler.map((s) => {
    const a = s.abonelik;
    const d = degerlendir(a, simdi);
    const bitis = a ? (a.durum === "DENEME" || (a.durum === "SURESI_DOLDU" && !a.donemBitis) ? a.denemeBitis : a.donemBitis) : null;
    return {
      id: s.id, ad: s.ad, il: s.il, ilce: s.ilce, daireSayisi: dsay.get(s.id) ?? 0, kayitTarihi: s.olusturma.toISOString(),
      uyeGun: Math.max(0, gunFarki(istanbulTarihi(s.olusturma), bugunT)), durum: d.durum, planKodu: a?.planKodu ?? null, donem: a?.donem ?? null, pilot: s.pilot,
      bitis: bitis?.toISOString() ?? null, kalanGun: d.kalanGun, yoneticiEposta: epostalar.get(s.id) ?? [], bekleyenOdeme: bsay.get(s.id) ?? 0,
      kullaniciSayisi: ksay.get(s.id) ?? 0, sonGiris: sgiris.get(s.id) ?? null,
    };
  });
  const ara = o.ara?.trim().toLocaleLowerCase("tr");
  if (ara) satirlar = satirlar.filter((s) => [s.ad, s.il, s.ilce, ...s.yoneticiEposta].some((v) => v?.toLocaleLowerCase("tr").includes(ara)));
  if (o.durum && (DURUMLAR as readonly string[]).includes(o.durum)) satirlar = satirlar.filter((s) => s.durum === o.durum);
  const sirala = o.sirala ?? "kayit";
  satirlar.sort(sirala === "ad" ? (a, b) => a.ad.localeCompare(b.ad, "tr") : sirala === "kalan" ? (a, b) => (a.kalanGun ?? 9999) - (b.kalanGun ?? 9999) : (a, b) => b.kayitTarihi.localeCompare(a.kayitTarihi));
  return satirlar;
}

export interface OdemeSatiri {
  id: string; siteId: string; siteAd: string; tutarKurus: number; kdvKurus: number; yontem: string; bildirimTarihi: string; havaleTarihi: string | null;
  aciklamaKodu: string | null; dekontNo: string | null; faturaNo: string | null; durum: string; redNedeni: string | null; onayTarihi: string | null;
  planKodu: string; donem: string; daireSayisi: number; oneri: TutarOnerisi;
  /** Bildirilen tutar (KDV'li ya da KDV'siz okunuş) önerilen aylık/yıllık tutarlardan hiçbirine eşit değil. */
  tutarUyusmuyor: boolean;
  /** Onay formunda önerilen dönem: tutar yıllık öneriye uyuyorsa YILLIK, değilse aboneliğin dönemi. */
  donemOnerisi: "AYLIK" | "YILLIK";
}

async function odemeSatirlari(where: { durum?: "BEKLIYOR" | "ONAYLANDI" | "REDDEDILDI"; siteId?: string }, take: number): Promise<OdemeSatiri[]> {
  const kayitlar = await db.odemeKaydi.findMany({
    where, orderBy: { bildirimTarihi: "desc" }, take,
    include: { site: { select: { ad: true } }, abonelik: { select: { planKodu: true, donem: true } } },
  });
  const onbellek = new Map<string, { oneri: TutarOnerisi; n: number }>();
  const out: OdemeSatiri[] = [];
  for (const k of kayitlar) {
    if (!onbellek.has(k.siteId)) {
      const [t, d] = await Promise.all([siteTutarOnerisi(k.siteId, new Date(), k.abonelik.planKodu), daireSayilari(k.siteId)]);
      onbellek.set(k.siteId, { oneri: { aylikKurus: t.aylikKurus, yillikKurus: t.yillikKurus }, n: d.faturalanan });
    }
    const { oneri, n } = onbellek.get(k.siteId)!;
    const adaylar = [oneri.aylikKurus, oneri.yillikKurus].filter((x): x is number => x !== null);
    const uyus = adaylar.length === 0 || adaylar.some((x) => x === k.tutarKurus || x === k.tutarKurus - k.kdvKurus);
    const yillikUyar = oneri.yillikKurus !== null && (oneri.yillikKurus === k.tutarKurus || oneri.yillikKurus === k.tutarKurus - k.kdvKurus);
    out.push({
      donemOnerisi: yillikUyar ? "YILLIK" : k.abonelik.donem === "YILLIK" ? "YILLIK" : "AYLIK",
      id: k.id, siteId: k.siteId, siteAd: k.site.ad, tutarKurus: k.tutarKurus, kdvKurus: k.kdvKurus, yontem: k.yontem, bildirimTarihi: k.bildirimTarihi.toISOString(),
      havaleTarihi: k.havaleTarihi?.toISOString() ?? null, aciklamaKodu: k.aciklamaKodu, dekontNo: k.dekontNo, faturaNo: k.faturaNo, durum: k.durum, redNedeni: k.redNedeni,
      onayTarihi: k.onayTarihi?.toISOString() ?? null, planKodu: k.abonelik.planKodu, donem: k.abonelik.donem, daireSayisi: n, oneri, tutarUyusmuyor: !uyus,
    });
  }
  return out;
}

export const bekleyenOdemeler = () => odemeSatirlari({ durum: "BEKLIYOR" }, 200);

export interface GecmisSatiri { zaman: string; kaynak: "PLATFORM" | "SISTEM"; eylem: string; neden: string | null }
export interface SiteDetayi {
  site: { id: string; ad: string; il: string | null; ilce: string | null; unvan: string | null; vkn: string | null; vergiDairesi: string | null; kayitTarihi: string; uyeGun: number; pilot: boolean; durum: string; birimAdi: string };
  /** BT-1: Daire.tur dağılımı (KONUT/ISYERI/...). */
  bolumTurleri: Record<string, number>;
  abonelik: { durum: AbonelikDurum; kayitliDurum: string; planKodu: string; donem: string; denemeBitis: string | null; donemBitis: string | null; kalanGun: number | null; daireSayisiFiyatlanan: number | null; faturaDaireSayisi: number | null; notPlatform: string | null } | null;
  metrik: { daireSayisi: number; tahakkukAdedi: number; sonGiris: string | null };
  yoneticiEposta: string[];
  oneri: TutarOnerisi;
  /** B7: gerçek ve faturalanan daire yan yana; indirim ve net tutar ayrıntısı. */
  fatura: { gercekDaire: number; faturaDaire: number; gecersizKilindi: boolean; indirim: AktifIndirim | null; aylik: SiteFiyati | null; yillik: SiteFiyati | null };
  /** ONAY-48: sabitlenmiş fiyat (kilit); yoksa null. daireBasiKurus = kilitteki dönem fiyatı. */
  fiyatKilidi: { donem: string; daireBasiKurus: number; tabanKurus: number; tarih: string | null } | null;
  indirimGecmisi: { id: string; tur: string; yuzdeBp: number | null; sabitKurus: number | null; bitis: string | null; aciklama: string; olusturma: string; aktif: boolean; pasifTarihi: string | null; pasifNedeni: string | null }[];
  planlar: { kod: string; ad: string }[];
  odemeler: OdemeSatiri[];
  gecmis: GecmisSatiri[];
}

export async function siteDetayi(siteId: string, simdi = new Date()): Promise<SiteDetayi | null> {
  const s = await db.site.findUnique({ where: { id: siteId }, include: { abonelik: true } });
  if (!s) return null;
  const bolumGrup = await db.daire.groupBy({ by: ["tur"], where: { siteId }, _count: { _all: true } });
  const [daire, tahakkuk, giris, epostalar, platformIz, siteIz, planlar, odemeler] = await Promise.all([
    db.daire.count({ where: { siteId } }),
    db.tahakkuk.count({ where: { siteId } }),
    db.kullanici.aggregate({ _max: { sonGiris: true }, where: { roller: { some: { siteId, rol: "YONETICI" } } } }),
    yoneticiEpostalari([siteId]),
    db.platformIzi.findMany({ where: { hedefSiteId: siteId }, orderBy: { zaman: "desc" }, take: 50, select: { zaman: true, eylem: true, neden: true } }),
    db.denetimIzi.findMany({ where: { siteId, tablo: "Abonelik" }, orderBy: { zaman: "desc" }, take: 50, select: { zaman: true, islem: true, neden: true, kullanici: true } }),
    db.plan.findMany({ where: { aktif: true, kod: { not: "PILOT" } }, select: { kod: true, ad: true }, orderBy: { kod: "asc" } }),
    odemeSatirlari({ siteId }, 50),
  ]);
  const a = s.abonelik;
  const [tutar, dsay, indirimler] = await Promise.all([siteTutarOnerisi(siteId, simdi, a?.planKodu ?? "PROFESYONEL"), daireSayilari(siteId), db.siteIndirim.findMany({ where: { siteId }, orderBy: { olusturma: "desc" }, take: 20 })]);
  const d = a ? abonelikDegerlendir({ durum: a.durum, denemeBitis: a.denemeBitis, donemBitis: a.donemBitis, notPlatform: a.notPlatform }, bugun(simdi)) : null;
  const gecmis: GecmisSatiri[] = [
    ...platformIz.map((x) => ({ zaman: x.zaman.toISOString(), kaynak: "PLATFORM" as const, eylem: x.eylem, neden: x.neden })),
    // Sistem kaydı: kişi adı TAŞINMAZ (yalnız otomatik geçişler; platform eylemleri zaten PlatformIzi'nde).
    ...siteIz.filter((x) => x.kullanici === "sistem").map((x) => ({ zaman: x.zaman.toISOString(), kaynak: "SISTEM" as const, eylem: "OTOMATIK_GECIS", neden: x.neden })),
  ].sort((p, q) => q.zaman.localeCompare(p.zaman));
  return {
    site: { id: s.id, ad: s.ad, il: s.il, ilce: s.ilce, unvan: s.unvan, vkn: s.vkn, vergiDairesi: s.vergiDairesi, kayitTarihi: s.olusturma.toISOString(), uyeGun: Math.max(0, gunFarki(istanbulTarihi(s.olusturma), istanbulTarihi(simdi))), pilot: s.pilot, durum: s.durum, birimAdi: s.birimAdi },
    bolumTurleri: Object.fromEntries(bolumGrup.map((g) => [g.tur, g._count._all])),
    abonelik: a && d ? { durum: d.etkinDurum, kayitliDurum: a.durum, planKodu: a.planKodu, donem: a.donem, denemeBitis: a.denemeBitis?.toISOString() ?? null, donemBitis: a.donemBitis?.toISOString() ?? null, kalanGun: d.kalanGun, daireSayisiFiyatlanan: a.daireSayisiFiyatlanan, faturaDaireSayisi: a.faturaDaireSayisi, notPlatform: a.notPlatform } : null,
    metrik: { daireSayisi: daire, tahakkukAdedi: tahakkuk, sonGiris: giris._max.sonGiris?.toISOString() ?? null },
    yoneticiEposta: epostalar.get(siteId) ?? [],
    oneri: { aylikKurus: tutar.aylikKurus, yillikKurus: tutar.yillikKurus },
    fatura: { gercekDaire: dsay.gercek, faturaDaire: dsay.faturalanan, gecersizKilindi: dsay.gecersizKilindi, indirim: await etkinIndirim(siteId, simdi), aylik: tutar.aylik, yillik: tutar.yillik },
    fiyatKilidi: fiyatKilidiOzeti(a?.fiyatKilidiJson),
    indirimGecmisi: indirimler.map((i) => ({ id: i.id, tur: i.tur, yuzdeBp: i.yuzdeBp, sabitKurus: i.sabitKurus, bitis: i.bitis?.toISOString() ?? null, aciklama: i.aciklama, olusturma: i.olusturma.toISOString(), aktif: i.aktifSiteId !== null, pasifTarihi: i.pasifTarihi?.toISOString() ?? null, pasifNedeni: i.pasifNedeni })),
    planlar, odemeler, gecmis,
  };
}

function fiyatKilidiOzeti(j: string | null | undefined): { donem: string; daireBasiKurus: number; tabanKurus: number; tarih: string | null } | null {
  if (!j) return null;
  try { const k = JSON.parse(j); if (!Number.isInteger(k?.daireBasiKurus)) return null; return { donem: String(k.donem ?? ""), daireBasiKurus: k.daireBasiKurus, tabanKurus: k.tabanKurus ?? 0, tarih: k.kilitTarihi ?? null }; } catch { return null; }
}


// ---- PL-G: kontrol merkezi (yalnız okuma) ----
export interface DikkatSatiri { siteId: string; siteAd: string; tur: "GIRISSIZ" | "ASKIDA" | "SURESI_DOLDU" | "DENEME_BITIYOR"; metin: string }
export interface PlatformKontrol {
  toplamBolum: number; toplamKullanici: number; son7GunGiris: number;
  dikkat: DikkatSatiri[];
  yedek: { mesaj: string; eski: boolean } | null;
  sonIslemler: { zaman: string; eylem: string; siteId: string | null; siteAd: string | null; yapan: string; neden: string | null }[];
}

/** YEDEK_DIZIN tanımlıysa son yedeğin yaşı (pilot:yedek-yas ile aynı ad kalıbı ve 26 saat eşiği). Tanımsızsa null: uyarı üretilmez. */
async function yedekDurumu(simdi: Date): Promise<{ mesaj: string; eski: boolean } | null> {
  const dizin = process.env.YEDEK_DIZIN;
  if (!dizin) return null;
  try {
    const { readdir } = await import("node:fs/promises");
    let en: Date | null = null;
    for (const ad of await readdir(dizin)) {
      const m = ad.match(/^sitezeka-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z\.db\.gz\.enc$/);
      if (!m) continue;
      const z = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!, +m[6]!));
      if (!en || z > en) en = z;
    }
    if (!en) return { mesaj: "Yedek klasöründe hiç yedek yok.", eski: true };
    const saat = Math.round(((simdi.getTime() - en.getTime()) / 3_600_000) * 10) / 10;
    return saat > 26 ? { mesaj: `Son yedek ${saat} saat önce alındı (eşik 26 saat).`, eski: true } : { mesaj: `Son yedek ${saat} saat önce.`, eski: false };
  } catch { return { mesaj: "Yedek klasörü okunamadı.", eski: true }; }
}

export async function platformKontrol(simdi = new Date()): Promise<PlatformKontrol> {
  const yediGun = new Date(simdi.getTime() - 7 * 86_400_000);
  const [toplamBolum, toplamKullanici, son7GunGiris, siteler, izler, yedek] = await Promise.all([
    db.daire.count(),
    db.kullanici.count({ where: { aktif: true } }),
    db.kullanici.count({ where: { sonGiris: { gte: yediGun } } }),
    siteListesi({}, simdi),
    db.platformIzi.findMany({ orderBy: { zaman: "desc" }, take: 8, select: { zaman: true, eylem: true, hedefSiteId: true, neden: true, platformKullaniciId: true } }),
    yedekDurumu(simdi),
  ]);
  const dikkat: DikkatSatiri[] = [];
  for (const s of siteler) {
    if (s.durum === "ASKIDA") { dikkat.push({ siteId: s.id, siteAd: s.ad, tur: "ASKIDA", metin: "Site askıda." }); continue; }
    if (s.durum === "IPTAL") continue;
    if (s.durum === "SURESI_DOLDU") dikkat.push({ siteId: s.id, siteAd: s.ad, tur: "SURESI_DOLDU", metin: "Abonelik süresi doldu." });
    else if ((s.durum === "DENEME") && s.kalanGun !== null && s.kalanGun <= 3) dikkat.push({ siteId: s.id, siteAd: s.ad, tur: "DENEME_BITIYOR", metin: s.kalanGun === 0 ? "Deneme bugün bitiyor." : `Deneme ${s.kalanGun} gün sonra bitiyor.` });
    const gun = s.sonGiris ? gunFarki(istanbulTarihi(new Date(s.sonGiris)), istanbulTarihi(simdi)) : null;
    if (gun === null && s.uyeGun >= 14) dikkat.push({ siteId: s.id, siteAd: s.ad, tur: "GIRISSIZ", metin: `Yönetici henüz hiç giriş yapmadı (${s.uyeGun} gündür üye).` });
    else if (gun !== null && gun >= 14) dikkat.push({ siteId: s.id, siteAd: s.ad, tur: "GIRISSIZ", metin: `Yönetici ${gun} gündür girişsiz.` });
  }
  const siteIdler = [...new Set(izler.map((i) => i.hedefSiteId).filter((x): x is string => !!x))];
  const yapanIdler = [...new Set(izler.map((i) => i.platformKullaniciId))];
  const [adlar, yapanlar] = await Promise.all([
    db.site.findMany({ where: { id: { in: siteIdler } }, select: { id: true, ad: true } }),
    db.kullanici.findMany({ where: { id: { in: yapanIdler } }, select: { id: true, ad: true } }),
  ]);
  const siteAd = new Map(adlar.map((x) => [x.id, x.ad]));
  const yapanAd = new Map(yapanlar.map((x) => [x.id, x.ad]));
  return {
    toplamBolum, toplamKullanici, son7GunGiris, dikkat, yedek,
    sonIslemler: izler.map((i) => ({ zaman: i.zaman.toISOString(), eylem: i.eylem, siteId: i.hedefSiteId, siteAd: i.hedefSiteId ? siteAd.get(i.hedefSiteId) ?? null : null, yapan: yapanAd.get(i.platformKullaniciId) ?? "Platform", neden: i.neden })),
  };
}

export const ROL_ADI: Record<string, string> = { YONETICI: "Yönetici", KURUL_UYESI: "Kurul üyesi", DENETCI: "Denetçi", SAKIN: "Sakin", KULLANICI: "Personel" };
export interface SiteKullanicisi { id: string; ad: string; telefon: string | null; eposta: string | null; rol: string; daire: string | null; aktif: boolean; sonGiris: string | null }
/** Burak tüm veriyi görmek ister (kısıt yok): sitenin tüm kullanıcı rolleri. */
export async function siteKullanicilari(siteId: string): Promise<SiteKullanicisi[]> {
  const r = await db.kullaniciRol.findMany({
    where: { siteId },
    select: { id: true, rol: true, daire: { select: { no: true, blok: { select: { ad: true } } } }, kullanici: { select: { ad: true, telefon: true, iletisimTelefon: true, girisEposta: true, eposta: true, aktif: true, sonGiris: true } } },
  });
  const sira: Record<string, number> = { YONETICI: 0, KURUL_UYESI: 1, DENETCI: 2, KULLANICI: 3, SAKIN: 4 };
  return r.map((x) => ({
    id: x.id, ad: x.kullanici.ad, telefon: x.kullanici.telefon ?? x.kullanici.iletisimTelefon, eposta: x.kullanici.girisEposta ?? x.kullanici.eposta, rol: x.rol,
    daire: x.daire ? `${x.daire.blok.ad}-${x.daire.no}` : null, aktif: x.kullanici.aktif, sonGiris: x.kullanici.sonGiris?.toISOString() ?? null,
  })).sort((a, b) => (sira[a.rol] ?? 9) - (sira[b.rol] ?? 9) || a.ad.localeCompare(b.ad, "tr"));
}
