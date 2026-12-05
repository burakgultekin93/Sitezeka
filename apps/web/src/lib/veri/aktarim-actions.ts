"use server";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import { izinGerekli, type Izin } from "@/lib/yetki";
// V2-06 Excel aktarım server action'ları. Dosya FormData'dan gelir (kalıcı saklanmaz). Hepsi { ok, ... } | { ok:false, hata } döner.
import { db } from "@/lib/db";
import { siteSecimiGetir } from "./site-secim";
import { FinansHatasi, type Sonuc } from "./finans-ortak";
import {
  aktarimGecmisi as gecmisCekirdek, geriAl as geriAlCekirdek, onizle as onizleCekirdek, uygula as uygulaCekirdek,
  type AktarimGirdi, type AktarimOzet, type Bicim, type Esleme, type GeriAlSonuc, type HedefTur, type OnizleSecenek, type OnizleSonuc, type UygulaSonuc,
} from "./aktarim";

async function sar<T extends object>(f: () => Promise<T>, yazma: Izin | false = false): Promise<Sonuc<T>> {
  try {
    await (yazma ? izinGerekli(yazma) : okumaYetkisi()); // KY-B: önceki sürümde yetki denetimi yoktu (yalnız middleware yolu); artık sunucuda
    return { ok: true, ...(await f()) }; }
  catch (e) {
    if (e instanceof YetkiHatasi || e instanceof FinansHatasi) return { ok: false, hata: e.message };
    console.error("[aktarim]", e);
    return { ok: false, hata: "Aktarım yapılamadı; hiçbir kayıt eklenmedi. " + (e instanceof Error ? e.message : "") };
  }
}
const sarY = <T extends object>(f: () => Promise<T>, izin: Izin = "ayar.degistir") => sar(f, izin) as unknown as ReturnType<typeof sar<T>>;

const TURLER: HedefTur[] = ["DAIRE_MALIK", "DEVIR", "BANKA"];

async function girdiOku(fd: FormData): Promise<AktarimGirdi> {
  const dosya = fd.get("dosya");
  if (!(dosya instanceof File)) throw new FinansHatasi("Dosya seçilmedi.");
  const tur = String(fd.get("tur") ?? "") as HedefTur;
  if (!TURLER.includes(tur)) throw new FinansHatasi("Aktarım türü geçersiz.");
  const json = <T,>(ad: string): T | undefined => { const v = fd.get(ad); if (typeof v !== "string" || !v) return undefined; try { return JSON.parse(v) as T; } catch { throw new FinansHatasi(`'${ad}' okunamadı.`); } };
  // Hedef site her zaman çerezdeki (seçili) sitedir; istemciden gelen siteId'ye güvenilmez.
  const { aktif } = await siteSecimiGetir();
  const siteId = aktif.id;
  if (aktif.demo && tur !== "BANKA") throw new FinansHatasi("Demo sitesine aktarım kapalı: demo verisi korunur. Önce 'Yeni site kur' ile kendi sitenizi oluşturun.");
  if (!(await db.site.findUnique({ where: { id: siteId }, select: { id: true } }))) throw new FinansHatasi("Site bulunamadı.");
  return {
    siteId, dosya: Buffer.from(await dosya.arrayBuffer()), dosyaAdi: dosya.name, tur, bicim: (String(fd.get("bicim") ?? "DIGER") as Bicim),
    sayfa: fd.get("sayfa") ? Number(fd.get("sayfa")) : undefined, baslikSatiri: fd.get("baslikSatiri") ? Number(fd.get("baslikSatiri")) : undefined,
    esleme: json<Esleme>("esleme"), secenek: json<OnizleSecenek>("secenek"),
  };
}

export async function aktarimOnizle(fd: FormData): Promise<Sonuc<{ sonuc: OnizleSonuc }>> {
  return sarY(async () => ({ sonuc: await onizleCekirdek(await girdiOku(fd)) }));
}
export async function aktarimUygula(fd: FormData): Promise<Sonuc<{ sonuc: UygulaSonuc }>> {
  return sarY(async () => ({ sonuc: await uygulaCekirdek(await girdiOku(fd)) }));
}
export async function aktarimGeriAl(islemId: string, gerekce?: string): Promise<Sonuc<{ sonuc: GeriAlSonuc }>> {
  return sarY(async () => ({ sonuc: await geriAlCekirdek((await siteSecimiGetir()).aktif.id, islemId, gerekce) }));
}
export async function aktarimGecmisi(): Promise<Sonuc<{ liste: AktarimOzet[] }>> {
  return sar(async () => ({ liste: await gecmisCekirdek((await siteSecimiGetir()).aktif.id) }));
}
