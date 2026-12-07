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
export async function siteListesi(o: { durum?: string; sirala?: SiteSirala } = {}, simdi = new Date()): Promise<SiteSatiri[]> {
  const [siteler, daireler, epostalar, bekleyen] = await Promise.all([
    db.site.findMany({ select: { id: true, ad: true, il: true, ilce: true, olusturma: true, pilot: true, abonelik: { select: { durum: true, planKodu: true, donem: true, denemeBitis: true, donemBitis: true, notPlatform: true } } } }),
    db.daire.groupBy({ by: ["siteId"], _count: { _all: true } }),
    yoneticiEpostalari(),
    db.odemeKaydi.groupBy({ by: ["siteId"], where: { durum: "BEKLIYOR" }, _count: { _all: true } }),
  ]);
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
    };
  });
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
