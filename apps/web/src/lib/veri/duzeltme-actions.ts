"use server";
// KY-B düzeltme talebi server action'ları. Yetki: talep.olustur (oluştur, kendi talepleri), duzeltme.karar (tümü, önizle, onayla, reddet; yalnız yönetici).
// Hepsi { ok: true, ... } | { ok: false, hata } döner. Sayfa yenilemesini ekran yapar (db yazmaları layout'u zaten geçersiz kılar).
import { YetkiHatasi, aktifBaglam } from "@/lib/oturum";
import { izinGerekli, izinKontrol, type Izin } from "@/lib/yetki";
import { FinansHatasi } from "./finans-ortak";
import {
  DuzeltmeHatasi, duzeltmeAlanlari as alanlarCekirdek, duzeltmeBekleyenSayisi as sayiCekirdek, duzeltmeOnayla as onayCekirdek, duzeltmeOnizle as onizleCekirdek,
  duzeltmeReddet as redCekirdek, duzeltmeTalebiGetir as getirCekirdek, duzeltmeTalebiOlustur as olusturCekirdek, duzeltmeTalepleri as listeCekirdek,
  type AlanTanimi, type DuzeltmeDurumu, type KayitTuru, type OnaySonucu, type OnizlemeSonucu, type TalepGirdi, type TalepOzet,
} from "./duzeltme";

export type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T extends object>(ad: string, izin: Izin, f: () => Promise<T>): Promise<Sonuc<T>> {
  try {
    await izinGerekli(izin);
    return { ok: true, ...(await f()) };
  } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof DuzeltmeHatasi || e instanceof FinansHatasi) return { ok: false, hata: e.message };
    if (e instanceof Error && e.name === "MuhasebeHatasi") return { ok: false, hata: e.message };
    console.error(`[${ad}]`, e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı. " + (e instanceof Error ? e.message : "") };
  }
}
const kisiGorur = async () => izinKontrol(await aktifBaglam(), "okuma.kisi");

/** Modal için: kaydın düzeltilebilir alanları + mevcut değerler + engeller (onaylı yıl, bekleyen talep, uygun olmayan kayıt). */
export async function duzeltmeAlanlari(kayitTuru: KayitTuru, kayitId: string): Promise<Sonuc<{ ozet: string; alanlar: AlanTanimi[]; engeller: string[]; bekleyenTalepId: string | null }>> {
  return sar("duzeltmeAlanlari", "talep.olustur", async () => alanlarCekirdek(kayitTuru, kayitId, await kisiGorur()));
}
/** Talep oluştur (talep.olustur). degisiklik = [{ alan, sonra }]; "önce" sunucuda okunur. Gerekçe ≥ 10 karakter. */
export async function duzeltmeTalebiOlustur(g: TalepGirdi): Promise<Sonuc<{ talepId: string }>> {
  return sar("duzeltmeTalebiOlustur", "talep.olustur", () => olusturCekirdek(g));
}
/** duzeltme.karar: tüm site talepleri. Yalnız talep.olustur: yalnız kendi talepleri ("Taleplerim"). */
export async function duzeltmeTalepleri(filtre: { durum?: DuzeltmeDurumu } = {}): Promise<Sonuc<{ talepler: TalepOzet[] }>> {
  return sar("duzeltmeTalepleri", "talep.olustur", async () => {
    const b = await aktifBaglam();
    const tumu = await izinKontrol(b, "duzeltme.karar");
    return { talepler: await listeCekirdek({ tumu, kisiGorur: await izinKontrol(b, "okuma.kisi"), durum: filtre.durum }) };
  });
}
export async function duzeltmeTalebiGetir(id: string): Promise<Sonuc<{ talep: TalepOzet }>> {
  return sar("duzeltmeTalebiGetir", "talep.olustur", async () => {
    const b = await aktifBaglam();
    return { talep: await getirCekirdek(id, { tumu: await izinKontrol(b, "duzeltme.karar"), kisiGorur: await izinKontrol(b, "okuma.kisi") }) };
  });
}
/** Önce/sonra farkı + etkilenen daire/kasa/tedarikçi bakiyesi + yazılacak fişler + kilitli dönem uyarısı. Hiçbir şey yazmaz (uygulama denenir, geri alınır). */
export async function duzeltmeOnizle(talepId: string): Promise<Sonuc<{ onizleme: OnizlemeSonucu }>> {
  return sar("duzeltmeOnizle", "duzeltme.karar", async () => ({ onizleme: await onizleCekirdek(talepId, { kisiGorur: await kisiGorur() }) }));
}
export async function duzeltmeOnayla(talepId: string): Promise<Sonuc<{ sonuc: OnaySonucu }>> {
  return sar("duzeltmeOnayla", "duzeltme.karar", async () => ({ sonuc: await onayCekirdek(talepId) }));
}
/** Red gerekçesi zorunlu (≥ 3 karakter). Kayıt değişmez. */
export async function duzeltmeReddet(talepId: string, gerekce: string): Promise<Sonuc<{ talepId: string; durum: "REDDEDILDI" }>> {
  return sar("duzeltmeReddet", "duzeltme.karar", () => redCekirdek(talepId, gerekce));
}
export async function duzeltmeBekleyenSayisi(): Promise<Sonuc<{ sayi: number }>> {
  return sar("duzeltmeBekleyenSayisi", "duzeltme.karar", async () => ({ sayi: await sayiCekirdek() }));
}
