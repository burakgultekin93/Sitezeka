import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DurumRozeti } from "@/components/platform/ortak";
import { SiteEylemleri } from "@/components/platform/eylemler";
import { SiteOzelYetkiler } from "@/components/platform/ozel-yetkiler";
import { paraBicim } from "@/lib/format";
import { EYLEM_ADI, kalanMetni, tarihSaatTR, tarihTR } from "@/lib/platform/bicim";
import { ROL_ADI, siteDetayi, siteKullanicilari } from "@/lib/platform/veri";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, LayoutGrid, LogIn, MapPin, Users } from "lucide-react";
import { DestekGirisi } from "@/components/platform/destek-giris";
import { DenemeBolumu } from "@/components/platform/deneme-bolumu";
import { DevirBolumu } from "@/components/platform/devir-bolumu";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const Satir = ({ e, d, id }: { e: string; d: React.ReactNode; id?: string }) => (
  <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:gap-4"><dt className="w-48 shrink-0 text-sm text-muted-foreground">{e}</dt><dd className="break-words text-sm font-medium" data-testid={id}>{d}</dd></div>
);

export default async function SiteDetaySayfasi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [x, kullanicilar, dn] = await Promise.all([siteDetayi(id), siteKullanicilari(id), db.site.findUnique({ where: { id }, select: { deneme: true, devirTarihi: true } })]);
  if (!x) notFound();
  const a = x.abonelik;
  const sekmeler = [["genel", "Genel"], ["kullanicilar", `Kullanıcılar (${kullanicilar.length})`], ["abonelik", "Abonelik"], ["gecmis", "Geçmiş"]] as const;
  return (
    <div className="flex flex-col gap-6">
      <Link prefetch={false} href="/platform/siteler" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ArrowLeft className="size-4" aria-hidden />Siteler</Link>

      <Card><CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-3 text-2xl font-semibold tracking-tight" data-testid="site-baslik">{x.site.ad} <DurumRozeti durum={a?.durum ?? null} />{x.site.pilot && <Badge tone="accent">Pilot</Badge>}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{[x.site.il, x.site.ilce].filter(Boolean).join(" / ") || "—"}</span>
              <span>{x.yoneticiEposta.join(", ") || "Yönetici e-postası yok"}</span>
            </p>
          </div>
          <DestekGirisi siteId={x.site.id} />
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([[LayoutGrid, "Bölüm", String(x.metrik.daireSayisi)], [Users, "Kullanıcı", String(kullanicilar.length)], [Clock, "Kalan", kalanMetni(a?.kalanGun ?? null)], [LogIn, "Yönetici son giriş", tarihSaatTR(x.metrik.sonGiris)]] as const).map(([Ik, e, d]) => (
            <div key={e} className="rounded-lg bg-muted/60 px-3 py-2"><dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Ik className="size-3.5" aria-hidden />{e}</dt><dd className="mt-0.5 text-sm font-semibold tabular-nums">{d}</dd></div>
          ))}
        </dl>
        <nav aria-label="Site bölümleri" className="-mx-1 flex gap-1 overflow-x-auto border-t border-border px-1 pt-3">
          {sekmeler.map(([k, ad]) => <a key={k} href={`#${k}`} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-4 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">{ad}</a>)}
        </nav>
      </CardContent></Card>

      <Card id="genel" className="scroll-mt-4">
        <CardHeader><CardTitle>Genel bilgiler</CardTitle></CardHeader>
        <CardContent>
          <dl className="divide-y divide-border">
            <Satir e="İl / ilçe" d={[x.site.il, x.site.ilce].filter(Boolean).join(" / ") || "—"} />
            <Satir e="Unvan / VKN / vergi dairesi" d={[x.site.unvan, x.site.vkn, x.site.vergiDairesi].filter(Boolean).join(" · ") || "—"} />
            <Satir e="Yönetici e-posta" d={x.yoneticiEposta.join(", ") || "—"} />
            <Satir e="Kayıt / üyelik" d={`${tarihTR(x.site.kayitTarihi)} · ${x.site.uyeGun} gündür üye${x.site.pilot ? " · pilot" : ""}`} />
            <Satir e="Birim adı · bölüm türleri" d={`${x.site.birimAdi} · ${Object.entries(x.bolumTurleri).map(([t, n]) => `${t} ${n}`).join(", ") || "—"}`} id="birim-bilgi" />
            <Satir e="Bölüm sayısı · tahakkuk adedi" d={`${x.metrik.daireSayisi} · ${x.metrik.tahakkukAdedi}`} />
            <Satir e="Yönetici son giriş" d={tarihSaatTR(x.metrik.sonGiris)} />
          </dl>
        </CardContent>
      </Card>

      <Card id="kullanicilar" className="scroll-mt-4">
        <CardHeader><CardTitle>Kullanıcılar <span className="text-sm font-normal text-muted-foreground" data-testid="kullanici-sayisi">({kullanicilar.length})</span></CardTitle></CardHeader>
        <CardContent>
          {kullanicilar.length === 0 ? <p className="text-sm text-muted-foreground" data-testid="kullanici-bos">Bu sitede henüz kullanıcı yok.</p> : (
            <>
              <ul className="flex flex-col divide-y divide-border md:hidden">
                {kullanicilar.map((k) => (
                  <li key={k.id} className="flex flex-col gap-0.5 py-3 text-sm">
                    <span className="flex items-center justify-between gap-2"><span className="font-medium">{k.ad}</span><Badge tone={k.rol === "YONETICI" ? "primary" : "neutral"}>{ROL_ADI[k.rol] ?? k.rol}</Badge></span>
                    <span className="text-muted-foreground">{k.telefon ?? "telefon yok"}{k.daire ? ` · ${k.daire}` : ""}</span>
                    <span className="text-xs text-muted-foreground">Son giriş: {k.sonGiris ? tarihSaatTR(k.sonGiris) : "hiç girmedi"}{k.aktif ? "" : " · pasif"}</span>
                  </li>
                ))}
              </ul>
              <div className="hidden md:block">
                <Table data-testid="kullanici-tablosu">
                  <THead><TR><TH>Ad</TH><TH>Telefon</TH><TH>E-posta</TH><TH>Rol</TH><TH>Son giriş</TH></TR></THead>
                  <TBody>{kullanicilar.map((k) => (
                    <TR key={k.id}><TD className="font-medium">{k.ad}{!k.aktif && <span className="ml-1 text-xs text-muted-foreground">(pasif)</span>}</TD><TD className="whitespace-nowrap">{k.telefon ?? "—"}</TD><TD className="break-all">{k.eposta ?? "—"}</TD>
                      <TD><Badge tone={k.rol === "YONETICI" ? "primary" : "neutral"}>{ROL_ADI[k.rol] ?? k.rol}</Badge>{k.daire && <span className="ml-1 text-xs text-muted-foreground">{k.daire}</span>}</TD>
                      <TD className="whitespace-nowrap">{k.sonGiris ? tarihSaatTR(k.sonGiris) : "hiç girmedi"}</TD></TR>
                  ))}</TBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card id="abonelik" className="scroll-mt-4">
        <CardHeader><CardTitle>Abonelik ve fiyat</CardTitle></CardHeader>
        <CardContent>
          <dl className="divide-y divide-border">
            <Satir e="Gerçek / faturalanan bölüm" d={`${x.fatura.gercekDaire} / ${x.fatura.faturaDaire}${x.fatura.gecersizKilindi ? " (elle)" : ""}`} id="fatura-daire" />
            {x.fiyatKilidi && <Satir e="Fiyat kilidi" d={`${(x.fiyatKilidi.daireBasiKurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺/daire (${x.fiyatKilidi.donem === "YILLIK" ? "yıllık" : "aylık"}${x.fiyatKilidi.tarih ? `, ${tarihTR(x.fiyatKilidi.tarih)}` : ""})`} id="detay-fiyat-kilidi" />}
            {x.fatura.indirim && <Satir e="Aktif indirim" d={x.fatura.indirim.aciklama} id="detay-indirim" />}
            {a ? <>
              <Satir e="Plan / dönem" d={`${a.planKodu} · ${a.donem === "YILLIK" ? "yıllık" : "aylık"}`} id="abonelik-plan" />
              <Satir e="Deneme bitişi" d={tarihTR(a.denemeBitis)} id="abonelik-deneme-bitis" />
              <Satir e="Dönem bitişi" d={tarihTR(a.donemBitis)} id="abonelik-donem-bitis" />
              <Satir e="Kalan" d={kalanMetni(a.kalanGun)} />
              {a.kayitliDurum !== a.durum && <Satir e="Kayıtlı durum" d={a.kayitliDurum} />}
            </> : <Satir e="Abonelik" d="Bu sitenin aboneliği yok (eski kayıt)." />}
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

      <Card id="devir" className="scroll-mt-4">
        <CardHeader><CardTitle>Yöneticiye devir</CardTitle></CardHeader>
        <CardContent><DevirBolumu siteId={x.site.id} devirTarihi={dn?.devirTarihi?.toISOString() ?? null} /></CardContent>
      </Card>

      <Card id="deneme" className="scroll-mt-4">
        <CardHeader><CardTitle>Deneme sitesi</CardTitle></CardHeader>
        <CardContent><DenemeBolumu siteId={x.site.id} siteAd={x.site.ad} deneme={!!dn?.deneme} pilot={x.site.pilot} /></CardContent>
      </Card>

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

      <Card id="gecmis" className="scroll-mt-4">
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
