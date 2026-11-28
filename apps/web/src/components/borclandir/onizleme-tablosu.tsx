import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { paraBicim } from "@/lib/format";
import type { Onizleme } from "@/lib/veri/borclandirma";
import { SORUMLU_KISA } from "./ortak";

/** Önizleme: özet + engel/uyarılar + daire tablosu. Mükerrer satırlar işaretlenir. */
export function OnizlemeTablosu({ o }: { o: Onizleme }) {
  const satir = o.satirlar.length;
  const toplamKontrol = o.satirlar.reduce((t, s) => t + s.tutarKurus, 0);
  return (
    <div data-testid="onizleme" className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-muted p-3"><p className="text-xs text-muted-foreground">Daire sayısı</p><p className="text-xl font-semibold tabular-nums" data-testid="onizleme-daire">{o.daireSayisi}</p></div>
        <div className="rounded-lg bg-muted p-3"><p className="text-xs text-muted-foreground">Toplam borç</p><p className="text-xl font-semibold tabular-nums" data-testid="onizleme-toplam" data-kurus={o.toplamKurus}>{paraBicim(o.toplamKurus)}</p></div>
        <div className="col-span-2 flex items-center gap-2 rounded-lg bg-muted p-3 text-sm sm:col-span-1">
          {toplamKontrol === o.toplamKurus ? <><CheckCircle2 className="size-4 text-success-text" aria-hidden /> Satırların toplamı tutuyor</> : <><AlertTriangle className="size-4 text-warning-text" aria-hidden /> Toplam farklı</>}
        </div>
      </div>
      {o.engeller.length > 0 && (
        <div role="alert" data-testid="onizleme-engel" className="rounded-lg border border-danger/40 bg-danger-soft p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold text-danger"><AlertCircle className="size-4" aria-hidden /> Bu haliyle uygulanamaz</p>
          <ul className="mt-1.5 list-disc pl-5">{o.engeller.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      {o.uyarilar.length > 0 && (
        <div role="status" data-testid="onizleme-uyari" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" aria-hidden /> Dikkat</p>
          <ul className="mt-1.5 list-disc pl-5">{o.uyarilar.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      <div className="max-h-96 overflow-auto rounded-lg border border-border">
        <Table>
          <THead className="sticky top-0 bg-card">
            <TR className="hover:bg-transparent"><TH>Daire</TH><TH>Cari hesap</TH><TH>Sorumlu</TH><TH align="right">Tutar</TH></TR>
          </THead>
          <TBody>
            {o.satirlar.map((s) => (
              <TR key={s.cariId + s.daireKod} data-testid="onizleme-satir" data-mukerrer={s.mukerrer ? "1" : undefined} className={s.mukerrer ? "bg-danger-soft hover:bg-danger-soft" : undefined}>
                <TD className="font-medium">{s.daireKod}</TD>
                <TD>{s.cariAd}{s.mukerrer && <Badge className="ml-2 bg-danger-soft text-danger ring-1 ring-danger/30">Zaten borçlandırılmış</Badge>}</TD>
                <TD>{SORUMLU_KISA[s.sorumlu]}</TD>
                <TD align="right"><Tutar kurus={s.tutarKurus} tur="borc" /></TD>
              </TR>
            ))}
          </TBody>
        </Table>
        {satir === 0 && <p className="p-4 text-sm text-muted-foreground">Borç yazılacak satır yok.</p>}
      </div>
    </div>
  );
}
