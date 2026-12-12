"use server";

// P0-5 ödeme bildirimi action'ları. Hepsi { ok, ... } | { ok: false, hata } döner (Türkçe hata).
// Okuma: yönetici/denetçi (sar). Onay/red: YALNIZ yönetici (sarY; V2-09 yazma yetkisi, denetçi reddedilir). Sayfa yenilemesini ekran yapar.
import { sar, sarY, type Sonuc } from "./finans-ortak";
import { siteGetir } from "./daireler";
import {
  bekleyenBildirimSayisi as sayiCekirdek, bildirimKuyrugu as kuyrukCekirdek, bildirimOnayla as onayCekirdek, bildirimReddet as redCekirdek,
  eslesmeOnerisi as oneriCekirdek, type BildirimOnaySecenek, type BildirimOnaySonuc, type BildirimOzet, type EslesmeOnerisi,
} from "./bildirim";

export async function bildirimKuyrugu(): Promise<Sonuc<{ bildirimler: BildirimOzet[] }>> {
  return sar("bildirimKuyrugu", async () => ({ bildirimler: await kuyrukCekirdek((await siteGetir()).id) }));
}
export async function bekleyenBildirimSayisi(): Promise<Sonuc<{ sayi: number }>> {
  return sar("bekleyenBildirimSayisi", async () => ({ sayi: await sayiCekirdek((await siteGetir()).id) }));
}
export async function eslesmeOnerisi(bildirimId: string): Promise<Sonuc<{ oneri: EslesmeOnerisi }>> {
  return sar("eslesmeOnerisi", async () => ({ oneri: await oneriCekirdek(bildirimId) }));
}
export async function bildirimOnayla(bildirimId: string, secenek: BildirimOnaySecenek = {}): Promise<Sonuc<{ sonuc: BildirimOnaySonuc }>> {
  return sarY("bildirimOnayla", async () => ({ sonuc: await onayCekirdek(bildirimId, secenek) }), "tahsilat.gir");
}
export async function bildirimReddet(bildirimId: string, neden: string): Promise<Sonuc<{ bildirimId: string }>> {
  return sarY("bildirimReddet", async () => redCekirdek(bildirimId, neden), "tahsilat.gir");
}
