"use server";
// KY-B kullanıcı yönetimi action'ları: yalnız kullanici.yonet (YONETICI). Başka rol/izin = YetkiHatasi ({ ok:false, hata }).
import type { Rol } from "@/lib/oturum-imza";
import { YetkiHatasi } from "@/lib/oturum";
import { izinGerekli } from "@/lib/yetki";
import {
  KullaniciHatasi, kullaniciAktiflikDegistir as aktiflikCekirdek, kullaniciEkle as ekleCekirdek, kullaniciIzinDegistir as izinCekirdek, kullaniciIzinleri as izinleriCekirdek,
  kullaniciListele as listeCekirdek, kullaniciRolAta as rolCekirdek, kullaniciSifreBelirle as sifreCekirdek, type IzinSatiri, type KullaniciOzet,
} from "./kullanici-yonetim";

export type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T extends object>(ad: string, f: () => Promise<T>): Promise<Sonuc<T>> {
  try {
    await izinGerekli("kullanici.yonet");
    return { ok: true, ...(await f()) };
  } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof KullaniciHatasi) return { ok: false, hata: e.message };
    console.error(`[${ad}]`, e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı. " + (e instanceof Error ? e.message : "") };
  }
}

export async function kullaniciListele(): Promise<Sonuc<{ kullanicilar: KullaniciOzet[] }>> {
  return sar("kullaniciListele", async () => ({ kullanicilar: await listeCekirdek() }));
}
/** Satır detayı: tüm izin anahtarları (pakette mi, etkin mi, “özel” sapma, değiştirilebilir mi). */
export async function kullaniciIzinleri(kullaniciId: string): Promise<Sonuc<{ kullanici: KullaniciOzet; izinler: IzinSatiri[] }>> {
  return sar("kullaniciIzinleri", () => izinleriCekirdek(kullaniciId));
}
/** Atanabilir roller: KULLANICI, DENETCI, KURUL_UYESI. Demo: SMS gitmez. */
export async function kullaniciEkle(g: { ad: string; telefon: string; eposta?: string; rol: Rol; girisEposta?: string; geciciSifre?: string }): Promise<Sonuc<{ kullanici: KullaniciOzet; davetKodu: string; mevcutHesap: boolean; sifreYokSayildi: boolean }>> {
  return sar("kullaniciEkle", () => ekleCekirdek(g));
}
export async function kullaniciRolAta(kullaniciId: string, rol: Rol): Promise<Sonuc<{ kullanici: KullaniciOzet }>> {
  return sar("kullaniciRolAta", () => rolCekirdek(kullaniciId, rol));
}
export async function kullaniciIzinDegistir(kullaniciId: string, izin: string, islem: "VER" | "KALDIR"): Promise<Sonuc<{ kullanici: KullaniciOzet }>> {
  return sar("kullaniciIzinDegistir", () => izinCekirdek(kullaniciId, izin, islem));
}
export async function kullaniciPasiflestir(kullaniciId: string): Promise<Sonuc<{ kullanici: KullaniciOzet }>> {
  return sar("kullaniciPasiflestir", () => aktiflikCekirdek(kullaniciId, false));
}
export async function kullaniciAktiflestir(kullaniciId: string): Promise<Sonuc<{ kullanici: KullaniciOzet }>> {
  return sar("kullaniciAktiflestir", () => aktiflikCekirdek(kullaniciId, true));
}
/** SG-1: giriş e-postası ve/veya geçici şifre (geçici şifre => kullanıcı ilk girişte değiştirir). */
export async function kullaniciSifreBelirle(kullaniciId: string, g: { girisEposta?: string; geciciSifre?: string }): Promise<Sonuc<{ kullanici: KullaniciOzet }>> {
  return sar("kullaniciSifreBelirle", () => sifreCekirdek(kullaniciId, g));
}
