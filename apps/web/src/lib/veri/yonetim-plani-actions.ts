"use server";
// YP-AI Aşama 1 (B3) server action'ları. { ok, ... } | { ok: false, hata }. AI YOK. Yazma = "ayar.degistir" izni (yalnız yönetici; salt-okunur abonelikte yazma kilidi reddeder).
import { sar, sarY, type Sonuc } from "./finans-ortak";
import {
  alanlariKaydet as kaydetCekirdek, kontrolEt as kontrolCekirdek, oneriUygula as uygulaCekirdek, oneriYoksay as yoksayCekirdek, planDurumu as durumCekirdek,
  planSurumu as surumCekirdek, planYukle as yukleCekirdek,
  type BelgeBilgisi, type OneriKart, type OzetSayilar, type PlanDurumu, type PlanOzet, type UygulaSonucu,
} from "./yonetim-plani";
import type { PlanAlanlari } from "@sitezeka/yonetim-plani";

export async function planDurumu(): Promise<Sonuc<{ durum: PlanDurumu }>> {
  return sar("planDurumu", async () => ({ durum: await durumCekirdek() }));
}
export async function planSurumu(surum: number): Promise<Sonuc<{ surum: { plan: PlanOzet; alanlar: PlanAlanlari; oneriler: OneriKart[] } | null }>> {
  return sar("planSurumu", async () => ({ surum: await surumCekirdek(Number(surum)) }));
}
/** FormData alanı "dosya" (PDF/DOCX/JPG, en çok 8 MB). Sürüm oluşturmaz; dönen belge.id alanlariKaydet'e verilir. */
export async function planYukle(fd: FormData): Promise<Sonuc<{ belge: BelgeBilgisi }>> {
  return sarY("planYukle", () => yukleCekirdek(fd));
}
/** Yeni sürüm kaydeder (alanlar serbest metin içermez; "planda yok" = durum BULUNAMADI/BELIRSIZ) ve kontrolü çalıştırıp önerileri yazar. */
export async function alanlariKaydet(girdi: { alanlar: PlanAlanlari; belgeId?: string | null }): Promise<Sonuc<{ plan: PlanOzet; oneriler: OneriKart[]; ozet: OzetSayilar }>> {
  return sarY("alanlariKaydet", () => kaydetCekirdek(girdi));
}
export async function kontrolEt(): Promise<Sonuc<{ plan: PlanOzet; oneriler: OneriKart[]; ozet: OzetSayilar }>> {
  return sarY("kontrolEt", () => kontrolCekirdek());
}
/** beklenenMevcut: onay penceresinde gösterilen eski ayar değeri; dayanak: TAM_AY için zorunlu. */
export async function oneriUygula(oneriId: string, secenek?: { beklenenMevcut?: string; dayanak?: string }): Promise<Sonuc<{ sonuc: UygulaSonucu }>> {
  return sarY("oneriUygula", async () => ({ sonuc: await uygulaCekirdek(oneriId, secenek) }));
}
export async function oneriYoksay(oneriId: string, gerekce?: string): Promise<Sonuc<{ oneri: OneriKart }>> {
  return sarY("oneriYoksay", () => yoksayCekirdek(oneriId, gerekce));
}
