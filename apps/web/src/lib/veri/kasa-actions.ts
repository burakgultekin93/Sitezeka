"use server";

// Kasa / virman / harici gelir server action'ları (V2-S2). { ok, ... } | { ok: false, hata }.
import type { Donem, KasaDefteri } from "@sitezeka/muhasebe";
import { sar, sarY, type Sonuc } from "./finans-ortak";
import {
  hariciGelir as hariciCekirdek, hariciGelirIptal as hariciIptalCekirdek, hariciGelirListesi as hariciListeCekirdek, kasaDefteri as defterCekirdek,
  kasaHesabiEkle as ekleCekirdek, kasaHesaplari as listeCekirdek, virman as virmanCekirdek,
  type HariciGelirGirdi, type HariciGelirKaydi, type HariciGelirSonuc, type KasaListesi, type KasaOzet, type VirmanGirdi, type VirmanSonuc,
} from "./kasa";

export async function kasaHesaplari(): Promise<Sonuc<{ kasalar: KasaListesi }>> {
  return sar("kasaHesaplari", async () => ({ kasalar: await listeCekirdek() }));
}
export async function kasaHesabiEkle(g: { ad: string; tur: "KASA" | "BANKA" }): Promise<Sonuc<{ kasa: KasaOzet }>> {
  return sarY("kasaHesabiEkle", () => ekleCekirdek(g), "ayar.degistir");
}
export async function virman(g: VirmanGirdi): Promise<Sonuc<{ sonuc: VirmanSonuc }>> {
  return sarY("virman", async () => ({ sonuc: await virmanCekirdek(g) }), "gider.onayla");
}
export async function hariciGelir(g: HariciGelirGirdi): Promise<Sonuc<{ sonuc: HariciGelirSonuc }>> {
  return sarY("hariciGelir", async () => ({ sonuc: await hariciCekirdek(g) }), "tahsilat.gir");
}
export async function hariciGelirIptal(id: string, gerekce: string): Promise<Sonuc<{ tersFisId: string; tersFisNo: number }>> {
  return sarY("hariciGelirIptal", () => hariciIptalCekirdek(id, gerekce), "duzeltme.karar");
}
export async function hariciGelirListesi(): Promise<Sonuc<{ gelirler: HariciGelirKaydi[] }>> {
  return sar("hariciGelirListesi", async () => ({ gelirler: await hariciListeCekirdek() }));
}
export async function kasaDefteri(kasaId: string, donem?: Donem): Promise<Sonuc<{ defter: KasaDefteri & { kasaAd: string } }>> {
  return sar("kasaDefteri", async () => ({ defter: await defterCekirdek(kasaId, donem) }));
}
