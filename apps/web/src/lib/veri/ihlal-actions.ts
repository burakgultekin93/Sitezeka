"use server";
// KI-1: kural ihlali ve cezai şart server action'ları. TASLAK — AVUKAT ONAYI BEKLİYOR. Hepsi { ok: true, ... } | { ok: false, hata } döner.
// Yetki: izin anahtarı "ihlal" (yönetici paketi) — okuma dahil (R-15: liste yalnız yönetici/yetkili). Ayar değişikliği "ayar.degistir".
// Sakin portalı action'ları sakinSarmala ile yalnız KENDİ dairesini görür (başka daire = 404; foto/tanık hiç dönmez).
import { HesapHatasi } from "@sitezeka/hesap";
import { IhlalMetinHatasi } from "@sitezeka/genel-kurul";
import { MuhasebeHatasi } from "@sitezeka/muhasebe";
import { YetkiHatasi, aktifBaglam } from "@/lib/oturum";
import { izinGerekli, izinKontrol } from "@/lib/yetki";
import { BorclandirmaHatasi } from "./borclandirma";
import { FinansHatasi } from "./finans-ortak";
import { sakinSarmala, type SakinSonuc } from "./sakin-erisim";
import {
  cezaKes as cezaKesCekirdek, cezaSonuclandir as sonuclandirCekirdek, hukukaAktar as aktarCekirdek, ihlalAyariOku as ayarOku, ihlalAyariYaz as ayarYaz,
  ihlalBelgeMetni as belgeCekirdek, ihlalDetay as detayCekirdek, ihlalFotoEkle as fotoEkleCekirdek, ihlalFotoOku as fotoOkuCekirdek, ihlalIptalEt as iptalCekirdek,
  ihlalKaydet as kaydetCekirdek, ihlalListele as listeleCekirdek, ihtarVer as ihtarCekirdek, itirazKaydet as itirazCekirdek, sakinIhlalGorunumu as sakinGorunumCekirdek,
  sakinItirazYaz as sakinItirazCekirdek, tutanakNoVer as tutanakCekirdek, uyariVer as uyariCekirdek,
  type BelgeSecenek, type BelgeTuru, type CezaKesGirdisi, type CezaKesSonuc, type FotoBilgisi, type IhlalAyari, type IhlalBelgesi, type IhlalDetay, type IhlalGirdisi,
  type IhlalOzet, type SakinCezaSatiri, type SonucGirdisi, type SonucSonuc,
} from "./ihlal";

export type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };
const BILINEN = [FinansHatasi, BorclandirmaHatasi, MuhasebeHatasi, YetkiHatasi, HesapHatasi, IhlalMetinHatasi];

async function sar<T extends object>(ad: string, f: () => Promise<T>, izin: "ihlal" | "ayar.degistir", yazma: boolean): Promise<Sonuc<T>> {
  try {
    if (yazma) await izinGerekli(izin);
    else if (!(await izinKontrol(await aktifBaglam(), izin))) throw new YetkiHatasi("Bu bilgiyi görme izniniz yok (kural ihlali kayıtları yalnız yönetici ve yetkili kullanıcıya açıktır).");
    return { ok: true, ...(await f()) };
  } catch (e) {
    if (BILINEN.some((k) => e instanceof k)) return { ok: false, hata: (e as Error).message };
    console.error(`[${ad}]`, e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı. " + (e instanceof Error ? e.message : "") };
  }
}
const yaz = <T extends object>(ad: string, f: () => Promise<T>) => sar(ad, f, "ihlal", true);
const oku = <T extends object>(ad: string, f: () => Promise<T>) => sar(ad, f, "ihlal", false);

// ---------------------------------------------------------------- ayar
export async function ihlalAyariGetir(): Promise<Sonuc<{ ayar: IhlalAyari }>> {
  return oku("ihlalAyariGetir", async () => ({ ayar: await ayarOku() }));
}
/** Modül aç/kapat, uyarı zorunluluğu, üst sınır (kuruş; null = sınır yok), itiraz süresi (gün). Yalnız yönetici ("ayar.degistir"). */
export async function ihlalAyariKaydet(g: Partial<IhlalAyari>): Promise<Sonuc<{ ayar: IhlalAyari }>> {
  return sar("ihlalAyariKaydet", async () => ({ ayar: await ayarYaz(g) }), "ayar.degistir", true);
}

// ---------------------------------------------------------------- okuma
export async function ihlalListele(filtre?: { daireKod?: string; durum?: string }): Promise<Sonuc<{ ayar: IhlalAyari; ihlaller: IhlalOzet[] }>> {
  return oku("ihlalListele", () => listeleCekirdek(filtre));
}
export async function ihlalDetay(ihlalId: string): Promise<Sonuc<{ ihlal: IhlalDetay }>> {
  return oku("ihlalDetay", async () => ({ ihlal: await detayCekirdek(ihlalId) }));
}
/** Yönetici önizlemesi (base64). */
export async function ihlalFotoGetir(ihlalId: string, fotoId: string): Promise<Sonuc<{ ad: string; mime: string; base64: string }>> {
  return oku("ihlalFotoGetir", () => fotoOkuCekirdek(ihlalId, fotoId));
}
/** Belge metni (TASLAK). indirUrl docx indirir: /api/ihlal/belge?ihlal=&tur=. */
export async function ihlalBelgeUret(ihlalId: string, tur: BelgeTuru, secenek?: BelgeSecenek): Promise<Sonuc<{ belge: IhlalBelgesi }>> {
  return oku("ihlalBelgeUret", async () => ({ belge: await belgeCekirdek(ihlalId, tur, secenek) }));
}

// ---------------------------------------------------------------- yazma
export async function ihlalKaydet(g: IhlalGirdisi): Promise<Sonuc<{ ihlalId: string; tutanakNo: string | null; daireKod: string }>> {
  return yaz("ihlalKaydet", () => kaydetCekirdek(g));
}
export async function tutanakNoVer(ihlalId: string): Promise<Sonuc<{ tutanakNo: string }>> {
  return yaz("tutanakNoVer", () => tutanakCekirdek(ihlalId));
}
/** FormData alanı: "dosya" (JPG/PNG, en çok 5 MB, ihlal başına 10). */
export async function ihlalFotoEkle(ihlalId: string, fd: FormData): Promise<Sonuc<{ foto: FotoBilgisi; fotoSayisi: number }>> {
  return yaz("ihlalFotoEkle", () => fotoEkleCekirdek(ihlalId, fd));
}
export async function uyariVer(ihlalId: string, g?: { tarih?: string }): Promise<Sonuc<{ adimId: string; metin: string; belge: IhlalBelgesi }>> {
  return yaz("uyariVer", () => uyariCekirdek(ihlalId, g));
}
export async function ihtarVer(ihlalId: string, g?: { sureGun?: number; yontem?: string; tarih?: string }): Promise<Sonuc<{ adimId: string; metin: string; belge: IhlalBelgesi }>> {
  return yaz("ihtarVer", () => ihtarCekirdek(ihlalId, g));
}
/** Ceza kararı + tahakkuk (CEZAI_SART) + fiş. Dayanak türü: YP_MADDESI | KURUL_KARARI | YONETIM_KARARI | YOK. Ek onay kutusu yoktur. */
export async function cezaKes(g: CezaKesGirdisi): Promise<Sonuc<{ sonuc: CezaKesSonuc }>> {
  return yaz("cezaKes", async () => ({ sonuc: await cezaKesCekirdek(g) }));
}
/** Yönetici adına itiraz kaydı; süre aşımı yalnız sureAsimiKabul=true ile. */
export async function itirazKaydet(cezaId: string, g: { gerekce: string; sureAsimiKabul?: boolean }): Promise<Sonuc<{ adimId: string; cezaId: string; sureAsimi: boolean }>> {
  return yaz("itirazKaydet", () => itirazCekirdek(cezaId, g));
}
/** KESINLESTI (itirazsız süre dolunca ya da itiraz reddedilerek) veya IPTAL (ters fiş + tahakkuk IPTAL; bakiye eski haline döner). */
export async function cezaSonuclandir(cezaId: string, g: SonucGirdisi): Promise<Sonuc<{ sonuc: SonucSonuc }>> {
  return yaz("cezaSonuclandir", async () => ({ sonuc: await sonuclandirCekirdek(cezaId, g) }));
}
/** Cezası olmayan ihlal kaydını geçersiz kılar (silme yok). */
export async function ihlalIptalEt(ihlalId: string, gerekce: string): Promise<Sonuc<{ ihlalId: string }>> {
  return yaz("ihlalIptalEt", () => iptalCekirdek(ihlalId, gerekce));
}
/** Yalnız KESINLESTI ve açık itiraz yokken; mevcut HukukDosyasi (ICRA_HAZIRLIK, taslak). */
export async function hukukaAktar(cezaId: string, g?: { not?: string; avukatAd?: string }): Promise<Sonuc<{ dosyaId: string }>> {
  return yaz("hukukaAktar", () => aktarCekirdek(cezaId, g));
}

// ---------------------------------------------------------------- sakin portalı (yalnız kendi bölümü)
export async function sakinIhlalListesi(daireKod: string): Promise<SakinSonuc<{ cezalar: SakinCezaSatiri[] }>> {
  return sakinSarmala("sakinIhlalListesi", daireKod, (d) => sakinGorunumCekirdek(d));
}
/** Sakin itirazı: yalnız süre içinde ve yalnız kendi dairesinin kararı. Yönetici önizlemesi yazamaz (demo yönetici hariç). */
export async function sakinItirazEt(daireKod: string, cezaId: string, gerekce: string): Promise<SakinSonuc<{ adimId: string; cezaId: string }>> {
  return sakinSarmala("sakinItirazEt", daireKod, async (d) => {
    const b = await aktifBaglam();
    if (!b.demoYonetici && !b.roller.includes("SAKIN")) throw new FinansHatasi("Önizleme salt okunurdur: sakin adına itiraz yapılamaz.");
    const r = await sakinItirazCekirdek(d, cezaId, gerekce);
    return { adimId: r.adimId, cezaId: r.cezaId };
  });
}
