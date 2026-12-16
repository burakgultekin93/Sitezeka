"use server";

// DA-2 server action'ları. İzin: okuma.mali (zorunlu); kişi adları okuma.kisi yoksa maskeli. Salt okunur.
import { aktifBaglam, YetkiHatasi } from "@/lib/oturum";
import { izinGerekli, izinKontrol } from "@/lib/yetki";
import { FinansHatasi } from "./finans-ortak";
import {
  borcDokumu as borcDokumuCekirdek, cariOzeti as cariOzetiCekirdek, hesapOzeti as hesapOzetiCekirdek,
  type BorcDokumu, type CariOzetiGirdi, type CariOzetiSonuc, type HesapOzetiGirdi, type HesapOzetiSonuc,
} from "./hesap-ozeti";
import {
  cariListeGetir, daireListesiGetir, eskiKisileriGetir,
  type CariListeFiltre2, type CariListeSatiri, type CariSekmeSayilari, type DaireListeFiltre, type DaireListeSonuc, type EskiKisi,
} from "./liste-filtre";

type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function yetkiVeSecenek() {
  await izinGerekli("okuma.mali");
  return { kisiGorur: await izinKontrol(await aktifBaglam(), "okuma.kisi") };
}
const hataSonuc = (e: unknown, varsayilan: string): { ok: false; hata: string } =>
  ({ ok: false, hata: e instanceof YetkiHatasi || e instanceof FinansHatasi || (e instanceof Error && /bulunamadı/i.test(e.message)) ? (e as Error).message : varsayilan });

export async function daireListesiAction(f: DaireListeFiltre = {}): Promise<Sonuc<{ liste: DaireListeSonuc }>> {
  try { return { ok: true, liste: await daireListesiGetir(f, await yetkiVeSecenek()) }; } catch (e) { return hataSonuc(e, "Daire listesi okunamadı."); }
}
export async function eskiKisilerAction(rol: "MALIK" | "KIRACI"): Promise<Sonuc<{ kisiler: EskiKisi[] }>> {
  try { return { ok: true, kisiler: await eskiKisileriGetir(rol, await yetkiVeSecenek()) }; } catch (e) { return hataSonuc(e, "Eski kişiler okunamadı."); }
}
export async function cariListeAction(f: CariListeFiltre2 = {}): Promise<Sonuc<{ satirlar: CariListeSatiri[]; sekmeSayilari: CariSekmeSayilari }>> {
  try { return { ok: true, ...(await cariListeGetir(f, await yetkiVeSecenek())) }; } catch (e) { return hataSonuc(e, "Cari listesi okunamadı."); }
}
export async function hesapOzetiAction(g: HesapOzetiGirdi): Promise<Sonuc<{ ozet: HesapOzetiSonuc }>> {
  try { return { ok: true, ozet: await hesapOzetiCekirdek(g, await yetkiVeSecenek()) }; } catch (e) { return hataSonuc(e, "Hesap özeti üretilemedi."); }
}
export async function cariOzetiAction(g: CariOzetiGirdi): Promise<Sonuc<{ ozet: CariOzetiSonuc }>> {
  try { return { ok: true, ozet: await cariOzetiCekirdek(g, await yetkiVeSecenek()) }; } catch (e) { return hataSonuc(e, "Cari özeti üretilemedi."); }
}
export async function borcDokumuAction(daireId: string): Promise<Sonuc<{ dokum: BorcDokumu }>> {
  try { await izinGerekli("okuma.mali"); return { ok: true, dokum: await borcDokumuCekirdek(daireId) }; } catch (e) { return hataSonuc(e, "Borç dökümü okunamadı."); }
}
