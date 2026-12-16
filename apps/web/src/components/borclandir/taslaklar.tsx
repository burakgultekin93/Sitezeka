"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { CheckCircle2, FileClock, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BosDurum } from "@/components/bos-durum";
import { ayBicim, paraBicim, tarihBicim } from "@/lib/format";
import { islemOnizle, taslakOnayla } from "@/lib/veri/borclandirma-actions";
import type { IslemOzet, Onizleme } from "@/lib/veri/borclandirma";
import { OnizlemeTablosu } from "./onizleme-tablosu";
import { DURUM_ADI, TUR_ADI } from "./ortak";

export function Taslaklar({ islemler }: { islemler: IslemOzet[] }) {
  const router = useRouter();
  const liste = islemler.filter((i) => i.durum === "TASLAK" || i.durum === "ZAMANLANDI");
  const [acik, setAcik] = React.useState<string | null>(null);
  const [on, setOn] = React.useState<Onizleme | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();

  function onizle(i: IslemOzet) {
    setHata(null); setMesaj(null);
    if (acik === i.id) { setAcik(null); setOn(null); return; }
    basla(async () => {
      const s = await islemOnizle(i.id);
      if (!s.ok) { setHata(s.hata); return; }
      setAcik(i.id); setOn(s.onizleme);
    });
  }
  function onayla(i: IslemOzet) {
    setHata(null);
    basla(async () => {
      const s = await taslakOnayla(i.id);
      if (!s.ok) { setHata(s.hata); return; }
      setAcik(null); setOn(null);
      setMesaj(`“${i.ad}” onaylandı: ${s.sonuc.tahakkukSayisi} daireye toplam ${paraBicim(s.sonuc.toplamKurus)} borç yazıldı. Hatalıysa İşlem geçmişi’nden geri alabilirsiniz.`);
      sonraYenile(router);
    });
  }

  return (
    <div className="grid gap-4" data-testid="taslaklar">
      {mesaj && <p role="status" data-testid="taslak-sonuc" className="flex items-start gap-2 rounded-lg border border-success/40 bg-success-soft p-4 text-sm text-success-text"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />{mesaj}</p>}
      {hata && <p role="alert" data-testid="taslak-hata" className="rounded-lg border border-danger/40 bg-danger-soft p-3 text-sm font-medium text-danger">{hata}</p>}
      {liste.length === 0 ? (
        <BosDurum ikon={FileClock} baslik="Bekleyen taslak yok" aciklama="Otomatik planlar her ay sizin onayınız için taslak hazırlar. Onaylamadıkça kimseye borç yazılmaz." />
      ) : liste.map((i) => (
        <Card key={i.id} data-testid="taslak" data-ad={i.ad}>
          <CardContent className="grid gap-4 pt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex flex-wrap items-center gap-2 text-base font-semibold">{i.ad} <Badge tone={i.durum === "TASLAK" ? "accent" : "primary"}>{DURUM_ADI[i.durum]}</Badge></p>
                <p className="mt-1 text-sm text-muted-foreground">{TUR_ADI[i.tur]} · {ayBicim(i.donem)} · vade {tarihBicim(i.vade)}{i.toplamKurus != null ? ` · ${paraBicim(i.toplamKurus)}` : ""}{i.kararNo ? ` · karar ${i.kararNo}` : ""}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => onizle(i)} disabled={bekliyor} data-testid="taslak-onizle"><Eye className="size-4" aria-hidden /> {acik === i.id ? "Gizle" : "Önizle"}</Button>
                <Button onClick={() => onayla(i)} disabled={bekliyor} data-testid="taslak-onayla">{i.durum === "TASLAK" ? "Onayla" : "Şimdi uygula"}</Button>
              </div>
            </div>
            {acik === i.id && on && (
              <>
                <p className="text-sm font-medium" data-testid="taslak-ne-olacak">Onaylarsanız {on.daireSayisi} daireye toplam {paraBicim(on.toplamKurus)} borç yazılır.</p>
                <OnizlemeTablosu o={on} />
              </>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
