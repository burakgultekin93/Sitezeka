import { db } from "@/lib/db";
import { daireleriGetir, siteGetir } from "./daireler";
import { surumluOnbellek } from "./surum-onbellek";
import { eksikFaturaSayisi } from "./fatura";
import { eksikSayisi } from "./takvim";
import type { RozetAnahtar } from "@/components/yerlesim/menu";

/** Menü rozetleri: yalnız sayar, hesap yapmaz (bakiye tek kaynağı bakiyeHesapla; gecikmiş = daireleriGetir). */
/** Her sayfa geçişinde yerleşim (layout) çağırır: veri değişmedikçe önbellekten gelir. */
export async function menuRozetleri(): Promise<Record<RozetAnahtar, number>> {
  const site = await siteGetir();
  return surumluOnbellek(`menu-rozet:${site.id}`, () => rozetHesapla(site.id));
}

async function rozetHesapla(siteId: string): Promise<Record<RozetAnahtar, number>> {
  const [daireler, bankaBekleyen, eksikYukumluluk, eksikFatura] = await Promise.all([
    daireleriGetir(),
    db.bankaHareket.count({ where: { siteId, durum: "YENI" } }),
    eksikSayisi(),
    eksikFaturaSayisi(),
  ]);
  return { gecikmisDaire: daireler.filter((d) => d.gecikmis).length, bankaBekleyen, eksikYukumluluk, eksikFatura };
}
