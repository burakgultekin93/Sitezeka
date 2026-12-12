"use server";
// P1-1-B davet action'ları (frontend: /ayarlar/davet ve /d/[jeton] giriş akışı). Yönetici işlemleri sarY (yalnız YONETICI; denetçi okur).
// Jeton/OTP action'ları herkese açıktır (oturum yok); yalnız geçerli davet jetonuyla çalışır, ayrıntı sızdırmaz.
import { revalidatePath } from "next/cache";
import { hizSiniriKontrol, HizSiniriHatasi } from "@/lib/hiz-siniri";
import { siteGetir } from "./daireler";
import { sar, sarY, type Sonuc } from "./finans-ortak";
import {
  davetGirisYap as girisCekirdek, davetGonderDemo as gonderCekirdek, davetJetonBilgi as bilgiCekirdek, davetKodIste as kodCekirdek, davetListele as listeCekirdek,
  davetListesiOlustur as olusturCekirdek, davetOnayla as onaylaCekirdek, davetOnizle as onizleCekirdek,
  type DavetGirisSonuc, type DavetGonderSonuc, type DavetListesi, type DavetOlusturSonuc, type DavetOnizleme, type DavetToplu, type JetonBilgi,
} from "./sakin-davet";

const sid = async () => (await siteGetir()).id;

/** Davet listesi oluştur (TASLAK). daireKodlari boşsa tüm daireler (telefonu olanlar). */
export async function sakinDavetListesiOlustur(daireKodlari?: string[]): Promise<Sonuc<{ sonuc: DavetOlusturSonuc }>> {
  return sarY("sakinDavetListesiOlustur", async () => ({ sonuc: await olusturCekirdek(await sid(), daireKodlari) }), "iletisim.gonder");
}
export async function sakinDavetListele(): Promise<Sonuc<{ liste: DavetListesi }>> {
  return sar("sakinDavetListele", async () => ({ liste: await listeCekirdek(await sid()) }));
}
export async function sakinDavetOnizle(ids?: string[]): Promise<Sonuc<{ onizleme: DavetOnizleme }>> {
  return sar("sakinDavetOnizle", async () => ({ onizleme: await onizleCekirdek(await sid(), ids) }));
}
export async function sakinDavetOnayla(ids: string[]): Promise<Sonuc<{ sonuc: DavetToplu }>> {
  return sarY("sakinDavetOnayla", async () => ({ sonuc: await onaylaCekirdek(await sid(), ids) }), "iletisim.gonder");
}
/** "Gönder (demo)": dış istek yok; yalnız ONAYLANDI davetler; yanıt gercekSmsGonderildi=false. */
export async function sakinDavetGonderDemo(ids: string[]): Promise<Sonuc<{ sonuc: DavetGonderSonuc }>> {
  return sarY("sakinDavetGonderDemo", async () => ({ sonuc: await gonderCekirdek(await sid(), ids) }), "iletisim.gonder");
}

// ---- herkese açık (jeton) ----
export async function sakinDavetJetonBilgi(jeton: string): Promise<JetonBilgi> { return bilgiCekirdek(jeton); }
export async function sakinDavetKodIste(jeton: string) {
  try { hizSiniriKontrol(`davet-kod:${String(jeton).slice(0, 64)}`, 3, 5 * 60_000); } // jeton başına 5 dk'da 3 kod
  catch (e) { if (e instanceof HizSiniriHatasi) return { ok: false as const, hata: e.message }; throw e; }
  return kodCekirdek(jeton);
}
export async function sakinDavetGirisYap(jeton: string, daireKod: string, kod: string): Promise<DavetGirisSonuc> {
  const s = await girisCekirdek(jeton, daireKod, kod);
  if (s.ok) revalidatePath("/", "layout");
  return s;
}
