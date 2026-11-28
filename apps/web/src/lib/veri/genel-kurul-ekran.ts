import { cagriKontrol, VARSAYILAN_AYAR, type CagriKontrolSonucu, type NisapSonucu } from "@sitezeka/genel-kurul";
import { BUGUN } from "./daireler";
import { demoModuAcik } from "./banka";
import { hazirunDurumu, malikListesi, toplantiGetir, type MalikSatiri, type ToplantiVeri } from "./genel-kurul";

export interface GenelKurulEkranVeri {
  bugun: string;
  toplanti: ToplantiVeri;
  malikler: MalikSatiri[];
  nisap: NisapSonucu;
  cagri: CagriKontrolSonucu;
  cagriGunu: number;
  toplantiArasiGun: number;
  kararNisabiTabani: "TOPLAM" | "KATILAN";
  demoMode: boolean;
}

/** Sihirbazın tek veri kaynağı: tüm sayılar sunucu katmanından (nisap motoru) gelir; arayüz hesap yapmaz. */
export async function genelKurulEkranVeri(): Promise<GenelKurulEkranVeri> {
  const [toplanti, malikler] = await Promise.all([toplantiGetir(), malikListesi()]);
  const nisap = await hazirunDurumu(toplanti.katilimlar, toplanti.oylar);
  const cagri = cagriKontrol(BUGUN, toplanti.birinciTarih, toplanti.ikinciTarih);
  return {
    bugun: BUGUN, toplanti, malikler, nisap, cagri,
    cagriGunu: VARSAYILAN_AYAR.cagriGunu, toplantiArasiGun: VARSAYILAN_AYAR.toplantiArasiGun,
    kararNisabiTabani: VARSAYILAN_AYAR.kararNisabiTabani, demoMode: demoModuAcik(),
  };
}
