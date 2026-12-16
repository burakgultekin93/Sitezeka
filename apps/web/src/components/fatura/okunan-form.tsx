"use client";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import { AlertTriangle } from "lucide-react";
import type { FaturaAlani } from "@sitezeka/fatura";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { GrupSecici } from "@/components/gider/grup-secici";
import type { GiderGrubuOzet } from "@/lib/veri/gider-yonetim";
import type { FaturaForm } from "@/lib/veri/fatura-tipler";

/** packages/fatura DUSUK_GUVEN_ESIGI ile aynı (istemci paketine node:crypto girmesin diye burada). */
const DUSUK_GUVEN_ESIGI = 80;
type Guven = Partial<Record<FaturaAlani, number>>;

function GuvenRozeti({ guven, dusuk }: { guven: number | undefined; dusuk: boolean }) {
  if (guven === undefined) return <span className="text-xs text-muted-foreground">Elle girildi</span>;
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums", dusuk ? "bg-warning-soft text-warning-text" : "bg-success-soft text-success-text")}>
      %{guven} {dusuk ? "emin değiliz" : "güvenli"}
    </span>
  );
}

function Alan({ etiket, id, alan, guven, duzenlenen, children }: {
  etiket: string; id: string; alan: FaturaAlani; guven: Guven; duzenlenen: Set<FaturaAlani>; children: React.ReactNode;
}) {
  const g = guven[alan];
  const dusuk = g !== undefined && g < DUSUK_GUVEN_ESIGI && !duzenlenen.has(alan);
  return (
    <div data-testid={`alan-${alan}`} data-dusuk={dusuk ? "evet" : "hayir"}
      className={cn("rounded-lg border p-3", dusuk ? "border-warning bg-warning-soft" : "border-border bg-card")}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">{etiket}</label>
        <GuvenRozeti guven={duzenlenen.has(alan) ? undefined : g} dusuk={dusuk} />
      </div>
      {children}
      {dusuk && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-warning-text"><AlertTriangle className="size-3.5" aria-hidden /> Kontrol edin</p>}
    </div>
  );
}

const secimSinifi = "h-11 w-full rounded-lg border border-border bg-card px-3 text-sm";

export function OkunanForm({ form, guven, duzenlenen, onDegis, gruplar, yonet }: {
  form: FaturaForm; guven: Guven; duzenlenen: Set<FaturaAlani>; onDegis: (alan: FaturaAlani, kismi: Partial<FaturaForm>) => void;
  /** GD-1: fatura türü = gider alt grubu (iki seviyeli seçim). */
  gruplar: GiderGrubuOzet[]; yonet: () => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Alan etiket="Tedarikçi" id="f-tedarikci" alan="tedarikci" guven={guven} duzenlenen={duzenlenen}>
          <Input id="f-tedarikci" value={form.tedarikci} onChange={(e) => onDegis("tedarikci", { tedarikci: e.target.value })} />
        </Alan>
      </div>
      <div className="sm:col-span-2">
        <Alan etiket="Fatura türü (gider grubu)" id="f-tur" alan="faturaTuru" guven={guven} duzenlenen={duzenlenen}>
          <GrupSecici kompakt id="f-tur" gruplar={gruplar} deger={form.faturaTuru} onDegis={(id) => onDegis("faturaTuru", { faturaTuru: id })} yonet={yonet} />
        </Alan>
      </div>
      <Alan etiket="Tutar (₺)" id="f-tutar" alan="tutar" guven={guven} duzenlenen={duzenlenen}>
        <Input id="f-tutar" inputMode="decimal" className="text-right font-semibold tabular-nums" value={form.tutar} onChange={(e) => onDegis("tutar", { tutar: e.target.value })} />
      </Alan>
      <div className="sm:col-span-2">
        <Alan etiket="Fatura dönemi (başlangıç - bitiş)" id="f-donem-bas" alan="donem" guven={guven} duzenlenen={duzenlenen}>
          <div className="grid grid-cols-2 gap-2">
            <TarihAlani id="f-donem-bas" aria-label="Dönem başlangıcı" value={form.donemBaslangic} onChange={(e) => onDegis("donem", { donemBaslangic: e.target.value })} />
            <TarihAlani aria-label="Dönem bitişi" value={form.donemBitis} onChange={(e) => onDegis("donem", { donemBitis: e.target.value })} />
          </div>
        </Alan>
      </div>
      <Alan etiket="Son ödeme tarihi" id="f-son" alan="sonOdemeTarihi" guven={guven} duzenlenen={duzenlenen}>
        <TarihAlani id="f-son" value={form.sonOdemeTarihi} onChange={(e) => onDegis("sonOdemeTarihi", { sonOdemeTarihi: e.target.value })} />
      </Alan>
      <Alan etiket="Abone / tesisat no" id="f-abone" alan="aboneNo" guven={guven} duzenlenen={duzenlenen}>
        <Input id="f-abone" value={form.aboneNo} onChange={(e) => onDegis("aboneNo", { aboneNo: e.target.value })} />
      </Alan>
    </div>
  );
}
