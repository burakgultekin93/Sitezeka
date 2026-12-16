// B7: bir sitenin abonelik fiyatının TEK kaynağı. Hem platform tutar önerisi hem (entegrasyonda) /abonelik ödeme ekranı bunu çağırır.
// siteAbonelikFiyati = fiyatHesapla(faturalanan daire) [kademe + taban] -> siteye özel indirim (taban indirimden ÖNCE; net >= 0).
// Faturalanan daire = Abonelik.faturaDaireSayisi (platform geçersiz kılması) ?? gerçek daire sayısı. Daire kayıtlarına dokunulmaz.
// Para: kuruş Int; hesap packages/hesap (decimal.js, ROUND_HALF_UP). Rakamlar PlanFiyat'tan (kodda sabit fiyat yok).
import type { Prisma, PrismaClient } from "@prisma/client";
import { fiyatHesapla, indirimUygula, type FiyatSatiri, type SiteIndirimGirdisi } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { istanbulTarihi } from "@/lib/bugun";
import { fiyatSatiri, type Donem } from "@/lib/platform/fiyat";

type Istemci = PrismaClient | Prisma.TransactionClient;

export interface AktifIndirim { id: string; tur: "YUZDE" | "SABIT"; yuzdeBp: number | null; sabitKurus: number | null; bitis: string | null; aciklama: string }
export interface SiteFiyati {
  planKodu: string; donem: Donem;
  gercekDaire: number; faturaDaire: number; faturaDaireGecersizKilindi: boolean;
  listeKurus: number; tabanUygulandi: boolean;
  indirim: AktifIndirim | null; indirimKurus: number;
  /** Ödenecek dönem tutarı, KDV HARİÇ (aylıkta ay, yıllıkta yıl). */
  netKurus: number;
  /** ONAY-48: liste fiyatı sabitlenmiş (kilitli) fiyattan mı hesaplandı. */
  kilitli: boolean; kilitTarihi: string | null;
  /** Kilit var ama bu dönem için karşılığı yok -> güncel fiyat kullanıldı. */
  kilitDonemKarsiligiYok: boolean;
}

/** ONAY-48: Abonelik.fiyatKilidiJson içinden (plan, dönem) için kilitli fiyat satırı. Ana kayıt + `ekler[DONEM]`. Plan farklıysa/bozuksa null. */
export function kilitSatiri(kilitJson: string | null | undefined, planKodu: string, donem: Donem): { satir: FiyatSatiri; kilitTarihi: string | null } | null {
  const k = kilitJson ? kilitCoz(kilitJson) : null;
  if (!k || k.planKodu !== planKodu) return null;
  const k2 = k.donem === donem ? k : (k.ekler?.[donem] ?? null);
  if (!k2 || !Number.isInteger(k2.daireBasiKurus) || !Number.isInteger(k2.tabanKurus)) return null;
  return { satir: { daireBasiKurus: k2.daireBasiKurus, tabanKurus: k2.tabanKurus, kademe: Array.isArray(k2.kademe) ? k2.kademe : [] }, kilitTarihi: k2.kilitTarihi ?? k.kilitTarihi ?? null };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function kilitCoz(j: string): any | null { try { const o = JSON.parse(j); return o && typeof o === "object" ? o : null; } catch { return null; } }
/** Aktivasyonda yazılacak kilit: mevcut kilit (aynı plan) korunur; dönem karşılığı yoksa ekler'e eklenir; yoksa/plan değiştiyse yeni. */
export function kilitBirlestir(eskiJson: string | null, yeni: { planKodu: string; donem: Donem } & Record<string, unknown>): string {
  const eski = eskiJson ? kilitCoz(eskiJson) : null;
  if (!eski || eski.planKodu !== yeni.planKodu) return JSON.stringify(yeni);
  if (kilitSatiri(eskiJson, yeni.planKodu, yeni.donem)) return eskiJson as string; // KORU
  return JSON.stringify({ ...eski, ekler: { ...(eski.ekler ?? {}), [yeni.donem]: yeni } });
}

/** Gerçek ve faturalanan daire sayısı. */
export async function daireSayilari(siteId: string, c: Istemci = db): Promise<{ gercek: number; faturalanan: number; gecersizKilindi: boolean }> {
  const [gercek, ab] = await Promise.all([c.daire.count({ where: { siteId } }), c.abonelik.findUnique({ where: { siteId }, select: { faturaDaireSayisi: true } })]);
  const o = ab?.faturaDaireSayisi ?? null;
  return { gercek, faturalanan: o ?? gercek, gecersizKilindi: o !== null };
}

/** Şu an etkin indirim: aktif ve bitişi (İstanbul günü, dahil) geçmemiş. Süresi dolan "aktif" kayıt etkisizdir. */
export async function etkinIndirim(siteId: string, simdi = new Date(), c: Istemci = db): Promise<AktifIndirim | null> {
  const r = await c.siteIndirim.findFirst({ where: { siteId, aktifSiteId: siteId } });
  if (!r) return null;
  if (r.bitis && istanbulTarihi(r.bitis) < istanbulTarihi(simdi)) return null;
  return { id: r.id, tur: r.tur, yuzdeBp: r.yuzdeBp, sabitKurus: r.sabitKurus, bitis: r.bitis?.toISOString() ?? null, aciklama: r.aciklama };
}

export function indirimGirdisi(i: AktifIndirim | null): SiteIndirimGirdisi | null {
  if (!i) return null;
  return i.tur === "YUZDE" ? { tur: "YUZDE", yuzdeBp: i.yuzdeBp ?? 0 } : { tur: "SABIT", sabitKurus: i.sabitKurus ?? 0 };
}

/** Fiyat satırı yoksa (ya da abonelik yoksa) null. `planKodu` verilmezse aboneliğin planı kullanılır. */
export async function siteAbonelikFiyati(siteId: string, plan: Donem, simdi = new Date(), o: { planKodu?: string; istemci?: Istemci } = {}): Promise<SiteFiyati | null> {
  const c = o.istemci ?? db;
  const ab = await c.abonelik.findUnique({ where: { siteId }, select: { planKodu: true, fiyatKilidiJson: true } });
  const planKodu = o.planKodu ?? ab?.planKodu;
  if (!planKodu) return null;
  const kilit = kilitSatiri(ab?.fiyatKilidiJson, planKodu, plan);
  const kilitVar = !!ab?.fiyatKilidiJson && !!kilitCoz(ab.fiyatKilidiJson) && kilitCoz(ab.fiyatKilidiJson).planKodu === planKodu;
  const sat = kilit?.satir ?? (await fiyatSatiri(planKodu, plan, simdi, c));
  if (!sat) return null;
  const d = await daireSayilari(siteId, c);
  const liste = fiyatHesapla(d.faturalanan, sat, plan);
  const ind = await etkinIndirim(siteId, simdi, c);
  const s = indirimUygula(liste.toplamKurus, indirimGirdisi(ind));
  return { planKodu, donem: plan, gercekDaire: d.gercek, faturaDaire: d.faturalanan, faturaDaireGecersizKilindi: d.gecersizKilindi, listeKurus: liste.toplamKurus, tabanUygulandi: liste.tabanUygulandi, indirim: ind, indirimKurus: s.indirimKurus, netKurus: s.netKurus, kilitli: !!kilit, kilitTarihi: kilit?.kilitTarihi ?? null, kilitDonemKarsiligiYok: kilitVar && !kilit };
}

export interface SiteTutarOnerisi { aylikKurus: number | null; yillikKurus: number | null }
/** Platform paneli tutar önerisi (KDV hariç, indirim sonrası net). Fiyat satırı yoksa ilgili alan null. */
export async function siteTutarOnerisi(siteId: string, simdi = new Date(), planKodu?: string): Promise<SiteTutarOnerisi & { aylik: SiteFiyati | null; yillik: SiteFiyati | null }> {
  const [aylik, yillik] = await Promise.all([siteAbonelikFiyati(siteId, "AYLIK", simdi, { planKodu }), siteAbonelikFiyati(siteId, "YILLIK", simdi, { planKodu })]);
  return { aylikKurus: aylik?.netKurus ?? null, yillikKurus: yillik?.netKurus ?? null, aylik, yillik };
}
