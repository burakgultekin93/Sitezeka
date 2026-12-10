import { blokGorunen, daireKodu, kodNorm } from "@/lib/daire-kod";
import { cezaMahsupDisiSeti } from "./ceza-mahsup";
import { istanbulTarihi } from "@/lib/bugun";
import { cache } from "react";
import { bakiyeHesapla, type Borc } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { bugun } from "@/lib/bugun";
import { demoModuAcik } from "@/lib/oturum-imza";
import { DEMO_SITE_ADI, aktifSiteId } from "@/lib/oturum";

/**
 * Hesap tarihi. DEMO_MODE açıkken sabit demo tarihi (değişmez). DEMO_MODE=false (pilot): gerçek bugün (Europe/Istanbul);
 * ES "canlı bağlama" (export let) olduğundan içe aktaran her dosya güncel değeri görür; süreç gece yarısını aşarsa
 * 30 sn'lik zamanlayıcı tarihi yeniler (PIL-A ara çözümü; tam `bugun()` refaktörü sonraya).
 */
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
  borcKurus: number;
  gecikmis: boolean;
  bakiye: BakiyeSonuc;
  /** Ham girdiler (önizleme ve döküm için): bakiye bunlarla bakiyeHesapla'dan çıkar. */
  borclar: (Borc & { donem: string; tutarKurus: number })[];
  odemeler: { tarih: string; tutarKurus: number }[];
}

export type AyarKaydi = Parameters<typeof bakiyeHesapla>[3] & object;

/**
 * DEMO NOTU (G-25): DB'deki Mahsup kayıtları ayar değişince yeniden üretilmez.
 * Tüm ekranlar bakiyeyi her istekte, güncel SiteAyar ile bakiyeHesapla'dan hesaplar;
 * bu yüzden ayar değişikliği anında bütün sayfalara yansır.
 */
export function ayarDonustur(a: { gecikmeYontemi: string; gecikmeOraniAylik: string; gecikmeBolen: number; mahsupSirasi: string; tazminatSirasi: string; kalemSirasi: string; avansTazminat?: boolean }): AyarKaydi {
  return {
    // P6-B: işletme avansına tazminat işlemez (varsayılan; Burak onayı bekliyor), site ayarı avansTazminat ile açılır.
    tazminatsizKalemler: a.avansTazminat ? ["DEVIR"] : ["DEVIR", "ISLETME_AVANSI"],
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
  const liste = satirlar.map((d): DaireOzet => {
    const borclar = d.tahakkuklar.map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: iso(t.vade), donem: t.donem, tutarKurus: t.tutarKurus, mahsupDisi: dis.has(t.id) }));
    const odemeler = d.odemeler.map((o) => ({ tarih: iso(o.tarih), tutarKurus: o.tutarKurus }));
    const bakiye = bakiyeHesapla(borclar, odemeler, BUGUN, ayar);
    const oturan = d.kisiler.find((k) => k.rol === "KIRACI") ?? d.kisiler.find((k) => k.rol === "MALIK");
    const blok = blokGorunen(d.blok.ad);
    return {
      id: daireKodu(d.blok.ad, d.no),
      blok,
      no: d.no,
      tur: d.tur,
      sakin: oturan?.kisi.ad ?? "Sakin kaydı yok",
      borcKurus: bakiye.borcBakiyesiKurus,
      gecikmis: bakiye.borclar.some((b) => b.anaparaKurus > 0 && b.vade < BUGUN),
      bakiye,
      borclar,
      odemeler,
    };
  });
  return liste.sort((x, y) => x.blok.localeCompare(y.blok) || Number(x.no) - Number(y.no));
});

export async function daireBul(id: string): Promise<DaireOzet | undefined> {
  return (await daireleriGetir()).find((d) => d.id === kodNorm(id));
}

export const ayarGetir = cache(async () => {
  const site = await siteGetir();
  return { siteId: site.id, ayar: site.ayar! };
});
