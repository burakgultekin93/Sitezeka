"use server";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import { izinGerekli, type Izin } from "@/lib/yetki";

// Sayaç/yakıt server action'ları (V2-08). Hepsi { ok, ... } döner; hata mesajı kullanıcıya gösterilebilir Türkçe metindir.
import { HesapHatasi } from "@sitezeka/hesap";
import { BorclandirmaHatasi } from "./borclandirma";
import {
  SayacHatasi, dagitimGeriAl as geriAlCekirdek, dagitimOnizle as onizleCekirdek, dagitimUygula as uygulaCekirdek, dagitimlar as dagitimlarCekirdek, okumaKaydet as kaydetCekirdek, okumalar as okumalarCekirdek,
  type DagitimGirdisi, type DagitimKaydi, type DagitimOnizleme, type DagitimUygulaSonuc, type OkumaGirdisi, type OkumaKayitSonuc, type OkumaListesi, type SayacTuruKodu,
} from "./sayac";

export type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T extends object>(f: () => Promise<T>, yazma: Izin | false = false): Promise<Sonuc<T>> {
  try {
    await (yazma ? izinGerekli(yazma) : okumaYetkisi());
    return { ok: true, ...(await f()) };
  } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof SayacHatasi || e instanceof BorclandirmaHatasi || e instanceof HesapHatasi) return { ok: false, hata: e.message };
    console.error("[sayac]", e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı. " + (e instanceof Error ? e.message : "") };
  }
}
const sarY = <T extends object>(f: () => Promise<T>, izin: Izin = "borclandir") => sar(f, izin) as unknown as ReturnType<typeof sar<T>>;

export async function sayacOkumalar(donem: string, tur?: SayacTuruKodu): Promise<Sonuc<{ liste: OkumaListesi }>> {
  return sar(async () => ({ liste: await okumalarCekirdek(donem, tur) }));
}
export async function sayacOkumaKaydet(donem: string, okumalar: OkumaGirdisi[], tur?: SayacTuruKodu, tahmini?: boolean): Promise<Sonuc<{ sonuc: OkumaKayitSonuc }>> {
  return sarY(async () => ({ sonuc: await kaydetCekirdek(donem, okumalar, tur, { tahmini }) }));
}
export async function sayacDagitimOnizle(girdi: DagitimGirdisi): Promise<Sonuc<{ onizleme: DagitimOnizleme }>> {
  return sar(async () => ({ onizleme: await onizleCekirdek(girdi) }));
}
export async function sayacDagitimUygula(girdi: DagitimGirdisi, taslakId?: string): Promise<Sonuc<{ sonuc: DagitimUygulaSonuc }>> {
  return sarY(async () => ({ sonuc: await uygulaCekirdek(girdi, taslakId) }));
}
export async function sayacDagitimGeriAl(dagitimId: string, gerekce: string): Promise<Sonuc<{ dagitimId: string }>> {
  return sarY(async () => ({ dagitimId: (await geriAlCekirdek(dagitimId, gerekce)).dagitimId }));
}
export async function sayacDagitimlar(donem?: string): Promise<Sonuc<{ dagitimlar: DagitimKaydi[] }>> {
  return sar(async () => ({ dagitimlar: await dagitimlarCekirdek(donem) }));
}
