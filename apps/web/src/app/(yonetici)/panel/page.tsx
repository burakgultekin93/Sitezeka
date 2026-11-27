import { AlertCircle, ArrowRight, FileWarning, Landmark, ShieldCheck } from "lucide-react";
import { bakiyeHesapla } from "@sitezeka/hesap";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { TahsilatGrafik } from "@/components/tahsilat-grafik";
import { Tutar } from "@/components/tutar";
import { BUGUN, bugunGorevleri, daireBorclariOdemeleri, daireler, tahsilatSeri } from "@/lib/demo-veri";
import { ayBicim, kisaAy, paraBicim } from "@/lib/format";

function Gorev({ ikon: Ikon, sayi, baslik, href }: { ikon: typeof Landmark; sayi: number; baslik: string; href: string }) {
  return (
    <Card className="flex items-center gap-4 p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
        <Ikon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-2xl font-semibold leading-none tabular-nums">{sayi}</p>
        <p className="mt-1 text-sm text-muted-foreground">{baslik}</p>
      </div>
      <LinkButton href={href} variant="outline" size="sm" aria-label={`İşle: ${baslik}`}>
        İşle <ArrowRight />
      </LinkButton>
    </Card>
  );
}

export default function PanelSayfasi() {
  let toplamAlacak = 0;
  let gecikenDaire = 0;
  for (const d of daireler) {
    const { borclar, odemeler } = daireBorclariOdemeleri(d);
    const s = bakiyeHesapla(borclar, odemeler, BUGUN);
    toplamAlacak += s.borcBakiyesiKurus;
    if (s.borclar.some((b) => b.toplamKurus > 0 && b.vade < BUGUN)) gecikenDaire += 1;
  }
  const son = tahsilatSeri[tahsilatSeri.length - 1]!;
  const oran = Math.round((son.tahsilKurus * 100) / son.tahakkukKurus); // yalnızca gösterim yüzdesi
  const veri = tahsilatSeri.map((n) => ({ ay: kisaAy(n.ay), tahakkuk: n.tahakkukKurus, tahsil: n.tahsilKurus }));

  return (
    <>
      <SayfaBasligi baslik="Bugün yapılacaklar" aciklama={`${ayBicim(BUGUN)} · Önce size iş çıkaran şeyler, sonra rakamlar.`} />

      <section aria-label="Bugün yapılacaklar" className="grid gap-3 md:grid-cols-2">
        <Gorev ikon={AlertCircle} sayi={gecikenDaire} baslik="dairenin ödemesi gecikmiş" href="/bakiye" />
        <Gorev ikon={Landmark} sayi={bugunGorevleri.bankaEslesmeBekleyen} baslik="banka hareketi eşleşmeyi bekliyor" href="/banka" />
        <Gorev ikon={FileWarning} sayi={bugunGorevleri.eksikFatura} baslik="fatura henüz girilmemiş" href="/faturalar" />
        <Gorev ikon={ShieldCheck} sayi={bugunGorevleri.eksikYukumluluk} baslik="yasal yükümlülük bu ay eksik" href="/takvim" />
      </section>

      <section aria-label="Özet" className="mt-6 grid gap-3 sm:grid-cols-3">
        <Card className="p-5">
          <CardDescription>Bu ay tahsilat oranı</CardDescription>
          <p className="mt-2 text-3xl font-semibold tabular-nums">%{oran}</p>
          <Badge tone={oran >= 85 ? "success" : "warning"} className="mt-2">
            {oran >= 85 ? "Hedefte" : "Hedefin altında"}
          </Badge>
        </Card>
        <Card className="p-5">
          <CardDescription>Toplam alacak (tüm borçlar)</CardDescription>
          <p className="mt-2 text-3xl">
            <Tutar kurus={toplamAlacak} tur="borc" className="text-3xl font-semibold" />
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{daireler.length} daire üzerinden</p>
        </Card>
        <Card className="p-5">
          <CardDescription>Bu ay eksik yükümlülük</CardDescription>
          <p className="mt-2 text-3xl font-semibold tabular-nums">{bugunGorevleri.eksikYukumluluk}</p>
          <p className="mt-2 text-sm text-muted-foreground">Takvim sayfasında listelenecek</p>
        </Card>
      </section>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Son 6 ay tahsilat</CardTitle>
          <CardDescription>
            Gri: borçlandırılan, petrol mavisi: tahsil edilen. {ayBicim(son.ay)}: {paraBicim(son.tahsilKurus)} / {paraBicim(son.tahakkukKurus)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TahsilatGrafik veri={veri} />
        </CardContent>
      </Card>
    </>
  );
}
