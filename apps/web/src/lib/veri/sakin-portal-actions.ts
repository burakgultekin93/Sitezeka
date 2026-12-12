"use server";
// P1-1-B sakin portalı action'ları. Sakin yalnız KENDİ dairesi (sakinErisimi); başka/olmayan daire ve kapalı belge = 404 ({ ok:false, durum:404 }).
// Yönetici yazma işlemleri (belge aç/kapat) sarY. İndirme (HTML/PDF) için ayrıca route handler'lar var: /sakin/[daire]/ekstre/pdf, /sakin/[daire]/belgeler/[belgeId]/indir.
import { siteGetir } from "./daireler";
import { sar, sarY, type Sonuc } from "./finans-ortak";
import { sakinDuyurulari, sakinBelgeAc, sakinBelgeListesi, yoneticiBelgeListesi, belgeSakineAcik, type BelgeIcerik, type BelgeOzet, type DuyuruOzet } from "./sakin-belge";
import { ekstreBelgesi, ekstreHazirla, type Ekstre, type EkstreBelgesi, type EkstreSecenek } from "./sakin-ekstre";
import { sakinSarmala, type SakinSonuc } from "./sakin-erisim";
import { okunduSorgula } from "./kvkk";
import { aktifBaglam } from "@/lib/oturum";

const sid = async () => (await siteGetir()).id;
const kisi = async (daire: string) => { const b = await aktifBaglam(); return b.oturum ? `sakin:${daire}` : `yonetici-demo:${daire}`; };

export async function sakinEkstreGetir(daireKod: string, secenek?: EkstreSecenek): Promise<SakinSonuc<{ ekstre: Ekstre }>> {
  return sakinSarmala("sakinEkstreGetir", daireKod, async (d) => ({ ekstre: await ekstreHazirla(d, secenek) }));
}
/** Ekstre indirme (DenetimIzi'ne yazılır). Yanıt: yazdırılabilir HTML (tarayıcıdan PDF kaydedilir). */
export async function sakinEkstreIndir(daireKod: string, secenek?: EkstreSecenek): Promise<SakinSonuc<{ belge: EkstreBelgesi }>> {
  return sakinSarmala("sakinEkstreIndir", daireKod, async (d) => ({ belge: await ekstreBelgesi(d, secenek ?? {}, await kisi(d)) }));
}
export async function sakinBelgeleri(daireKod: string): Promise<SakinSonuc<{ belgeler: BelgeOzet[] }>> {
  return sakinSarmala("sakinBelgeleri", daireKod, async () => ({ belgeler: await sakinBelgeListesi(await sid()) }));
}
export async function sakinBelgeGor(daireKod: string, belgeId: string): Promise<SakinSonuc<{ icerik: BelgeIcerik }>> {
  return sakinSarmala("sakinBelgeGor", daireKod, async (d) => ({ icerik: await sakinBelgeAc(await sid(), d, belgeId) }));
}
export async function sakinDuyurular(daireKod: string, adet = 2): Promise<SakinSonuc<{ duyurular: DuyuruOzet[] }>> {
  return sakinSarmala("sakinDuyurular", daireKod, async () => ({ duyurular: await sakinDuyurulari(await sid(), adet) }));
}
/** KV-1 "Okudum" kapısı durumu (AydinlatmaOkundu yeniden kullanılır). Yazma için mevcut aydinlatmaOkunduKaydet (kvkk-actions). */
export async function sakinAydinlatmaDurumu(daireKod: string) {
  return sakinSarmala("sakinAydinlatmaDurumu", daireKod, async (d) => ({ durum: await okunduSorgula(await sid(), d) }));
}

// ---- yönetici
export async function yoneticiBelgeleri(): Promise<Sonuc<{ belgeler: BelgeOzet[] }>> {
  return sar("yoneticiBelgeleri", async () => ({ belgeler: await yoneticiBelgeListesi(await sid()) }));
}
export async function belgeSakineAcKapat(belgeId: string, acik: boolean): Promise<Sonuc<{ belge: BelgeOzet }>> {
  return sarY("belgeSakineAcKapat", async () => ({ belge: await belgeSakineAcik(await sid(), belgeId, acik) }));
}
