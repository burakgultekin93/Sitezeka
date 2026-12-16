"use server";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import { izinGerekli, type Izin } from "@/lib/yetki";

// Borçlandırma server action'ları (V2-S1). Hepsi { ok, ... } döner; hata mesajı kullanıcıya gösterilebilir Türkçe metindir.
// Not: sayfa yenilemesini (router.refresh / revalidatePath) çağıran ekran yapar.
import {
  borclandirmaGeriAl as geriAlCekirdek, borclandirmaOnizle as onizleCekirdek, borclandirmaUygula as uygulaCekirdek,
  BorclandirmaHatasi, islemGecmisi as gecmisCekirdek, islemOnizle as islemOnizleCekirdek, planCalistir as planCalistirCekirdek,
  planKaydet as planKaydetCekirdek, planlariListele as planlarCekirdek, taslakOnayla as taslakOnaylaCekirdek,
  zamanlanmisCalistir as zamanlanmisCekirdek, gecenAyinAynisiSite, otomatikTaslakAyarla as ayarlaCekirdek,
  type GecenAySonuc,
  type BorclandirmaGirdi, type GeriAlSonuc, type IslemOzet, type Onizleme, type PlanCalistirSonuc, type PlanGirdi, type PlanKaydi, type UygulaSonuc,
} from "./borclandirma";

export type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T>(f: () => Promise<T>, yazma: Izin | false = false): Promise<{ ok: true } & T | { ok: false; hata: string }> {
  try {
    await (yazma ? izinGerekli(yazma) : okumaYetkisi());
    return { ok: true, ...(await f()) } as { ok: true } & T;
  } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof BorclandirmaHatasi) return { ok: false, hata: e.message };
    console.error("[borclandirma]", e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı. " + (e instanceof Error ? e.message : "") };
  }
}
const sarY = <T>(f: () => Promise<T>, izin: Izin = "borclandir") => sar(f, izin);

export async function borclandirmaOnizle(girdi: BorclandirmaGirdi): Promise<Sonuc<{ onizleme: Onizleme }>> {
  return sar(async () => ({ onizleme: await onizleCekirdek(girdi) }));
}
export async function borclandirmaUygula(onizleme: Onizleme): Promise<Sonuc<{ sonuc: UygulaSonuc }>> {
  return sarY(async () => ({ sonuc: await uygulaCekirdek(onizleme) }));
}
export async function borclandirmaGeriAl(islemId: string, gerekce: string): Promise<Sonuc<{ sonuc: GeriAlSonuc }>> {
  return sarY(async () => ({ sonuc: await geriAlCekirdek(islemId, gerekce) }));
}
export async function planKaydet(plan: PlanGirdi): Promise<Sonuc<{ plan: PlanKaydi }>> {
  return sarY(async () => ({ plan: await planKaydetCekirdek(plan) }));
}
export async function planlariListele(): Promise<Sonuc<{ planlar: PlanKaydi[] }>> {
  return sar(async () => ({ planlar: await planlarCekirdek() }));
}
/** bugun: demo "tarihi simüle et" için; boşsa demo bugünü. */
export async function planCalistir(bugun?: string): Promise<Sonuc<{ sonuclar: PlanCalistirSonuc[] }>> {
  return sarY(async () => ({ sonuclar: await planCalistirCekirdek(bugun) }));
}
export async function taslakOnayla(islemId: string): Promise<Sonuc<{ sonuc: UygulaSonuc }>> {
  return sarY(async () => ({ sonuc: await taslakOnaylaCekirdek(islemId) }));
}
/** Taslak/zamanlanmış işlemin güncel önizlemesi. */
export async function islemOnizle(islemId: string): Promise<Sonuc<{ onizleme: Onizleme }>> {
  return sar(async () => ({ onizleme: await islemOnizleCekirdek(islemId) }));
}
export async function zamanlanmisCalistir(bugun?: string): Promise<Sonuc<{ sonuclar: { islemId: string; sonuc?: UygulaSonuc; hata?: string }[] }>> {
  return sarY(async () => ({ sonuclar: await zamanlanmisCekirdek(bugun) }));
}
export async function islemGecmisi(): Promise<Sonuc<{ islemler: IslemOzet[] }>> {
  return sar(async () => ({ islemler: await gecmisCekirdek() }));
}

/** BR-3: son uygulanmış aidatın bir ay ileri alınmış girdisi (yazmaz). Yoksa girdi null. */
export async function gecenAyinAynisiAl(): Promise<Sonuc<{ sonuc: GecenAySonuc | null }>> {
  return sar(async () => ({ sonuc: await gecenAyinAynisiSite() }));
}

/** BR-3: aylık otomatik taslak anahtarı. */
export async function otomatikTaslakAyarla(acik: boolean): Promise<Sonuc<{ acik: boolean }>> {
  return sarY(async () => ({ acik: await ayarlaCekirdek(acik) }));
}
