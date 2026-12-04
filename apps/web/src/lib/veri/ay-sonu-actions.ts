"use server";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import type { RaporSatiri, RaporSutun } from "@sitezeka/muhasebe";
import { AySonuHatasi, ayPaketiVerisi, type AyPaketiVerisi, type BorcluSatiri, type KapanisKontrolu } from "./ay-sonu";
import { ayPaketiAciklama, yerTutucuDegerleri, ZORUNLU_YER_TUTUCU, type AyPaketiAciklamasi } from "./ay-sonu-aciklama";
import { yerTutucuDogrula } from "./ay-sonu-yer-tutucu";

// F-3 ay sonu sihirbazı server action'ları. Salt okur; hiçbir kayıt oluşturmaz (indirme kaydı /api/ay-sonu rotasında).
// Yetki: yönetici + denetçi (spec §8). AI burada yalnız şablon üretir; rakamlar sunucuda yer tutucudan dolar.
export type AySonuSonuc<T> = ({ ok: true } & T) | { ok: false; hata: string; ayrinti?: string[] };

export interface RaporOzeti { sutunlar: RaporSutun[]; satirlar: RaporSatiri[]; toplamlar: RaporSatiri | null; ozet: Record<string, number>; kalinSatirlar: number[] }
export interface AySonuPaketi {
  donem: string; ad: string; siteAdi: string; hesapTarihi: string;
  kapanis: KapanisKontrolu;
  mizan: RaporOzeti; mizanDengeli: boolean; gelirGider: RaporOzeti;
  borclular: BorcluSatiri[]; borcluToplam: AyPaketiVerisi["borcluToplam"];
  tahsilatOrani: number;
  /** {{yer_tutucu}} -> değer (renkli gösterim ve ipucu için). */
  yerTutucular: Record<string, string>;
}

const raporOzeti = (r: AyPaketiVerisi["mizan"]): RaporOzeti => ({ sutunlar: r.sutunlar, satirlar: r.satirlar, toplamlar: r.toplamlar, ozet: r.ozet, kalinSatirlar: r.kalinSatirlar ?? [] });

async function sar<T extends object>(f: () => Promise<T>): Promise<AySonuSonuc<T>> {
  try { await okumaYetkisi(); return { ok: true, ...(await f()) }; } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof AySonuHatasi) return { ok: false, hata: e.message };
    if (e instanceof Error && /^Düzenlenen metin/.test(e.message)) return { ok: false, hata: e.message };
    console.error("[ay-sonu]", e);
    return { ok: false, hata: "Ay sonu paketi hazırlanamadı; işlem yapılmadı." };
  }
}

/** Adım 1-3 için tek çağrı: kontrol listesi + paket verisi + açıklama taslağı. */
export async function aySonuPaketiGetir(donem: string): Promise<AySonuSonuc<{ paket: AySonuPaketi; aciklama: AyPaketiAciklamasi }>> {
  return sar(async () => {
    const v = await ayPaketiVerisi(donem);
    const aciklama = await ayPaketiAciklama(donem, { veri: v });
    const paket: AySonuPaketi = {
      donem: v.donem, ad: v.ad, siteAdi: v.siteAdi, hesapTarihi: v.hesapTarihi, kapanis: v.kapanis,
      mizan: raporOzeti(v.mizan), mizanDengeli: v.mizanDengeli, gelirGider: raporOzeti(v.gelirGider),
      borclular: v.borclular, borcluToplam: v.borcluToplam, tahsilatOrani: v.tahsilatOrani, yerTutucular: yerTutucuDegerleri(v),
    };
    return { paket, aciklama };
  });
}

/**
 * Yönetici düzenlemesi: paragraflar {{yer_tutucu}} içeren şablondur. Sunucuda doğrulanır:
 * rakam, sayı sözcüğü, bilinmeyen yer tutucu ya da hüküm/suçlama dili varsa SESSİZCE DÜZELTİLMEZ, hata döner (ne düzeltileceği `ayrinti`de listelenir).
 */
export async function aciklamaDuzenle(donem: string, sablon: string[]): Promise<AySonuSonuc<{ aciklama: AyPaketiAciklamasi }>> {
  try { await okumaYetkisi(); } catch (e) { return { ok: false, hata: e instanceof YetkiHatasi ? e.message : "Yetki hatası." }; }
  try {
    const v = await ayPaketiVerisi(donem);
    const izinli = Object.keys(yerTutucuDegerleri(v));
    const temiz = (Array.isArray(sablon) ? sablon : []).map((p) => String(p).trim()).filter(Boolean);
    if (temiz.length === 0) return { ok: false, hata: "Açıklama boş olamaz." };
    const dg = yerTutucuDogrula(temiz, izinli, ZORUNLU_YER_TUTUCU);
    if (dg.reddedilenCumleler.length > 0) {
      const ad = { RAKAM: "Rakam yazılamaz; sayıyı yer tutucuyla ekleyin", BILINMEYEN_YER_TUTUCU: "Bilinmeyen ya da bozuk yer tutucu", SAYI_SOZCUGU: "Sayı sözcüğü yazılamaz; yer tutucu kullanın", YASAKLI_IFADE: "Bu ifade kullanılamaz (hüküm, ibra ya da suçlama dili)" } as const;
      return { ok: false, hata: "Metin kurallara uymuyor: sayıları ve tutarları yazmayın, yalnız yer tutucuları kullanın.", ayrinti: dg.reddedilenCumleler.map((r) => `${ad[r.neden]}: "${r.cumle}"`) };
    }
    if (dg.eksikZorunlu.length) return { ok: false, hata: `Şu yer tutucular metinde kalmalı: ${dg.eksikZorunlu.map((k) => `{{${k}}}`).join(", ")}.` };
    return { ok: true, aciklama: await ayPaketiAciklama(donem, { veri: v, duzenlenmisSablon: temiz }) };
  } catch (e) {
    if (e instanceof AySonuHatasi) return { ok: false, hata: e.message };
    console.error("[ay-sonu]", e);
    return { ok: false, hata: "Açıklama doğrulanamadı; metin kaydedilmedi." };
  }
}
