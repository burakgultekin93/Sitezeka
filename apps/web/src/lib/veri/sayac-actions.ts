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
import {
  SayacTanimHatasi, excelOnizle as excelOnizleCekirdek, excelUygula as excelUygulaCekirdek, sayacAktiflik as aktiflikCekirdek, sayacDuzenle as duzenleCekirdek, sayacEkle as ekleCekirdek,
  sayacKullanimAyarla as kullanimCekirdek, sayacListesi as listeCekirdek, topluTanimla as topluCekirdek,
  type ExcelOnizleme, type SayacListesi, type TekGirdi, type TopluSonuc, type TurKodu,
} from "./sayac-tanim";
import { revalidatePath } from "next/cache";

export type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T extends object>(f: () => Promise<T>, yazma: Izin | false = false): Promise<Sonuc<T>> {
  try {
    await (yazma ? izinGerekli(yazma) : okumaYetkisi());
    return { ok: true, ...(await f()) };
  } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof SayacHatasi || e instanceof SayacTanimHatasi || e instanceof BorclandirmaHatasi || e instanceof HesapHatasi) return { ok: false, hata: e.message };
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

// ---- SY-1 sayaç tanımlama (yazma izni: borclandir)
const yenile = () => { revalidatePath("/sayac"); revalidatePath("/ayarlar/tahsilat"); };
export async function sayacTanimListe(): Promise<Sonuc<{ veri: SayacListesi }>> {
  return sar(async () => ({ veri: await listeCekirdek() }));
}
export async function sayacTopluTanimla(g: { tur: TurKodu; birim?: string; basOkuma?: string; blok?: string }): Promise<Sonuc<{ sonuc: TopluSonuc }>> {
  return sarY(async () => { const sonuc = await topluCekirdek(g); yenile(); return { sonuc }; });
}
export async function sayacTekEkle(g: TekGirdi): Promise<Sonuc<{ id: string }>> {
  return sarY(async () => { const r = await ekleCekirdek(g); yenile(); return r; });
}
export async function sayacTekDuzenle(id: string, g: { birim?: string; seriNo?: string; basOkuma?: string }): Promise<Sonuc<{ id: string }>> {
  return sarY(async () => { await duzenleCekirdek(id, g); yenile(); return { id }; });
}
export async function sayacAktiflikDegistir(id: string, aktif: boolean): Promise<Sonuc<{ id: string }>> {
  return sarY(async () => { await aktiflikCekirdek(id, aktif); yenile(); return { id }; });
}
export async function sayacExcelOnizle(base64: string): Promise<Sonuc<{ onizleme: ExcelOnizleme }>> {
  return sar(async () => ({ onizleme: await excelOnizleCekirdek(base64) }));
}
export async function sayacExcelUygula(base64: string): Promise<Sonuc<{ eklenen: number; atlanan: number }>> {
  return sarY(async () => { const r = await excelUygulaCekirdek(base64); yenile(); return r; });
}
export async function sayacKullanimDegistir(acik: boolean): Promise<Sonuc<{ acik: boolean }>> {
  return sarY(async () => { await kullanimCekirdek(acik); yenile(); return { acik }; });
}
