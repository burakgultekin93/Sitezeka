import { db } from "@/lib/db";

export interface BaslarkenMadde {
  kod: string;
  baslik: string;
  aciklama: string;
  tamam: boolean;
  yakinda?: boolean;
  href?: string;
}

/** Yeni sitenin kontrol listesi; her madde gerçek kayıt sayısından türetilir. */
export async function baslarkenGetir(siteId: string) {
  const [site, blok, daire, arsaGirilmemis, kisi, tahakkuk, banka, izi] = await Promise.all([
    db.site.findUniqueOrThrow({ where: { id: siteId }, select: { ad: true } }),
    db.blok.count({ where: { siteId } }),
    db.daire.count({ where: { siteId } }),
    db.daire.count({ where: { siteId, arsaPayi: { lte: 0 } } }),
    db.daireKisi.count({ where: { siteId } }),
    db.tahakkuk.count({ where: { siteId } }),
    db.kasaHesap.count({ where: { siteId, tur: "BANKA" } }),
    db.denetimIzi.findFirst({ where: { siteId, tablo: "Site", islem: "OLUSTUR" }, select: { sonraki: true } }),
  ]);
  let konum = "";
  try {
    const s = JSON.parse(izi?.sonraki ?? "{}") as { il?: string; ilce?: string };
    konum = [s.ilce, s.il].filter(Boolean).join(", ");
  } catch { /* konum yok */ }

  const maddeler: BaslarkenMadde[] = [
    { kod: "daireler", baslik: "Daireler oluşturuldu", aciklama: daire > 0 ? `${blok} blok, ${daire} daire hazır.` : "Henüz daire yok.", tamam: daire > 0, href: "/daireler" },
    { kod: "kisiler", baslik: "Malik ve kiracı bilgilerini girin", aciklama: kisi > 0 ? `${kisi} kişi kaydı var.` : "Her daire şimdilik “Malik bilgisi girilmedi” görünüyor.", tamam: kisi > 0, href: "/daireler" },
    { kod: "arsa", baslik: "Arsa paylarını girin", aciklama: daire > 0 && arsaGirilmemis === 0 ? "Tüm dairelerin payı girildi." : `${arsaGirilmemis} dairenin arsa payı girilmedi.`, tamam: daire > 0 && arsaGirilmemis === 0, href: "/daireler" },
    { kod: "aidat", baslik: "İlk aidatı borçlandırın", aciklama: tahakkuk > 0 ? `${tahakkuk} borç kaydı var.` : "Dairelere aylık aidat borcu yazın.", tamam: tahakkuk > 0, href: "/bakiye" },
    { kod: "banka", baslik: "Kasa/banka hesabı ekleyin", aciklama: banka > 0 ? "Banka hesabı ekli." : "Nakit Kasa hazır; banka hesabınızı ekleyin.", tamam: banka > 0, href: "/banka" },
    { kod: "davet", baslik: "Sakinleri davet edin", aciklama: "Sakinler borçlarını telefondan görebilecek.", tamam: false, yakinda: true },
  ];
  const sayilan = maddeler.filter((m) => !m.yakinda);
  const yuzde = Math.round((sayilan.filter((m) => m.tamam).length / sayilan.length) * 100);
  return { ad: site.ad, konum, maddeler, yuzde, blok, daire };
}
