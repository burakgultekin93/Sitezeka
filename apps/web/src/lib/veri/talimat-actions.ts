"use server";

// F-2 Ödeme talimatı server action'ları. Hepsi YAZMA yetkisi (yalnız yönetici): personel maaşı ve IBAN kişisel veridir; denetçi/sakin görmez.
import { sarY, type Sonuc } from "./finans-ortak";
import {
  talimatAdaylari as adayCekirdek, talimatExcelVerisi as excelCekirdek, talimatGetir as getirCekirdek, talimatIptal as iptalCekirdek, talimatListele as listeCekirdek,
  talimatOdemeOnizleme as onizlemeCekirdek, talimatOdendi as odendiCekirdek, talimatOlustur as olusturCekirdek, talimatYazdirVerisi as yazdirCekirdek,
  type OdemeOnizleme, type OdendiSonuc, type TalimatAdayi, type TalimatDetay, type TalimatDurumu, type TalimatGirdi, type TalimatOzet, type TalimatTuru, type TalimatYazdirVeri,
} from "./talimat";
import type { ListeExcelIstegi } from "@/lib/liste-excel";

export async function talimatAdaylari(tur: TalimatTuru, f?: { tedarikciId?: string; donem?: string }): Promise<Sonuc<{ adaylar: TalimatAdayi[]; toplamKalanKurus: number; kasalar: { id: string; ad: string; bakiyeKurus: number }[] }>> {
  return sarY("talimatAdaylari", () => adayCekirdek(tur, f), "gider.onayla");
}
export async function talimatOlustur(g: TalimatGirdi): Promise<Sonuc<{ talimat: TalimatDetay; uyarilar: string[] }>> {
  return sarY("talimatOlustur", () => olusturCekirdek(g), "gider.onayla");
}
export async function talimatListele(f?: { durum?: TalimatDurumu }): Promise<Sonuc<{ talimatlar: TalimatOzet[]; taslakToplamKurus: number }>> {
  return sarY("talimatListele", () => listeCekirdek(f), "gider.onayla");
}
export async function talimatGetir(id: string): Promise<Sonuc<{ talimat: TalimatDetay }>> {
  return sarY("talimatGetir", async () => ({ talimat: await getirCekirdek(id) }), "gider.onayla");
}
export async function talimatYazdirVerisi(id: string): Promise<Sonuc<{ veri: TalimatYazdirVeri }>> {
  return sarY("talimatYazdirVerisi", async () => ({ veri: await yazdirCekirdek(id) }), "gider.onayla");
}
/** Dönen gövde mevcut POST /api/liste/excel'e olduğu gibi gönderilir. İndirme DenetimIzi'ne yazılır. */
export async function talimatExcelVerisi(id: string): Promise<Sonuc<{ excel: ListeExcelIstegi }>> {
  return sarY("talimatExcelVerisi", async () => ({ excel: await excelCekirdek(id) }), "gider.onayla");
}
export async function talimatOdemeOnizleme(id: string, tarih?: string): Promise<Sonuc<{ onizleme: OdemeOnizleme }>> {
  return sarY("talimatOdemeOnizleme", async () => ({ onizleme: await onizlemeCekirdek(id, tarih) }), "gider.onayla");
}
/** Yalnız onay penceresinden çağrılmalı: { onayladi: true } olmadan reddeder. */
export async function talimatOdendi(id: string, g: { onayladi: boolean; tarih?: string }): Promise<Sonuc<{ sonuc: OdendiSonuc }>> {
  return sarY("talimatOdendi", async () => ({ sonuc: await odendiCekirdek(id, g) }), "gider.onayla");
}
export async function talimatIptal(id: string, gerekce: string): Promise<Sonuc<{ id: string; durum: "IPTAL" }>> {
  return sarY("talimatIptal", () => iptalCekirdek(id, gerekce), "gider.onayla");
}
