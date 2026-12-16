"use server";

// SIL-1: silme server action'ları. Yönetici (izli): `kayit.iptal` izni sunucuda zorunlu; neden zorunlu. Kalıcı: yalnız platform DESTEK MODU +
// devir öncesi + TOTP; site oturumunun izni bunun için yetmez. Hepsi { ok, ... } | { ok: false, hata } döner.
import { FinansHatasi, sarY, type Sonuc } from "./finans-ortak";
import { izliGeriAl, izliSil, silinenleriListele, type SilinenSatir, type SilSonuc } from "./silme";
import { PlatformIslemHatasi } from "@/lib/platform/eylem";
import { destekBaglami } from "@/lib/platform/destek";
import { kaliciSil, kaliciSilOnizle, type KaliciOnizleme, type KaliciSilSonuc } from "@/lib/platform/kalici-sil";

export async function izliSilEylem(tur: string, id: string, neden: string): Promise<Sonuc<{ sonuc: SilSonuc }>> {
  return sarY("izliSil", async () => ({ sonuc: await izliSil(tur, String(id ?? ""), neden) }), "kayit.iptal");
}
export async function izliGeriAlEylem(tur: string, id: string, neden: string): Promise<Sonuc<{ sonuc: SilSonuc }>> {
  return sarY("izliGeriAl", async () => ({ sonuc: await izliGeriAl(tur, String(id ?? ""), neden) }), "kayit.iptal");
}
export async function silinenleriGetirEylem(tur: string): Promise<Sonuc<{ satirlar: SilinenSatir[] }>> {
  return sarY("silinenleriGetir", async () => ({ satirlar: await silinenleriListele(tur) }), "kayit.iptal");
}

async function kaliciCalistir<T extends object>(f: (d: { adminId: string; siteId: string }) => Promise<T>): Promise<Sonuc<T>> {
  try {
    const d = await destekBaglami();
    if (!d) return { ok: false, hata: "Kalıcı silme yalnız platform destek modunda yapılabilir." };
    return { ok: true, ...(await f({ adminId: d.adminId, siteId: d.siteId })) };
  } catch (e) {
    if (e instanceof PlatformIslemHatasi || e instanceof FinansHatasi) return { ok: false, hata: e.message };
    console.error("[kalici-sil] hata", e instanceof Error ? e.message : e);
    return { ok: false, hata: "İşlem tamamlanamadı; hiçbir şey silinmedi." };
  }
}
export async function kaliciSilOnizleEylem(tur: string, id: string): Promise<Sonuc<{ onizleme: KaliciOnizleme }>> {
  return kaliciCalistir(async (d) => ({ onizleme: await kaliciSilOnizle(d.adminId, { siteId: d.siteId, tur, id: String(id ?? "") }) }));
}
export async function kaliciSilEylem(tur: string, id: string, onayMetni: string, totpKodu: string): Promise<Sonuc<{ sonuc: KaliciSilSonuc }>> {
  return kaliciCalistir(async (d) => ({ sonuc: await kaliciSil(d.adminId, { siteId: d.siteId, tur, id: String(id ?? ""), onayMetni, totpKodu }) }));
}
