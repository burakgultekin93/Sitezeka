"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Pencere } from "@/components/ui/pencere";
import { paraBicim } from "@/lib/format";
import { borclandirmaGeriAl } from "@/lib/veri/borclandirma-actions";

export interface GeriAlHedef { id: string; ad: string; toplamKurus: number | null; daireSayisi: number | null }

export function GeriAlPenceresi({ hedef, kapat, bitti }: { hedef: GeriAlHedef | null; kapat: () => void; bitti: (mesaj: string) => void }) {
  const [gerekce, setGerekce] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  React.useEffect(() => { setGerekce(""); setHata(null); }, [hedef?.id]);
  function gonder() {
    if (!hedef) return;
    if (gerekce.trim().length < 3) { setHata("Geri alma gerekçesini yazın (en az 3 harf)."); return; }
    basla(async () => {
      const s = await borclandirmaGeriAl(hedef.id, gerekce.trim());
      if (!s.ok) { setHata(s.hata); return; }
      bitti(`"${hedef.ad}" geri alındı: ${s.sonuc.iptalTahakkukSayisi} borç satırı iptal edildi (ters fiş no ${s.sonuc.tersFisNo}).`);
    });
  }
  return (
    <Pencere acik={!!hedef} kapat={kapat} baslik="Borçlandırmayı geri al" testid="geri-al-pencere">
      {hedef && (
        <>
          <p className="mt-3 text-sm"><strong>{hedef.ad}</strong>{hedef.daireSayisi != null && hedef.toplamKurus != null && <> · {hedef.daireSayisi} daire · {paraBicim(hedef.toplamKurus)}</>}</p>
          <p className="mt-2 text-sm text-muted-foreground">Bu işlemin borç satırları iptal edilir, muhasebe kaydına ters fiş yazılır. Hiçbir kayıt silinmez; geçmişte görünür kalır. Üzerine ödeme yapılmışsa fazlası avans olarak döner.</p>
          <label htmlFor="geri-gerekce" className="mt-4 block text-sm font-medium">Gerekçe (zorunlu)</label>
          <textarea id="geri-gerekce" value={gerekce} onChange={(e) => { setGerekce(e.target.value); setHata(null); }} rows={3} placeholder="Örn. Tutar yanlış girildi"
            className="mt-1.5 w-full rounded-lg border border-border bg-card p-3 text-sm" />
          {hata && <p role="alert" data-testid="geri-al-hata" className="mt-2 text-sm font-medium text-danger">{hata}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={kapat} disabled={bekliyor}>Vazgeç</Button>
            <Button variant="accent" onClick={gonder} disabled={bekliyor} data-testid="geri-al-onayla">{bekliyor ? "Geri alınıyor…" : "Geri al"}</Button>
          </div>
        </>
      )}
    </Pencere>
  );
}
