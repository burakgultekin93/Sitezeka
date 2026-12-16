import { TarihAlani } from "@/components/ui/tarih-alani";
import { DONEM_SECENEKLERI, type DonemKodu } from "@/lib/rapor-donem";
import { Button } from "@/components/ui/button";
import { DonemBaglantilari } from "./donem-baglantilari";

export function DonemSecici({ tur, aktif, baslangic, bitis, tekTarih }: { tur: string; aktif: DonemKodu; baslangic: string; bitis: string; tekTarih?: boolean }) {
  return (
    <div className="flex flex-col gap-3 print:hidden" data-testid="donem-secici">
      <DonemBaglantilari aktif={aktif}
        secenekler={DONEM_SECENEKLERI.map((d) => ({ v: d.v, ad: d.ad, href: `/raporlar/${tur}?donem=${d.v}${d.v === "ozel" ? `&baslangic=${baslangic}&bitis=${bitis}` : ""}` }))} />
      {aktif === "ozel" && (
        <form method="get" className="flex flex-wrap items-end gap-3" data-testid="ozel-donem-formu">
          <input type="hidden" name="donem" value="ozel" />
          {!tekTarih && (
            <label className="grid gap-1 text-sm font-medium">Başlangıç
              <TarihAlani name="baslangic" defaultValue={baslangic} className="h-11 rounded-lg border border-border bg-card px-3 text-sm" />
            </label>
          )}
          <label className="grid gap-1 text-sm font-medium">{tekTarih ? "Hangi güne göre" : "Bitiş"}
            <TarihAlani name="bitis" defaultValue={bitis} className="h-11 rounded-lg border border-border bg-card px-3 text-sm" />
          </label>
          <Button type="submit">Raporu getir</Button>
        </form>
      )}
    </div>
  );
}
