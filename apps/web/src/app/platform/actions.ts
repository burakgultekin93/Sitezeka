"use server";
// B6: platform server action'ları. Her biri önce platformGerekli() (geçerli platform oturumu + DB'de aktif PlatformYonetici); yoksa genel hata (middleware zaten 404 verir).
import { revalidatePath } from "next/cache";
import { PlatformIslemHatasi, denemeUzatEylem, odemeOnayla, odemeReddet, siteAktifEt, siteAskiyaAl, siteYenidenAc } from "@/lib/platform/eylem";
import { birimAdiDegistir, bolumTurleriTopluAyarla, fiyatKilidiKaldir, fiyatSatiriEkle, faturaDaireSayisiAyarla, indirimKaldir, indirimTanimla, siteAdiDegistir } from "@/lib/platform/ozel-yetki";
import { PlatformYetkiHatasi, platformGerekli } from "@/lib/platform/oturum";

export type EylemSonuc = { ok: true; mesaj: string } | { ok: false; hata: string };

async function calistir(f: (adminId: string) => Promise<string>): Promise<EylemSonuc> {
  try {
    const o = await platformGerekli();
    const mesaj = await f(o.kullaniciId);
    revalidatePath("/platform", "layout");
    return { ok: true, mesaj };
  } catch (e) {
    if (e instanceof PlatformIslemHatasi) return { ok: false, hata: e.message };
    if (e instanceof PlatformYetkiHatasi) return { ok: false, hata: "Oturum geçersiz." };
    console.error("[platform] eylem hatası", e instanceof Error ? e.message : e);
    return { ok: false, hata: "İşlem tamamlanamadı." };
  }
}
const tarih = (d: Date) => d.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" });

export async function aktifEtAction(siteId: string, donem: string, neden: string, planKodu?: string): Promise<EylemSonuc> {
  return calistir(async (a) => `Aktive edildi; dönem sonu ${tarih((await siteAktifEt(a, { siteId, donem, neden, planKodu: planKodu || undefined })).donemBitis)}.`);
}
export async function denemeUzatAction(siteId: string, gun: number, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => `Deneme uzatıldı; yeni bitiş ${tarih((await denemeUzatEylem(a, { siteId, gun, neden })).denemeBitis)}.`);
}
export async function askiyaAlAction(siteId: string, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => { await siteAskiyaAl(a, { siteId, neden }); return "Site askıya alındı."; });
}
export async function yenidenAcAction(siteId: string, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => { const r = await siteYenidenAc(a, { siteId, neden }); return `Site yeniden açıldı (${r.durum}).`; });
}
export async function odemeOnaylaAction(odemeId: string, donem: string, not: string): Promise<EylemSonuc> {
  return calistir(async (a) => `Ödeme onaylandı; abonelik aktif, dönem sonu ${tarih((await odemeOnayla(a, { odemeId, donem, not })).donemBitis)}.`);
}
export async function odemeReddetAction(odemeId: string, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => { await odemeReddet(a, { odemeId, neden }); return "Ödeme bildirimi reddedildi."; });
}

// ---- B7 özel yetkiler (yalnız platform oturumu; neden zorunlu; tek transaction) ----
export async function siteAdiDegistirAction(siteId: string, yeniAd: string, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => `Site adı "${(await siteAdiDegistir(a, { siteId, yeniAd, neden })).ad}" olarak değiştirildi.`);
}
export async function birimAdiDegistirAction(siteId: string, birimAdi: string, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => `Birim adı "${(await birimAdiDegistir(a, { siteId, birimAdi, neden })).birimAdi}" olarak değiştirildi.`);
}
export async function bolumTurleriTopluAction(siteId: string, tur: string, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => { const r = await bolumTurleriTopluAyarla(a, { siteId, tur, neden }); return `${r.degisen} bölümün türü ${tur} yapıldı (toplam ${r.toplam}).`; });
}
export async function faturaDaireAyarlaAction(siteId: string, sayi: string, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => { const r = await faturaDaireSayisiAyarla(a, { siteId, sayi: sayi.trim() === "" ? null : sayi, neden }); return `Faturalanan daire sayısı ${r.faturalanan} (gerçek ${r.gercek}).`; });
}
export async function fiyatEkleAction(g: { planKodu: string; donem: string; daireBasiKurus: string; tabanKurus: string; kademe: string; gecerlilikTarihi: string; neden: string }): Promise<EylemSonuc> {
  return calistir(async (a) => { await fiyatSatiriEkle(a, g); return "Yeni fiyat satırı eklendi (mevcut abonelik kayıtları değişmedi)."; });
}
export async function indirimTanimlaAction(g: { siteId: string; tur: string; deger: string; bitis: string; aciklama: string; neden: string }): Promise<EylemSonuc> {
  return calistir(async (a) => { await indirimTanimla(a, g); return "İndirim tanımlandı."; });
}
export async function indirimKaldirAction(siteId: string, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => { await indirimKaldir(a, { siteId, neden }); return "İndirim kaldırıldı (pasifleştirildi)."; });
}
export async function fiyatKilidiKaldirAction(siteId: string, neden: string): Promise<EylemSonuc> {
  return calistir(async (a) => { await fiyatKilidiKaldir(a, { siteId, neden }); return "Fiyat kilidi kaldırıldı; sonraki aktivasyon/yenilemede güncel fiyat uygulanır."; });
}
