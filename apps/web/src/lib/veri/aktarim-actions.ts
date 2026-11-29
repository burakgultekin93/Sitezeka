"use server";
// V2-06 Excel aktarım server action'ları. Dosya FormData'dan gelir (kalıcı saklanmaz). Hepsi { ok, ... } | { ok:false, hata } döner.
import { db } from "@/lib/db";
import { siteGetir } from "./daireler";
import { FinansHatasi, type Sonuc } from "./finans-ortak";
import {
  aktarimGecmisi as gecmisCekirdek, geriAl as geriAlCekirdek, onizle as onizleCekirdek, uygula as uygulaCekirdek,
  type AktarimGirdi, type AktarimOzet, type Bicim, type Esleme, type GeriAlSonuc, type HedefTur, type OnizleSecenek, type OnizleSonuc, type UygulaSonuc,
} from "./aktarim";

async function sar<T extends object>(f: () => Promise<T>): Promise<Sonuc<T>> {
  try { return { ok: true, ...(await f()) }; }
  catch (e) {
    if (e instanceof FinansHatasi) return { ok: false, hata: e.message };
    console.error("[aktarim]", e);
    return { ok: false, hata: "Aktarım yapılamadı; hiçbir kayıt eklenmedi. " + (e instanceof Error ? e.message : "") };
  }
}

const TURLER: HedefTur[] = ["DAIRE_MALIK", "DEVIR", "BANKA"];

async function girdiOku(fd: FormData): Promise<AktarimGirdi> {
  const dosya = fd.get("dosya");
  if (!(dosya instanceof File)) throw new FinansHatasi("Dosya seçilmedi.");
  const tur = String(fd.get("tur") ?? "") as HedefTur;
  if (!TURLER.includes(tur)) throw new FinansHatasi("Aktarım türü geçersiz.");
  const json = <T,>(ad: string): T | undefined => { const v = fd.get(ad); if (typeof v !== "string" || !v) return undefined; try { return JSON.parse(v) as T; } catch { throw new FinansHatasi(`'${ad}' okunamadı.`); } };
  const site = await siteGetir();
  const siteId = typeof fd.get("siteId") === "string" && fd.get("siteId") ? String(fd.get("siteId")) : site.id;
  if (!(await db.site.findUnique({ where: { id: siteId }, select: { id: true } }))) throw new FinansHatasi("Site bulunamadı.");
  return {
    siteId, dosya: Buffer.from(await dosya.arrayBuffer()), dosyaAdi: dosya.name, tur, bicim: (String(fd.get("bicim") ?? "DIGER") as Bicim),
    sayfa: fd.get("sayfa") ? Number(fd.get("sayfa")) : undefined, baslikSatiri: fd.get("baslikSatiri") ? Number(fd.get("baslikSatiri")) : undefined,
    esleme: json<Esleme>("esleme"), secenek: json<OnizleSecenek>("secenek"),
  };
}

export async function aktarimOnizle(fd: FormData): Promise<Sonuc<{ sonuc: OnizleSonuc }>> {
  return sar(async () => ({ sonuc: await onizleCekirdek(await girdiOku(fd)) }));
}
export async function aktarimUygula(fd: FormData): Promise<Sonuc<{ sonuc: UygulaSonuc }>> {
  return sar(async () => ({ sonuc: await uygulaCekirdek(await girdiOku(fd)) }));
}
export async function aktarimGeriAl(islemId: string, gerekce?: string): Promise<Sonuc<{ sonuc: GeriAlSonuc }>> {
  return sar(async () => ({ sonuc: await geriAlCekirdek((await siteGetir()).id, islemId, gerekce) }));
}
export async function aktarimGecmisi(): Promise<Sonuc<{ liste: AktarimOzet[] }>> {
  return sar(async () => ({ liste: await gecmisCekirdek((await siteGetir()).id) }));
}
