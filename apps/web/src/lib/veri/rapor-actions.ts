"use server";
// Rapor seti server action'ları (V2-05). Hatalar Türkçe mesajla { ok:false } döner.
import { RAPOR_TURLERI } from "./rapor";

// RP-3b: kullanılmayan raporuGetirAction ve RaporSonuc kaldırıldı (rapor ekranı sunucu bileşeninde raporGetir çağırır).

export async function raporTurleriAction() {
  return RAPOR_TURLERI.map((x) => ({ ...x }));
}
