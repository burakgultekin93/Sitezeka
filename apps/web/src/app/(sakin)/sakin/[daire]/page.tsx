import { demoModuAcik } from "@/lib/oturum-imza";
import { notFound, redirect } from "next/navigation";
import { OturumHatasi, aktifBaglam, sakinErisimi } from "@/lib/oturum";
import { sakinDuyurulari } from "@/lib/veri/sakin-belge";
import { ArrowLeft, Bell, CheckCircle2, ChevronDown, ChevronRight, Clock, FileText, Hourglass, LifeBuoy, ReceiptText } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { Tutar } from "@/components/tutar";
import { YardimDugmesi } from "@/components/yardim/yardim-dugmesi";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi } from "@/lib/birim";
import { okunduSorgula, rizaDurumu } from "@/lib/veri/kvkk";
import { AnaEkranaEkleIpucu } from "@/components/sakin/ana-ekrana-ekle";
import { GizlilikKarti } from "@/components/sakin/gizlilik-karti";
import { OdemeBildirFormu } from "@/components/sakin/odeme-bildir-formu";
import { YaklasanOdemelerKarti } from "@/components/sakin/yaklasan-odemeler";
import { yaklasanOdemeler } from "@/lib/veri/ileri-tarihli";
import { SakinCezaKarti } from "@/components/sakin/ceza-karti";
import { sakinIhlalListesi } from "@/lib/veri/ihlal-actions";
import { OnizlemeSeridi } from "@/components/sakin/onizleme-seridi";
import { onizlemeModu } from "@/lib/veri/sakin-erisim";
import { donemAdi, sakinOzeti, siteSeffafligi } from "@/lib/veri/sakin";
import { paraBicim, tarihBicim, yuzdeBicim } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sakin portalı · Doku Yönetim" };

export default async function SakinSayfasi({ params, searchParams }: { params: Promise<{ daire: string }>; searchParams: Promise<{ onizleme?: string }> }) {
  const { daire } = await params;
  const q = await searchParams;
  await sakinErisimi(decodeURIComponent(daire)).catch((e) => { if (e instanceof OturumHatasi) redirect("/giris"); notFound(); }); // sakin yalnız kendi dairesi (middleware + sayfa)
  const o = await sakinOzeti(decodeURIComponent(daire));
  if (!o) notFound();
  const yaklasan = await yaklasanOdemeler(o.daire, 50); // yetki yukarıda sakinErisimi ile; borç kartına dahil edilmez
  const siteKayit = await siteGetir();
  const siteKvkk = siteKayit.id;
  const birim = birimEtiketi(siteKayit);
  const rizaIlk = (await rizaDurumu(siteKvkk, o.daire, "R-1")).verildi;
  const okunduIlk = (await okunduSorgula(siteKvkk, o.daire)).okundu;
  const duyurular = await sakinDuyurulari(siteKvkk, 2);
  const onizleme = await onizlemeModu(q.onizleme === "1"); // SK-1: yönetici salt okunur önizleme
  const oturumluSakin = !!(await aktifBaglam().catch(() => null))?.oturum; // gerçek sakin girişinde "daire değiştir" gösterilmez
  const ihlalVeri = await sakinIhlalListesi(o.daire).catch(() => null); // KI-2: kayıt yoksa kart gizli
  const oz = onizleme ? "?onizleme=1" : "";
  const s = await siteSeffafligi();
  const enBuyuk = Math.max(1, ...s.giderKategorileri.map((k) => k.tutarKurus));

  return (
    <div className="space-y-5">
      {onizleme && <OnizlemeSeridi />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marka/logo-yatay.png" alt="Doku Yönetim" width={1200} height={275} className="h-auto w-36" />
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Merhaba, {o.sakin}</p>
          <p className="text-lg font-semibold">{birim.tekil} {o.daire}</p>
        </div>
        <div className="flex items-center gap-1"><YardimDugmesi yol="/sakin/[id]" />{!oturumluSakin && !onizleme && <LinkButton href="/sakin" variant="ghost" size="sm"><ArrowLeft /> {birim.tekil} değiştir</LinkButton>}</div>
      </div>

      <AnaEkranaEkleIpucu />

      {/* Borç kartı */}
      <Card className="p-5" data-testid="borc-karti">
        {o.borcKurus === 0 ? (
          <div className="rounded-lg bg-success-soft p-4 text-success-text">
            <p className="flex items-center gap-2 text-2xl font-semibold"><CheckCircle2 className="size-6" aria-hidden /> Borcunuz yok ✓</p>
            {o.alacakKurus > 0 && <p className="mt-1 text-sm">Hesabınızda {paraBicim(o.alacakKurus)} alacağınız var.</p>}
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">Güncel borcunuz</p>
            <p className="mt-1 text-4xl leading-tight" data-testid="guncel-borc"><Tutar kurus={o.borcKurus} tur="borc" className="text-4xl font-semibold" /></p>
            {o.enEskiVade && <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground"><Clock className="size-4" aria-hidden /> En eski vade: {tarihBicim(o.enEskiVade)}</p>}
            <ul className="mt-4 divide-y divide-border rounded-lg border border-border" aria-label="Borç kalemleri">
              {o.kalemBorclari.map((k) => (
                <li key={k.kalem} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="font-medium">{k.ad}</p>
                    <p className="text-xs text-muted-foreground">
                      Asıl borç {paraBicim(k.anaparaKurus)}{k.tazminatKurus > 0 && <> · gecikme bedeli {paraBicim(k.tazminatKurus)}</>}
                    </p>
                  </div>
                  <Tutar kurus={k.toplamKurus} tur="borc" />
                </li>
              ))}
            </ul>
          </>
        )}

        <details className="group mt-4 rounded-lg bg-muted">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-medium">
            Nasıl öderim? <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground">{o.odemeYolu}</p>
        </details>

        <div className="mt-3 space-y-3">
          {o.bekleyenBildirimler.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg bg-warning-soft p-3 text-sm text-warning-text" data-testid="bekleyen-bildirim">
              <Hourglass className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>Onay bekleyen {o.bekleyenBildirimler.length} ödeme bildiriminiz var ({o.bekleyenBildirimler.map((b) => paraBicim(b.tutarKurus)).join(", ")}). Onaylanınca bakiyenize yansır.</p>
            </div>
          )}
          <OdemeBildirFormu daire={o.daire} bugun={BUGUN} salt={onizleme} />
        </div>
      </Card>

      {/* Alt gezinme: ekstre ve belgeler (büyük dokunma alanı) */}
      <nav aria-label="Portal bölümleri" className="grid grid-cols-2 gap-3" data-testid="sakin-gezinme">
        {[{ href: `/sakin/${o.daire}/ekstre${oz}`, ad: "Hesap ekstresi", not: "Hareketleriniz, yazdır", Ikon: ReceiptText, t: "gezinme-ekstre" }, { href: `/sakin/${o.daire}/belgeler${oz}`, ad: "Belgeler", not: "Kararlar, bilanço", Ikon: FileText, t: "gezinme-belgeler" }].map(({ href, ad, not, Ikon, t }) => (
          <Link key={href} href={href} data-testid={t} className="flex min-h-20 items-center gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card hover:bg-muted">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><Ikon className="size-5" aria-hidden /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{ad}</span><span className="block text-xs text-muted-foreground">{not}</span></span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </nav>

      {ihlalVeri?.ok && <SakinCezaKarti daire={o.daire} cezalar={ihlalVeri.cezalar} salt={onizleme} />}

      <YaklasanOdemelerKarti veri={yaklasan} />

      {/* A5: duyurular (boşsa gizlenir) + talep (yakında) */}
      {duyurular.length > 0 && (
        <section aria-labelledby="duyurular-b" data-testid="duyuru-karti">
          <h2 id="duyurular-b" className="mb-2 flex items-center gap-2 text-lg font-semibold"><Bell className="size-5 text-primary" aria-hidden /> Duyurular</h2>
          <Card className="divide-y divide-border">
            {duyurular.map((d) => (
              <article key={d.id} className="p-4">
                <div className="flex items-start justify-between gap-3"><h3 className="font-medium">{d.baslik}</h3><span className="shrink-0 text-xs text-muted-foreground">{tarihBicim(d.yayinTarihi)}</span></div>
                <p className="mt-1 text-sm text-muted-foreground">{d.metin}</p>
              </article>
            ))}
          </Card>
        </section>
      )}
      <Card className="flex items-center gap-3 p-4" data-testid="talep-yakinda">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><LifeBuoy className="size-5" aria-hidden /></span>
        <div className="min-w-0 flex-1"><p className="font-medium">Arıza ve talep bildirimi</p><p className="text-sm text-muted-foreground">Asansör, aydınlatma gibi bildirimleri buradan yapabileceksiniz.</p></div>
        <Badge tone="neutral">Yakında</Badge>
      </Card>

      {/* Son ödemeler */}
      <section aria-labelledby="son-odemeler">
        <h2 id="son-odemeler" className="mb-2 text-lg font-semibold">Son ödemeleriniz</h2>
        {o.sonOdemeler.length === 0 ? (
          <Card className="p-4 text-muted-foreground">Henüz kayıtlı ödemeniz yok.</Card>
        ) : (
          <Card className="divide-y divide-border">
            {o.sonOdemeler.map((p, i) => (
              <div key={i} className="p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{tarihBicim(p.tarih)}</p>
                  <Tutar kurus={p.tutarKurus} tur="alacak" />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {p.mahsup.length === 0 && p.avansKurus === 0 ? "Hesabınıza işlendi." : "Şuralara işlendi: "}
                  {p.mahsup.map((m, j) => (
                    <span key={j}>{j > 0 && ", "}{m.kalem} {donemAdi(m.donem)}{m.tur === "TAZMINAT" ? " gecikme bedeli" : ""} ({paraBicim(m.tutarKurus)})</span>
                  ))}
                  {p.avansKurus > 0 && <>{p.mahsup.length > 0 && ", "}ileriki borçlara sayılan {paraBicim(p.avansKurus)}</>}
                </p>
              </div>
            ))}
          </Card>
        )}
      </section>

      {/* Paranız nereye gitti */}
      <details className="group" data-testid="nereye-gitti">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg">
          <div><h2 className="text-lg font-semibold">Paranız nereye gitti?</h2><span className="block text-sm text-muted-foreground">Ortak giderlerden dairenize düşen paylar.</span></div>
          <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="mt-2">
        {o.giderPaylari.length === 0 ? (
          <Card className="p-4 text-muted-foreground">Dairenize yansıyan ortak gider henüz yok.</Card>
        ) : (
          <Card className="divide-y divide-border">
            {o.giderPaylari.map((g, i) => (
              <div key={i} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">{g.gider}</p>
                  <p className="text-xs text-muted-foreground">Dağıtım: {g.anahtar}</p>
                </div>
                <span className="text-lg font-semibold tabular-nums whitespace-nowrap">{paraBicim(g.tutarKurus)}</span>
              </div>
            ))}
          </Card>
        )}
        </div>
      </details>

      {/* Sitemizde bu ay */}
      <details className="group" data-testid="site-ozeti">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg">
          <div><h2 className="text-lg font-semibold">Sitemizde bu ay</h2><span className="block text-sm text-muted-foreground">{donemAdi(s.donem)} · tüm site için genel bilgi.</span></div>
          <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <Card className="space-y-5 p-5">
          <div>
            <p className="text-sm text-muted-foreground">Toplam gider</p>
            <p className="text-2xl font-semibold tabular-nums">{paraBicim(s.giderToplamKurus)}</p>
            <ul className="mt-3 space-y-3" aria-label="Gider kategorileri">
              {s.giderKategorileri.map((k) => (
                <li key={k.kategori}>
                  <div className="flex justify-between text-sm"><span>{k.kategori}</span><span className="tabular-nums">{paraBicim(k.tutarKurus)}</span></div>
                  <div className="mt-1 h-2.5 rounded-full bg-muted" role="presentation">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(3, Math.round((k.tutarKurus / enBuyuk) * 100))}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">Aidat toplama oranı (son 6 ay)</p>
            <p className="text-2xl font-semibold tabular-nums">{yuzdeBicim(s.tahsilatOrani)}</p>
          </div>
          <div className="border-t border-border pt-4">
            <p className="mb-2 text-sm text-muted-foreground">Bakım ve kontroller</p>
            <ul className="space-y-1.5">
              {s.yapilanlar.map((y) => <li key={y} className="flex items-center gap-2 text-success-text"><CheckCircle2 className="size-4 shrink-0" aria-hidden />{y}</li>)}
              {s.eksikler.map((e) => <li key={e} className="flex items-center gap-2 text-warning-text"><Hourglass className="size-4 shrink-0" aria-hidden />{e}, bekleniyor</li>)}
              {s.yapilanlar.length + s.eksikler.length === 0 && <li className="text-muted-foreground">Bu ay için kayıt yok.</li>}
            </ul>
          </div>
        </Card>
      </details>
      <GizlilikKarti daire={o.daire} rizaIlk={rizaIlk} okunduIlk={okunduIlk} demo={demoModuAcik()} salt={onizleme} />
    </div>
  );
}
