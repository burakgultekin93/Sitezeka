import { cache } from "react";
import { bakiyeHesapla, type Borc } from "@sitezeka/hesap";
import { db } from "@/lib/db";

/** Demo hesap tarihi (sabit). */
export const BUGUN = "2026-11-28";
export const SITE_ADI = "Kalevar Demo Sitesi";

const iso = (d: Date) => d.toISOString().slice(0, 10);
type BakiyeSonuc = ReturnType<typeof bakiyeHesapla>;

export interface DaireOzet {
  id: string; // "B-3"
  blok: string; // "B"
  no: string;
  sakin: string;
  borcKurus: number;
  gecikmis: boolean;
  bakiye: BakiyeSonuc;
}

export const siteGetir = cache(async () => {
  return db.site.findFirstOrThrow({ where: { ad: SITE_ADI }, include: { ayar: true } });
});

/** Tüm daireler; bakiye her zaman packages/hesap bakiyeHesapla ile hesaplanır. */
export const daireleriGetir = cache(async (): Promise<DaireOzet[]> => {
  const site = await siteGetir();
  const a = site.ayar!;
  const ayar = {
    gecikmeYontemi: a.gecikmeYontemi, gecikmeOraniAylik: a.gecikmeOraniAylik, gecikmeBolen: a.gecikmeBolen,
    mahsupSirasi: a.mahsupSirasi, tazminatSirasi: a.tazminatSirasi, kalemSirasi: a.kalemSirasi,
  } as unknown as Parameters<typeof bakiyeHesapla>[3];

  const satirlar = await db.daire.findMany({
    where: { siteId: site.id },
    include: {
      blok: true,
      kisiler: { where: { bitis: null }, include: { kisi: true } },
      tahakkuklar: { where: { durum: "AKTIF" }, include: { kalem: true } },
      odemeler: { where: { durum: "AKTIF" } },
    },
  });

  const liste = satirlar.map((d): DaireOzet => {
    const borclar: Borc[] = d.tahakkuklar.map((t) => ({ id: t.id, kalem: t.kalem.kod, anaparaKurus: t.tutarKurus, vade: iso(t.vade) }));
    const bakiye = bakiyeHesapla(borclar, d.odemeler.map((o) => ({ tarih: iso(o.tarih), tutarKurus: o.tutarKurus })), BUGUN, ayar);
    const oturan = d.kisiler.find((k) => k.rol === "KIRACI") ?? d.kisiler.find((k) => k.rol === "MALIK");
    const blok = d.blok.ad.replace(" Blok", "");
    return {
      id: `${blok}-${d.no}`,
      blok,
      no: d.no,
      sakin: oturan?.kisi.ad ?? "Sakin kaydı yok",
      borcKurus: bakiye.borcBakiyesiKurus,
      gecikmis: bakiye.borclar.some((b) => b.anaparaKurus > 0 && b.vade < BUGUN),
      bakiye,
    };
  });
  return liste.sort((x, y) => x.blok.localeCompare(y.blok) || Number(x.no) - Number(y.no));
});

export async function daireBul(id: string): Promise<DaireOzet | undefined> {
  return (await daireleriGetir()).find((d) => d.id === id);
}
