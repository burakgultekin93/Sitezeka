import { cagriKontrol, VARSAYILAN_AYAR, type CagriKontrolSonucu, type NisapSonucu } from "@sitezeka/genel-kurul";
import { BUGUN } from "./daireler";
import { demoModuAcik } from "./banka";
import { gk5Durumu, type Gk5Durum } from "./genel-kurul-gk5";
import { hazirunDurumu, malikListesi, toplantiGetirVarsa, type MalikSatiri, type ToplantiVeri } from "./genel-kurul";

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
  /** GK-5: tebliğ kanıtı, dilek-temenni, iptal hatırlatması, bilgi amaçlı şerit. */
  gk5: Gk5Durum;
}

/** Sihirbazın tek veri kaynağı: tüm sayılar sunucu katmanından (nisap motoru) gelir; arayüz hesap yapmaz. */
export async function genelKurulEkranVeri(): Promise<GenelKurulEkranVeri | null> {
  const [toplanti, malikler] = await Promise.all([toplantiGetirVarsa(), malikListesi()]);
  if (!toplanti) return null;
  const nisap = await hazirunDurumu(toplanti.katilimlar, toplanti.oylar);
  const cagri = cagriKontrol(BUGUN, toplanti.birinciTarih, toplanti.ikinciTarih);
  const gk5 = await gk5Durumu(toplanti.id, toplanti.kararlar, toplanti.birinciTarih);
  return {
    gk5, bugun: BUGUN, toplanti, malikler, nisap, cagri,
    cagriGunu: VARSAYILAN_AYAR.cagriGunu, toplantiArasiGun: VARSAYILAN_AYAR.toplantiArasiGun,
    kararNisabiTabani: VARSAYILAN_AYAR.kararNisabiTabani, demoMode: demoModuAcik(),
  };
}
