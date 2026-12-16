"use server";

// DZ-1 düzenleme server action'ları. Yetki: `kayit.iptal` (yalnız yönetici paketi; silme ile aynı kapı — para etkili düzenleme = iptal + yeni kayıt).
// Hepsi { ok, ... } | { ok: false, hata } döner. Sayfa yenilemesini ekran yapar.
import { sar, sarY, type Sonuc } from "./finans-ortak";
import {
  giderDuzenle as giderCekirdek, giderDuzenleBilgi as giderBilgiCekirdek, giderListesi as listeCekirdek, giderDagitimListesi as dagitimCekirdek, hariciGelirDuzenle as gelirCekirdek, tahsilatDuzenle as tahsilatCekirdek,
  type GiderDagitimSatiri, type GiderDuzenleBilgi, type GiderDuzenleGirdi, type GiderDuzenleSonuc, type GiderSatiri, type HariciGelirDuzenleGirdi, type HariciGelirDuzenleSonuc, type TahsilatDuzenleGirdi, type TahsilatDuzenleSonuc,
} from "./duzenle";

export async function giderDuzenleBilgiEylem(giderId: string): Promise<Sonuc<{ bilgi: GiderDuzenleBilgi }>> {
  return sarY("giderDuzenleBilgi", async () => ({ bilgi: await giderBilgiCekirdek(String(giderId ?? "")) }), "kayit.iptal");
}
export async function giderDuzenleEylem(g: GiderDuzenleGirdi): Promise<Sonuc<{ sonuc: GiderDuzenleSonuc }>> {
  return sarY("giderDuzenle", async () => ({ sonuc: await giderCekirdek(g) }), "kayit.iptal");
}
export async function tahsilatDuzenleEylem(g: TahsilatDuzenleGirdi): Promise<Sonuc<{ sonuc: TahsilatDuzenleSonuc }>> {
  return sarY("tahsilatDuzenle", async () => ({ sonuc: await tahsilatCekirdek(g) }), "kayit.iptal");
}
export async function hariciGelirDuzenleEylem(g: HariciGelirDuzenleGirdi): Promise<Sonuc<{ sonuc: HariciGelirDuzenleSonuc }>> {
  return sarY("hariciGelirDuzenle", async () => ({ sonuc: await gelirCekirdek(g) }), "kayit.iptal");
}
/** Tüm (ödenmiş dahil) onaylı giderler: okuma yetkisi yeter; simgeler ayrıca kayit.iptal ile çizilir. */
export async function giderListesiEylem(): Promise<Sonuc<{ giderler: GiderSatiri[] }>> {
  return sar("giderListesi", async () => ({ giderler: await listeCekirdek() }));
}
/** DZ-2: dağıtımlı giderin daire payları (yalnız okuma). */
export async function giderDagitimListesiEylem(giderId: string): Promise<Sonuc<{ dagitim: GiderDagitimSatiri[] }>> {
  return sar("giderDagitimListesi", async () => ({ dagitim: await dagitimCekirdek(String(giderId ?? "")) }));
}
