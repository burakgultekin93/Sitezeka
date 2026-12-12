import { db } from "@/lib/db";
import { daireleriGetir, siteGetir } from "./daireler";
import { surumluOnbellek } from "./surum-onbellek";
import { eksikFaturaSayisi } from "./fatura";
import { buHaftaYukumlulukSayisi, eksikSayisi } from "./takvim";
import type { RozetAnahtar } from "@/components/yerlesim/menu";

/**
 * MN-1v: menü rozetleri "eylem gerektiren" sayılardır (anlamsız büyük toplamlar değil). DEMO ve pilotta aynı tanım.
 * Menüde gösterilen (grup başlığı) anahtarlar:
 *  - buHaftaYukumluluk (Ana Sayfa/Takvim): bugünden 7 gün içinde vadesi gelen, YAPILDI kaydı olmayan yasal yükümlülük
 *  - gecikmisDaire (Daireler): vadesi gelmiş anapara borcu olan daire (Daireler listesindeki "gecikmiş" süzgeciyle aynı)
 *  - tahsilatEylem (Tahsilat ve Kasa): onay bekleyen sakin ödeme bildirimi (= bildirimBekleyen)
 *  - giderOnayBekleyen (Gider ve Faturalar): onay bekleyen (TASLAK) gider
 *  - duzeltmeBekleyen / bildirimBekleyen: madde rozetleri (bekleyen düzeltme talebi / ödeme bildirimi)
 * Eski anahtarlar ANLAMLARI DEĞİŞMEDEN kalır (panel + ay sonu kontrolü aynı kaynağı kullanır, f3-duman sözleşmesi):
 *  bankaBekleyen (eşleşmeyi bekleyen ekstre satırı), eksikFatura (girilmemiş fatura türü), eksikYukumluluk (bu ay geciken yükümlülük).
 */
export type RozetSayilari = Record<RozetAnahtar, number>;

/** Menü rozetleri: yalnız sayar, hesap yapmaz (bakiye tek kaynağı bakiyeHesapla; gecikmiş = daireleriGetir). */
/** Her sayfa geçişinde yerleşim (layout) çağırır: veri değişmedikçe önbellekten gelir. */
export async function menuSayilari(): Promise<RozetSayilari> {
  const site = await siteGetir();
  return surumluOnbellek(`menu-rozet:${site.id}`, () => rozetHesapla(site.id));
}
/** Eski ad (layout ve duman testleri bu adı çağırıyor). */
export const menuRozetleri = menuSayilari;

async function rozetHesapla(siteId: string): Promise<RozetSayilari> {
  const [daireler, bankaBekleyen, buHaftaYukumluluk, eksikYukumluluk, eksikFatura, bildirimBekleyen, duzeltmeBekleyen, giderOnayBekleyen] = await Promise.all([
    daireleriGetir(),
    db.bankaHareket.count({ where: { siteId, durum: "YENI" } }),
    buHaftaYukumlulukSayisi(),
    eksikSayisi(),
    eksikFaturaSayisi(),
    db.odemeBildirimi.count({ where: { siteId, durum: "BEKLIYOR" } }),
    db.duzeltmeTalebi.count({ where: { siteId, durum: "BEKLIYOR" } }),
    db.gider.count({ where: { siteId, durum: "TASLAK" } }),
  ]);
  return {
    gecikmisDaire: daireler.filter((d) => d.gecikmis).length,
    buHaftaYukumluluk, tahsilatEylem: bildirimBekleyen, giderOnayBekleyen,
    bildirimBekleyen, duzeltmeBekleyen,
    bankaBekleyen, eksikFatura, eksikYukumluluk,
  };
}
