// Hukuk işlemleri (V2-10): ihtar adayları, toplu ihtar, icra ön bilgi, vekâletname, antetli evrak, dosya aşaması.
// Rakamlar HESAP MOTORUNDAN (daireleriGetir -> bakiyeHesapla) gelir; belge üretimi borcu değiştirmez (salt okunur + HukukDosyasi/HukukBelgesi/DenetimIzi yazar).
// Tüm belgeler TASLAK — AVUKAT ONAYI BEKLİYOR. Ürün hiçbir şey göndermez / icra başlatmaz. ONAY-14: ihtar yalnız borçlu malike (kiracıya kopya YOK).
// Şablonlar: docs/hukuk/sablonlar/{ihtar-toplu,icra-takip-on-bilgi,vekaletname-genel-kurul}.md (K-01, K-19, K-20, K-23..K-29; hepsi DOĞRULANMADI).
import { createHash } from "node:crypto";
import { istanbulTarihi } from "@/lib/bugun";
import { blokGorunen, daireKodu } from "@/lib/daire-kod";
import { existsSync } from "node:fs";
import path from "node:path";
import { Decimal, gunFarki, ihtarKademesi, type IhtarKademe } from "@sitezeka/hesap";
import { belgeUretDetay, metindenDocx, sablonDoldur, type BelgeTuru, type BelgeVeri } from "@sitezeka/genel-kurul";
import { db } from "@/lib/db";
import { demoModuAcik } from "@/lib/oturum-imza";
import { BUGUN, daireleriGetir, siteGetir, type DaireOzet } from "./daireler";

export class HukukHatasi extends Error {
  constructor(m: string) { super(m); this.name = "HukukHatasi"; }
}

const KULLANICI = "yonetici";
export const SITE_ADRES = demoModuAcik() ? "Demo Mah. Örnek Sok. No:1 (sahte)" : ""; // pilot: site adresi kayıtlı değil; belgelerde boş alan bırakılır
const YONETICI_AD = demoModuAcik() ? "Demo Yönetici (sahte)" : "________________";
const YONETICI_UNVAN = "Site Yöneticisi";
const ILETISIM = demoModuAcik() ? "yonetim@ornek.test" : "________________";
const IBAN_SAHTE = "________"; // belgelerde IBAN yok: yönetici elle doldurur
const BOS = "________________";
const ADRES_BELGE = SITE_ADRES || BOS;
export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export type HukukAsamaKodu = "IHTAR" | "ICRA_HAZIRLIK" | "ICRADA" | "KAPANDI";

const iso = (d: Date) => istanbulTarihi(d);
const trTarih = (t: string) => t.split("-").reverse().join(".");
const tl = (kurus: number) => `${kurus < 0 ? "-" : ""}${String(Math.floor(Math.abs(kurus) / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(Math.abs(kurus) % 100).padStart(2, "0")}`;
const yuzde = (oran: string) => `%${new Decimal(oran).mul(100).toDecimalPlaces(2).toString().replace(".", ",")}`;
const tarihGecerli = (t: string) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(`${t}T00:00:00Z`));
const slug = (s: string) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const hash = (m: string) => createHash("sha256").update(m).digest("hex");

/** Şablon klasörü: Next (cwd=apps/web) ve tsx scriptleri (cwd=kök) için. */
function sablonDizini(): string {
  const env = process.env.SITEZEKA_SABLON_DIZINI; // test/duman: cwd hilesi kullanan scriptler için
  for (const a of [...(env ? [env] : []), path.resolve(process.cwd(), "../../docs/hukuk/sablonlar"), path.resolve(process.cwd(), "docs/hukuk/sablonlar")]) if (existsSync(a)) return a;
  throw new HukukHatasi("Hukuk şablon klasörü bulunamadı (docs/hukuk/sablonlar).");
}

// ---------------------------------------------------------------- borç anlık görüntüsü
export interface BorcSatiri {
  borcId: string; donem: string; kalem: string; kalemAd: string; vade: string;
  tutarKurus: number; odenenKurus: number; kalanAnaparaKurus: number; tazminatKurus: number; toplamKurus: number; gecikmeGun: number;
}
export interface BorcAnlik {
  hesapTarihi: string; daireKod: string;
  ayar: { gecikmeYontemi: string; gecikmeOraniAylik: string; gecikmeBolen: number; mahsupSirasi: string; tazminatSirasi: string };
  kalemler: BorcSatiri[];
  kalemOzeti: Record<string, { anaparaKurus: number; tazminatKurus: number; toplamKurus: number }>;
  toplamTutarKurus: number; toplamOdenenKurus: number; toplamAnaparaKurus: number; toplamTazminatKurus: number; genelToplamKurus: number;
}

interface Baglam {
  site: Awaited<ReturnType<typeof siteGetir>>;
  daireler: DaireOzet[];
  dbDaire: Map<string, { id: string; blok: string; no: string; arsaPayi: number; payda: number; malikler: string[]; kiraciVar: boolean }>;
  kalemAd: Map<string, string>;
}

async function baglamKur(): Promise<Baglam> {
  const site = await siteGetir();
  const [daireler, satirlar, kalemler] = await Promise.all([
    daireleriGetir(),
    db.daire.findMany({ where: { siteId: site.id }, include: { blok: true, kisiler: { where: { bitis: null }, include: { kisi: true } } } }),
    db.kalem.findMany({ where: { siteId: site.id } }),
  ]);
  const dbDaire: Baglam["dbDaire"] = new Map();
  for (const d of satirlar) {
    const blok = blokGorunen(d.blok.ad);
    dbDaire.set(daireKodu(d.blok.ad, d.no), {
      id: d.id, blok, no: d.no, arsaPayi: d.arsaPayi, payda: d.arsaPayiPayda,
      malikler: d.kisiler.filter((k) => k.rol === "MALIK").map((k) => k.kisi.ad), kiraciVar: d.kisiler.some((k) => k.rol === "KIRACI"),
    });
  }
  return { site, daireler, dbDaire, kalemAd: new Map(kalemler.map((k) => [k.kod, k.ad])) };
}

function borcAnlik(b: Baglam, d: DaireOzet): BorcAnlik {
  const ay = b.site.ayar!;
  const donem = new Map(d.borclar.map((x) => [x.id, x]));
  const kalemler: BorcSatiri[] = d.bakiye.borclar
    .filter((x) => x.toplamKurus > 0)
    .map((x) => {
      const o = donem.get(x.id);
      const tutar = o?.tutarKurus ?? x.anaparaKurus;
      return {
        borcId: x.id, donem: o?.donem ?? x.vade.slice(0, 7), kalem: x.kalem, kalemAd: b.kalemAd.get(x.kalem) ?? x.kalem, vade: x.vade,
        tutarKurus: tutar, odenenKurus: tutar - x.anaparaKurus, kalanAnaparaKurus: x.anaparaKurus, tazminatKurus: x.tazminatKurus, toplamKurus: x.toplamKurus,
        gecikmeGun: Math.max(0, gunFarki(x.vade, BUGUN)),
      };
    })
    .sort((x, y) => x.vade.localeCompare(y.vade) || x.kalem.localeCompare(y.kalem));
  const topla = (f: (s: BorcSatiri) => number) => kalemler.reduce((t, s) => t + f(s), 0);
  return {
    hesapTarihi: BUGUN, daireKod: d.id,
    ayar: { gecikmeYontemi: ay.gecikmeYontemi, gecikmeOraniAylik: ay.gecikmeOraniAylik, gecikmeBolen: ay.gecikmeBolen, mahsupSirasi: ay.mahsupSirasi, tazminatSirasi: ay.tazminatSirasi },
    kalemler,
    kalemOzeti: Object.fromEntries(Object.entries(d.bakiye.kalemBakiyeleri).filter(([, v]) => v.toplamKurus > 0)),
    toplamTutarKurus: topla((s) => s.tutarKurus), toplamOdenenKurus: topla((s) => s.odenenKurus),
    toplamAnaparaKurus: topla((s) => s.kalanAnaparaKurus), toplamTazminatKurus: topla((s) => s.tazminatKurus), genelToplamKurus: topla((s) => s.toplamKurus),
  };
}

// ---------------------------------------------------------------- hukuk durumu (daire listesi "icrada" işareti)
export interface DaireHukukDurumu { dosyaId: string; asama: HukukAsamaKodu; acilis: string; /** Durumun geldiği kayıt: eski HukukDosyasi ya da P1-7b IcraDosyasi. */ kaynak?: "HUKUK" | "ICRA" }

/**
 * Kapanmamış, iptal edilmemiş dosyası olan daireler (kod -> durum). Daire listesindeki "icrada" işareti: asama === "ICRADA".
 * İki kaynak birleşir: HukukDosyasi (AKTIF, KAPANDI değil) + IcraDosyasi (durum ACIK). Açık icra dosyası daireyi her zaman ICRADA yapar.
 */
/** Ceza (kural ihlali) hukuk dosyası olan daireler (kod -> dosya). Aidat hukuk işaretinden AYRI; UI sonra eklenecek. */
export async function daireCezaHukukDurumlari(): Promise<Map<string, { dosyaId: string; asama: HukukAsamaKodu; acilis: string }>> {
  const site = await siteGetir();
  const dosyalar = await db.hukukDosyasi.findMany({ where: { siteId: site.id, konu: "CEZA", durum: "AKTIF", tur: { not: "KAPANDI" } }, include: { daire: { include: { blok: true } } }, orderBy: { acilis: "asc" } });
  const m = new Map<string, { dosyaId: string; asama: HukukAsamaKodu; acilis: string }>();
  for (const d of dosyalar) m.set(`${daireKodu(d.daire.blok.ad, d.daire.no)}`, { dosyaId: d.id, asama: d.tur, acilis: iso(d.acilis) });
  return m;
}
export async function daireHukukDurumlari(): Promise<Map<string, DaireHukukDurumu>> {
  const site = await siteGetir();
  const dosyalar = await db.hukukDosyasi.findMany({ where: { siteId: site.id, konu: "AIDAT", durum: "AKTIF", tur: { not: "KAPANDI" } }, include: { daire: { include: { blok: true } } }, orderBy: { acilis: "asc" } });
  const m = new Map<string, DaireHukukDurumu>();
  for (const d of dosyalar) m.set(`${daireKodu(d.daire.blok.ad, d.daire.no)}`, { dosyaId: d.id, asama: d.tur, acilis: iso(d.acilis), kaynak: "HUKUK" });
  const icralar = await db.icraDosyasi.findMany({ where: { siteId: site.id, durum: "ACIK" }, include: { daire: { include: { blok: true } } }, orderBy: { acilis: "asc" } });
  for (const d of icralar) {
    const kod = `${daireKodu(d.daire.blok.ad, d.daire.no)}`;
    if (m.get(kod)?.asama === "ICRADA") continue; // zaten icrada (hukuk dosyası); ilk kayıt kalır
    m.set(kod, { dosyaId: d.id, asama: "ICRADA", acilis: iso(d.acilis), kaynak: "ICRA" });
  }
  return m;
}
export async function icradaDaireKodlari(): Promise<Set<string>> {
  return new Set([...(await daireHukukDurumlari())].filter(([, v]) => v.asama === "ICRADA").map(([k]) => k));
}

// ---------------------------------------------------------------- ihtar adayları
export interface IhtarAdayi {
  daireKod: string; malikAd: string; enEskiVade: string; gecikmeAy: number;
  anaparaKurus: number; tazminatKurus: number; toplamKurus: number; borc: BorcAnlik;
  hukukDurumu: DaireHukukDurumu | null; icrada: boolean;
  /** KR-19/20: öneri kademesi (aidat dönemleri üzerinden) ve eşik; "İhtar hazırla" her zaman açıktır (KR-21). */
  kademe: IhtarKademe; ihtarEsikKurus: number;
}

/**
 * Borçlu listesi (motor) içinden "başlamış ay" (vadesi geçmiş, kalan anaparası > 0 aidat dönemi; KR-20) en az `minAy` olan daireler; büyük borç önce.
 * minAy >= 3 iken tutar eşiği de aranır: kalan anapara >= ihtarEsikTutar (varsayılan 2 x son dönem aidatı; yalnız anapara).
 * // ONAY-18 (2026-12-04) onaylı varsayılan (Q-5)
 */
export async function ihtarAdaylari(secenek: { minAy?: number; minTutarKurus?: number } = {}): Promise<IhtarAdayi[]> {
  const minAy = secenek.minAy ?? 3;
  if (!Number.isInteger(minAy) || minAy < 0) throw new HukukHatasi("minAy 0 veya pozitif tam sayı olmalı.");
  const b = await baglamKur();
  const durum = await daireHukukDurumlari();
  const out: IhtarAdayi[] = [];
  for (const d of b.daireler) {
    const borc = borcAnlik(b, d);
    const acik = borc.kalemler.filter((k) => k.kalanAnaparaKurus > 0);
    if (!acik.length) continue;
    const enEski = acik.reduce((m, k) => (k.vade < m ? k.vade : m), acik[0]!.vade);
    const aidat = borc.kalemler.filter((k) => k.kalem === "AIDAT").map((k) => ({ vade: k.vade, tutarKurus: k.tutarKurus, kalanAnaparaKurus: k.kalanAnaparaKurus }));
    const kd = ihtarKademesi({ donemler: aidat, kalanTazminatKurus: borc.toplamTazminatKurus, hesapTarihi: BUGUN });
    const ay = kd.baslamisAy;
    if (ay < minAy) continue;
    if (minAy >= 3 && kd.toplamKalanAnaparaKurus < kd.ihtarEsikTutarKurus) continue;
    if (borc.genelToplamKurus < (secenek.minTutarKurus ?? 0)) continue;
    const hd = durum.get(d.id) ?? null;
    out.push({
      daireKod: d.id, malikAd: b.dbDaire.get(d.id)?.malikler.join("; ") || "—", enEskiVade: enEski, gecikmeAy: ay,
      anaparaKurus: borc.toplamAnaparaKurus, tazminatKurus: borc.toplamTazminatKurus, toplamKurus: borc.genelToplamKurus, borc,
      hukukDurumu: hd, icrada: hd?.asama === "ICRADA", kademe: kd.kademe, ihtarEsikKurus: kd.ihtarEsikTutarKurus,
    });
  }
  return out.sort((x, y) => y.toplamKurus - x.toplamKurus || x.daireKod.localeCompare(y.daireKod, "tr", { numeric: true }));
}

// ---------------------------------------------------------------- şablon verisi
const yontemMetni = (a: BorcAnlik["ayar"]) =>
  `${a.gecikmeYontemi === "TAM_AY" ? "tam ay bazlı" : "gün bazlı"} (aylık ${yuzde(a.gecikmeOraniAylik)}, bölen ${a.gecikmeBolen}; KMK m.20 atfı avukat teyidine tabidir)`;

function kalemSatirlari(borc: BorcAnlik, icra: boolean): BelgeVeri[] {
  // İhtar tablosunda "Anapara" = kalan anapara (ödemeler hesaptan düşülmüş); icra formunda ilk tutar + ödenen + kalan ayrı.
  return borc.kalemler.map((k) => ({
    donem: k.donem, kalem_ad: k.kalemAd, vade: trTarih(k.vade), anapara: tl(icra ? k.tutarKurus : k.kalanAnaparaKurus), gecikme_gun: String(k.gecikmeGun),
    tazminat: tl(k.tazminatKurus), satir_toplam: tl(k.toplamKurus), odenen: tl(k.odenenKurus), kalan_anapara: tl(k.kalanAnaparaKurus),
  }));
}

function ihtarVerisi(b: Baglam, borc: BorcAnlik, tarih: string, sonOdemeGunu: number, ihtarNo: string, yontem: string): BelgeVeri {
  const dd = b.dbDaire.get(borc.daireKod)!;
  return {
    site_adi: b.site.ad, site_adres: ADRES_BELGE, ihtar_tarihi: trTarih(tarih), ihtar_no: ihtarNo, gonderim_yontemi: yontem,
    muhatap_ad: dd.malikler.join("; "), muhatap_sifat: "Kat Maliki", blok: dd.blok, daire_kodu: borc.daireKod, malik_hitap: "Kat Maliki",
    // ONAY-14: kiracıya kopya yok.
    kiraciya_kopya: false, kiraci_ad: "",
    borc_dayanagi: "yönetim planı ve işletme projesi", dayanak_tarih_sayi: BOS,
    kalemler: kalemSatirlari(borc, false),
    toplam_anapara: tl(borc.toplamAnaparaKurus), toplam_tazminat: tl(borc.toplamTazminatKurus), genel_toplam: tl(borc.genelToplamKurus),
    hesap_tarihi: trTarih(borc.hesapTarihi), tazminat_yontemi_aciklama: yontemMetni(borc.ayar),
    kismi_odeme_var: borc.toplamOdenenKurus > 0, kismi_odeme_toplam: tl(borc.toplamOdenenKurus),
    odeme_suresi_gun: String(sonOdemeGunu), hesap_sahibi: b.site.ad, iban: IBAN_SAHTE, iletisim: ILETISIM,
    yonetici_ad: YONETICI_AD, yonetici_unvan: YONETICI_UNVAN, ekler: "borç dökümü",
  };
}

// ---------------------------------------------------------------- toplu ihtar
export interface IhtarBelgeOzeti {
  dosyaId: string; belgeId: string; daireKod: string; ihtarNo: string; dosyaAd: string; indirUrl: string; toplamKurus: number; uyarilar: string[]; hash: string;
}
export interface TopluIhtarSonucu {
  belgeler: IhtarBelgeOzeti[];
  /** Hepsi tek .docx (her ihtar ayrı sayfa). Paket (zip) yoktur. */
  birlesikUrl: string | null;
  atlanan: { daireKod: string; neden: string }[];
}

export async function topluIhtarOlustur(
  daireKodlari: string[],
  secenek: { tarih: string; sonOdemeGunu?: number; gonderimYontemi?: string },
): Promise<TopluIhtarSonucu> {
  if (!tarihGecerli(secenek.tarih)) throw new HukukHatasi("İhtar tarihi YYYY-AA-GG biçiminde olmalı.");
  const sonOdeme = secenek.sonOdemeGunu ?? 15;
  if (!Number.isInteger(sonOdeme) || sonOdeme < 1 || sonOdeme > 90) throw new HukukHatasi("Son ödeme günü 1-90 arasında tam sayı olmalı.");
  const kodlar = [...new Set(daireKodlari)];
  if (!kodlar.length) throw new HukukHatasi("En az bir daire seçin.");
  const b = await baglamKur();
  const siteId = b.site.id;
  const yil = secenek.tarih.slice(0, 4);
  let no = await db.hukukBelgesi.count({ where: { siteId, tur: "IHTAR" } });
  const belgeler: IhtarBelgeOzeti[] = [];
  const atlanan: TopluIhtarSonucu["atlanan"] = [];
  const metinler: string[] = [];

  for (const kod of kodlar) {
    const d = b.daireler.find((x) => x.id === kod);
    const dd = b.dbDaire.get(kod);
    if (!d || !dd) { atlanan.push({ daireKod: kod, neden: "Daire bulunamadı." }); continue; }
    const borc = borcAnlik(b, d);
    if (borc.genelToplamKurus <= 0) { atlanan.push({ daireKod: kod, neden: "Borç yok." }); continue; }
    if (!dd.malikler.length) { atlanan.push({ daireKod: kod, neden: "Aktif malik kaydı yok; ihtar muhatabı belirlenemedi." }); continue; }
    const mevcut = await db.hukukDosyasi.findFirst({ where: { siteId, daireId: dd.id, konu: "AIDAT", durum: "AKTIF", tur: { not: "KAPANDI" } } });
    if (mevcut && mevcut.tur !== "IHTAR") { atlanan.push({ daireKod: kod, neden: `Açık hukuk dosyası var (${mevcut.tur}); yeni ihtar üretilmedi.` }); continue; }

    const ihtarNo = `IHT-${yil}-${String(++no).padStart(4, "0")}`;
    const veri = ihtarVerisi(b, borc, secenek.tarih, sonOdeme, ihtarNo, secenek.gonderimYontemi ?? "taahhütlü mektup");
    const r = await belgeUretDetay("IHTAR", veri, { sablonDizini: sablonDizini() });
    const cari = await db.cariHesap.findFirst({ where: { siteId, daireId: dd.id, tur: "UYE_MALIK" } });
    const { dosya, belge } = await db.$transaction(async (tx) => {
      const dosya = mevcut ?? (await tx.hukukDosyasi.create({
        data: { siteId, daireId: dd.id, cariId: cari?.id ?? null, tur: "IHTAR", acilis: new Date(`${secenek.tarih}T00:00:00Z`), borcAnlik: JSON.stringify(borc) },
      }));
      const belge = await tx.hukukBelgesi.create({ data: { siteId, dosyaId: dosya.id, tur: "IHTAR", no: ihtarNo, icerikHash: hash(r.metin), metin: r.metin } });
      await tx.denetimIzi.create({
        data: {
          siteId, tablo: "HukukBelgesi", kayitId: belge.id, islem: "OLUSTUR", kullanici: KULLANICI,
          sonraki: JSON.stringify({ tur: "IHTAR", daire: kod, ihtarNo, dosyaId: dosya.id, genelToplamKurus: borc.genelToplamKurus, hash: hash(r.metin) }),
          neden: mevcut ? "İhtar yeniden üretildi (mevcut dosya)" : "İhtar taslağı üretildi; hukuk dosyası açıldı",
        },
      });
      return { dosya, belge };
    });
    metinler.push(r.metin);
    belgeler.push({
      dosyaId: dosya.id, belgeId: belge.id, daireKod: kod, ihtarNo, dosyaAd: `ihtar-${slug(kod)}-${secenek.tarih}.docx`,
      indirUrl: `/api/hukuk/belge/ihtar?id=${belge.id}`, toplamKurus: borc.genelToplamKurus, uyarilar: r.uyarilar, hash: hash(r.metin),
    });
  }
  return { belgeler, atlanan, birlesikUrl: belgeler.length ? `/api/hukuk/belge/ihtar-birlesik?ids=${belgeler.map((x) => x.belgeId).join(",")}` : null };
}

// ---------------------------------------------------------------- icra ön bilgi
export interface IcraOnBilgiSonucu { dosyaId: string; belgeId: string; dosyaAd: string; indirUrl: string; uyarilar: string[]; hash: string; asama: HukukAsamaKodu }

export async function icraOnBilgi(dosyaId: string): Promise<IcraOnBilgiSonucu> {
  const b = await baglamKur();
  const siteId = b.site.id;
  const dosya = await db.hukukDosyasi.findFirst({ where: { id: dosyaId, siteId }, include: { daire: { include: { blok: true } } } });
  if (!dosya || dosya.durum !== "AKTIF") throw new HukukHatasi("Hukuk dosyası bulunamadı.");
  if (dosya.tur === "KAPANDI") throw new HukukHatasi("Kapanmış dosya için icra ön bilgi formu üretilmez.");
  const kod = `${daireKodu(dosya.daire.blok.ad, dosya.daire.no)}`;
  const dd = b.dbDaire.get(kod)!;
  const borc = JSON.parse(dosya.borcAnlik) as BorcAnlik; // açılıştaki anlık görüntü: sonraki hareketler formu sessizce değiştirmez
  const onceki = await db.hukukBelgesi.findFirst({ where: { siteId, dosyaId, tur: "IHTAR" }, orderBy: { olusturma: "desc" } });
  const sira = (await db.hukukDosyasi.findMany({ where: { siteId }, orderBy: [{ acilis: "asc" }, { id: "asc" }], select: { id: true } })).findIndex((x) => x.id === dosyaId) + 1;
  const diger = dd.malikler.slice(1);
  const veri: BelgeVeri = {
    form_tarihi: trTarih(BUGUN), yonetici_ad: YONETICI_AD, site_adi: b.site.ad, alacakli_ad: b.site.ad, site_adres: ADRES_BELGE,
    on_kayit_no: `HD-${iso(dosya.acilis).slice(0, 4)}-${String(sira).padStart(4, "0")}`,
    borclu_ad: dd.malikler[0] ?? BOS, borclu_sifat: "Kat Maliki", blok: dd.blok, daire_kodu: kod,
    tapu_bilgisi: `${BOS} (yönetici/avukat tamamlar)`, borclu_adres: `${ADRES_BELGE}, ${dd.blok} Blok D:${dd.no}`,
    diger_sorumlular: diger.length ? diger.join("; ") : "Yok (kayıtlı tek malik)", kiraci_var_mi: dd.kiraciVar ? "Evet" : "Hayır",
    borc_dayanagi: "yönetim planı ve işletme projesi", proje_teblig_tarihi: BOS, proje_itiraz_durumu: BOS, proje_kesinlesme_tarihi: BOS, kurul_karar_tarih_sayi: BOS,
    ihtar_bilgisi: onceki ? `${onceki.no} — ${trTarih(iso(onceki.olusturma))} (üretim tarihi; gönderim/tebliğ bilgisini yönetici tamamlar)` : "İhtar kaydı yok",
    kalemler: kalemSatirlari(borc, true),
    toplam_anapara: tl(borc.toplamTutarKurus), toplam_odenen: tl(borc.toplamOdenenKurus), toplam_kalan_anapara: tl(borc.toplamAnaparaKurus),
    toplam_tazminat: tl(borc.toplamTazminatKurus), genel_toplam: tl(borc.genelToplamKurus),
    hesap_tarihi: trTarih(borc.hesapTarihi), tazminat_yontemi: borc.ayar.gecikmeYontemi, bolen: String(borc.ayar.gecikmeBolen), tazminat_orani: yuzde(borc.ayar.gecikmeOraniAylik),
    mahsup_sirasi: borc.ayar.mahsupSirasi, tazminat_sirasi: borc.ayar.tazminatSirasi, talepler: BOS,
  };
  const r = await belgeUretDetay("ICRA_ON_BILGI", veri, { sablonDizini: sablonDizini() });
  const sonuc = await db.$transaction(async (tx) => {
    const belge = await tx.hukukBelgesi.create({ data: { siteId, dosyaId, tur: "ICRA_ON_BILGI", icerikHash: hash(r.metin), metin: r.metin } });
    let asama: HukukAsamaKodu = dosya.tur;
    if (dosya.tur === "IHTAR") {
      asama = "ICRA_HAZIRLIK";
      await tx.hukukDosyasi.update({ where: { id: dosyaId }, data: { tur: asama } });
      await tx.denetimIzi.create({ data: { siteId, tablo: "HukukDosyasi", kayitId: dosyaId, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ tur: dosya.tur }), sonraki: JSON.stringify({ tur: asama }), neden: "İcra ön bilgi formu üretildi" } });
    }
    await tx.denetimIzi.create({ data: { siteId, tablo: "HukukBelgesi", kayitId: belge.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ tur: "ICRA_ON_BILGI", daire: kod, dosyaId, hash: hash(r.metin) }), neden: "İcra ön bilgi formu (avukata iletilecek taslak)" } });
    return { belge, asama };
  });
  return { dosyaId, belgeId: sonuc.belge.id, dosyaAd: `icra-on-bilgi-${slug(kod)}-${BUGUN}.docx`, indirUrl: `/api/hukuk/belge/icra-on-bilgi?id=${sonuc.belge.id}`, uyarilar: r.uyarilar, hash: hash(r.metin), asama: sonuc.asama };
}

// ---------------------------------------------------------------- dosya aşaması
const GECIS: Record<HukukAsamaKodu, HukukAsamaKodu[]> = { IHTAR: ["ICRA_HAZIRLIK", "ICRADA", "KAPANDI"], ICRA_HAZIRLIK: ["ICRADA", "KAPANDI"], ICRADA: ["KAPANDI"], KAPANDI: [] };

export async function durumGuncelle(dosyaId: string, asama: "ICRADA" | "KAPANDI", not: string, avukatAd?: string): Promise<{ dosyaId: string; onceki: HukukAsamaKodu; asama: HukukAsamaKodu }> {
  if (asama !== "ICRADA" && asama !== "KAPANDI") throw new HukukHatasi("Aşama ICRADA veya KAPANDI olmalı.");
  const siteId = (await siteGetir()).id;
  const dosya = await db.hukukDosyasi.findFirst({ where: { id: dosyaId, siteId } });
  if (!dosya || dosya.durum !== "AKTIF") throw new HukukHatasi("Hukuk dosyası bulunamadı.");
  if (!GECIS[dosya.tur].includes(asama)) throw new HukukHatasi(`${dosya.tur} aşamasından ${asama} aşamasına geçilemez (kapanan dosya yeniden açılmaz; yeni dosya açın).`);
  const n = not.trim();
  if (asama === "KAPANDI" && !n) throw new HukukHatasi("Dosyayı kapatmak için neden/not yazın (denetim izi).");
  await db.$transaction(async (tx) => {
    await tx.hukukDosyasi.update({ where: { id: dosyaId }, data: { tur: asama, not: n || dosya.not, ...(avukatAd?.trim() ? { avukatAd: avukatAd.trim() } : {}) } });
    await tx.denetimIzi.create({
      data: { siteId, tablo: "HukukDosyasi", kayitId: dosyaId, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ tur: dosya.tur, not: dosya.not, avukatAd: dosya.avukatAd }), sonraki: JSON.stringify({ tur: asama, not: n, avukatAd: avukatAd?.trim() ?? dosya.avukatAd }), neden: n || `Aşama: ${asama}` },
    });
  });
  return { dosyaId, onceki: dosya.tur, asama };
}

export interface HukukDosyaOzeti {
  id: string; daireKod: string; malikAd: string; /** AIDAT (ihtar/icra) | CEZA (kural ihlali cezası; KI-2) */ konu: string; asama: HukukAsamaKodu; acilis: string; avukatAd: string | null; not: string | null;
  borcAcilisKurus: number; belgeler: { id: string; tur: string; no: string | null; olusturma: string; hash: string; indirUrl: string }[];
}
export async function hukukDosyalari(): Promise<HukukDosyaOzeti[]> {
  const b = await baglamKur();
  const l = await db.hukukDosyasi.findMany({ where: { siteId: b.site.id, durum: "AKTIF" }, include: { daire: { include: { blok: true } }, belgeler: { orderBy: { olusturma: "asc" } } }, orderBy: { acilis: "desc" } });
  return l.map((d) => {
    const kod = `${daireKodu(d.daire.blok.ad, d.daire.no)}`;
    return {
      id: d.id, daireKod: kod, malikAd: b.dbDaire.get(kod)?.malikler.join("; ") || "—", konu: d.konu, asama: d.tur, acilis: iso(d.acilis), avukatAd: d.avukatAd, not: d.not,
      borcAcilisKurus: (JSON.parse(d.borcAnlik) as BorcAnlik).genelToplamKurus,
      belgeler: d.belgeler.map((x) => ({ id: x.id, tur: x.tur, no: x.no, olusturma: iso(x.olusturma), hash: x.icerikHash, indirUrl: `/api/hukuk/belge/${x.tur === "IHTAR" ? "ihtar" : "icra-on-bilgi"}?id=${x.id}` })),
    };
  });
}

// ---------------------------------------------------------------- docx çıktıları
export interface DocxCikti { buffer: Buffer; dosyaAd: string; uyarilar: string[] }

/** Kayıtlı belge (IHTAR | ICRA_ON_BILGI) docx. */
export async function kayitliBelgeDocx(belgeId: string, tur: "IHTAR" | "ICRA_ON_BILGI"): Promise<DocxCikti> {
  const siteId = (await siteGetir()).id;
  const x = await db.hukukBelgesi.findFirst({ where: { id: belgeId, siteId, tur }, include: { dosya: { include: { daire: { include: { blok: true } } } } } });
  if (!x) throw new HukukHatasi("Belge bulunamadı.");
  const kod = x.dosya ? `${daireKodu(x.dosya.daire.blok.ad, x.dosya.daire.no)}` : "belge";
  return { buffer: await metindenDocx([x.metin], tur), dosyaAd: `${tur === "IHTAR" ? "ihtar" : "icra-on-bilgi"}-${slug(kod)}-${iso(x.olusturma)}.docx`, uyarilar: [] };
}

/** Birden çok ihtar tek .docx; her ihtar ayrı sayfa (KVKK: dosya birden çok muhatap içerir, yalnız yönetici içindir). */
export async function birlesikIhtarDocx(belgeIdleri: string[]): Promise<DocxCikti> {
  const siteId = (await siteGetir()).id;
  if (!belgeIdleri.length) throw new HukukHatasi("Belge seçilmedi.");
  const l = await db.hukukBelgesi.findMany({ where: { siteId, tur: "IHTAR", id: { in: belgeIdleri } } });
  if (l.length !== new Set(belgeIdleri).size) throw new HukukHatasi("Bazı ihtar belgeleri bulunamadı.");
  const sirali = belgeIdleri.map((id) => l.find((x) => x.id === id)!);
  return { buffer: await metindenDocx(sirali.map((x) => x.metin), "Toplu ihtar"), dosyaAd: `ihtar-toplu-${iso(sirali[0]!.olusturma)}.docx`, uyarilar: [] };
}

export async function vekaletname(daireKod: string, toplantiId: string, ek: { vekilAd?: string; vekilSifat?: string } = {}): Promise<DocxCikti> {
  const b = await baglamKur();
  const dd = b.dbDaire.get(daireKod);
  if (!dd) throw new HukukHatasi(`Daire bulunamadı: ${daireKod}`);
  const t = await db.toplanti.findFirst({ where: { id: toplantiId, siteId: b.site.id }, include: { gundem: { orderBy: { sira: "asc" } } } });
  if (!t) throw new HukukHatasi("Toplantı bulunamadı.");
  if (!dd.malikler.length) throw new HukukHatasi("Aktif malik kaydı yok; vekâlet veren belirlenemedi.");
  const veri: BelgeVeri = {
    site_adi: b.site.ad, site_adres: ADRES_BELGE, toplanti_tarihi: trTarih(iso(t.birinciTarih)), toplanti_saati: t.saat, toplanti_yeri: t.yer,
    toplanti_turu: t.tur === "OLAGAN" ? "Olağan" : "Olağanüstü", toplanti_sirasi_2: false, cagri_karar_tarih_sayi: BOS,
    malik_ad: dd.malikler.join("; "), blok: dd.blok, daire_kodu: daireKod, arsa_payi: `${dd.arsaPayi}/${dd.payda}`,
    malik_adres: `${ADRES_BELGE}, ${dd.blok} Blok D:${dd.no}`, malik_iletisim: `${BOS} (isteğe bağlı)`,
    vekil_ad: ek.vekilAd?.trim() || BOS, vekil_iletisim: `${BOS} (isteğe bağlı)`, vekil_sifat: ek.vekilSifat?.trim() || BOS,
    yetki_kapsami: "tüm gündem", gundem_maddeleri: t.gundem.map((g) => `${g.sira}. ${g.baslik}`).join("; ") || "—", oy_talimati: `${BOS} (isteğe bağlı)`,
    gecerlilik: trTarih(iso(t.birinciTarih)), vekalet_tarihi: BOS,
  };
  const r = await belgeUretDetay("VEKALETNAME", veri, { sablonDizini: sablonDizini() });
  return { buffer: r.buffer, dosyaAd: `vekaletname-${slug(daireKod)}-${iso(t.birinciTarih)}.docx`, uyarilar: r.uyarilar };
}

const ANTETLI_SABLON = `# {{site_adi}}

{{site_adres}} — {{iletisim}}

Tarih: {{tarih}}
Konu: {{konu}}

{{metin}}

Saygılarımızla,

{{yonetici_ad}}
{{yonetici_unvan}} — {{site_adi}}
`;

/** Site antetli evrakı (metin boşsa yazım için boş çizgiler). */
export async function antetliEvrak(g: { konu: string; metin?: string }): Promise<DocxCikti> {
  const site = await siteGetir();
  const konu = g.konu.trim();
  if (!konu) throw new HukukHatasi("Konu zorunlu.");
  const metin = g.metin?.trim() || `${BOS}${BOS}${BOS}\n\n${BOS}${BOS}${BOS}`;
  const r = sablonDoldur(ANTETLI_SABLON, { site_adi: site.ad, site_adres: ADRES_BELGE, iletisim: ILETISIM, tarih: trTarih(BUGUN), konu, metin, yonetici_ad: YONETICI_AD, yonetici_unvan: YONETICI_UNVAN });
  return { buffer: await metindenDocx([r.metin], `Antetli evrak — ${konu}`), dosyaAd: `antetli-${slug(konu) || "evrak"}-${BUGUN}.docx`, uyarilar: r.uyarilar };
}

export type { BelgeTuru };
