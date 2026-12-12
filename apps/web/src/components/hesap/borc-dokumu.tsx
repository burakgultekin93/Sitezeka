"use client";
import * as React from "react";
import { CheckCircle2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PanelAltCubuk } from "@/components/ortak/katman";
import { HataDurumu } from "@/components/ortak/hata-durumu";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { KALEM_ADI, tarihBicim } from "@/lib/format";
import { borcDokumuAction } from "@/lib/veri/liste-filtre-actions";
import type { BorcDokumSatiri, BorcDokumu as BorcDokumuTipi } from "@/lib/veri/hesap-ozeti";

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const donemYazi = (d: string) => (/^\d{4}-\d{2}$/.test(d) ? `${AYLAR[Number(d.slice(5)) - 1]} ${d.slice(0, 4)}` : d);

/**
 * Bir dairenin borç dökümü: "Vadesi gelmiş" ve "Yaklaşan" ayrı tablolar. Satır penceresi ve daire kartı sekmesi aynı bileşeni kullanır.
 * `yenile` değişince yeniden çeker (tahsilat sonrası). Hesap yok: veri katmanından gelen sayılar gösterilir.
 */
export function BorcDokumu({ daireKod, yenile = 0, tahsilatIsle, veriGeldi }: { daireKod: string; yenile?: number; tahsilatIsle?: () => void; veriGeldi?: (d: BorcDokumuTipi) => void }) {
  const [dokum, setDokum] = React.useState<BorcDokumuTipi | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [deneme, setDeneme] = React.useState(0);
  const bildir = React.useRef(veriGeldi);
  bildir.current = veriGeldi;
  React.useEffect(() => {
    let iptal = false;
    setHata(null);
    borcDokumuAction(daireKod).then((r) => {
      if (iptal) return;
      if (!r.ok) { setHata(r.hata); return; }
      setDokum(r.dokum); bildir.current?.(r.dokum);
    }).catch(() => { if (!iptal) setHata("Sunucuya ulaşılamadı."); });
    return () => { iptal = true; };
  }, [daireKod, yenile, deneme]);

  if (hata) return <HataDurumu testid="borc-hata" kucuk ne="Borç dökümü okunamadı" neden={hata} yenidenDene={() => { setHata(null); setDeneme((n) => n + 1); }} />;
  if (!dokum) return <div className="grid gap-2" aria-busy="true" aria-label="Borç dökümü yükleniyor">{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />)}</div>;

  const bos = dokum.vadesiGelmis.satirlar.length === 0 && dokum.yaklasan.satirlar.length === 0;
  return (
    <div className="grid gap-5" data-testid="borc-dokumu" data-gelmis={dokum.vadesiGelmis.toplamKurus} data-yaklasan={dokum.yaklasan.toplamKurus}>
      {bos && (
        <div className="flex items-center gap-3 rounded-[var(--radius-card)] border border-success/40 bg-success-soft p-4 text-success-text"><CheckCircle2 className="size-5 shrink-0" aria-hidden /><p className="text-sm font-medium">Açık borç yok. {dokum.alacakKurus > 0 && <>Hesapta <Tutar kurus={dokum.alacakKurus} tur="alacak" /> fazla ödeme (alacak) var.</>}</p></div>
      )}
      <Bolum baslik="Vadesi gelmiş borç" aciklama="Vadesi geçmiş kalemler ve gecikme bedeli." grup={dokum.vadesiGelmis} gecikmeli testid="borc-gelmis" />
      <Bolum baslik="Yaklaşan" aciklama="Vadesi henüz gelmemiş; borç sayılmaz." grup={dokum.yaklasan} testid="borc-yaklasan" />
      {dokum.alacakKurus > 0 && !bos && <p className="text-sm text-muted-foreground">Ayrıca hesapta <Tutar kurus={dokum.alacakKurus} tur="alacak" /> fazla ödeme (alacak) bulunuyor.</p>}
      {tahsilatIsle && dokum.vadesiGelmis.toplamKurus > 0 && (
        <PanelAltCubuk>
          <div className="mr-auto hidden text-sm text-muted-foreground sm:block">Vadesi gelmiş borç <Tutar kurus={dokum.vadesiGelmis.toplamKurus} tur="borc" className="text-base font-semibold" /></div>
          <Button onClick={tahsilatIsle} data-testid="borc-tahsilat"><Wallet aria-hidden /> Tahsilat işle</Button>
        </PanelAltCubuk>
      )}
    </div>
  );
}

function Bolum({ baslik, aciklama, grup, gecikmeli, testid }: { baslik: string; aciklama: string; grup: BorcDokumuTipi["vadesiGelmis"]; gecikmeli?: boolean; testid: string }) {
  const ton = gecikmeli ? "borc" : "notr";
  return (
    <section aria-label={baslik} data-testid={testid}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <div><h3 className="text-sm font-semibold">{baslik}</h3><p className="text-xs text-muted-foreground">{aciklama}</p></div>
        <p className="text-sm">Toplam <Tutar kurus={grup.toplamKurus} tur={ton} className="text-base font-semibold" /></p>
      </div>
      {grup.satirlar.length === 0 ? <p className="text-sm text-muted-foreground" data-testid="bolum-bos">{gecikmeli ? "Vadesi gelmiş borç yok." : "Yaklaşan borç yok."}</p> : (
        <KaydirmaliTablo etiket={baslik}>
          <THead><TR className="hover:bg-transparent"><TH>Dönem</TH><TH>Kalem</TH><TH align="right">Tutar</TH><TH>Vade</TH>{gecikmeli && <TH align="right">Gecikme</TH>}{gecikmeli && <TH align="right" className="whitespace-nowrap">Gecikme bedeli</TH>}<TH align="right">Kalan</TH></TR></THead>
          <TBody>
            {grup.satirlar.map((s: BorcDokumSatiri) => (
              <TR key={s.borcId} data-testid="borc-satir">
                <TD className="whitespace-nowrap">{donemYazi(s.donem)}</TD>
                <TD>{KALEM_ADI[s.kalem] ?? s.kalem}</TD>
                <TD align="right"><Tutar kurus={s.tutarKurus} tur="notr" /></TD>
                <TD className="whitespace-nowrap">{tarihBicim(s.vade)}</TD>
                {gecikmeli && <TD align="right" className="whitespace-nowrap">{s.gecikmeGun > 0 ? `${s.gecikmeGun} gün` : "—"}</TD>}
                {gecikmeli && <TD align="right">{s.tazminatKurus > 0 ? <Tutar kurus={s.tazminatKurus} tur="notr" /> : <span className="text-muted-foreground">—</span>}</TD>}
                <TD align="right"><Tutar kurus={s.kalanKurus} tur={ton} /></TD>
              </TR>
            ))}
          </TBody>
          <tfoot><TR className="border-t-2 border-border bg-muted/40 font-semibold hover:bg-muted/40"><TD colSpan={gecikmeli ? 5 : 4} className="font-bold">Toplam</TD>{gecikmeli && <TD align="right"><Tutar kurus={grup.tazminatKurus} tur="notr" className="font-semibold" /></TD>}<TD align="right"><Tutar kurus={grup.toplamKurus} tur={ton} className="font-bold" /></TD></TR></tfoot>
        </KaydirmaliTablo>
      )}
    </section>
  );
}
