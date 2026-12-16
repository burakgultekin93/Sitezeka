"use client";
import * as React from "react";
import { DaireSecici } from "@/components/ortak/daire-secici";
import { useBirim } from "@/components/birim-baglam";
import { Bot, Check, ChevronDown, Pencil, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tutar } from "@/components/tutar";
import { SilDugmesi } from "@/components/silme/sil-dugmesi";
import { GuvenCubugu } from "./guven-cubugu";
import { ayBicim, KALEM_ADI, tarihBicim } from "@/lib/format";
import type { BankaSatir, DaireSecenegi } from "@/lib/veri/banka-tipler";

const KALEM: Record<string, string> = { ...KALEM_ADI, ELEKTRIK: "Elektrik", SU: "Su", DOGALGAZ: "Doğalgaz", DIGER: "Diğer" };
const KATEGORI: Record<string, string> = {
  "banka-masrafi": "Banka masrafı", elektrik: "Elektrik", dogalgaz: "Doğalgaz", su: "Su", asansor: "Asansör bakım",
  jenerator: "Jeneratör bakım", hidrofor: "Hidrofor bakım", kazan: "Kazan bakım", temizlik: "Temizlik", personel: "Personel maaşı",
  sigorta: "Sigorta", bakim: "Bakım-onarım", faiz: "Faiz geliri",
};

export function BankaSatiri({
  satir, daireler, mesgul, onOnayla, onGiderOnayla, onAskiya,
}: {
  satir: BankaSatir;
  daireler: DaireSecenegi[];
  mesgul: boolean;
  onOnayla: (hareketId: string, daireKod: string) => void;
  onGiderOnayla: (hareketId: string) => void;
  onAskiya: (hareketId: string) => void;
}) {
  const b = useBirim();
  const [neden, setNeden] = React.useState(false);
  const tahsilat = satir.tutarKurus > 0 && satir.tur !== "FAIZ_GELIRI";
  const yuksek = satir.durum === "ONERI_YUKSEK";
  const [duzelt, setDuzelt] = React.useState(false);
  const [secili, setSecili] = React.useState(satir.daire ?? "");
  const askida = satir.kayitDurumu === "ASKIDA";
  const ai = satir.kaynak === "AI";
  const secimGoster = tahsilat && (!yuksek || duzelt);
  const sakin = daireler.find((d) => d.kod === (secimGoster ? secili : satir.daire))?.sakin;
  const nedenId = `neden-${satir.id}`;

  return (
    <li data-testid="banka-satiri" data-sira={satir.sira}
      className={`rounded-[var(--radius-card)] border bg-card p-4 shadow-card ${ai ? "border-accent/40 bg-accent-soft/40" : "border-border"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs tabular-nums text-muted-foreground">{tarihBicim(satir.tarih)}{askida && <Badge tone="neutral" className="ml-2">Askıda</Badge>}</p>
          <p className="mt-0.5 break-words font-medium">{satir.aciklama}</p>
        </div>
        <Tutar kurus={satir.tutarKurus} tur={satir.tutarKurus > 0 ? "alacak" : "notr"} className="text-base" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {satir.durum !== "ESLESMEDI" ? (
          <p className="text-sm">
            <span className="text-muted-foreground">Öneri: </span>
            {tahsilat ? (
              <>
                <strong>{satir.daire}</strong>{sakin ? ` · ${sakin}` : ""}
                {satir.kalem && <> · {KALEM[satir.kalem] ?? satir.kalem}{satir.donem ? ` · ${ayBicim(satir.donem)}` : ""}</>}
              </>
            ) : (
              <strong>{KATEGORI[satir.kategori ?? ""] ?? satir.kategori ?? "Gider"}</strong>
            )}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{tahsilat ? `Eşleşen ${b.kucukTekil} bulunamadı. ${b.belirtme.replace(/^./, (c) => c.toLocaleUpperCase("tr"))} siz seçin ya da askıya alın.` : "Gider türü anlaşılamadı. Satır kaybolmaz; onaylayabilirsiniz."}</p>
        )}
        {satir.durum !== "ESLESMEDI" && <GuvenCubugu guven={satir.guven} />}
        {satir.kaynak && (
          <Badge tone={ai ? "accent" : "success"}>
            {ai ? <Bot className="size-3" aria-hidden /> : <ShieldCheck className="size-3" aria-hidden />}
            {ai ? "AI önerisi" : "Kural"}
          </Badge>
        )}
      </div>

      {ai && (
        <p className="mt-2 text-xs text-accent">AI önerisi: toplu onaya girmez, tek tek siz onaylarsınız.</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {satir.nedenler.length > 0 && (
          <Button variant="ghost" size="sm" className="max-sm:h-11" aria-expanded={neden} aria-controls={nedenId} onClick={() => setNeden(!neden)}>
            Neden? <ChevronDown className={neden ? "rotate-180" : ""} />
          </Button>
        )}
        {secimGoster && (
          <>
                        <div className="w-full min-w-44 sm:w-72">
              <DaireSecici id={`daire-${satir.id}`} data-testid="banka-daire-sec" ariaLabel={`${b.tekil} seçin`} placeholder={`${b.tekil} ara…`} value={secili} onChange={(k) => setSecili(k)}
                daireler={daireler.map((d) => ({ kod: d.kod, sakin: d.sakin }))} />
            </div>
          </>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          <SilDugmesi tur="BANKA_HAREKETI" id={satir.id} ozet={`Banka hareketi · ${satir.aciklama ?? ""}`.trim()} etki="Hareket “yok sayıldı” olur; eşleşme listesinden çıkar, kayıt silinmez (aynı ekstre yeniden yüklense de geri gelmez)." testid="banka-sil" kaliciYok />
          {tahsilat && yuksek && !duzelt && (
            <Button variant="ghost" size="sm" className="max-sm:h-11" onClick={() => setDuzelt(true)}><Pencil /> Düzelt</Button>
          )}
          {tahsilat && satir.durum === "ESLESMEDI" && !askida && (
            <Button variant="outline" size="sm" className="max-sm:h-11" disabled={mesgul} onClick={() => onAskiya(satir.id)}>Askıya al</Button>
          )}
          {tahsilat ? (
            (!yuksek || duzelt) && (
              <Button size="sm" className="max-sm:h-11" variant={ai ? "accent" : "default"} disabled={mesgul || !secili} onClick={() => onOnayla(satir.id, secili)}>
                <Check /> {ai && secili === satir.daire ? "AI önerisini onayla" : "Onayla"}
              </Button>
            )
          ) : (
            <Button size="sm" className="max-sm:h-11" variant="outline" disabled={mesgul || satir.aciklama.trim().length < 3} title={satir.aciklama.trim().length < 3 ? "Önce açıklama ekleyin" : undefined} onClick={() => onGiderOnayla(satir.id)}><Check /> Onayla</Button>
          )}
        </div>
      </div>

      {neden && (
        <ul id={nedenId} className="mt-3 list-disc space-y-1 rounded-lg bg-muted px-8 py-3 text-sm text-foreground">
          {satir.nedenler.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      )}
    </li>
  );
}
