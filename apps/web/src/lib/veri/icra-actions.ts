"use server";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import { izinGerekli, type Izin } from "@/lib/yetki";
import { HesapHatasi } from "@sitezeka/hesap";
import {
  avukatKaydet as avukatYaz, avukatListele as avukatOku, icraDosyalariListele as listeCekirdek, icraDosyasiGuncelle as guncelleCekirdek, icraDosyasiOlustur as olusturCekirdek,
  IcraHatasi, type AvukatKaydi, type IcraDurumu, type IcraFiltre, type IcraGirdi, type IcraGuncelleme, type IcraListe,
} from "./icra";

// P1-7b icra dosyası + avukat server action'ları. Okuma: yönetici + denetçi; yazma: yalnız yönetici (yazmaYetkisi ilk satır). Sakin/kurul göremez.
export type IcraSonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T extends object>(f: () => Promise<T>, yazma: Izin | false = false): Promise<IcraSonuc<T>> {
  try {
    await (yazma ? izinGerekli(yazma) : okumaYetkisi());
    return { ok: true, ...(await f()) };
  } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof IcraHatasi || e instanceof HesapHatasi) return { ok: false, hata: e.message };
    console.error("[icra]", e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı." };
  }
}

export async function icraDosyalariGetir(filtre: IcraFiltre = {}): Promise<IcraSonuc<{ liste: IcraListe; avukatlar: AvukatKaydi[] }>> {
  return sar(async () => ({ liste: await listeCekirdek(filtre), avukatlar: await avukatOku() }));
}
export async function icraDosyasiEkle(g: IcraGirdi): Promise<IcraSonuc<{ id: string }>> { return sar(() => olusturCekirdek(g), "ayar.degistir"); }
export async function icraDosyasiDuzenle(id: string, g: IcraGuncelleme, neden?: string): Promise<IcraSonuc<{ id: string; durum: IcraDurumu }>> { return sar(() => guncelleCekirdek(id, g, neden), "ayar.degistir"); }
export async function avukatlariGetir(): Promise<IcraSonuc<{ avukatlar: AvukatKaydi[] }>> { return sar(async () => ({ avukatlar: await avukatOku() })); }
export async function avukatEkleDuzenle(g: { id?: string; ad: string; baroSicil?: string | null; aktif?: boolean }): Promise<IcraSonuc<{ id: string }>> { return sar(() => avukatYaz(g), "ayar.degistir"); }
