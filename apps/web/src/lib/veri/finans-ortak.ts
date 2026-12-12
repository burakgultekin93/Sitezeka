// V2-S2 ortak yardımcılar (tahsilat / kasa / gider). Sunucu tarafı; para kuruş Int.
// Kurallar: tek transaction; fiş silinmez (ters fiş); her yazma DenetimIzi'ne.
import type { Prisma } from "@prisma/client";
import { istanbulTarihi } from "@/lib/bugun";
import { fisHatalari, MuhasebeHatasi, type Fis, type KasaRef } from "@sitezeka/muhasebe";
import { BorclandirmaHatasi } from "./borclandirma";
import { YetkiHatasi, okumaYetkisi } from "@/lib/oturum";
import { izinGerekli, type Izin } from "@/lib/yetki";

export type Istemci = Prisma.TransactionClient;
export const KULLANICI = "yonetici";
export const INT32_MAX = 2_147_483_647;
export const iso = (d: Date) => istanbulTarihi(d);
export const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);
export const gecerliTarih = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(gun(s)) === s;

export class FinansHatasi extends Error {}

export type Sonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

/**
 * Server action sarmalayıcı: bilinen hatalar Türkçe mesajla, bilinmeyenler genel mesajla döner.
 * V2-09: yetki ilk adımda kontrol edilir. sar = OKUMA (yönetici/denetçi; oturumsuz DEMO = yönetici),
 * sarY = YAZMA (KY-B: izin bazlı; yönetici hepsi; denetçi "Denetçi rolü değişiklik yapamaz" ile reddedilir).
 */
async function sarCekirdek<T extends object>(ad: string, f: () => Promise<T>, yazma: Izin | false): Promise<Sonuc<T>> {
  try {
    await (yazma ? izinGerekli(yazma) : okumaYetkisi());
    return { ok: true, ...(await f()) };
  } catch (e) {
    if (e instanceof FinansHatasi || e instanceof BorclandirmaHatasi || e instanceof MuhasebeHatasi || e instanceof YetkiHatasi) return { ok: false, hata: e.message };
    console.error(`[${ad}]`, e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı. " + (e instanceof Error ? e.message : "") };
  }
}
export const sar = <T extends object>(ad: string, f: () => Promise<T>) => sarCekirdek(ad, f, false);
/** YAZMA: KY-B izin gerekir. Varsayılan "ayar.degistir" (yalnız yönetici; unutulan bağlama güvenli yönde kapanır). */
export const sarY = <T extends object>(ad: string, f: () => Promise<T>, izin: Izin = "ayar.degistir") => sarCekirdek(ad, f, izin);

export function tutarDogrula(k: unknown, ad = "Tutar"): number {
  if (typeof k !== "number" || !Number.isInteger(k) || k <= 0) throw new FinansHatasi(`${ad} kuruş cinsinden 0'dan büyük tam sayı olmalı.`);
  if (k > INT32_MAX) throw new FinansHatasi(`${ad} üst sınırı aşıyor (en çok 21.474.836,47 TL).`);
  return k;
}
export function tarihDogrulaF(t: unknown, ad = "Tarih"): string {
  if (!gecerliTarih(t)) throw new FinansHatasi(`${ad} geçerli bir tarih olmalı (YYYY-AA-GG).`);
  return t;
}

/** Fişi doğrular ve yazar (no: SiteAyar.sonFisNo ardışık). */
export async function fisYaz(tx: Istemci, siteId: string, f: Fis, kilit: string | null): Promise<{ id: string; no: number }> {
  const h = fisHatalari(f, { kilitTarihi: kilit });
  if (h.length) throw new FinansHatasi(`Muhasebe fişi geçersiz: ${h.join("; ")}`);
  const a = await tx.siteAyar.update({ where: { siteId }, data: { sonFisNo: { increment: 1 } }, select: { sonFisNo: true } });
  const k = await tx.yevmiyeFis.create({
    data: {
      siteId, no: a.sonFisNo, tarih: gun(f.tarih), tur: f.tur, aciklama: f.aciklama, kaynakTur: f.kaynakTur, kaynakId: f.kaynakId,
      belgeNo: f.belgeNo, karsiTaraf: f.karsiTaraf, durum: f.durum, tersiOlanFisId: f.tersiOlanFisId, olusturan: KULLANICI,
      satirlar: {
        create: f.satirlar.map((s, i) => ({
          siteId, sira: i + 1, hesapKod: s.hesapKod, cariId: s.cariId, kasaHesapId: s.kasaHesapId, kalemKodu: s.kalemKodu as never,
          borcKurus: s.borcKurus, alacakKurus: s.alacakKurus, aciklama: s.aciklama,
        })),
      },
    },
  });
  return { id: k.id, no: k.no };
}

export async function kasaRef(tx: Istemci, siteId: string, kasaId: string, ad = "Kasa"): Promise<KasaRef & { ad: string }> {
  const k = await tx.kasaHesap.findFirst({ where: { id: kasaId, siteId } });
  if (!k) throw new FinansHatasi(`${ad} hesabı bulunamadı.`);
  if (!k.aktif) throw new FinansHatasi(`${k.ad} hesabı pasif; işlem yapılamaz.`);
  return { kasaHesapId: k.id, hesapKod: k.hesapKod as "100" | "102", ad: k.ad };
}

export async function kasaBakiye(tx: Istemci, siteId: string, kasaHesapId: string): Promise<number> {
  const g = await tx.yevmiyeSatir.aggregate({ where: { siteId, kasaHesapId, hesapKod: { in: ["100", "102"] } }, _sum: { borcKurus: true, alacakKurus: true } });
  return (g._sum.borcKurus ?? 0) - (g._sum.alacakKurus ?? 0);
}

export async function kilitGetir(tx: Istemci, siteId: string): Promise<string | null> {
  const a = await tx.siteAyar.findUniqueOrThrow({ where: { siteId }, select: { kilitTarihi: true } });
  return a.kilitTarihi ? iso(a.kilitTarihi) : null;
}

export const yeniTx = { timeout: 60_000, maxWait: 10_000 } as const;
