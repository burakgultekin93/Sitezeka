import { MessageSquare, AlertCircle, BarChart3, Building2, ArrowRight, Receipt, FileWarning, HandCoins, Landmark, ShieldCheck, Sparkles, CalendarCheck } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { TahsilatGrafik } from "@/components/tahsilat-grafik";
import { Tutar } from "@/components/tutar";
import { SayacDeger } from "@/components/ortak/sayac-deger";
import { BosDurum } from "@/components/bos-durum";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi } from "@/lib/birim";
import { panelVeri } from "@/lib/veri/panel";
import { kullaniciGostergesi } from "@/lib/oturum";
import { PlanPanelKarti } from "@/components/yonetim-plani/panel-karti";
import { planDurumu } from "@/lib/veri/yonetim-plani";
import { TanitimTuru, TurBaslatDugmesi } from "@/components/tur/tanitim-turu";
import { ayBicim, kisaAy, paraBicim, tarihBicim, yuzdeBicim } from "@/lib/format";

/**
 * UI-1: görev satırları sakin. İkon kutusu nötr; renk yalnız SAYIDA (gecikme = koyu turuncu). En acil iş tek büyük "Önce bunu yap" kartında.
 * Yapı (sayı <p> + metin <p> kardeş, kapsayıcı p-4) test sözleşmesidir; değiştirmeyin.
 */
type GorevVeri = { anahtar: string; ikon: typeof Landmark; sayi: number | null; baslik: string; href: string; eylem?: string; vurgu?: boolean; testid?: string; incele?: string };

function Gorev({ g, oncelikli }: { g: GorevVeri; oncelikli?: boolean }) {
  const Ikon = g.ikon;
  return (
    <div data-testid={g.testid} className={`flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap ${oncelikli ? "sm:p-5" : ""}`}>
      <span className={`grid shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground ${oncelikli ? "size-12" : "size-10"}`}>
        <Ikon className={oncelikli ? "size-6" : "size-5"} aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-40">
        {g.sayi === null ? (
          <p className="text-lg font-semibold leading-none"><Badge tone="neutral">Yakında</Badge></p>
        ) : (
          <p className={`font-semibold leading-none tabular-nums ${oncelikli ? "text-4xl" : "text-2xl"} ${g.vurgu && g.sayi > 0 ? "text-warning-text" : ""}`}>{g.sayi}</p>
        )}
        <p className="mt-1 text-sm text-muted-foreground">{g.baslik}</p>
      </div>
      <LinkButton href={g.href} variant={oncelikli ? "default" : "outline"} size={oncelikli ? "default" : "sm"} className="h-11 w-full sm:w-auto" aria-label={`${g.eylem ?? "İşle"}: ${g.baslik}`} data-testid={g.incele}>
        {g.eylem ?? "İşle"} <ArrowRight />
      </LinkButton>
    </div>
  );
}

export const dynamic = "force-dynamic";

export default async function PanelSayfasi() {
  const [p, kg, site] = await Promise.all([panelVeri(), kullaniciGostergesi().catch(() => null), siteGetir()]);
  const b = birimEtiketi(site);
  const planKartiVar = kg?.gercekRol === "YONETICI" && !(await planDurumu().then((d) => !!d.guncel, () => true));
  const turVar = kg?.gercekRol === "YONETICI";
  const son = p.grafik[p.grafik.length - 1]!;
  const oran = p.tahsilatOrani;
  const oranYok = p.tahsilatVadesiGelenKurus === 0;
  const veri = p.grafik.map((n) => ({ ay: kisaAy(n.ay), tahakkuk: n.tahakkukKurus, tahsil: n.tahsilKurus }));

  return (
    <>
      {turVar && kg && <TanitimTuru siteId={kg.siteId} kullanici={kg.telefon ?? kg.ad} otomatik={kg.giris && !kg.demo} />}
      <SayfaBasligi baslik="Bugün yapılacaklar" aciklama={`${ayBicim(BUGUN)} · Önce size iş çıkaran şeyler, sonra rakamlar.`}>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/kurulum" variant="outline" data-testid="yeni-site-kur"><Building2 /> Yeni site kur</LinkButton>
          <LinkButton href="/asistan" variant="accent"><Sparkles /> AI Asistana sor</LinkButton>
          {turVar && <TurBaslatDugmesi />}
        </div>
      </SayfaBasligi>

      {planKartiVar && kg && <PlanPanelKarti siteId={kg.siteId} />}
      {(() => {
        const gorevler: GorevVeri[] = [
          { anahtar: "gecikmis", ikon: AlertCircle, sayi: p.gecikenDaire, baslik: `${b.tamlayan} ödemesi gecikmiş`, href: "/bakiye", vurgu: true },
          { anahtar: "banka", ikon: Landmark, sayi: p.bankaBekleyen, baslik: "banka hareketi eşleşmeyi bekliyor", href: "/banka" },
          { anahtar: "bildirim", ikon: HandCoins, sayi: p.bekleyenOdemeBildirimi, baslik: "Onay bekleyen ödeme bildirimi (sakinlerden gelen \"ödedim\" bildirimleri)", href: "/tahsilat/bildirimler", eylem: "İncele", testid: "odeme-bildirimleri", incele: "bildirim-incele" },
          { anahtar: "fatura", ikon: FileWarning, sayi: p.eksikFatura, baslik: "beklenen fatura bu ay girilmedi (elektrik, su, doğalgaz)", href: "/faturalar", eylem: "Fatura gir" },
          { anahtar: "yukumluluk", ikon: ShieldCheck, sayi: p.eksikYukumluluk, baslik: "yükümlülük bu ay eksik (bakım, fatura, yasal kontrol)", href: "/takvim" },
          { anahtar: "sms", ikon: MessageSquare, sayi: p.gecikenDaire, baslik: `${b.yonelme} hatırlatma mesajı hazırlanabilir (SMS/e-posta, önce önizleme)`, href: "/iletisim?kitle=borclular&sablon=BORC_NAZIK", eylem: "Borçlulara bildirim" },
        ];
        // En acil iş: gecikmiş borç > banka eşleşmesi > ödeme bildirimi > eksik fatura > eksik yükümlülük.
        const sira = ["gecikmis", "banka", "bildirim", "fatura", "yukumluluk"];
        const oncelik = sira.map((k) => gorevler.find((g) => g.anahtar === k)!).find((g) => (g.sayi ?? 0) > 0) ?? null;
        const digerleri = gorevler.filter((g) => g !== oncelik);
        return (
          <section aria-label="Bugün yapılacaklar" className="grid gap-3" data-testid="gorevler">
            <Card className="overflow-hidden border-primary/30" data-testid="once-bunu-yap">
              <p className="border-b border-border bg-primary-soft px-4 py-2 text-xs font-semibold uppercase tracking-wide text-primary sm:px-5">Önce bunu yap</p>
              {oncelik ? <Gorev g={oncelik} oncelikli /> : (
                <div className="flex items-center gap-4 p-5" data-testid="acil-is-yok">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-success-soft text-success-text"><CalendarCheck className="size-6" aria-hidden /></span>
                  <div><p className="text-lg font-semibold">Bugün acil iş yok</p><p className="text-sm text-muted-foreground">Bekleyen tahsilat, banka eşleşmesi ya da eksik belge görünmüyor.</p></div>
                </div>
              )}
            </Card>
            <Card className="divide-y divide-border overflow-hidden" data-testid="diger-isler">
              {digerleri.map((g) => <Gorev key={g.anahtar} g={g} />)}
            </Card>
          </section>
        );
      })()}

      <Card className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap" data-testid="ay-sonu-karti">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><CalendarCheck className="size-5" aria-hidden /></span>
        <div className="min-w-0 flex-1 basis-40">
          <p className="font-semibold">Ay sonu paketini hazırla</p>
          <p className="text-sm text-muted-foreground">Eksikleri kontrol edin, yönetim kurulu paketini ve yapay zekâ taslağı açıklamayı hazırlayın.</p>
        </div>
        <LinkButton href="/ay-sonu" variant="outline" className="w-full sm:w-auto" data-testid="ay-sonu-baslat">Dönemi kapat <ArrowRight /></LinkButton>
      </Card>

      <section aria-label="Özet" className="mt-6 grid gap-3 sm:grid-cols-3">
        <Card className="p-5">
          <CardDescription>Son 6 ay tahsilat oranı</CardDescription>
          <p className="mt-2 text-3xl font-semibold tabular-nums" data-testid="panel-oran">{oranYok ? "—" : <SayacDeger deger={oran} bicim="yuzde" className="text-3xl font-semibold" />}</p>
          {oranYok ? (
            <p className="mt-2 text-sm text-muted-foreground" data-testid="tahsilat-orani-yok">{p.grafik.every((g) => g.tahakkukKurus === 0) && p.toplamAnaparaKurus === 0 ? "Henüz borçlandırma yok; oran ilk borçlandırmadan sonra görünür." : "Vadesi gelmiş borç henüz yok; oran vade geldikten sonra görünür."}</p>
          ) : (
            <Badge tone={oran >= 85 ? "success" : "warning"} className="mt-2">
              {oran >= 85 ? "Hedefte (hedef %85)" : "Hedefin altında (hedef %85)"}
            </Badge>
          )}
        </Card>
        <Card className="p-5">
          <CardDescription>Borç (vadesi gelmiş)</CardDescription>
          <p className="mt-2 text-3xl" data-testid="panel-toplam-alacak" data-kurus={p.toplamAlacakKurus}>
            <SayacDeger deger={p.toplamAlacakKurus} bicim="para" tur="borc" className="text-3xl font-semibold" />
          </p>
          <p className="mt-2 text-sm text-muted-foreground" data-testid="panel-borc-alt">
            Yaklaşan <Tutar kurus={p.yaklasanKurus} tur="notr" className="font-normal" /> · Avans <Tutar kurus={p.avansKurus} tur="alacak" className="font-normal" />
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{p.daireSayisi} {b.kucukTekil} üzerinden · gecikme bedeli dahil</p>
        </Card>
        <Card className="p-5">
          <CardDescription>Bu ay toplanan</CardDescription>
          <p className="mt-2 text-3xl">
            <SayacDeger deger={p.buAyToplananKurus} bicim="para" tur="alacak" className="text-3xl font-semibold" />
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{ayBicim(BUGUN)} · {p.buAyOdemeSayisi} ödeme</p>
        </Card>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card data-testid="yaslandirma-karti">
          <CardHeader>
            <CardTitle>Borç yaşlandırma</CardTitle>
            <CardDescription>Açık borcun (gecikme tazminatı hariç) vadesine göre dağılımı. Bir dilime tıklayın, o {b.cogulYonelme} gidin.</CardDescription>
          </CardHeader>
          <CardContent>
            {p.toplamAnaparaKurus === 0 ? (
              <BosDurum ikon={Receipt} baslik="Henüz açık borç yok" aciklama="Borçlandırma (aidat vb.) yapıldığında borçların vadeye göre dağılımı burada görünür." eylem={{ href: "/borclandir", etiket: "Borçlandır" }} />
            ) : (
              <>
                <div className="flex h-9 w-full overflow-hidden rounded-lg bg-muted" role="img" aria-label="Açık borcun vadeye göre dağılımı">
                  {p.yas.filter((d) => d.tutarKurus > 0).map((d) => (
                    <Link key={d.kod} href={`/daireler?yas=${encodeURIComponent(d.kod)}`} title={`${d.ad}: ${paraBicim(d.tutarKurus)}`} aria-label={`${d.ad}: ${paraBicim(d.tutarKurus)}, ${d.daireSayisi} ${b.kucukTekil}`}
                      className="h-full min-w-1 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2" style={{ width: `${(d.tutarKurus / p.toplamAnaparaKurus) * 100}%`, backgroundColor: d.renk }} />
                  ))}
                </div>
                <ul className="mt-4 divide-y divide-border">
                  {p.yas.map((d) => (
                    <li key={d.kod}>
                      <Link href={`/daireler?yas=${encodeURIComponent(d.kod)}`} data-testid="yas-dilim" data-tutar={d.tutarKurus}
                        className="flex min-h-11 items-center gap-3 py-2 text-sm hover:bg-muted/60">
                        <span className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: d.renk }} aria-hidden />
                        <span className="flex-1">{d.ad}</span>
                        <span className="text-muted-foreground">{d.daireSayisi} {b.kucukTekil}</span>
                        <Tutar kurus={d.tutarKurus} tur="borc" className="w-32 text-right" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t border-border pt-3 text-sm font-medium" data-testid="yas-toplam" data-tutar={p.toplamAnaparaKurus}>
                  <span>Toplam açık borç (anapara)</span>
                  <Tutar kurus={p.yas.reduce((t, d) => t + d.tutarKurus, 0)} tur="borc" />
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Son 6 ay tahsilat</CardTitle>
            <CardDescription>
              <Badge tone="success" data-testid="grafik-esas">Nakit esaslı</Badge> Açık renk: borçlandırılan, koyu renk: tahsil edilen (nakit; iptaller ters kayıt ayında düşer). {ayBicim(son.ay)}: {paraBicim(son.tahsilKurus)} / {paraBicim(son.tahakkukKurus)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TahsilatGrafik veri={veri} />
          </CardContent>
        </Card>

        <Card data-testid="en-borclu">
          <CardHeader>
            <CardTitle>En çok borcu olan 5 {b.kucukTekil}</CardTitle>
            <CardDescription>Güncel toplam borç (gecikme tazminatı dahil).</CardDescription>
          </CardHeader>
          <CardContent>
            {p.borclular.length === 0 ? (
              <BosDurum ikon={Receipt} baslik={`Borcu olan ${b.kucukTekil} yok`} aciklama={`Tüm ${b.kucukCogul} güncel. Yeni dönem için borçlandırma yapabilirsiniz.`} eylem={{ href: "/borclandir", etiket: "Borçlandır" }} />
            ) : (
              <ul className="divide-y divide-border">
                {p.borclular.map((d) => (
                  <li key={d.id}>
                    <Link href={`/bakiye/${d.id}`} className="flex min-h-11 items-center gap-3 py-2 text-sm hover:bg-muted/60" aria-label={`${d.id} bakiyesini aç`}>
                      <span className="w-12 font-semibold">{d.id}</span>
                      <span className="min-w-0 flex-1 truncate text-muted-foreground">{d.sakin}</span>
                      <Tutar kurus={d.borcKurus} tur="borc" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <LinkButton href="/bakiye" variant="ghost" size="sm" className="mt-2">Tüm bakiyeler <ArrowRight /></LinkButton>
          </CardContent>
        </Card>

        <Card data-testid="son-islemler">
          <CardHeader>
            <CardTitle>Son işlemler</CardTitle>
            <CardDescription>En son kaydedilen 5 tahsilat.</CardDescription>
          </CardHeader>
          <CardContent>
            {p.sonIslemler.length === 0 ? (
              <BosDurum ikon={HandCoins} baslik="Henüz ödeme kaydı yok" aciklama="Banka ekstresini eşleştirdiğinizde ya da elle ödeme girdiğinizde burada görünür." eylem={{ href: "/banka", etiket: "Banka ekstresine git" }} />
            ) : (
              <ul className="divide-y divide-border">
                {p.sonIslemler.map((i) => (
                  <li key={i.id} className="flex min-h-11 items-center gap-3 py-2 text-sm">
                    <span className="w-24 text-muted-foreground">{tarihBicim(i.tarih)}</span>
                    <span className="flex-1">{i.tur} · <span className="font-semibold">{i.daire}</span></span>
                    <Tutar kurus={i.tutarKurus} tur="alacak" />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <section aria-label="Raporlar" className="mt-6" data-testid="panel-raporlar">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Raporlar</h2>
          <Link href="/raporlar" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline">Tüm raporlar <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[{ tur: "mizan", ad: "Mizan" }, { tur: "gelir-gider", ad: "Gelir-gider" }, { tur: "borclu", ad: "Borçlu listesi" }].map((r) => (
            <LinkButton key={r.tur} href={`/raporlar/${r.tur}`} variant="outline" className="justify-start" data-testid={`panel-rapor-${r.tur}`}><BarChart3 aria-hidden /> {r.ad}</LinkButton>
          ))}
        </div>
      </section>
    </>
  );
}
