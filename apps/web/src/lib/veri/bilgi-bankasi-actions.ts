"use server";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import {
  bilgiBankasiListele as listeCekirdek, bilgiEtiketleri as etiketCekirdek, bilgiKategorileri as kategoriCekirdek, bilgiMaddesiGetir as maddeCekirdek,
  type BilgiFiltre, type BilgiMaddesi, type BilgiOzeti,
} from "./bilgi-bankasi";

// P1-7b bilgi bankası server action'ları. Salt okunur; yönetici + denetçi. İçerik tüm siteler için ortak (docs/hukuk/bilgi-bankasi).
export type BilgiSonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T extends object>(f: () => T | Promise<T>): Promise<BilgiSonuc<T>> {
  try { await okumaYetkisi(); return { ok: true, ...(await f()) }; } catch (e) {
    if (e instanceof YetkiHatasi) return { ok: false, hata: e.message };
    console.error("[bilgi-bankasi]", e);
    return { ok: false, hata: "Bilgi bankası okunamadı." };
  }
}
export async function bilgiBankasiGetir(filtre: BilgiFiltre = {}): Promise<BilgiSonuc<{ maddeler: BilgiOzeti[]; kategoriler: { kategori: string; adet: number }[]; etiketler: { etiket: string; adet: number }[] }>> {
  return sar(() => ({ maddeler: listeCekirdek(filtre), kategoriler: kategoriCekirdek(), etiketler: etiketCekirdek() }));
}
export async function bilgiMaddesiOku(slug: string): Promise<BilgiSonuc<{ madde: BilgiMaddesi }>> {
  try { await okumaYetkisi(); } catch (e) { return { ok: false, hata: e instanceof YetkiHatasi ? e.message : "Yetki hatası" }; }
  const madde = maddeCekirdek(slug);
  return madde ? { ok: true, madde } : { ok: false, hata: "Madde bulunamadı." };
}
