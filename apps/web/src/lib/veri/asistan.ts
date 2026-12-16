import type { Kayit, Yukumluluk } from "@sitezeka/takvim";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu } from "@/lib/daire-kod";
import type { AsistanVeri } from "@sitezeka/asistan";
import { db } from "@/lib/db";
import { cagriKontrol } from "@sitezeka/genel-kurul";
import { hazirunDurumu, kararAlinmazMi, toplantiGetir } from "./genel-kurul";
import { ayarDonustur, BUGUN, daireleriGetir, siteGetir } from "./daireler";

const iso = (d: Date) => istanbulTarihi(d);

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
  const kod = (d: { blok: { ad: string }; no: string }) => `${daireKodu(d.blok.ad, d.no)}`;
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

  const genelKurul = await genelKurulBilgisi(toplanti ? { birinciTarih: iso(toplanti.birinciTarih), ikinciTarih: toplanti.ikinciTarih ? iso(toplanti.ikinciTarih) : null, durum: toplanti.durum } : null);
  return {
    siteAd: site.ad,
    bugun: BUGUN,
    daireler: daireler.map((d) => ({ kod: d.id, blok: d.blok, malikAd: malikOf.get(d.id)?.join("; ") })),
    tahakkuklar: daireler.flatMap((d) => d.borclar.map((b) => ({ id: b.id as string, daire: d.id, kalem: b.kalem, donem: b.donem, vade: b.vade, tutarKurus: b.tutarKurus, sorumlu: b.sorumlu }))),
    odemeler: daireler.flatMap((d) => d.odemeler.map((o) => ({ daire: d.id, tarih: o.tarih, tutarKurus: o.tutarKurus, kapsam: o.kapsam }))),
    ayar: ayarDonustur(site.ayar!),
    yukumlulukler, kayitlar,
    bankaBekleyen: hareketler.map((h, i) => ({
      sira: i + 1, tarih: iso(h.tarih), tutarKurus: h.tutarKurus,
      oneriDaire: h.oneriDaire ? kod(h.oneriDaire) : null,
      guven: h.guven != null ? Math.round(Number(h.guven) * 100) : null,
    })),
    genelKurul,
  };
}

async function genelKurulBilgisi(t: { birinciTarih: string; ikinciTarih: string | null; durum: string } | null): Promise<AsistanVeri["genelKurul"]> {
  if (!t) return { sonToplantiTarihi: null, planliToplantiTarihi: null, cagriGonderildi: false };
  const c = cagriKontrol(BUGUN, t.birinciTarih, t.ikinciTarih);
  const [tv, r] = await Promise.all([toplantiGetir(), hazirunDurumu()]);
  const alindi = tv.katilimlar.length > 0;
  const kararOf = new Map(r.gundem.map((g) => [g.gundemId, g]));
  const oyVar = tv.oylar.length > 0;
  return {
    sonToplantiTarihi: null,
    planliToplantiTarihi: t.birinciTarih,
    cagriGonderildi: t.durum !== "TASLAK",
    cagri: { gun: c.cagriGun, saglandi: c.cagriSaglandi, uyarilar: c.uyarilar },
    hazirun: {
      alindi, hazirOy: r.hazirOy, toplamOy: r.toplamOy, hazirPay: r.hazirPay, toplamPay: r.toplamPay,
      nisapAranir: r.toplanti.aranir, nisapSaglandi: r.toplanti.saglandi, aciklama: r.toplanti.aciklama,
    },
    ...(alindi && oyVar ? {
      maddeler: tv.gundem.map((g) => {
        const s = kararOf.get(g.id);
        return {
          sira: g.sira, baslik: g.baslik,
          sonuc: kararAlinmazMi(g.baslik) ? ("KARAR_ALINMAZ" as const) : (s?.sonuc ?? ("NISAP_YOK" as const)),
          kabulOy: s?.kabulOy ?? 0, retOy: s?.retOy ?? 0, cekimserOy: s?.cekimserOy ?? 0,
        };
      }),
    } : {}),
  };
}
