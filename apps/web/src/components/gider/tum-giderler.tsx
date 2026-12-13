"use client";
// DZ-1: "Tüm giderler" sekmesi: ödenmiş olanlar dahil onaylı tüm giderler; her satırda ✏️ Düzenle + 🗑 Sil. (Ödenecekler yalnız kalan>0 olanları gösterir.)
import * as React from "react";
import { ReceiptText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ListeAltBilgi, ListeAraclari, topla, useListe } from "@/components/liste/liste-arac";
import { Tutar } from "@/components/tutar";
import { tarihBicim } from "@/lib/format";
import { giderListesiEylem } from "@/lib/veri/duzenle-actions";
import type { GiderSatiri } from "@/lib/veri/duzenle";
import type { GiderGrubuOzet, TedarikciOzet } from "@/lib/veri/gider-yonetim";
import { GiderDurumRozeti, GiderEylemleri } from "./gider-eylemleri";
import { DagitimBaglantisi, TedarikciBaglantisi } from "./gider-baglantilari";
import { SilinenlerPaneli } from "@/components/silme/silinenler-paneli";

export function TumGiderler({ tedarikciler, gruplar, surum, degisti }: { tedarikciler: TedarikciOzet[]; gruplar: GiderGrubuOzet[]; surum: number; degisti: () => void }) {
  const [satirlar, setSatirlar] = React.useState<GiderSatiri[] | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  React.useEffect(() => {
    let iptal = false;
    giderListesiEylem().then((r) => { if (iptal) return; if (r.ok) { setSatirlar(r.giderler); setHata(null); } else setHata(r.hata); });
    return () => { iptal = true; };
  }, [surum]);
  const gl = useListe(satirlar ?? [], (s) => `${s.tedarikci} ${s.anaGrup ?? ""} ${s.giderGrubu ?? ""} ${s.belgeNo ?? ""} ${s.aciklama}`);
  if (hata) return <p role="alert" className="rounded-lg bg-warning-soft p-3 text-sm text-warning-text">{hata}</p>;
  if (!satirlar) return <div role="status" aria-label="Yükleniyor" className="h-32 animate-pulse rounded bg-muted" />;
  return (
    <div className="grid gap-4" data-testid="tum-giderler">
      <ListeAraclari liste={gl} aramaYer="Tedarikçi, grup, belge no veya açıklama ara…" />
      {satirlar.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-14 text-center" data-testid="tum-giderler-bos">
          <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><ReceiptText className="size-7" aria-hidden /></span>
          <h2 className="text-lg font-semibold">Henüz gider yok</h2>
          <p className="max-w-md text-sm text-muted-foreground">“Gider kaydı” sekmesinden ya da fotoğraftan fatura girin.</p>
        </div>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <THead><TR className="hover:bg-transparent"><TH className="hidden md:table-cell">Tarih</TH><TH>Tedarikçi</TH><TH className="hidden md:table-cell">Grup</TH><TH className="hidden md:table-cell">Belge</TH><TH align="right">Tutar</TH><TH className="hidden md:table-cell">Durum</TH><TH><span className="sr-only">İşlem</span></TH></TR></THead>
            <TBody>
              {gl.gorunen.map((s) => (
                <TR key={s.giderId} data-testid="gider-satir" data-gider={s.giderId} data-tedarikci={s.tedarikci} data-durum={s.durum} data-tutar={s.tutarKurus}>
                  <TD className="hidden whitespace-nowrap md:table-cell">{tarihBicim(s.tarih)}</TD>
                  <TD className="font-medium md:min-w-44"><TedarikciBaglantisi ad={s.tedarikci} cariId={tedarikciler.find((t) => t.id === s.tedarikciId)?.cariId} /><span className="block"><DagitimBaglantisi giderId={s.giderId} adet={s.dagitimAdet} /></span><span className="mt-1 block text-xs font-normal text-muted-foreground">{s.aciklama}</span><span className="mt-0.5 block text-xs font-normal text-muted-foreground md:hidden">{tarihBicim(s.tarih)} · <GiderDurumRozeti durum={s.durum} /></span></TD>
                  <TD className="hidden md:table-cell">{s.giderGrubu ?? "—"}{s.anaGrup && <span className="block text-xs text-muted-foreground">{s.anaGrup}</span>}</TD>
                  <TD className="hidden whitespace-nowrap md:table-cell">{s.belgeNo ?? "—"}</TD>
                  <TD align="right"><Tutar kurus={s.tutarKurus} tur="notr" /></TD>
                  <TD className="hidden md:table-cell"><GiderDurumRozeti durum={s.durum} /></TD>
                  <TD align="right" className="w-px whitespace-nowrap max-sm:whitespace-normal">
                    <GiderEylemleri giderId={s.giderId} tedarikci={s.tedarikci} tutarKurus={s.tutarKurus} odenenKurus={s.odenenKurus} tedarikciler={tedarikciler} gruplar={gruplar} degisti={degisti} />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}
      <ListeAltBilgi liste={gl} toplamlar={[{ etiket: "Tutar", kurus: topla(gl.suzulen, (s) => s.tutarKurus) }, { etiket: "Ödenen", kurus: topla(gl.suzulen, (s) => s.odenenKurus) }, { etiket: "Kalan", kurus: topla(gl.suzulen, (s) => s.kalanKurus) }]} />
      <SilinenlerPaneli tur="GIDER" etiket="gider" testid="silinenler-gider-tum" />
    </div>
  );
}
