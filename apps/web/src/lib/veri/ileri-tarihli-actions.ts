"use server";
// F-1 İleri tarihli borç server action'ları: yalnız yönetici/denetçi (salt okuma). Sakin portalı yaklasanOdemeler'i sayfada sakinErisimi ile çağırır.
import type { ListeExcelIstegi } from "@/lib/liste-excel";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import { ileriTarihliExcelVerisi, ileriTarihliMatris, odemePlaniDaire, odemePlaniExcelVerisi, type IleriFiltre, type IleriTarihliSonuc, type OdemePlani } from "./ileri-tarihli";

type Sonuc<T> = { ok: true; veri: T } | { ok: false; hata: string };
async function sar<T>(f: () => Promise<T>): Promise<Sonuc<T>> {
  try { await okumaYetkisi(); return { ok: true, veri: await f() }; }
  catch (e) {
    if (e instanceof YetkiHatasi) return { ok: false, hata: e.message };
    console.error("[ileri-tarihli]", e);
    return { ok: false, hata: "İleri tarihli borç hesaplanamadı." };
  }
}

export async function ileriTarihliMatrisAction(f: IleriFiltre = {}): Promise<Sonuc<IleriTarihliSonuc>> { return sar(() => ileriTarihliMatris(f)); }
export async function odemePlaniAction(daireKod: string, f: IleriFiltre = {}): Promise<Sonuc<OdemePlani & { siteAdi: string; uretimTarihi: string }>> { return sar(() => odemePlaniDaire(daireKod, f)); }
export async function ileriTarihliExcelAction(f: IleriFiltre = {}): Promise<Sonuc<ListeExcelIstegi>> { return sar(() => ileriTarihliExcelVerisi(f)); }
export async function odemePlaniExcelAction(daireKod: string, f: IleriFiltre = {}): Promise<Sonuc<ListeExcelIstegi>> { return sar(() => odemePlaniExcelVerisi(daireKod, f)); }
