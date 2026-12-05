import { db } from "@/lib/db";
import { daireleriGetir, siteGetir } from "./daireler";
import { surumluOnbellek } from "./surum-onbellek";
import { eksikFaturaSayisi } from "./fatura";
import { eksikSayisi } from "./takvim";
import type { RozetAnahtar } from "@/components/yerlesim/menu";

/** Menüdeki rozet anahtarları + duzeltmeBekleyen (KY-B: bekleyen düzeltme talebi; menü maddesini frontend ekler) + bildirimBekleyen (P0-5: onay bekleyen sakin ödeme bildirimi; menüde henüz anahtarı yok, panel ile aynı kaynak). */
export type RozetSayilari = Record<RozetAnahtar, number> & { bildirimBekleyen: number; duzeltmeBekleyen: number };

/** Menü rozetleri: yalnız sayar, hesap yapmaz (bakiye tek kaynağı bakiyeHesapla; gecikmiş = daireleriGetir). */
/** Her sayfa geçişinde yerleşim (layout) çağırır: veri değişmedikçe önbellekten gelir. */
export async function menuRozetleri(): Promise<RozetSayilari> {
  const site = await siteGetir();
  return surumluOnbellek(`menu-rozet:${site.id}`, () => rozetHesapla(site.id));
}

async function rozetHesapla(siteId: string): Promise<RozetSayilari> {
  const [daireler, bankaBekleyen, eksikYukumluluk, eksikFatura, bildirimBekleyen, duzeltmeBekleyen] = await Promise.all([
    daireleriGetir(),
    db.bankaHareket.count({ where: { siteId, durum: "YENI" } }),
    eksikSayisi(),
    eksikFaturaSayisi(),
    db.odemeBildirimi.count({ where: { siteId, durum: "BEKLIYOR" } }),
    db.duzeltmeTalebi.count({ where: { siteId, durum: "BEKLIYOR" } }),
  ]);
  return { gecikmisDaire: daireler.filter((d) => d.gecikmis).length, bankaBekleyen, eksikYukumluluk, eksikFatura, bildirimBekleyen, duzeltmeBekleyen };
}
