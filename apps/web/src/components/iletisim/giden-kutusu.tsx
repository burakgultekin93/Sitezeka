"use client";
import { useBirim } from "@/components/birim-baglam";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import { ListeAltBilgi, ListeAraclari, useListe } from "@/components/liste/liste-arac";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { Inbox, FastForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { BosDurum } from "@/components/bos-durum";
import { tarihBicim } from "@/lib/format";
import { iletisimIptal, iletisimZamanlanmisCalistir } from "@/lib/veri/iletisim-actions";
import type { GidenGonderim } from "@/lib/veri/iletisim";
import { DURUM, DurumRozeti } from "./ortak";

export function GidenKutusu({ gonderimler }: { gonderimler: GidenGonderim[] }) {
  const b = useBirim();
  const router = useRouter();
  const [acik, setAcik] = React.useState<string | null>(null);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [yuk, basla] = React.useTransition();
  const [durumSuz, setDurumSuz] = React.useState("");
  const kl = useListe(React.useMemo(() => gonderimler.filter((g) => !durumSuz || g.durum === durumSuz), [gonderimler, durumSuz]), (g) => `${g.ad} ${g.kanal === "SMS" ? "SMS" : "E-posta"} ${tarihBicim(g.tarih.slice(0, 10))}`);
  const zamanlilar = gonderimler.filter((g) => g.durum === "ZAMANLANDI");
  const enGec = zamanlilar.map((g) => g.zamanlama ?? "").sort().pop() ?? "";
  const [demoGun, setDemoGun] = React.useState(enGec);

  function iptal(id: string) {
    basla(async () => {
      const r = await iletisimIptal(id, "Yönetici iptal etti");
      setMesaj(r.ok ? `İptal edildi. Kredi iadesi: ${r.iadeKredi}. Kalan kredi: ${r.krediKalan}.` : r.hata);
      sonraYenile(router);
    });
  }
  function ilerlet() {
    basla(async () => {
      const r = await iletisimZamanlanmisCalistir(demoGun || undefined);
      setMesaj(r.ok ? (r.sonuclar.length ? `${r.sonuclar.length} zamanlanmış gönderim simüle edildi.` : "Zamanı gelmiş gönderim yok.") : r.hata);
      sonraYenile(router);
    });
  }

  if (gonderimler.length === 0)
    return <BosDurum ikon={Inbox} baslik="Henüz mesaj yok" aciklama="Hazırladığınız ve simüle ettiğiniz mesajlar burada listelenir. İlk mesajı Yeni mesaj sekmesinden hazırlayın." />;

  return (
    <div className="grid gap-4">
      <p className="rounded-lg bg-muted px-3 py-2 text-sm">Gönderilmedi — simülasyon. Bu ekrandaki hiçbir mesaj gerçek bir telefona ya da e-posta adresine ulaşmadı.</p>
      {mesaj && <p role="status" className="rounded-lg border border-border bg-card p-3 text-sm" data-testid="giden-mesaj">{mesaj}</p>}
      {zamanlilar.length > 0 && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-card p-3">
          <label className="grid gap-1 text-xs font-medium">Simülasyon tarihi<TarihAlani value={demoGun} onChange={(e) => setDemoGun(e.target.value)} className="h-9 w-44" /></label>
          <Button variant="outline" size="sm" disabled={yuk} onClick={ilerlet}><FastForward aria-hidden />Zamanı ilerlet (simülasyon)</Button>
          <p className="text-xs text-muted-foreground">Zamanlanmış gönderimleri bu tarihe kadar simüle eder.</p>
        </div>
      )}
      <ListeAraclari liste={kl} aramaYer="Mesaj adı veya kanal ara…" excel={{ baslik: "Giden kutusu", dosya: "giden-kutusu", sutunlar: [{ ad: "Tarih", tur: "TARIH" }, { ad: "Mesaj", tur: "METIN" }, { ad: "Kanal", tur: "METIN" }, { ad: "Alıcı", tur: "SAYI" }, { ad: "SMS kredisi", tur: "SAYI" }, { ad: "Durum", tur: "METIN" }], satirlar: kl.suzulen.map((g) => [g.tarih.slice(0, 10), g.ad, g.kanal === "SMS" ? "SMS" : "E-posta", g.aliciSayisi, g.smsAdedi ?? 0, DURUM[g.durum]?.ad ?? g.durum]) }}>
        <select aria-label="Duruma göre süz" value={durumSuz} onChange={(e) => setDurumSuz(e.target.value)} className="h-11 rounded-lg border border-border bg-card px-3 text-sm" data-testid="giden-durum">
          <option value="">Tüm durumlar</option>{[...new Set(gonderimler.map((g) => g.durum))].map((d) => <option key={d} value={d}>{DURUM[d]?.ad ?? d}</option>)}
        </select>
      </ListeAraclari>
      <ul className="grid gap-3" data-testid="giden-liste">
        {kl.gorunen.map((g) => {
          const a = acik === g.id;
          return (
            <li key={g.id}>
              <Card className="overflow-hidden" data-testid="giden-parti">
                <div className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{g.ad}</p>
                    <p className="text-xs text-muted-foreground">{tarihBicim(g.tarih.slice(0, 10))} · {g.kanal === "SMS" ? "SMS" : "E-posta"} · {g.aliciSayisi} alıcı{g.kanal === "SMS" ? ` · ${g.smsAdedi} SMS kredisi` : ""}{g.atlananSayisi ? ` · ${g.atlananSayisi} atlandı` : ""}{g.zamanlama ? ` · zaman: ${tarihBicim(g.zamanlama)}` : ""}</p>
                  </div>
                  <DurumRozeti durum={g.durum} />
                  {g.durum === "ZAMANLANDI" && <Button variant="outline" size="sm" disabled={yuk} onClick={() => iptal(g.id)}>İptal et</Button>}
                  <Button variant="ghost" size="sm" aria-expanded={a} onClick={() => setAcik(a ? null : g.id)}>{a ? "Gizle" : "Alıcılar"}</Button>
                </div>
                {a && (
                  <Table>
                    <caption className="sr-only">{g.ad} alıcıları</caption>
                    <THead><TR className="hover:bg-transparent"><TH>{b.tekil}</TH><TH>Alıcı</TH><TH className="hidden md:table-cell">Hedef</TH><TH>Durum</TH><TH align="right">Kredi</TH><TH className="hidden lg:table-cell">Mesaj</TH></TR></THead>
                    <TBody>
                      {g.alicilar.map((x) => (
                        <TR key={x.id}>
                          <TD className="whitespace-nowrap font-medium">{x.daire}</TD><TD>{x.ad}</TD><TD className="hidden whitespace-nowrap md:table-cell">{x.hedef}</TD>
                          <TD><DurumRozeti durum={x.durum} /></TD><TD align="right">{x.kredi}</TD>
                          <TD className="hidden max-w-xs truncate lg:table-cell" title={x.metin}>{x.onizleme}</TD>
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
      <ListeAltBilgi liste={kl} />
    </div>
  );
}
