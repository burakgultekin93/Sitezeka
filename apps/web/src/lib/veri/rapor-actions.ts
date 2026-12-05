"use server";
// Rapor seti server action'ları (V2-05). Hatalar Türkçe mesajla { ok:false } döner.
import { MuhasebeHatasi, type Rapor } from "@sitezeka/muhasebe";
import { YetkiHatasi, yetkiKontrol } from "@/lib/oturum";
import { raporGetir, raporTuruMu, RAPOR_TURLERI, type RaporSecenek, type RaporTuru } from "./rapor";

export type RaporSonuc = { ok: true; rapor: Rapor } | { ok: false; hata: string };

export async function raporuGetirAction(tur: string, secenek: RaporSecenek): Promise<RaporSonuc> {
  if (!raporTuruMu(tur)) return { ok: false, hata: `Geçersiz rapor türü: ${tur}` };
  try {
    await yetkiKontrol(["YONETICI", "DENETCI", "KURUL_UYESI", "KULLANICI"]);
    return { ok: true, rapor: await raporGetir(tur as RaporTuru, secenek) };
  } catch (e) {
    if (e instanceof MuhasebeHatasi || e instanceof YetkiHatasi) return { ok: false, hata: e.message };
    console.error("[raporuGetir]", e);
    return { ok: false, hata: "Rapor üretilemedi: " + (e instanceof Error ? e.message : "bilinmeyen hata") };
  }
}

export async function raporTurleriAction() {
  return RAPOR_TURLERI.map((x) => ({ ...x }));
}
