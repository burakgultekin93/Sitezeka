import { db } from "@/lib/db";
import { daireleriGetir, siteGetir } from "./daireler";
import { eksikFaturaSayisi } from "./fatura";
import { eksikSayisi } from "./takvim";
import type { RozetAnahtar } from "@/components/yerlesim/menu";

/** Menü rozetleri: yalnız sayar, hesap yapmaz (bakiye tek kaynağı bakiyeHesapla; gecikmiş = daireleriGetir). */
export async function menuRozetleri(): Promise<Record<RozetAnahtar, number>> {
  const site = await siteGetir();
  const [daireler, bankaBekleyen, eksikYukumluluk, eksikFatura] = await Promise.all([
    daireleriGetir(),
    db.bankaHareket.count({ where: { siteId: site.id, durum: "YENI" } }),
    eksikSayisi(),
    eksikFaturaSayisi(),
  ]);
  return { gecikmisDaire: daireler.filter((d) => d.gecikmis).length, bankaBekleyen, eksikYukumluluk, eksikFatura };
}
