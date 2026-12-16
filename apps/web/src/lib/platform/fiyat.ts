// B6: platform panelinde tutar önerisi. Rakamlar KODDA değil PlanFiyat'ta; hesap packages/hesap fiyatHesapla (kuruş Int, decimal.js, ROUND_HALF_UP).
import { fiyatHesapla, kademeCoz, type FiyatSatiri } from "@sitezeka/hesap";
import type { Prisma, PrismaClient } from "@prisma/client";
import { db } from "@/lib/db";

type Istemci = PrismaClient | Prisma.TransactionClient;

export type Donem = "AYLIK" | "YILLIK";

/** Plan+dönem için geçerlilik başlangıcı geçmiş en yeni satır; yoksa null. */
export async function fiyatSatiri(planKodu: string, donem: Donem, simdi = new Date(), c: Istemci = db): Promise<FiyatSatiri | null> {
  const r = await c.planFiyat.findFirst({ where: { planKodu, donem, gecerlilikBaslangic: { lte: simdi } }, orderBy: { gecerlilikBaslangic: "desc" } });
  return r ? { daireBasiKurus: r.daireBasiKurus, tabanKurus: r.tabanKurus, kademe: kademeCoz(r.kademeJson) } : null;
}

export interface TutarOnerisi { aylikKurus: number | null; yillikKurus: number | null }
/** KDV HARİÇ önerilen dönem tutarları (aylık ve yıllık). Fiyat satırı yoksa ilgili alan null. */
export async function tutarOner(planKodu: string, daireSayisi: number, simdi = new Date()): Promise<TutarOnerisi> {
  const [a, y] = await Promise.all([fiyatSatiri(planKodu, "AYLIK", simdi), fiyatSatiri(planKodu, "YILLIK", simdi)]);
  return {
    aylikKurus: a ? fiyatHesapla(daireSayisi, a, "AYLIK").toplamKurus : null,
    yillikKurus: y ? fiyatHesapla(daireSayisi, y, "YILLIK").toplamKurus : null,
  };
}
