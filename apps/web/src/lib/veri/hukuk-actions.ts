"use server";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import { izinGerekli, type Izin } from "@/lib/yetki";

// Hukuk işlemleri server action'ları (V2-10). Hepsi { ok, ... } döner; hata mesajı kullanıcıya gösterilebilir Türkçe metindir.
// Üretilen belgeler TASLAK — AVUKAT ONAYI BEKLİYOR; indirme: /api/hukuk/belge/... (docx). Ürün göndermez.
import { HesapHatasi } from "@sitezeka/hesap";
import {
  antetliEvrak as antetliCekirdek, daireHukukDurumlari as durumlarCekirdek, durumGuncelle as durumCekirdek, HukukHatasi, hukukDosyalari as dosyalarCekirdek,
  icraOnBilgi as icraCekirdek, ihtarAdaylari as adayCekirdek, topluIhtarOlustur as topluCekirdek, vekaletname as vekaletCekirdek,
  type DaireHukukDurumu, type HukukAsamaKodu, type HukukDosyaOzeti, type IcraOnBilgiSonucu, type IhtarAdayi, type TopluIhtarSonucu,
} from "./hukuk";

export type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T extends object>(f: () => Promise<T>, yazma: Izin | false = false): Promise<Sonuc<T>> {
  try {
    await (yazma ? izinGerekli(yazma) : okumaYetkisi());
    return { ok: true, ...(await f()) };
  } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof HukukHatasi || e instanceof HesapHatasi) return { ok: false, hata: e.message };
    console.error("[hukuk]", e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı. " + (e instanceof Error ? e.message : "") };
  }
}
const sarY = <T extends object>(f: () => Promise<T>, izin: Izin = "ayar.degistir") => sar(f, izin) as unknown as ReturnType<typeof sar<T>>;

export async function ihtarAdaylariGetir(secenek?: { minAy?: number; minTutarKurus?: number }): Promise<Sonuc<{ adaylar: IhtarAdayi[] }>> {
  return sar(async () => ({ adaylar: await adayCekirdek(secenek) }));
}
export async function topluIhtarUret(daireler: string[], secenek: { tarih: string; sonOdemeGunu?: number; gonderimYontemi?: string }): Promise<Sonuc<{ sonuc: TopluIhtarSonucu }>> {
  return sarY(async () => ({ sonuc: await topluCekirdek(daireler, secenek) }));
}
export async function icraOnBilgiUret(dosyaId: string): Promise<Sonuc<{ sonuc: IcraOnBilgiSonucu }>> {
  return sarY(async () => ({ sonuc: await icraCekirdek(dosyaId) }));
}
export async function hukukDurumGuncelle(dosyaId: string, asama: "ICRADA" | "KAPANDI", not: string, avukatAd?: string): Promise<Sonuc<{ dosyaId: string; onceki: HukukAsamaKodu; asama: HukukAsamaKodu }>> {
  return sarY(() => durumCekirdek(dosyaId, asama, not, avukatAd));
}
export async function hukukDosyalariGetir(): Promise<Sonuc<{ dosyalar: HukukDosyaOzeti[] }>> {
  return sar(async () => ({ dosyalar: await dosyalarCekirdek() }));
}
/** Daire listesi "icrada" işareti için: kod -> açık hukuk dosyası aşaması. */
export async function daireHukukDurumuGetir(): Promise<Sonuc<{ durumlar: Record<string, DaireHukukDurumu> }>> {
  return sar(async () => ({ durumlar: Object.fromEntries(await durumlarCekirdek()) }));
}
/** Vekâletname .docx üretilebilirliğini doğrular (hata erken görünsün) ve indirme adresini döner. */
export async function vekaletnameHazirla(daireKod: string, toplantiId: string, ek?: { vekilAd?: string; vekilSifat?: string }): Promise<Sonuc<{ dosyaAd: string; indirUrl: string; uyarilar: string[] }>> {
  return sarY(async () => {
    const c = await vekaletCekirdek(daireKod, toplantiId, ek);
    const q = new URLSearchParams({ daire: daireKod, toplanti: toplantiId, ...(ek?.vekilAd ? { vekil: ek.vekilAd } : {}), ...(ek?.vekilSifat ? { sifat: ek.vekilSifat } : {}) });
    return { dosyaAd: c.dosyaAd, indirUrl: `/api/hukuk/belge/vekaletname?${q}`, uyarilar: c.uyarilar };
  });
}
export async function antetliEvrakHazirla(g: { konu: string; metin?: string }): Promise<Sonuc<{ dosyaAd: string; indirUrl: string }>> {
  return sarY(async () => {
    const c = await antetliCekirdek(g);
    return { dosyaAd: c.dosyaAd, indirUrl: `/api/hukuk/belge/antetli?${new URLSearchParams({ konu: g.konu, ...(g.metin ? { metin: g.metin } : {}) })}` };
  });
}
