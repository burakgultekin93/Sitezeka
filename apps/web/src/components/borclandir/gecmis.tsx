"use client";
import * as React from "react";
import { ListeAltBilgi, ListeAraclari, topla, useListe } from "@/components/liste/liste-arac";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { History, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { BosDurum } from "@/components/bos-durum";
import { Tutar } from "@/components/tutar";
import { ayBicim, tarihBicim } from "@/lib/format";
import type { IslemOzet } from "@/lib/veri/borclandirma";
import { DURUM_ADI, TUR_ADI } from "./ortak";
import { SilinenlerPaneli } from "@/components/silme/silinenler-paneli";
import { GeriAlPenceresi, type GeriAlHedef } from "./geri-al-penceresi";

const TON = { UYGULANDI: "success", GERI_ALINDI: "neutral", ZAMANLANDI: "primary", TASLAK: "accent" } as const;

export function Gecmis({ islemler }: { islemler: IslemOzet[] }) {
  const router = useRouter();
  const [hedef, setHedef] = React.useState<GeriAlHedef | null>(null);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [durumSuz, setDurumSuz] = React.useState("");
  const gl = useListe(React.useMemo(() => islemler.filter((i) => !durumSuz || i.durum === durumSuz), [islemler, durumSuz]), (i) => `${i.ad} ${TUR_ADI[i.tur]} ${ayBicim(i.donem)}`);
  if (islemler.length === 0) return <BosDurum ikon={History} baslik="Henüz borçlandırma yok" aciklama="Yaptığınız her borçlandırma burada listelenir; hatalı olanı tek adımda geri alabilirsiniz." />;
  return (
    <div className="grid gap-4" data-testid="gecmis">
      {mesaj && <p role="status" data-testid="gecmis-sonuc" className="rounded-lg border border-border bg-muted p-3 text-sm">{mesaj}</p>}
      <ListeAraclari liste={gl} aramaYer="Borçlandırma adı veya dönem ara…" excel={{ baslik: "Borçlandırma geçmişi", dosya: "borclandirma-gecmisi", sutunlar: [{ ad: "Tarih", tur: "TARIH" }, { ad: "Borçlandırma", tur: "METIN" }, { ad: "Tür", tur: "METIN" }, { ad: "Dönem", tur: "METIN" }, { ad: "Toplam", tur: "TUTAR", topla: true }, { ad: "Daire", tur: "SAYI" }, { ad: "Durum", tur: "METIN" }], satirlar: gl.suzulen.map((i) => [i.olusturma.slice(0, 10), i.ad, TUR_ADI[i.tur] ?? "", ayBicim(i.donem), i.toplamKurus ?? null, i.daireSayisi ?? null, DURUM_ADI[i.durum] ?? ""]) }}>
        <select aria-label="Duruma göre süz" value={durumSuz} onChange={(e) => setDurumSuz(e.target.value)} className="h-11 rounded-lg border border-border bg-card px-3 text-sm">
          <option value="">Tüm durumlar</option>{Object.entries(DURUM_ADI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </ListeAraclari>
      <Card className="overflow-hidden">
        <Table>
          <THead>
            <TR className="hover:bg-transparent"><TH>Tarih</TH><TH>Borçlandırma</TH><TH>Tür</TH><TH>Dönem</TH><TH align="right">Toplam</TH><TH align="right">Daire</TH><TH>Durum</TH><TH><span className="sr-only">İşlem</span></TH></TR>
          </THead>
          <TBody>
            {gl.gorunen.map((i) => (
              <TR key={i.id} data-testid="gecmis-satir" data-durum={i.durum} data-ad={i.ad}>
                <TD className="whitespace-nowrap">{tarihBicim(i.olusturma.slice(0, 10))}</TD>
                <TD className="min-w-48 font-medium">{i.ad}</TD>
                <TD>{TUR_ADI[i.tur]}</TD>
                <TD className="whitespace-nowrap">{ayBicim(i.donem)}</TD>
                <TD align="right">{i.toplamKurus != null ? <Tutar kurus={i.toplamKurus} tur="notr" /> : "—"}</TD>
                <TD align="right">{i.daireSayisi ?? "—"}</TD>
                <TD><Badge tone={TON[i.durum]}>{DURUM_ADI[i.durum]}</Badge></TD>
                <TD align="right">
                  {i.durum === "UYGULANDI" && <Button size="sm" variant="outline" data-testid="gecmis-geri-al" onClick={() => { setMesaj(null); setHedef({ id: i.id, ad: i.ad, toplamKurus: i.toplamKurus, daireSayisi: i.daireSayisi }); }}><Undo2 className="size-4" aria-hidden /> Geri al</Button>}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
      <ListeAltBilgi liste={gl} toplamlar={[{ etiket: "Uygulanan toplam", kurus: topla(gl.suzulen.filter((i) => i.durum === "UYGULANDI"), (i) => i.toplamKurus ?? 0) }]} />
      <SilinenlerPaneli tur="BORCLANDIRMA" etiket="borçlandırma" testid="silinenler-borclandirma" />
      <GeriAlPenceresi hedef={hedef} kapat={() => setHedef(null)} bitti={(m) => { setHedef(null); setMesaj(m); sonraYenile(router); }} />
    </div>
  );
}
