// PDF-1: PDF üretimi + yetki + denetim izi (API uçları ortak kullanır). İçerik DenetimIzi'ne YAZILMAZ: yalnız kim, kaç PDF, hangi tarih.
import { db } from "@/lib/db";
import { aktifBaglam } from "@/lib/oturum";
import { izinGerekli, izinKontrol } from "@/lib/yetki";
import { YetkiHatasi } from "@/lib/oturum";
import { dosyaAdi, type Rol } from "@/lib/hesap-durumu";
import { hesapDurumuPdf } from "@/lib/hesap-durumu-pdf";
import { daireleriGetir, siteGetir } from "./daireler";
import { FinansHatasi, KULLANICI } from "./finans-ortak";
import { hesapDurumuVeri, type DonemSecenek } from "./hesap-durumu";

export interface UretimOgesi { daire: string; rol: Rol }
export const TOPLU_ENCOK = 40;

/** okuma.mali + iletisim.gonder (iletişim izni) ikisi de gerekir. */
export async function hesapDurumuYetki(): Promise<{ kisiGorur: boolean; siteId: string; kullanici: string }> {
  await izinGerekli("okuma.mali");
  const b = await aktifBaglam();
  if (!(await izinKontrol(b, "iletisim.gonder"))) throw new YetkiHatasi("Bu belgeleri hazırlamak için iletişim yetkisi gerekir.");
  return { kisiGorur: await izinKontrol(b, "okuma.kisi"), siteId: b.siteId, kullanici: b.oturum?.ad ?? KULLANICI };
}

export async function pdfUret(ogeler: UretimOgesi[], donem: DonemSecenek): Promise<{ ad: string; veri: Buffer }[]> {
  if (!ogeler.length) throw new FinansHatasi("Daire seçilmedi.");
  if (ogeler.length > TOPLU_ENCOK) throw new FinansHatasi(`Tek seferde en çok ${TOPLU_ENCOK} belge hazırlanır.`);
  const { kisiGorur, siteId, kullanici } = await hesapDurumuYetki();
  const onbellek = { daireler: await daireleriGetir(), site: await siteGetir() };
  const cikti: { ad: string; veri: Buffer }[] = [];
  for (const o of ogeler) {
    if (o.rol !== "MALIK" && o.rol !== "KIRACI") throw new FinansHatasi("Rol MALIK ya da KIRACI olmalı.");
    const v = await hesapDurumuVeri(o.daire, o.rol, { ...donem, kisiGorur }, onbellek);
    cikti.push({ ad: dosyaAdi(v.daireKodu, v.rol, v.tarih), veri: await hesapDurumuPdf(v) });
  }
  await db.denetimIzi.create({
    data: { siteId, tablo: "HesapDurumuPdf", kayitId: "toplu", islem: "OLUSTUR", kullanici, sonraki: JSON.stringify({ adet: cikti.length, tarih: new Date().toISOString().slice(0, 10) }), neden: "Hesap durumu PDF indirildi (kişisel veri içerir; içerik kaydedilmez)" },
  });
  return cikti;
}
