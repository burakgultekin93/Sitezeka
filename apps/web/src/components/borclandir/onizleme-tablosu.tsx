import { AlertCircle, ArrowDown, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { paraBicim } from "@/lib/format";
import type { Onizleme } from "@/lib/veri/borclandirma";
import { SORUMLU_KISA } from "./ortak";
import { farkBicim, type OnizlemeGenis } from "./onizleme-tipleri";

const m2Bicim = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Önizleme: özet + engel/uyarılar + TÜM daire satırları. `pencere`: kaydırmayı üst kap yönetir (özet sabit kalır). */
export function OnizlemeTablosu({ o: ham, pencere = false }: { o: Onizleme; pencere?: boolean }) {
  const o = ham as OnizlemeGenis;
  const satir = o.satirlar.length;
  const toplamKontrol = o.satirlar.reduce((t, s) => t + s.tutarKurus, 0);
  const m2Satirlari = o.satirlar.some((s) => s.m2 !== undefined);
  const arsa = o.girdi.yontem === "ARSA_PAYI";

  const bilgi = (
    <>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        {toplamKontrol === o.toplamKurus ? <><CheckCircle2 className="size-4 text-success-text" aria-hidden /> Satırların toplamı tutuyor</> : <><AlertTriangle className="size-4 text-warning-text" aria-hidden /> Toplam farklı</>}
      </p>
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
      {satir > 5 && <p data-testid="onizleme-kaydir-notu" className="flex items-center gap-1.5 text-sm font-medium text-primary sm:hidden"><ArrowDown className="size-4" aria-hidden /> {satir} satır · aşağı kaydırın</p>}
    </>
  );
  const tablo = (
    <div className="rounded-lg border border-border">
      <KaydirmaliTablo etiket="Borçlandırma önizlemesi" ilkSutunSabit maxYukseklik={pencere ? "calc(100dvh - 24rem)" : "32rem"}>
        <THead>
          <TR className="hover:bg-transparent">
            <TH>Bölüm</TH><TH>Malik / Sakin</TH>
            {m2Satirlari && <TH align="right">m²</TH>}
            {arsa && <TH align="right">Arsa payı</TH>}
            <TH align="right">Tutar</TH>
          </TR>
        </THead>
        <TBody>
          {o.satirlar.map((s) => (
            <TR key={s.cariId + s.daireKod} data-testid="onizleme-satir" data-mukerrer={s.mukerrer ? "1" : undefined} className={s.mukerrer ? "bg-danger-soft hover:bg-danger-soft" : undefined}>
              <TD className="font-medium">{s.daireKod}</TD>
              <TD>{kisiAdi(s.cariAd, s.daireKod)} <span className="text-xs text-muted-foreground">{SORUMLU_KISA[s.sorumlu]}</span>{s.mukerrer && <Badge className="ml-2 bg-danger-soft text-danger ring-1 ring-danger/30">Zaten borçlandırılmış</Badge>}</TD>
              {m2Satirlari && <TD align="right" className="tabular-nums" data-testid="onizleme-m2-hucre">{s.m2 !== undefined ? m2Bicim(s.m2) : "-"}</TD>}
              {arsa && <TD align="right" className="tabular-nums">{s.arsaPayi ?? "-"}</TD>}
              <TD align="right"><Tutar kurus={s.tutarKurus} tur="borc" /></TD>
            </TR>
          ))}
        </TBody>
      </KaydirmaliTablo>
      {satir === 0 && <p className="p-4 text-sm text-muted-foreground">Borç yazılacak satır yok.</p>}
    </div>
  );

  if (pencere) return <div data-testid="onizleme" className="grid gap-4">{bilgi}{tablo}</div>;
  return <div data-testid="onizleme" className="grid gap-4"><OnizlemeOzeti o={ham} />{bilgi}{tablo}</div>;
}


/** Üst özet: bölüm sayısı, toplam tutar, toplam m², yuvarlama farkı. */
export function OnizlemeOzeti({ o: ham }: { o: Onizleme }) {
  const o = ham as OnizlemeGenis;
  const m2Toplam = o.m2Toplam ?? (o.satirlar.some((s) => s.m2 !== undefined) ? o.satirlar.reduce((t, s) => t + (s.m2 ?? 0), 0) : undefined);
  const fark = o.fark;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div className="rounded-lg bg-muted p-3"><p className="text-xs text-muted-foreground">Bölüm sayısı</p><p className="text-xl font-semibold tabular-nums" data-testid="onizleme-daire">{o.daireSayisi}</p></div>
      <div className="rounded-lg bg-muted p-3"><p className="text-xs text-muted-foreground">Toplam tutar</p><p className="text-xl font-semibold tabular-nums" data-testid="onizleme-toplam" data-kurus={o.toplamKurus}>{paraBicim(o.toplamKurus)}</p></div>
      <div className="rounded-lg bg-muted p-3"><p className="text-xs text-muted-foreground">Toplam m²</p><p className="text-xl font-semibold tabular-nums" data-testid="onizleme-m2">{m2Toplam !== undefined ? m2Bicim(m2Toplam) : "-"}</p></div>
      <div className="rounded-lg bg-muted p-3"><p className="text-xs text-muted-foreground">Yuvarlama farkı</p><p className="text-xl font-semibold tabular-nums" data-testid="onizleme-fark">{fark !== undefined ? farkBicim(fark, paraBicim) : "-"}</p></div>
    </div>
  );
}

/** Cari adından bölüm kodu önekini ve yinelenen "(Rol)" ekini temizler; çoklu kişi virgülle kalır. */
function kisiAdi(ad: string, kod: string): string {
  let t = ad.trim();
  if (t.startsWith(kod)) t = t.slice(kod.length).replace(/^\s*[—–-]\s*/, "");
  return t.replace(/(\s*\((Malik|Kiracı)\))+\s*$/g, "").trim();
}
