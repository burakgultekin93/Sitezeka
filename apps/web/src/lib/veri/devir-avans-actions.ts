"use server";

// RP-8 (ONAY-80 A): malik devir avansını kiracı borcuna uygulama server action'ları. { ok, ... } | { ok: false, hata }.
// Uygulama = tahsilat.gir (para dağıtımı, kasa yok); geri al = kayit.iptal. Sayfa yenilemesini çağıran ekran yapar.
import { sar, sarY, type Sonuc } from "./finans-ortak";
import {
  malikAvansiDurumu as durumCekirdek, malikAvansiKiraciyaUygula as uygulaCekirdek, malikAvansiUygulamayiGeriAl as geriAlCekirdek,
  type MalikAvansiDurum, type MalikAvansiGeriAlSonuc, type MalikAvansiUygulaSonuc,
} from "./devir-avans";

export async function malikAvansiDurum(daireKod: string): Promise<Sonuc<{ durum: MalikAvansiDurum }>> {
  return sar("malikAvansiDurum", async () => ({ durum: await durumCekirdek(daireKod) }));
}
export async function malikAvansiUygula(g: { daireKod: string; tutarKurus: number; neden: string }): Promise<Sonuc<{ sonuc: MalikAvansiUygulaSonuc }>> {
  return sarY("malikAvansiUygula", async () => ({ sonuc: await uygulaCekirdek(g) }), "tahsilat.gir");
}
export async function malikAvansiGeriAl(odemeId: string, neden: string): Promise<Sonuc<{ sonuc: MalikAvansiGeriAlSonuc }>> {
  return sarY("malikAvansiGeriAl", async () => ({ sonuc: await geriAlCekirdek(odemeId, neden) }), "kayit.iptal");
}
