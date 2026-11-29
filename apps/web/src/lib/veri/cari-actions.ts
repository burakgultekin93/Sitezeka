"use server";

// Cari listesi + ekstre server action'ları (V2-S1). Salt okunur.
import { okumaYetkisi } from "@/lib/oturum";
import { cariEkstre as ekstreCekirdek, cariListesi as listeCekirdek, type CariEkstreSonuc, type CariListeFiltre, type CariSatiri, type EkstreDonem } from "./cari";

export async function cariListesi(filtre: CariListeFiltre = {}): Promise<{ ok: true; cariler: CariSatiri[] } | { ok: false; hata: string }> {
  try {
    await okumaYetkisi();
    return { ok: true, cariler: await listeCekirdek(filtre) };
  } catch (e) {
    return { ok: false, hata: (e as Error).message };
  }
}

export async function cariEkstre(cariId: string, donem: EkstreDonem = {}): Promise<{ ok: true; ekstre: CariEkstreSonuc } | { ok: false; hata: string }> {
  try {
    await okumaYetkisi();
    return { ok: true, ekstre: await ekstreCekirdek(cariId, donem) };
  } catch (e) {
    return { ok: false, hata: (e as Error).message };
  }
}
