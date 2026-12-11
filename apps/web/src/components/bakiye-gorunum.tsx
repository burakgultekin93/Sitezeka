"use client";
import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";

export interface KalemKart {
  kalem: string;
  ad: string;
  anaparaKurus: number;
  gecikmeKurus: number;
  toplamKurus: number;
  enEskiVade?: string; // biçimlenmiş; ödenmemiş borcun en eski vadesi
}
export interface BorcSatiri {
  id: string;
  ad: string;
  vade: string; // biçimlenmiş
  anaparaKurus: number;
  gecikmeKurus: number;
  toplamKurus: number;
}

export function BakiyeGorunum({
  kartlar,
  satirlar,
  toplamKurus,
  alacakKurus,
  vadesiGelmisKurus,
  yaklasanKurus,
}: {
  kartlar: KalemKart[];
  satirlar: BorcSatiri[];
  toplamKurus: number;
  alacakKurus: number;
  /** K3: "Borç" = vadesi gelmiş anapara + gecikme bedeli. Yaklaşan = vadesi gelmemiş. Avans = fazla ödeme (alacakKurus). */
  vadesiGelmisKurus: number;
  yaklasanKurus: number;
}) {
  const [gorunum, setGorunumDurum] = React.useState("kalem");
  // Görünüm tercihi tarayıcıda saklanır; sayfa yenilense korunur (kabul kriteri 4).
  React.useEffect(() => {
    const k = window.localStorage.getItem("sitezeka.bakiyeGorunum");
    if (k === "kalem" || k === "birlesik") setGorunumDurum(k);
  }, []);
  function setGorunum(v: string) {
    setGorunumDurum(v);
    window.localStorage.setItem("sitezeka.bakiyeGorunum", v);
  }
  const acikBorclar = satirlar.filter((s) => s.toplamKurus > 0);
  return (
    <>
      <section aria-label="Bakiye özeti" className="mb-4 grid gap-3 sm:grid-cols-3" data-testid="bakiye-ozet">
        <Card className="border-t-4 border-t-warning p-5">
          <CardDescription>Borç (vadesi gelmiş)</CardDescription>
          <p className="mt-2"><Tutar kurus={vadesiGelmisKurus} tur="borc" className="text-3xl font-semibold" /></p>
          <p className="mt-1 text-xs text-muted-foreground" data-testid="bakiye-borc" data-kurus={vadesiGelmisKurus}>Ana borç ve gecikme bedeli dahil</p>
        </Card>
        <Card className="p-5">
          <CardDescription>Yaklaşan (vadesi gelmemiş)</CardDescription>
          <p className="mt-2"><Tutar kurus={yaklasanKurus} tur="notr" className="text-3xl font-semibold" /></p>
          <p className="mt-1 text-xs text-muted-foreground" data-testid="bakiye-yaklasan" data-kurus={yaklasanKurus}>Henüz ödeme günü gelmedi</p>
        </Card>
        <Card className="border-t-4 border-t-success p-5">
          <CardDescription>Avans (fazla ödeme)</CardDescription>
          <p className="mt-2"><Tutar kurus={alacakKurus} tur="alacak" className="text-3xl font-semibold" /></p>
          <p className="mt-1 text-xs text-muted-foreground" data-testid="bakiye-avans" data-kurus={alacakKurus}>Sonraki borçlara mahsup edilmek üzere bekler</p>
        </Card>
      </section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          label="Bakiye görünümü"
          value={gorunum}
          onChange={setGorunum}
          items={[
            { value: "kalem", label: "Kalem bazlı" },
            { value: "birlesik", label: "Birleşik" },
          ]}
        />
      </div>

      {gorunum === "birlesik" ? (
        <Card className="p-6" role="tabpanel" aria-labelledby="tab-birlesik">
          <CardDescription>Toplam güncel borç (tüm kalemler)</CardDescription>
          <p className="mt-2">
            <Tutar kurus={toplamKurus} tur="borc" className="text-4xl font-semibold" />
          </p>
          <p className="mt-2 text-sm text-muted-foreground">Vadesi gelmiş ve yaklaşan tüm kalemler (aidat, yakıt, demirbaş, fatura payları) tek tutarda toplandı.</p>
          <dl className="mt-4 grid max-w-md gap-1 text-sm text-muted-foreground">
            <div className="flex justify-between"><dt>Ana borç</dt><dd><Tutar kurus={kartlar.reduce((t, k) => t + k.anaparaKurus, 0)} tur="notr" className="font-normal" /></dd></div>
            <div className="flex justify-between"><dt>Gecikme bedeli</dt><dd><Tutar kurus={kartlar.reduce((t, k) => t + k.gecikmeKurus, 0)} tur="notr" className="font-normal" /></dd></div>
          </dl>
        </Card>
      ) : (
        <div role="tabpanel" aria-labelledby="tab-kalem" className="grid gap-3 sm:grid-cols-3">
          {kartlar.map((k) => (
            <Card key={k.kalem} className="p-5">
              <CardDescription>{k.ad}</CardDescription>
              <p className="mt-2">
                <Tutar kurus={k.toplamKurus} tur={k.toplamKurus > 0 ? "borc" : "alacak"} className="text-2xl font-semibold" />
              </p>
              <dl className="mt-3 space-y-1 text-sm text-muted-foreground">
                <div className="flex justify-between">
                  <dt>Ana borç</dt>
                  <dd><Tutar kurus={k.anaparaKurus} tur="notr" className="font-normal" /></dd>
                </div>
                <div className="flex justify-between">
                  <dt>Gecikme bedeli</dt>
                  <dd><Tutar kurus={k.gecikmeKurus} tur="notr" className="font-normal" /></dd>
                </div>
                <div className="flex justify-between border-t border-border pt-1">
                  <dt>En eski vade</dt>
                  <dd className="tabular-nums">{k.toplamKurus > 0 && k.enEskiVade ? k.enEskiVade : "—"}</dd>
                </div>
              </dl>
            </Card>
          ))}
        </div>
      )}

      <Card className="mt-6 overflow-hidden">
        <CardHeader>
          <CardTitle>Ödenmemiş borçlar</CardTitle>
          <CardDescription>Gecikme bedeli: vadesi geçen borca işleyen ek tutar.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {acikBorclar.length === 0 ? (
            <p className="px-5 pb-6 text-sm text-success-text">Bu dairenin ödenmemiş borcu yok.</p>
          ) : (
            <KaydirmaliTablo etiket="Ödenmemiş borçlar">
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Kalem</TH>
                  <TH>Vade</TH>
                  <TH align="right" className="hidden sm:table-cell">Ana borç</TH>
                  <TH align="right" className="hidden sm:table-cell">Gecikme</TH>
                  <TH align="right">Toplam</TH>
                </TR>
              </THead>
              <TBody>
                {acikBorclar.map((s) => (
                  <TR key={s.id}>
                    <TD>{s.ad}</TD>
                    <TD>{s.vade}</TD>
                    <TD align="right" className="hidden sm:table-cell"><Tutar kurus={s.anaparaKurus} tur="notr" className="font-normal" /></TD>
                    <TD align="right" className="hidden sm:table-cell"><Tutar kurus={s.gecikmeKurus} tur="notr" className="font-normal" /></TD>
                    <TD align="right"><Tutar kurus={s.toplamKurus} tur="borc" /></TD>
                  </TR>
                ))}
              </TBody>
            </KaydirmaliTablo>
          )}
        </CardContent>
      </Card>
    </>
  );
}
