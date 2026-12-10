"use client";
import * as React from "react";
import Link from "next/link";
import { Plus, Search, ShieldCheck } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Tutar } from "@/components/tutar";
import { useBirim } from "@/components/birim-baglam";
import { ilkBuyuk } from "@/lib/birim";
import { tarihBicim } from "@/lib/format";
import type { IhlalOzet } from "@/lib/veri/ihlal";
import { DURUM_AD, DurumRozeti, ihlalDurumKodu, type DurumKodu } from "./ortak";

export function IhlalListesi({ ihlaller }: { ihlaller: IhlalOzet[] }) {
  const b = useBirim();
  const [q, setQ] = React.useState("");
  const [durum, setDurum] = React.useState<"" | DurumKodu>("");
  const satirlar = React.useMemo(() => ihlaller.map((o) => ({ o, kod: ihlalDurumKodu(o) })), [ihlaller]);
  const gorunen = satirlar.filter(({ o, kod }) => {
    if (durum && kod !== durum) return false;
    const a = q.trim().toLocaleLowerCase("tr");
    return !a || [o.daireKod, o.turAd, o.yer, o.tutanakNo ?? ""].some((x) => x.toLocaleLowerCase("tr").includes(a));
  });

  if (ihlaller.length === 0) {
    return <BosDurum ikon={ShieldCheck} baslik="Henüz ihlal kaydı yok" aciklama={`Bir kural ihlali gördüğünüzde tarih, yer ve açıklamayla kaydedin; uyarı ve ceza adımları bu kayıttan yürür.`} eylem={{ href: "/ihlaller/yeni", etiket: "Yeni ihlal kaydı" }} />;
  }
  return (
    <div data-testid="ihlal-listesi">
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">İhlallerde ara</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${ilkBuyuk(b.kucukTekil)} kodu, tür, yer veya tutanak no`} data-testid="ihlal-ara" className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm" />
        </label>
        <label className="flex items-center gap-2 text-sm"><span className="text-muted-foreground">Durum</span>
          <select value={durum} onChange={(e) => setDurum(e.target.value as "" | DurumKodu)} data-testid="ihlal-durum-suzgec" className="h-11 rounded-lg border border-border bg-card px-3 text-sm">
            <option value="">Tümü</option>
            {(Object.keys(DURUM_AD) as DurumKodu[]).map((k) => <option key={k} value={k}>{DURUM_AD[k].ad}</option>)}
          </select>
        </label>
      </div>
      {gorunen.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground" data-testid="ihlal-sonuc-yok">Süzgece uyan kayıt yok. <button type="button" className="font-medium text-primary underline" onClick={() => { setQ(""); setDurum(""); }}>Süzgeci temizle</button></p>
      ) : (
        <KaydirmaliTablo etiket="Kural ihlalleri" tabloTestId="ihlal-tablo">
          <Table>
            <THead><TR><TH>Tarih</TH><TH>{ilkBuyuk(b.tekil)}</TH><TH>Tür</TH><TH>Durum</TH><TH align="right">Tutar</TH><TH><span className="sr-only">Aç</span></TH></TR></THead>
            <TBody>
              {gorunen.map(({ o, kod }) => (
                <TR key={o.id} data-testid="ihlal-satir" data-daire={o.daireKod} data-durum={kod}>
                  <TD className="whitespace-nowrap tabular-nums">{tarihBicim(o.tarih)}</TD>
                  <TD className="whitespace-nowrap font-medium">{o.daireKod}</TD>
                  <TD className="min-w-48">{o.turAd}<span className="block text-xs text-muted-foreground">{o.yer}</span></TD>
                  <TD><DurumRozeti kod={kod} /></TD>
                  <TD align="right">{o.ceza && kod !== "IPTAL" ? <Tutar kurus={o.ceza.tutarKurus} tur="borc" /> : <span className="text-muted-foreground">—</span>}</TD>
                  <TD><Link href={`/ihlaller/${o.id}`} data-testid="ihlal-ac" className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-primary hover:underline">Aç<span className="sr-only">: {o.daireKod} {o.turAd}</span></Link></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </KaydirmaliTablo>
      )}
    </div>
  );
}

export function YeniIhlalDugmesi() {
  return <LinkButton href="/ihlaller/yeni" data-testid="yeni-ihlal" className="h-11"><Plus /> Yeni ihlal</LinkButton>;
}
