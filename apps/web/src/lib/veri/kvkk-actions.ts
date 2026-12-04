"use server";

// V3-H2b KVKK action'ları. Sakin yazması: sakinErisimi(daire, true) (kendi dairesi; yönetici/demo her daire; denetçi yazamaz).
// Başvuru oluşturma giriş gerektirmez (herkese açık form; metin sınırları serviste). Yanıtlama/istatistik/liste: yönetici (sar/sarY).
import { FinansHatasi, sar, sarY, type Sonuc } from "./finans-ortak";
import { siteGetir } from "./daireler";
import { hizSiniriKontrol, HizSiniriHatasi, istemciAnahtari } from "@/lib/hiz-siniri";
import { sakinErisimi, YetkiHatasi, OturumHatasi } from "@/lib/oturum";
import type { RizaKodu } from "@/lib/kvkk-sabit";
import {
  basvuruListele as listeCekirdek, basvuruOlustur as olusturCekirdek, basvuruYanitla as yanitCekirdek, okunduKaydet as okunduYaz, okunduSorgula as okunduOku,
  rizaDurumu as durumCekirdek, rizaGeriAl as geriCekirdek, rizaIstatistigi as istCekirdek, rizaVer as verCekirdek,
  type BasvuruGirdi, type BasvuruOzet, type OkunduDurumu, type RizaDurumu, type RizaIstatistik,
} from "./kvkk";

async function sakinSar<T extends object>(ad: string, daire: string, yazma: boolean, f: (siteId: string) => Promise<T>): Promise<Sonuc<T>> {
  try {
    await sakinErisimi(daire, yazma);
    return { ok: true, ...(await f((await siteGetir()).id)) };
  } catch (e) {
    if (e instanceof FinansHatasi || e instanceof YetkiHatasi || e instanceof OturumHatasi) return { ok: false, hata: e.message };
    console.error(`[${ad}]`, e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı." };
  }
}

export async function aydinlatmaOkunduSorgula(daire: string): Promise<Sonuc<{ durum: OkunduDurumu }>> {
  return sakinSar("aydinlatmaOkunduSorgula", daire, false, async (s) => ({ durum: await okunduOku(s, daire) }));
}
export async function aydinlatmaOkunduKaydet(daire: string): Promise<Sonuc<{ durum: OkunduDurumu }>> {
  return sakinSar("aydinlatmaOkunduKaydet", daire, true, async (s) => ({ durum: await okunduYaz(s, daire) }));
}
export async function rizaDurumuGetir(daire: string, rizaKodu: RizaKodu): Promise<Sonuc<{ durum: RizaDurumu }>> {
  return sakinSar("rizaDurumuGetir", daire, false, async (s) => ({ durum: await durumCekirdek(s, daire, rizaKodu) }));
}
export async function rizaVer(daire: string, rizaKodu: RizaKodu): Promise<Sonuc<{ durum: RizaDurumu }>> {
  return sakinSar("rizaVer", daire, true, async (s) => ({ durum: await verCekirdek(s, daire, rizaKodu) }));
}
export async function rizaGeriAl(daire: string, rizaKodu: RizaKodu): Promise<Sonuc<{ durum: RizaDurumu }>> {
  return sakinSar("rizaGeriAl", daire, true, async (s) => ({ durum: await geriCekirdek(s, daire, rizaKodu) }));
}
export async function rizaIstatistigi(): Promise<Sonuc<{ istatistik: RizaIstatistik[] }>> {
  return sar("rizaIstatistigi", async () => ({ istatistik: await istCekirdek((await siteGetir()).id) }));
}
export async function kvkkBasvuruOlustur(g: BasvuruGirdi): Promise<Sonuc<{ basvuru: BasvuruOzet }>> {
  try {
    hizSiniriKontrol(`kvkk-basvuru:${await istemciAnahtari()}`, 3, 10 * 60_000); // herkese açık form: 10 dk'da 3 başvuru
    return { ok: true, basvuru: await olusturCekirdek((await siteGetir()).id, g) };
  }
  catch (e) {
    if (e instanceof FinansHatasi || e instanceof HizSiniriHatasi) return { ok: false, hata: e.message };
    console.error("[kvkkBasvuruOlustur]", e);
    return { ok: false, hata: "Başvuru kaydedilemedi; lütfen tekrar deneyin." };
  }
}
export async function kvkkBasvuruListele(): Promise<Sonuc<{ basvurular: BasvuruOzet[] }>> {
  return sar("kvkkBasvuruListele", async () => ({ basvurular: await listeCekirdek((await siteGetir()).id) }));
}
export async function kvkkBasvuruYanitla(id: string, sablon: string, yanitMetni: string): Promise<Sonuc<{ basvuru: BasvuruOzet }>> {
  return sarY("kvkkBasvuruYanitla", async () => ({ basvuru: await yanitCekirdek((await siteGetir()).id, id, sablon, yanitMetni) }));
}
