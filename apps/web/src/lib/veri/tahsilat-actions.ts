"use server";

// Tahsilat server action'ları (V2-S2). Hepsi { ok, ... } | { ok: false, hata } döner; hata kullanıcıya gösterilebilir Türkçe metindir.
// Sayfa yenilemesini (router.refresh / revalidatePath) çağıran ekran yapar.
import { sar, sarY, type Sonuc } from "./finans-ortak";
import {
  bankaOnayiFisle as bankaCekirdek, makbuzGetir as makbuzCekirdek, makbuzListesi as listeCekirdek, tahsilatIptal as iptalCekirdek,
  tahsilatKaydet as kaydetCekirdek, tahsilatOnizle as onizleCekirdek,
  type BankaFisSonuc, type MakbuzBilgi, type MakbuzOzet, type TahsilatGirdi, type TahsilatIptalSonuc, type TahsilatOnizleme, type TahsilatSonuc,
} from "./tahsilat";

export async function tahsilatOnizle(g: TahsilatGirdi): Promise<Sonuc<{ onizleme: TahsilatOnizleme }>> {
  return sar("tahsilatOnizle", async () => ({ onizleme: await onizleCekirdek(g) }));
}
export async function tahsilatKaydet(g: TahsilatGirdi): Promise<Sonuc<{ sonuc: TahsilatSonuc }>> {
  return sarY("tahsilatKaydet", async () => ({ sonuc: await kaydetCekirdek(g) }), "tahsilat.gir");
}
export async function tahsilatIptal(odemeId: string, gerekce: string): Promise<Sonuc<{ sonuc: TahsilatIptalSonuc }>> {
  return sarY("tahsilatIptal", async () => ({ sonuc: await iptalCekirdek(odemeId, gerekce) }), "duzeltme.karar");
}
export async function makbuzGetir(no: string): Promise<Sonuc<{ makbuz: MakbuzBilgi }>> {
  return sar("makbuzGetir", async () => ({ makbuz: await makbuzCekirdek(no) }));
}
export async function makbuzListesi(limit?: number): Promise<Sonuc<{ makbuzlar: MakbuzOzet[] }>> {
  return sar("makbuzListesi", async () => ({ makbuzlar: await listeCekirdek(limit) }));
}
/** ADAPTÖR: banka onayı sonrası çağrılır (bkz. tahsilat.ts bankaOnayiFisle). */
export async function bankaOnayiFisle(odemeIds: string[]): Promise<Sonuc<{ sonuc: BankaFisSonuc }>> {
  return sarY("bankaOnayiFisle", async () => ({ sonuc: await bankaCekirdek(odemeIds) }), "tahsilat.gir");
}
