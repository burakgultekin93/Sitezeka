import type { Kayit, Yukumluluk } from "@sitezeka/takvim";
import type { AsistanVeri } from "@sitezeka/asistan";
import { db } from "@/lib/db";
import { ayarDonustur, BUGUN, daireleriGetir, siteGetir } from "./daireler";

const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Asistan girdisi DB'den kurulur. Bakiye ham girdilerden (tahakkuk + ödeme) hesaplanır; DB Mahsup kullanılmaz
 * (daireler.ts ile aynı mantık: daireleriGetir ham borç/ödemeyi verir, bakiyeyi asistan motoru bakiyeHesapla ile üretir).
 */
export async function asistanVerisiKur(siteId?: string): Promise<AsistanVeri> {
  const site = await siteGetir();
  const sid = siteId ?? site.id;
  const daireler = await daireleriGetir();
  const [kisiler, yk, kk, hareketler, toplanti] = await Promise.all([
    db.daireKisi.findMany({ where: { siteId: sid, rol: "MALIK", bitis: null }, include: { kisi: true, daire: { include: { blok: true } } } }),
    db.yukumluluk.findMany({ where: { siteId: sid }, orderBy: { ad: "asc" } }),
    db.yukumlulukKaydi.findMany({ where: { siteId: sid } }),
    db.bankaHareket.findMany({ where: { siteId: sid, durum: { in: ["YENI", "ONERI", "ASKIDA"] }, tutarKurus: { gt: 0 } }, include: { oneriDaire: { include: { blok: true } } }, orderBy: [{ tarih: "asc" }, { id: "asc" }] }),
    db.toplanti.findFirst({ where: { siteId: sid }, orderBy: { birinciTarih: "desc" } }),
  ]);
  const kod = (d: { blok: { ad: string }; no: string }) => `${d.blok.ad.replace(" Blok", "")}-${d.no}`;
  const malikOf = new Map<string, string[]>();
  for (const k of kisiler) {
    const l = malikOf.get(kod(k.daire)) ?? [];
    l.push(k.kisi.ad);
    malikOf.set(kod(k.daire), l);
  }

  const yukumlulukler: Yukumluluk[] = yk.map((y) => ({
    id: y.id, ad: y.ad, kategori: y.tur, periyot: y.periyot, baslangic: iso(y.baslangic),
    ...(y.bitis ? { bitis: iso(y.bitis) } : {}),
    vadeGunu: y.vadeGunu === 0 ? "SON_GUN" : y.vadeGunu,
    ...(y.aylar ? { aylar: JSON.parse(y.aylar) as number[] } : {}),
    aktif: y.aktif,
  }));
  const kayitlar: Kayit[] = kk.map((k) => ({
    yukumlulukId: k.yukumlulukId, donem: k.donem, durum: k.durum, tamamlanma: k.tamamlanma ? iso(k.tamamlanma) : null,
  }));

  return {
    siteAd: site.ad,
    bugun: BUGUN,
    daireler: daireler.map((d) => ({ kod: d.id, blok: d.blok, malikAd: malikOf.get(d.id)?.join("; ") })),
    tahakkuklar: daireler.flatMap((d) => d.borclar.map((b) => ({ id: b.id as string, daire: d.id, kalem: b.kalem, donem: b.donem, vade: b.vade, tutarKurus: b.tutarKurus }))),
    odemeler: daireler.flatMap((d) => d.odemeler.map((o) => ({ daire: d.id, tarih: o.tarih, tutarKurus: o.tutarKurus }))),
    ayar: ayarDonustur(site.ayar!),
    yukumlulukler, kayitlar,
    bankaBekleyen: hareketler.map((h, i) => ({
      sira: i + 1, tarih: iso(h.tarih), tutarKurus: h.tutarKurus,
      oneriDaire: h.oneriDaire ? kod(h.oneriDaire) : null,
      guven: h.guven != null ? Math.round(Number(h.guven) * 100) : null,
    })),
    genelKurul: {
      sonToplantiTarihi: null,
      planliToplantiTarihi: toplanti ? iso(toplanti.birinciTarih) : null,
      cagriGonderildi: toplanti ? toplanti.durum !== "TASLAK" : false,
    },
  };
}
