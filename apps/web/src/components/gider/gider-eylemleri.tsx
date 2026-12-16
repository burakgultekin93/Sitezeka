"use client";
// DZ-1: gider satırı eylemleri = ✏️ Düzenle + 🗑 Sil (SIL-1). Satırın sağında, ipuçlu, >=44px; `kayit.iptal` izni yoksa hiç çizilmez (iki bileşen de kendi içinde denetler).
import { Badge } from "@/components/ui/badge";
import { DuzenleDugmesi } from "@/components/duzenle/duzenle-dugmesi";
import { GiderDuzenleFormu } from "@/components/duzenle/gider-duzenle-formu";
import { SilDugmesi } from "@/components/silme/sil-dugmesi";
import { paraBicim } from "@/lib/format";
import type { GiderGrubuOzet, TedarikciOzet } from "@/lib/veri/gider-yonetim";

export function GiderEylemleri({ giderId, tedarikci, tutarKurus, odenenKurus, tedarikciler, gruplar, degisti }: {
  giderId: string; tedarikci: string; tutarKurus: number; odenenKurus: number; tedarikciler: TedarikciOzet[]; gruplar: GiderGrubuOzet[]; degisti: () => void;
}) {
  const ozet = `${tedarikci} gideri · ${paraBicim(tutarKurus)}`;
  return (
    <span className="inline-flex items-center max-sm:max-w-[6rem] max-sm:flex-wrap max-sm:justify-end" data-testid="gider-eylemler">
      <DuzenleDugmesi ozet={ozet} testid="gider-duzenle" baslik="Gideri düzenle">
        {({ kapat }) => <GiderDuzenleFormu giderId={giderId} tedarikciler={tedarikciler} gruplar={gruplar} kapat={kapat} bitti={degisti} />}
      </DuzenleDugmesi>
      <SilDugmesi tur="GIDER" id={giderId} ozet={ozet} testid="gider-sil" bitti={degisti} kaliciYok
        etki={odenenKurus > 0 ? `Bu gidere ${paraBicim(odenenKurus)} ödeme yapılmış: silmek için önce gider ödemesini silmeniz gerekir; aksi halde işlem reddedilir.` : "Gider ve varsa dağıtım borçları iptal edilir (ters fiş); bakiyeler düzelir."} />
    </span>
  );
}

export function GiderDurumRozeti({ durum }: { durum: "ODENDI" | "KISMI" | "ODENMEDI" }) {
  return durum === "ODENDI" ? <Badge tone="success">Ödendi</Badge> : durum === "KISMI" ? <Badge tone="warning">Kısmi</Badge> : <Badge tone="neutral">Ödenmedi</Badge>;
}
