"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { History, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pencere } from "@/components/ui/pencere";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { BosDurum } from "@/components/bos-durum";
import { aktarimGeriAl } from "@/lib/veri/aktarim-actions";
import type { AktarimOzet } from "@/lib/veri/aktarim";
import { SONUC_ETIKET, TUR_BASLIK } from "./ortak";

export function GeriAlPenceresi({ hedef, kapat, bitti }: { hedef: { islemId: string; dosyaAdi: string } | null; kapat: () => void; bitti: (mesaj: string) => void }) {
  const [gerekce, setGerekce] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  React.useEffect(() => { setGerekce(""); setHata(null); }, [hedef?.islemId]);
  function gonder() {
    if (!hedef) return;
    if (gerekce.trim().length < 3) { setHata("Geri alma gerekçesini yazın (en az 3 harf)."); return; }
    basla(async () => {
      const s = await aktarimGeriAl(hedef.islemId, gerekce.trim());
      if (!s.ok) { setHata(s.hata); return; }
      bitti(`"${hedef.dosyaAdi}" aktarımı geri alındı (${s.sonuc.geriAlinan} kayıt${s.sonuc.tersFisNo ? `, ters fiş no ${s.sonuc.tersFisNo}` : ""}).`);
    });
  }
  return (
    <Pencere acik={!!hedef} kapat={kapat} baslik="Aktarımı geri al" testid="aktarim-geri-al-pencere">
      {hedef && (
        <>
          <p className="mt-3 text-sm"><strong>{hedef.dosyaAdi}</strong></p>
          <p className="mt-2 text-sm text-muted-foreground">Bu aktarımla eklenen kayıtlar kaldırılır. Devir bakiyeleri silinmez; muhasebe kaydına ters fiş yazılır. Aktarımdan sonra bu kayıtlara işlem yapıldıysa geri alınamaz ve nedeni söylenir.</p>
          <label htmlFor="aktarim-gerekce" className="mt-4 block text-sm font-medium">Gerekçe (zorunlu)</label>
          <textarea id="aktarim-gerekce" value={gerekce} onChange={(e) => { setGerekce(e.target.value); setHata(null); }} rows={3} placeholder="Örn. Yanlış dosya yüklendi"
            className="mt-1.5 w-full rounded-lg border border-border bg-card p-3 text-sm" />
          {hata && <p role="alert" data-testid="aktarim-geri-al-hata" className="mt-2 text-sm font-medium text-danger">{hata}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={kapat} disabled={bekliyor}>Vazgeç</Button>
            <Button variant="accent" onClick={gonder} disabled={bekliyor} data-testid="aktarim-geri-al-onayla">{bekliyor ? "Geri alınıyor…" : "Geri al"}</Button>
          </div>
        </>
      )}
    </Pencere>
  );
}

export function AktarimGecmisi({ liste }: { liste: AktarimOzet[] }) {
  const router = useRouter();
  const [hedef, setHedef] = React.useState<{ islemId: string; dosyaAdi: string } | null>(null);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  return (
    <section aria-labelledby="gecmis-baslik" className="mt-10" data-testid="aktarim-gecmisi">
      <h2 id="gecmis-baslik" className="mb-3 text-lg font-semibold">Aktarım geçmişi</h2>
      {mesaj && <p role="status" data-testid="aktarim-geri-al-mesaj" className="mb-3 rounded-lg bg-success-soft px-4 py-3 text-sm font-medium text-success-text">{mesaj}</p>}
      {liste.length === 0 ? (
        <BosDurum ikon={History} baslik="Henüz aktarım yapılmadı" aciklama="Yaptığınız her aktarım burada tarih ve sonucuyla görünür; istediğinizi geri alabilirsiniz." />
      ) : (
        <Card className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Tarih</TH><TH>Tür</TH><TH>Dosya</TH><TH align="right">Satır</TH><TH>Durum</TH><TH><span className="sr-only">İşlem</span></TH></TR></THead>
            <TBody>
              {liste.map((a) => (
                <TR key={a.islemId} data-testid="gecmis-satir" data-durum={a.durum}>
                  <TD className="whitespace-nowrap">{new Date(a.zaman).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}</TD>
                  <TD>{TUR_BASLIK[a.tur]}</TD>
                  <TD className="max-w-48 truncate" title={a.dosyaAdi}>{a.dosyaAdi}</TD>
                  <TD align="right" className="tabular-nums">{a.sayilar.eklenen + a.sayilar.guncellenen} {SONUC_ETIKET[a.tur]}{a.sayilar.atlanan ? ` · ${a.sayilar.atlanan} atlandı` : ""}</TD>
                  <TD><Badge tone={a.durum === "UYGULANDI" ? "success" : "neutral"}>{a.durum === "UYGULANDI" ? "Uygulandı" : "Geri alındı"}</Badge></TD>
                  <TD align="right">
                    {a.durum === "UYGULANDI" && (
                      <Button variant="outline" size="sm" onClick={() => setHedef({ islemId: a.islemId, dosyaAdi: a.dosyaAdi })} data-testid="gecmis-geri-al"><Undo2 aria-hidden />Geri al</Button>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}
      <GeriAlPenceresi hedef={hedef} kapat={() => setHedef(null)} bitti={(m) => { setHedef(null); setMesaj(m); sonraYenile(router); }} />
    </section>
  );
}
