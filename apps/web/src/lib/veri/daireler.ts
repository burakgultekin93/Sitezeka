import { blokGorunen, daireKodu, kodNorm } from "@/lib/daire-kod";
import { cezaMahsupDisiSeti } from "./ceza-mahsup";
import { istanbulTarihi } from "@/lib/bugun";
import { cache } from "react";
import { bakiyeHesapla, type AvansKapsami, type Borc } from "@sitezeka/hesap";
import { borcSorumlusu, kiraciCariSeti, odemeKapsami } from "./motor-esle";
import { db } from "@/lib/db";
import { bugun } from "@/lib/bugun";
import { demoModuAcik } from "@/lib/oturum-imza";
import { DEMO_SITE_ADI, aktifSiteId } from "@/lib/oturum";

/**
 * Hesap tarihi. DEMO_MODE açıkken sabit demo tarihi (değişmez). DEMO_MODE=false (pilot): gerçek bugün (Europe/Istanbul);
 * ES "canlı bağlama" (export let) olduğundan içe aktaran her dosya güncel değeri görür; süreç gece yarısını aşarsa
 * 30 sn'lik zamanlayıcı tarihi yeniler (PIL-A ara çözümü; tam `bugun()` refaktörü sonraya).
 */
const enGec = (t: Date[]): string | null => (t.length ? new Date(Math.max(...t.map((x) => x.getTime()))).toISOString().slice(0, 10) : null);
export let BUGUN: string = bugun();
if (!demoModuAcik()) {
  const t = setInterval(() => { BUGUN = bugun(); }, 30_000);
  t.unref?.();
}
export const SITE_ADI = DEMO_SITE_ADI;

const iso = (d: Date) => istanbulTarihi(d);
type BakiyeSonuc = ReturnType<typeof bakiyeHesapla>;

export interface DaireOzet {
  id: string; // "B-3"
  blok: string; // "B"
  no: string;
  tur: "KONUT" | "ISYERI" | "DEPO" | "OTOPARK" | "DIGER"; // BT-1
  sakin: string;
  /** DA-1: veritabanı kimliği (daire-actions daireId olarak hem bunu hem `id` kodunu kabul eder). */
  dbId: string;
  m2: number;
  arsaPayi: number;
  arsaPayiPayda: number;
  /** Aktif malik(ler) adı (telefon YOK: okuma.kisi dar). */
  malikler: string[];
  /** DA-1b: aktif malikler (seçim için kisiId + ad; telefon yok). */
  malikListesi: { kisiId: string; ad: string }[];
  /** Aktif kiracı adı; yoksa null. */
  kiraci: string | null;
  /** Aktif kiracı / malik kaydının başlangıcı (yyyy-aa-gg); yeni kişi bundan sonra başlamalı. */
  kiraciBaslangic: string | null;
  malikBaslangic: string | null;
  borcKurus: number;
  /**
   * YK-B: defterdeki 120 (üye alacağı) bakiyesinin BEKLENEN değeri = vadesi gelmiş borç (anapara + tazminat) + muhasebe fişi kesilmiş yaklaşan borç.
   * Fişi henüz kesilmemiş yaklaşan (vade gelmemiş) tahakkuk 120'ye girmez (ONAY-24 2-A). Defter/motor uzlaştırması bununla yapılır.
   */
  defterBorcKurus: number;
  gecikmis: boolean;
  bakiye: BakiyeSonuc;
  /** Ham girdiler (önizleme ve döküm için): bakiye bunlarla bakiyeHesapla'dan çıkar. */
  borclar: (Borc & { donem: string; tutarKurus: number })[];
  odemeler: { tarih: string; tutarKurus: number; kapsam?: AvansKapsami }[];
}

export type AyarKaydi = Parameters<typeof bakiyeHesapla>[3] & object;

/**
 * DEMO NOTU (G-25): DB'deki Mahsup kayıtları ayar değişince yeniden üretilmez.
 * Tüm ekranlar bakiyeyi her istekte, güncel SiteAyar ile bakiyeHesapla'dan hesaplar;
 * bu yüzden ayar değişikliği anında bütün sayfalara yansır.
 */
export function ayarDonustur(a: { gecikmeYontemi: string; gecikmeOraniAylik: string; gecikmeBolen: number; mahsupSirasi: string; tazminatSirasi: string; kalemSirasi: string; avansTazminat?: boolean; devirTazminat?: boolean }): AyarKaydi {
  return {
    // P6-B: işletme avansına tazminat işlemez (varsayılan; Burak onayı bekliyor), site ayarı avansTazminat ile açılır.
    // RP-7 / ONAY-79 A: devir (açılış) bakiyesine tazminat VARSAYILAN işlemez; SiteAyar.devirTazminat=true ile açılış/vade tarihinden itibaren işler.
    tazminatsizKalemler: [...(a.devirTazminat ? [] : ["DEVIR"]), ...(a.avansTazminat ? [] : ["ISLETME_AVANSI"])],
    gecikmeYontemi: a.gecikmeYontemi, gecikmeOraniAylik: a.gecikmeOraniAylik, gecikmeBolen: a.gecikmeBolen,
    mahsupSirasi: a.mahsupSirasi, tazminatSirasi: a.tazminatSirasi, kalemSirasi: a.kalemSirasi,
  } as unknown as AyarKaydi;
}

/** V2-09: aktif site (oturum/çerez); oturum yoksa ve DEMO_MODE açıksa Kalevar. Tüm lib/veri dosyaları siteyi buradan alır. */
export const siteGetir = cache(async () => {
  return db.site.findUniqueOrThrow({ where: { id: await aktifSiteId() }, include: { ayar: true } });
});

/** Tüm daireler; bakiye her zaman packages/hesap bakiyeHesapla ile hesaplanır. */
export const daireleriGetir = cache(async (): Promise<DaireOzet[]> => {
  const site = await siteGetir();
  const ayar = ayarDonustur(site.ayar!);
  // YK-B: vadesi gelen tahakkukların muhasebe fişi (idempotent; bekleyen yoksa yazma yok). Dinamik import: vade-fis bu dosyayı içe aktarır.
  await (await import("./vade-fis")).vadeFisleKosullu(site.id, BUGUN);

  const satirlar = await db.daire.findMany({
    where: { siteId: site.id },
    include: {
      blok: true,
      kisiler: { where: { bitis: null }, include: { kisi: true } },
      tahakkuklar: { where: { durum: "AKTIF" }, include: { kalem: true } },
      odemeler: { where: { durum: "AKTIF" } },
    },
  });

  const dis = await cezaMahsupDisiSeti(db, site.id);
  const kiraciSeti = await kiraciCariSeti(db, site.id); // RP-8
  const liste = satirlar.map((d): DaireOzet => {
    const borclar = d.tahakkuklar.map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: iso(t.vade), donem: t.donem, tutarKurus: t.tutarKurus, mahsupDisi: dis.has(t.id), sorumlu: borcSorumlusu(t.cariId, kiraciSeti) }));
    const fisli = new Set(d.tahakkuklar.filter((t) => t.fisId).map((t) => t.id));
    const odemeler = d.odemeler.map((o) => ({ tarih: iso(o.tarih), tutarKurus: o.tutarKurus, kapsam: odemeKapsami(o, kiraciSeti) }));
    const bakiye = bakiyeHesapla(borclar, odemeler, BUGUN, ayar);
    const oturan = d.kisiler.find((k) => k.rol === "KIRACI") ?? d.kisiler.find((k) => k.rol === "MALIK");
    const blok = blokGorunen(d.blok.ad);
    return {
      id: daireKodu(d.blok.ad, d.no),
      blok,
      no: d.no,
      tur: d.tur,
      sakin: oturan?.kisi.ad ?? "Sakin kaydı yok",
      dbId: d.id,
      m2: d.m2,
      arsaPayi: d.arsaPayi,
      arsaPayiPayda: d.arsaPayiPayda,
      malikler: d.kisiler.filter((k) => k.rol === "MALIK").map((k) => k.kisi.ad),
      malikListesi: d.kisiler.filter((k) => k.rol === "MALIK").map((k) => ({ kisiId: k.kisiId, ad: k.kisi.ad })),
      kiraci: d.kisiler.find((k) => k.rol === "KIRACI")?.kisi.ad ?? null,
      kiraciBaslangic: enGec(d.kisiler.filter((k) => k.rol === "KIRACI").map((k) => k.baslangic)),
      malikBaslangic: enGec(d.kisiler.filter((k) => k.rol === "MALIK").map((k) => k.baslangic)),
      borcKurus: bakiye.borcBakiyesiKurus,
      defterBorcKurus: bakiye.borclar.filter((b) => b.vade <= BUGUN || fisli.has(b.id)).reduce((t, b) => t + b.toplamKurus, 0),
      gecikmis: bakiye.borclar.some((b) => b.anaparaKurus > 0 && b.vade < BUGUN),
      bakiye,
      borclar,
      odemeler,
    };
  });
  return liste.sort((x, y) => x.blok.localeCompare(y.blok) || Number(x.no) - Number(y.no));
});

export interface HisseOzeti {
  /** Hisse girilmiş (arsaPayi > 0) bölümlerin pay toplamı. */
  toplamPay: number;
  /** Ortak payda (paydalar farklıysa en büyüğü; `paydaTutarli` false). */
  payda: number;
  paydaTutarli: boolean;
  /** Hissesi girilmemiş bölüm sayısı. */
  hisseGirilmeyen: number;
  /** payda - toplamPay (pozitif = eksik, negatif = fazla, 0 = tam). */
  fark: number;
}

/** DA-1: site toplam hisse özeti (liste üstü şeridi). Para hesabı değildir. */
export const hisseOzetiGetir = cache(async (): Promise<HisseOzeti> => {
  const site = await siteGetir();
  const l = await db.daire.findMany({ where: { siteId: site.id }, select: { arsaPayi: true, arsaPayiPayda: true } });
  const girilen = l.filter((x) => x.arsaPayi > 0);
  const paydalar = [...new Set(girilen.map((x) => x.arsaPayiPayda))];
  const payda = paydalar.length ? Math.max(...paydalar) : 0;
  const toplamPay = girilen.reduce((t, x) => t + x.arsaPayi, 0);
  return { toplamPay, payda, paydaTutarli: paydalar.length <= 1, hisseGirilmeyen: l.length - girilen.length, fark: payda - toplamPay };
});

export async function daireBul(id: string): Promise<DaireOzet | undefined> {
  return (await daireleriGetir()).find((d) => d.id === kodNorm(id));
}

export const ayarGetir = cache(async () => {
  const site = await siteGetir();
  return { siteId: site.id, ayar: site.ayar! };
});
