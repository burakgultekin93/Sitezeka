// RP-8 (ONAY-80 A): veritabanı satırları → hesap motoru girdisi eşlemesi için ortak yardımcılar.
// Motor daire düzeyindedir; cari bilgisi motora şu iki işaretle geçer:
//   Borc.sorumlu   = "KIRACI": tahakkuk kiracı carisine yazılmış (kiracının sorumlu olduğu borç). Aksi MALIK (varsayılan).
//   Odeme.kapsam   = malik devir (açılış) alacağı kiracı sorumlu borca OTOMATİK mahsup edilmez ("MALIK_BORCU");
//                    yönetici onayıyla kiracı borcuna uygulanan parça (adinaOdenen="KIRACI") yalnız kiracı borcuna düşer ("KIRACI_BORCU").
// Bakiye hesabı burada YAPILMAZ; yalnız girdi etiketlenir. Tek kaynak packages/hesap bakiyeHesapla.
import type { AvansKapsami } from "@sitezeka/hesap";
import type { Istemci } from "./finans-ortak";

export async function kiraciCariSeti(c: Pick<Istemci, "cariHesap">, siteId: string): Promise<Set<string>> {
  const l = await c.cariHesap.findMany({ where: { siteId, tur: "UYE_KIRACI" }, select: { id: true } });
  return new Set(l.map((x: { id: string }) => x.id));
}

export const borcSorumlusu = (cariId: string | null | undefined, kiraci: Set<string>): "KIRACI" | undefined => (cariId && kiraci.has(cariId) ? "KIRACI" : undefined);

/** Yalnız malik carisindeki DEVIR alacağı kısıtlanır; kiracı carisindeki devir alacağı ve diğer ödemeler kısıtsızdır. */
export function odemeKapsami(o: { kaynak: string; adinaOdenen: string | null; cariId: string | null }, kiraci: Set<string>): AvansKapsami | undefined {
  if (o.kaynak !== "DEVIR" || !o.cariId || kiraci.has(o.cariId)) return undefined;
  return o.adinaOdenen === "KIRACI" ? "KIRACI_BORCU" : "MALIK_BORCU";
}
