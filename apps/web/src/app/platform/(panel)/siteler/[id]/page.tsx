import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DurumRozeti } from "@/components/platform/ortak";
import { SiteEylemleri } from "@/components/platform/eylemler";
import { SiteOzelYetkiler } from "@/components/platform/ozel-yetkiler";
import { paraBicim } from "@/lib/format";
import { EYLEM_ADI, kalanMetni, tarihSaatTR, tarihTR } from "@/lib/platform/bicim";
import { siteDetayi } from "@/lib/platform/veri";

export const dynamic = "force-dynamic";

const Satir = ({ e, d, id }: { e: string; d: React.ReactNode; id?: string }) => (
  <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:gap-4"><dt className="w-48 shrink-0 text-sm text-muted-foreground">{e}</dt><dd className="break-words text-sm font-medium" data-testid={id}>{d}</dd></div>
);

export default async function SiteDetaySayfasi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const x = await siteDetayi(id);
  if (!x) notFound();
  const a = x.abonelik;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link prefetch={false} href="/platform/siteler" className="text-sm text-primary underline">← Siteler</Link>
        <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-semibold tracking-tight" data-testid="site-baslik">{x.site.ad} <DurumRozeti durum={a?.durum ?? null} /></h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Site ve abonelik</CardTitle></CardHeader>
        <CardContent>
          <dl className="divide-y divide-border">
            <Satir e="İl / ilçe" d={[x.site.il, x.site.ilce].filter(Boolean).join(" / ") || "—"} />
            <Satir e="Unvan / VKN / vergi dairesi" d={[x.site.unvan, x.site.vkn, x.site.vergiDairesi].filter(Boolean).join(" · ") || "—"} />
            <Satir e="Yönetici e-posta" d={x.yoneticiEposta.join(", ") || "—"} />
            <Satir e="Kayıt / üyelik" d={`${tarihTR(x.site.kayitTarihi)} · ${x.site.uyeGun} gündür üye${x.site.pilot ? " · pilot" : ""}`} />
            <Satir e="Birim adı · bölüm türleri" d={`${x.site.birimAdi} · ${Object.entries(x.bolumTurleri).map(([t, n]) => `${t} ${n}`).join(", ") || "—"}`} id="birim-bilgi" />
            <Satir e="Bölüm sayısı · tahakkuk adedi" d={`${x.metrik.daireSayisi} · ${x.metrik.tahakkukAdedi}`} />
            <Satir e="Gerçek / faturalanan bölüm" d={`${x.fatura.gercekDaire} / ${x.fatura.faturaDaire}${x.fatura.gecersizKilindi ? " (elle)" : ""}`} id="fatura-daire" />
            {x.fiyatKilidi && <Satir e="Fiyat kilidi" d={`${(x.fiyatKilidi.daireBasiKurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺/daire (${x.fiyatKilidi.donem === "YILLIK" ? "yıllık" : "aylık"}${x.fiyatKilidi.tarih ? `, ${tarihTR(x.fiyatKilidi.tarih)}` : ""})`} id="detay-fiyat-kilidi" />}
            {x.fatura.indirim && <Satir e="Aktif indirim" d={x.fatura.indirim.aciklama} id="detay-indirim" />}
            <Satir e="Yönetici son giriş" d={tarihSaatTR(x.metrik.sonGiris)} />
            {a && <>
              <Satir e="Plan / dönem" d={`${a.planKodu} · ${a.donem === "YILLIK" ? "yıllık" : "aylık"}`} id="abonelik-plan" />
              <Satir e="Deneme bitişi" d={tarihTR(a.denemeBitis)} id="abonelik-deneme-bitis" />
              <Satir e="Dönem bitişi" d={tarihTR(a.donemBitis)} id="abonelik-donem-bitis" />
              <Satir e="Kalan" d={kalanMetni(a.kalanGun)} />
              {a.kayitliDurum !== a.durum && <Satir e="Kayıtlı durum" d={a.kayitliDurum} />}
            </>}
            <Satir e="Önerilen tutar (KDV hariç)" d={`Aylık ${x.oneri.aylikKurus === null ? "—" : paraBicim(x.oneri.aylikKurus)} · Yıllık ${x.oneri.yillikKurus === null ? "—" : paraBicim(x.oneri.yillikKurus)}`} id="oneri" />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Eylemler</CardTitle></CardHeader>
        <CardContent>
          {a ? <SiteEylemleri siteId={x.site.id} durum={a.durum} planlar={x.planlar} planKodu={a.planKodu} pilot={x.site.pilot} /> : <p className="text-sm text-muted-foreground">Bu sitenin aboneliği yok.</p>}
        </CardContent>
      </Card>

      {a && (
        <Card>
          <CardHeader><CardTitle>Özel yetkiler</CardTitle></CardHeader>
          <CardContent>
            <SiteOzelYetkiler siteId={x.site.id} ad={x.site.ad} birimAdi={x.site.birimAdi} bolumTurleri={x.bolumTurleri} faturaDaire={x.fatura.faturaDaire} gercekDaire={x.fatura.gercekDaire} gecersizKilindi={x.fatura.gecersizKilindi} aktifIndirim={x.fatura.indirim ? { ...x.fatura.indirim, aktif: true, pasifNedeni: null } : null} indirimGecmisi={x.indirimGecmisi} fiyatKilidiMetni={x.fiyatKilidi ? `${(x.fiyatKilidi.daireBasiKurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺/daire${x.fiyatKilidi.tarih ? ` (${tarihTR(x.fiyatKilidi.tarih)})` : ""}` : null} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Ödeme kayıtları</CardTitle></CardHeader>
        <CardContent>
          {x.odemeler.length === 0 ? <p className="text-sm text-muted-foreground">Kayıt yok.</p> : (
            <Table data-testid="odeme-tablosu">
              <THead><TR><TH>Bildirim</TH><TH align="right">Tutar</TH><TH>Dekont</TH><TH>Durum</TH><TH>Not</TH></TR></THead>
              <TBody>{x.odemeler.map((o) => (
                <TR key={o.id}><TD>{tarihTR(o.bildirimTarihi)}</TD><TD align="right">{paraBicim(o.tutarKurus)}</TD><TD>{o.dekontNo ?? "—"}</TD><TD>{o.durum}</TD><TD>{o.redNedeni ?? ""}</TD></TR>
              ))}</TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Abonelik geçmişi</CardTitle></CardHeader>
        <CardContent>
          {x.gecmis.length === 0 ? <p className="text-sm text-muted-foreground">Kayıt yok.</p> : (
            <ul className="flex flex-col gap-2 text-sm" data-testid="gecmis">
              {x.gecmis.map((g, i) => <li key={i} className="border-b border-border pb-2 last:border-0"><span className="text-muted-foreground">{tarihSaatTR(g.zaman)}</span> · <span className="font-medium">{EYLEM_ADI[g.eylem] ?? g.eylem}</span>{g.neden ? ` — ${g.neden}` : ""}</li>)}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
