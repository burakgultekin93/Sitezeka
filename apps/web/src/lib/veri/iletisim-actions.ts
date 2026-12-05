"use server";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import { izinGerekli, type Izin } from "@/lib/yetki";

// İletişim merkezi server action'ları (V2-07). Hepsi { ok, ... } döner; hata mesajı kullanıcıya gösterilebilir Türkçe metindir.
// SİMÜLASYON: gerçek SMS/e-posta yok (ONAY-12). Sayfa yenilemesini (router.refresh) çağıran ekran yapar.
import { HesapHatasi } from "@sitezeka/hesap";
import { IletisimHatasi } from "@sitezeka/iletisim";
import { BorclandirmaHatasi } from "./borclandirma";
import {
  asistanTaslaklariniKuyruga as kuyrugaCekirdek, gidenKutusu as gidenCekirdek, gonderSimule as gonderCekirdek, iptal as iptalCekirdek, krediGetir as krediCekirdek,
  kuyrukOnayla as onaylaCekirdek, onizle as onizleCekirdek, sablonlariGetir as sablonCekirdek, zamanla as zamanlaCekirdek, zamanlanmisCalistir as zamanlanmisCekirdek,
  type GidenKutusu, type GonderimSonuc, type IletisimSecenek, type KitleTanimi, type KuyrukSonuc, type Kanal, type Onizleme, type SablonKaydi, type SablonSecimi,
} from "./iletisim";

export type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T extends object>(f: () => Promise<T>, yazma: Izin | false = false): Promise<Sonuc<T>> {
  try {
    await (yazma ? izinGerekli(yazma) : okumaYetkisi());
    return { ok: true, ...(await f()) };
  } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof IletisimHatasi || e instanceof BorclandirmaHatasi || e instanceof HesapHatasi) return { ok: false, hata: e.message };
    console.error("[iletisim]", e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı. " + (e instanceof Error ? e.message : "") };
  }
}
const sarY = <T extends object>(f: () => Promise<T>, izin: Izin = "iletisim.gonder") => sar(f, izin) as unknown as ReturnType<typeof sar<T>>;

export async function iletisimOnizle(kitle: KitleTanimi, sablon: SablonSecimi, kanal: Kanal, secenek?: IletisimSecenek): Promise<Sonuc<{ onizleme: Onizleme }>> {
  return sar(async () => ({ onizleme: await onizleCekirdek(kitle, sablon, kanal, secenek) }));
}
export async function iletisimGonderSimule(kitle: KitleTanimi, sablon: SablonSecimi, kanal: Kanal, secenek?: IletisimSecenek): Promise<Sonuc<{ sonuc: GonderimSonuc }>> {
  return sarY(async () => ({ sonuc: await gonderCekirdek(kitle, sablon, kanal, secenek) }));
}
export async function iletisimZamanla(kitle: KitleTanimi, sablon: SablonSecimi, kanal: Kanal, zamanlama: string, secenek?: IletisimSecenek): Promise<Sonuc<{ sonuc: GonderimSonuc }>> {
  return sarY(async () => ({ sonuc: await zamanlaCekirdek(kitle, sablon, kanal, zamanlama, secenek) }));
}
export async function iletisimIptal(gonderimId: string, gerekce?: string): Promise<Sonuc<{ gonderimId: string; iadeKredi: number; krediKalan: number }>> {
  return sarY(() => iptalCekirdek(gonderimId, gerekce));
}
/** Demo zamanlayıcı: zamanı gelmiş ZAMANLANDI kayıtları simüle eder ("demo zamanını ilerlet"). */
export async function iletisimZamanlanmisCalistir(bugun?: string): Promise<Sonuc<{ sonuclar: { gonderimId: string; aliciSayisi: number }[] }>> {
  return sarY(async () => ({ sonuclar: await zamanlanmisCekirdek(bugun) }));
}
export async function iletisimGidenKutusu(): Promise<Sonuc<{ kutu: GidenKutusu }>> {
  return sar(async () => ({ kutu: await gidenCekirdek() }));
}
export async function iletisimKredi(): Promise<Sonuc<{ kredi: number }>> {
  return sar(async () => ({ kredi: await krediCekirdek() }));
}
export async function iletisimSablonlar(): Promise<Sonuc<{ sablonlar: SablonKaydi[] }>> {
  return sar(async () => ({ sablonlar: await sablonCekirdek() }));
}
export async function iletisimAsistanTaslaklariniKuyruga(taslakIds: string[], kanal?: Kanal): Promise<Sonuc<{ sonuc: KuyrukSonuc }>> {
  return sarY(async () => ({ sonuc: await kuyrugaCekirdek(taslakIds, kanal) }));
}
export async function iletisimKuyrukOnayla(gonderimId: string, yasakliOverrideGerekce?: string): Promise<Sonuc<{ sonuc: GonderimSonuc }>> {
  return sarY(async () => ({ sonuc: await onaylaCekirdek(gonderimId, { yasakliOverrideGerekce }) }));
}
