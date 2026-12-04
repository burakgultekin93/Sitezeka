"use client";
import * as React from "react";
import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { ListeAltBilgi, ListeAraclari, topla, useListe } from "@/components/liste/liste-arac";
import { paraBicim, tarihBicim } from "@/lib/format";
import type { TalimatDurumu, TalimatOzet } from "@/lib/veri/talimat";
import { TalimatDurumRozeti } from "./ortak";

export function TalimatListesi({ talimatlar, taslakToplamKurus }: { talimatlar: TalimatOzet[]; taslakToplamKurus: number }) {
  const [durum, setDurum] = React.useState<"" | TalimatDurumu>("");
  const kaynak = React.useMemo(() => talimatlar.filter((t) => !durum || t.durum === durum), [talimatlar, durum]);
  const liste = useListe(kaynak, (t) => `${t.kod} ${t.turEtiket} ${t.kasaAd} ${t.aciklama ?? ""} ${tarihBicim(t.tarih)}`);
  const taslakSayisi = talimatlar.filter((t) => t.durum === "TASLAK").length;

  if (talimatlar.length === 0) {
    return <BosDurum ikon={FileText} baslik="Henüz ödeme talimatı yok" aciklama="Ay sonunda ödenecek faturaları ve maaşları tek listede toplayın; listeyi yazdırıp bankada ödeyin." eylem={{ href: "/talimat/yeni", etiket: "İlk talimatı hazırla" }} />;
  }
  return (
    <div className="grid min-w-0 gap-4 [&>*]:min-w-0" data-testid="talimat-listesi">
      <section aria-label="Özet" className="grid gap-3 sm:grid-cols-2">
        <Card className="p-4"><p className="text-sm text-muted-foreground">Ödenmeyi bekleyen taslaklar ({taslakSayisi})</p><p className="mt-1 text-2xl font-semibold tabular-nums" data-testid="taslak-toplam" data-kurus={taslakToplamKurus}>{paraBicim(taslakToplamKurus)}</p></Card>
        <Card className="p-4 text-sm text-muted-foreground">Sistem bankaya para göndermez. Listeyi yazdırın ya da Excel'e alın, ödemeyi bankada kendiniz yapın; sonra talimatta "Ödendi" deyin.</Card>
      </section>
      <Card>
        <CardContent className="p-4">
          <ListeAraclari liste={liste} aramaYer="Kod, tür ya da hesap ara…" excel={{ baslik: "Ödeme talimatları", dosya: "odeme-talimatlari", sutunlar: [{ ad: "Kod", tur: "METIN" }, { ad: "Tür", tur: "METIN" }, { ad: "Tarih", tur: "TARIH" }, { ad: "Hesap", tur: "METIN" }, { ad: "Satır", tur: "SAYI" }, { ad: "Durum", tur: "METIN" }, { ad: "Toplam", tur: "TUTAR", topla: true }], satirlar: liste.suzulen.map((t) => [t.kod, t.turEtiket, t.tarih, t.kasaAd, t.satirSayisi, t.durum, t.toplamKurus]) }}>
            <label className="flex items-center gap-2 text-sm"><span className="sr-only">Duruma göre</span>
              <Select value={durum} onChange={(e) => setDurum(e.target.value as "" | TalimatDurumu)} className="w-40" data-testid="filtre-durum"><option value="">Tüm durumlar</option><option value="TASLAK">Taslak</option><option value="ODENDI">Ödendi</option><option value="IPTAL">İptal</option></Select></label>
          </ListeAraclari>
          {liste.toplam === 0 ? <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Bu süzgece uyan talimat yok.</p> : (
            <Table>
              <THead><TR className="hover:bg-transparent"><TH>Kod</TH><TH>Tür</TH><TH>Tarih</TH><TH>Hesap</TH><TH align="right">Satır</TH><TH>Durum</TH><TH align="right">Toplam</TH></TR></THead>
              <TBody>
                {liste.gorunen.map((t) => (
                  <TR key={t.id} data-testid="talimat-satir" data-kod={t.kod} data-durum={t.durum}>
                    <TD><Link href={`/talimat/${t.id}`} className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline" data-testid="talimat-ac">{t.kod}</Link></TD>
                    <TD>{t.turEtiket}</TD><TD className="whitespace-nowrap">{tarihBicim(t.tarih)}</TD><TD>{t.kasaAd}</TD>
                    <TD align="right">{t.satirSayisi}</TD><TD><TalimatDurumRozeti durum={t.durum} /></TD>
                    <TD align="right"><Tutar kurus={t.toplamKurus} tur="notr" /></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
          <ListeAltBilgi liste={liste} toplamlar={[{ etiket: "Toplam", kurus: topla(liste.suzulen, (t) => t.toplamKurus) }]} />
        </CardContent>
      </Card>
    </div>
  );
}

export function YeniTalimatDugmesi() {
  return <LinkButton href="/talimat/yeni" data-testid="yeni-talimat"><Plus aria-hidden />Yeni talimat</LinkButton>;
}
