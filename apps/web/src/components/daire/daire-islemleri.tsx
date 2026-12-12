"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bell, ChevronLeft, ChevronRight, Eye, HelpCircle, Receipt, Wallet } from "lucide-react";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { PanelAltCubuk, PanelSekmeleri, YanPanel } from "@/components/ortak/yan-panel";
import { KisiKartiGovde, kisiBasligi, useKisiKarti } from "@/components/kisi/kisi-karti";
import { KisayolCubugu } from "@/components/ortak/kisayol-cubugu";
import { kartKisayollariUret } from "@/components/daire/daire-kisayollari";
import { DaireDurumBandi, useDaireRozetleri } from "@/components/daire/daire-durum-bandi";
import { SakinKarti } from "@/components/daire/daire-sakinler";
import { KisayolYardimi, tutarAlaninaOdaklan, useKartKlavye } from "@/components/ortak/kart-klavye";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { KisilerSekmesi } from "@/components/daire/daire-kisiler";
import { BildirimSekmesi } from "@/components/daire/daire-bildirim";
import type { DaireDuzenleVeri } from "@/components/daire/daire-duzenle";
import { daireKisiGecmisi } from "@/lib/veri/kisi-karti-actions";
import { Tutar } from "@/components/tutar";
import { BorcDokumu } from "@/components/hesap/borc-dokumu";
import { HesapOzetiGorunum } from "@/components/hesap/hesap-ozeti-gorunum";
import { DaireTahsilatFormu } from "@/components/tahsilat/daire-tahsilat-formu";
import type { KasaSecenek } from "@/components/tahsilat/tahsilat-ekrani";
import { tarihBicim } from "@/lib/format";
import { makbuzListesi } from "@/lib/veri/tahsilat-actions";
import type { MakbuzOzet } from "@/lib/veri/tahsilat";
import type { DaireListeSatiri } from "@/lib/veri/liste-filtre";
import { bolumTuruAdi } from "@/lib/birim";

export type DaireEylem = "tahsilat" | "borc" | "cari";
export interface DaireBaglam { kasalar: KasaSecenek[]; bugun: string; yenile: () => void }

/** Bu dairenin makbuzları (yeniden eskiye). `anahtar` değişince yeniden okunur. */
function useDaireMakbuzlari(kod: string, anahtar: number) {
  const [liste, setListe] = React.useState<MakbuzOzet[] | null>(null);
  React.useEffect(() => {
    let iptal = false;
    makbuzListesi(500).then((r) => { if (!iptal) setListe(r.ok ? r.makbuzlar.filter((m) => m.daireKod === kod) : []); });
    return () => { iptal = true; };
  }, [kod, anahtar]);
  return liste;
}

/** Tahsilat bölümü: dairesi sabit form + bu dairenin son makbuzları. Satır penceresi ve kart sekmesi AYNI bileşeni kullanır. */
export function DaireTahsilatBolumu({ satir, baglam }: { satir: DaireListeSatiri; baglam: DaireBaglam }) {
  const [sayac, setSayac] = React.useState(0);
  const makbuzlar = useDaireMakbuzlari(satir.id, sayac);
  return (
    <div className="grid gap-6">
      <DaireTahsilatFormu daireKod={satir.id} borcKurus={satir.borcKurus} kasalar={baglam.kasalar} bugun={baglam.bugun} kaydedildi={() => { setSayac((n) => n + 1); baglam.yenile(); }} />
      <section aria-label="Son makbuzlar" data-testid="daire-makbuzlari">
        <h3 className="mb-2 text-sm font-semibold">Bu bölümün son makbuzları</h3>
        {makbuzlar === null ? <div className="h-16 animate-pulse rounded-lg bg-muted" aria-busy="true" /> : makbuzlar.length === 0 ? (
          <BosDurum kucuk ikon={Receipt} baslik="Bu daire için henüz makbuz kesilmedi" aciklama="Tahsilat işlediğinizde makbuz burada listelenir." />
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {makbuzlar.slice(0, 6).map((m) => (
              <li key={m.makbuzNo} data-testid="daire-makbuz" className="flex min-h-11 items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="flex items-center gap-2"><Link href={`/makbuz/${m.makbuzNo}`} target="_blank" rel="noopener" className="font-medium text-primary hover:underline">{m.makbuzNo}</Link><span className="text-muted-foreground">{tarihBicim(m.tarih)}</span>{m.durum === "IPTAL" && <Badge tone="warning">İptal</Badge>}</span>
                <Tutar kurus={m.tutarKurus} tur="notr" className={m.durum === "IPTAL" ? "text-muted-foreground line-through" : undefined} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Bu dairenin aktif malik/kiracıları (kimlikle). Yüklenene dek null. */
function useAktifKisiler(kod: string, anahtar: number) {
  const [l, setL] = React.useState<{ kisiId: string; ad: string; rol: "MALIK" | "KIRACI" }[] | null>(null);
  React.useEffect(() => {
    if (!kod) { setL(null); return; }
    let iptal = false;
    daireKisiGecmisi(kod).then((r) => { if (!iptal) setL(r.ok ? r.gecmis.kayitlar.filter((k) => k.aktif).map((k) => ({ kisiId: k.kisiId, ad: k.ad, rol: k.rol })) : null); }).catch(() => { if (!iptal) setL(null); });
    return () => { iptal = true; };
  }, [kod, anahtar]);
  return l;
}

const EYLEM_BASLIK: Record<DaireEylem, string> = { tahsilat: "Tahsilat işle", borc: "Borç dökümü", cari: "Cari hesap" };

/** Satırdaki üç düğmenin açtığı panel. İçerik kart sekmeleriyle aynı bileşenler. */
export function DaireEylemPaneli({ satir, eylem, kapat, baglam }: { satir: DaireListeSatiri | null; eylem: DaireEylem | null; kapat: () => void; baglam: DaireBaglam }) {
  const [gecis, setGecis] = React.useState<DaireEylem | null>(null);
  React.useEffect(() => { setGecis(null); }, [satir?.id, eylem]);
  const e = gecis ?? eylem;
  return (
    <YanPanel acik={!!satir && !!e} kapat={kapat} testid={e ? `panel-${e}` : undefined} baslik={e && satir ? `${EYLEM_BASLIK[e]} · ${satir.id}` : ""} altBaslik={satir ? [satir.malikler.join(", "), satir.kiraci ? `kiracı: ${satir.kiraci}` : ""].filter(Boolean).join(" · ") : undefined}>
      {satir && e === "tahsilat" && <DaireTahsilatBolumu satir={satir} baglam={baglam} />}
      {satir && e === "borc" && <BorcDokumu daireKod={satir.id} yenile={satir.borcKurus} tahsilatIsle={() => setGecis("tahsilat")} />}
      {satir && e === "cari" && <HesapOzetiGorunum tur="daire" kimlik={satir.id} bugun={baglam.bugun} />}
    </YanPanel>
  );
}

/** Derin bağlantı (?ds=): kartın hangi sekmede açılacağı. "gecmis" = Kişiler sekmesi, eski malik/kiracı bölümüne kaydırılmış. */
export type DaireSekmeIstegi = "tahsilat" | "borc" | "cari" | "kisiler" | "gecmis" | "bildirim";
const SEKME_ISTEKLERI: readonly string[] = ["tahsilat", "borc", "cari", "kisiler", "gecmis", "bildirim"];
type KartSekme = "ozet" | "kisiler" | "cari" | "tahsilat" | "borc" | "bildirim";
const SEKMELER = [{ value: "ozet", label: "Özet" }, { value: "kisiler", label: "Kişiler" }, { value: "cari", label: "Cari hesap" }, { value: "tahsilat", label: "Tahsilat" }, { value: "borc", label: "Borç dökümü" }, { value: "bildirim", label: "Bildirim" }];

export interface KartKisiBaglantisi {
  /** Kişi kartını aç. `karttan`: daire kartının içinden açılıyorsa true (daire korunur, "← Daire" geri bağlantısı görünür). */
  kisiAc: (kisiId: string, karttan: boolean) => void;
  /** Kişi kartından bir daireye geç (kişi kapanır, daire kartı açılır). */
  daireAc: (kod: string, sekme?: DaireSekmeIstegi) => void;
  /** Kişi kartından daire kartına geri (yalnız `kod` varken). */
  geriDaire: () => void;
}

/**
 * Daire kartı (tur 1) ve kişi kartı AYNI panelde: sticky başlık + sticky sekmeler + tek kaydırma alanı + alt eylem çubuğu.
 * Daire: Özet / Kişiler / Cari hesap / Tahsilat / Borç dökümü / Bildirim. Kişi (kisiId varsa): Özet / Daireler / Cari / Tahsilat / Geçmiş.
 * ?daire=A-3 ve ?kisi=<id> ile derin bağlantı. Pencere üstüne pencere açılmaz.
 */
export function DaireKarti({ satir, kod, kapat, baglam, onizleme, duzenle, kisiId, baglanti }: { satir: DaireListeSatiri | null; kod: string | null; kapat: () => void; baglam: DaireBaglam; onizleme: boolean; duzenle?: DaireDuzenleVeri; kisiId: string | null; baglanti: KartKisiBaglantisi }) {
  const [sekme, setSekme] = React.useState<KartSekme>("ozet");
  const [yenileme, setYenileme] = React.useState(0);
  const [gecmiseKaydir, setGecmiseKaydir] = React.useState(0);
  const ds = useSearchParams().get("ds");
  React.useEffect(() => {
    if (ds && SEKME_ISTEKLERI.includes(ds)) { setSekme(ds === "gecmis" ? "kisiler" : (ds as KartSekme)); if (ds === "gecmis") setGecmiseKaydir((n) => n + 1); } else setSekme("ozet");
  }, [kod, ds]);
  const { izinVar } = useYetki();
  const aktifKisiler = useAktifKisiler(satir?.id ?? "", satir?.borcKurus ?? 0);
  const kisiKisayolu = (() => {
    if (!aktifKisiler || aktifKisiler.length !== 1) return () => setSekme("kisiler");
    const id = aktifKisiler[0]!.kisiId;
    return () => baglanti.kisiAc(id, true);
  })();
  const yaziKisi = aktifKisiler?.find((k) => k.rol === "MALIK") ?? aktifKisiler?.[0];
  const [yardim, setYardim] = React.useState(false);
  React.useEffect(() => { setYardim(false); }, [kod, kisiId]);
  const yaziHref = satir && satir.borcKurus > 0 && yaziKisi ? `/yazdir/borc-yazisi?daire=${encodeURIComponent(satir.id)}&kisi=${encodeURIComponent(yaziKisi.kisiId)}` : undefined;
  const tahsilatYetki = izinVar("tahsilat.gir");
  // Klavye (yalnız daire kartında; kişi kartının kısayolları KisiKartiGovde'de): T tahsilat formu, K kişi kartı, Y borç yazısı, ? liste, ← yok.
  useKartKlavye(!!kod && !kisiId && !!satir, {
    t: tahsilatYetki ? () => { setSekme("tahsilat"); tutarAlaninaOdaklan(); } : undefined,
    k: izinVar("okuma.kisi") ? kisiKisayolu : undefined,
    y: yaziHref && izinVar("okuma.mali") && izinVar("okuma.kisi") ? () => window.open(yaziHref, "_blank", "noopener,noreferrer") : undefined,
  }, () => setYardim((a) => !a));
  const kisiDurum = useKisiKarti(kisiId, yenileme);
  const bulunamadi = !!kod && !satir && !kisiId;
  const b = kisiBasligi(kisiDurum?.kart);
  const kisiModu = !!kisiId;
  return (
    <YanPanel acik={!!kod || kisiModu} kapat={kapat} testid={kisiModu ? "kisi-karti" : "daire-karti"}
      baslik={kisiModu ? b.baslik : kod ? <>{`${kod} · ${satir ? satir.malikler.join(", ") || "Malik girilmedi" : ""}`}{satir && <DurumHapi satir={satir} />}</> : ""}
      altBaslik={kisiModu ? b.alt : satir?.kiraci ? `Kiracı: ${satir.kiraci}` : satir ? "Kiracı yok" : undefined}>
      {kisiModu && (
        <div className="grid gap-4">
          {kod && (
            <nav aria-label="Konum" data-testid="kart-iz" className="-ml-2 flex min-h-11 flex-wrap items-center gap-1 text-sm">
              <button type="button" onClick={baglanti.geriDaire} data-testid="kisi-geri-daire" title="Daire kartına dön (←)" className="inline-flex h-11 items-center gap-1 rounded-lg px-2 font-medium text-primary hover:bg-primary-soft"><ChevronLeft className="size-4" aria-hidden /> Daire {kod}</button>
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
              <span aria-current="page" className="font-medium text-foreground">{b.baslik}</span>
            </nav>
          )}
          <KisiKartiGovde durum={kisiDurum} kasalar={baglam.kasalar} bugun={baglam.bugun} daireAc={baglanti.daireAc} yenile={() => setYenileme((n) => n + 1)} tumunuYenile={baglam.yenile} geriDaire={kod ? baglanti.geriDaire : undefined} />
        </div>
      )}
      {!kisiModu && bulunamadi && <p role="alert" className="rounded-lg bg-warning-soft px-3 py-3 text-sm text-warning-text">“{kod}” kodlu bir bağımsız bölüm bulunamadı. Adres bağlantısını kontrol edin.</p>}
      {!kisiModu && satir && (
        <div className="grid gap-5">
          <PanelSekmeleri><Tabs label="Daire kartı bölümleri" items={SEKMELER} value={sekme} onChange={(v) => setSekme(v as KartSekme)} /></PanelSekmeleri>
          <KisayolCubugu testid="kisayol-cubugu-daire" etiket="Hızlı işlemler" {...kartKisayollariUret({
            kod: satir.id, izinVar, nesne: satir.id, hareketler: true,
            hareketAria: `${satir.id} hesap hareketleri (tam bakiye sayfası)`,
            kisi: kisiKisayolu,
            eskiKisiler: () => { setSekme("kisiler"); setGecmiseKaydir((n) => n + 1); },
            yaziHref,
          })} />
          <KisayolYardimi acik={yardim} kapat={() => setYardim(false)} satirlar={[{ tus: "T", ad: "Tahsilat formunu aç" }, { tus: "K", ad: "Kişi kartını aç" }, { tus: "Y", ad: "Borç yazısı yazdır" }, { tus: "?", ad: "Bu listeyi göster/gizle" }]} />
          <section aria-label="Güncel durum" data-testid="bakiye-bandi" className="grid grid-cols-[1.5fr_1fr_1fr] items-end gap-3 rounded-[var(--radius-card)] border border-border bg-card p-3 sm:p-4 sm:grid-cols-[1.4fr_1fr_1fr]">
            <Buyuk ana ad="Güncel borç" yardim="Vadesi gelmiş, gecikme bedeli dahil" kurus={satir.borcKurus} tur="borc" testid="kart-borc" />
            <Buyuk ad="Yaklaşan" yardim="Vadesi henüz gelmedi" kurus={satir.yaklasanKurus} tur="notr" testid="kart-yaklasan" />
            <Buyuk ad="Alacak" yardim="Fazla ödeme / avans" kurus={satir.alacakKurus} tur="alacak" testid="kart-alacak" />
          </section>
          {(sekme === "ozet" || sekme === "cari") && <PanelAltCubuk>
            <div className="flex w-full items-center gap-2">
              {onizleme && <a href={`/sakin/${encodeURIComponent(satir.id)}?onizleme=1`} target="_blank" rel="noopener noreferrer" aria-label="Sakin gözüyle (yeni sekme)" title="Sakin gözüyle (yeni sekme)" className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-muted sm:mr-auto"><Eye className="size-4" aria-hidden /><span className="max-sm:hidden">Sakin gözüyle</span></a>}
              <button type="button" onClick={() => setYardim((a) => !a)} aria-label="Klavye kısayolları (?)" title="Klavye kısayolları (?)" aria-pressed={yardim} data-testid="kisayol-yardim-ac" className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted max-sm:hidden"><HelpCircle className="size-5" aria-hidden /></button>
              {izinVar("okuma.kisi") && <Button variant="outline" onClick={() => setSekme("bildirim")} data-testid="kart-hatirlatma" title="Borç hatırlatması için taslak hazırla (hiçbir şey gönderilmez)" className="max-sm:flex-1"><Bell aria-hidden /> Hatırlatma taslağı</Button>}
              {tahsilatYetki && <Button onClick={() => { setSekme("tahsilat"); tutarAlaninaOdaklan(); }} data-testid="kart-hizli-tahsilat" title="Tahsilat işle (T)" className="max-sm:flex-1"><Wallet aria-hidden /> Tahsilat işle</Button>}
            </div>
          </PanelAltCubuk>}
          <div role="tabpanel" aria-labelledby={`tab-${sekme}`} data-testid={`kart-sekme-${sekme}`}>
            {sekme === "ozet" && <KartOzeti satir={satir} baglam={baglam} kisiAc={(id) => baglanti.kisiAc(id, true)} />}
            {sekme === "kisiler" && <KisilerSekmesi gecmiseKaydir={gecmiseKaydir} daireKod={satir.id} duzenle={duzenle} bugun={baglam.bugun} kisiAc={(id) => baglanti.kisiAc(id, true)} yenile={baglam.yenile} />}
            {sekme === "cari" && <HesapOzetiGorunum tur="daire" kimlik={satir.id} bugun={baglam.bugun} />}
            {sekme === "tahsilat" && <DaireTahsilatBolumu satir={satir} baglam={baglam} />}
            {sekme === "borc" && <BorcDokumu daireKod={satir.id} yenile={satir.borcKurus} tahsilatIsle={() => setSekme("tahsilat")} />}
            {sekme === "bildirim" && <BildirimSekmesi daireKod={satir.id} />}
          </div>
        </div>
      )}
    </YanPanel>
  );
}

function KartOzeti({ satir, baglam, kisiAc }: { satir: DaireListeSatiri; baglam: DaireBaglam; kisiAc: (kisiId: string) => void }) {
  const aktifKisiler = useAktifKisiler(satir.id, satir.borcKurus);
  const makbuzlar = useDaireMakbuzlari(satir.id, satir.borcKurus);
  const rozetler = useDaireRozetleri(satir.id, satir.borcKurus);
  const acikSayisi = rozetler.acikKalem;
  const son = makbuzlar?.find((m) => m.durum === "AKTIF");
  const hisse = satir.arsaPayi > 0 ? `${satir.arsaPayi}/${satir.arsaPayiPayda}` : "girilmedi";
  // Sabit bilgiler soluk ve altta: "ne yapmalıyım" (rozetler, sakin, iletişim) önce gelir.
  const Satir = ({ ad, children, testid }: { ad: string; children: React.ReactNode; testid?: string }) => (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-2 last:border-0"><dt className="text-sm text-muted-foreground">{ad}</dt><dd className="text-right text-sm text-muted-foreground" data-testid={testid}>{children}</dd></div>
  );
  return (
    <div className="grid gap-3" data-testid="kart-ozet-kapsayici">
      <DaireDurumBandi rozetler={rozetler} />
      <SakinKarti kisiler={aktifKisiler} yedekMalikler={satir.malikler} yedekKiraci={satir.kiraci} kisiAc={kisiAc} />
      <dl className="grid gap-x-8 rounded-[var(--radius-card)] border border-border bg-card px-4 sm:grid-cols-2" data-testid="kart-ozet" data-bugun={baglam.bugun}>
        <Satir ad="Son ödeme" testid="kart-son-odeme">{makbuzlar === null ? <span>okunuyor…</span> : son ? <span className="tabular-nums text-foreground">{tarihBicim(son.tarih)} · <Tutar kurus={son.tutarKurus} tur="alacak" /></span> : <span>Henüz ödeme yok</span>}</Satir>
        <Satir ad="Açık borç kalemi" testid="kart-acik-kalem">{acikSayisi === null ? <span>…</span> : <span className="tabular-nums text-foreground">{acikSayisi}</span>}</Satir>
        <Satir ad="Bölüm türü">{bolumTuruAdi(satir.tur)}</Satir>
        <Satir ad="Alan (m²)"><span className="tabular-nums">{satir.m2.toLocaleString("tr-TR")}</span></Satir>
        <Satir ad="Arsa payı (hisse)"><span className="tabular-nums">{hisse}</span></Satir>
      </dl>
    </div>
  );
}

function Buyuk({ ad, yardim, kurus, tur, testid, ana }: { ad: string; yardim: string; kurus: number; tur: "borc" | "alacak" | "notr"; testid: string; ana?: boolean }) {
  return (
    <div title={yardim} className={ana ? "sm:border-r sm:border-border sm:pr-4" : undefined}>
      <p className="text-xs font-medium text-muted-foreground">{ad}</p>
      <p className={ana ? "mt-0.5 text-3xl font-semibold tracking-tight" : "mt-0.5 text-lg font-semibold tracking-tight"} data-testid={testid} data-kurus={kurus}><Tutar kurus={kurus} tur={tur} className="font-semibold" /></p>
      <p className="mt-0.5 text-xs text-muted-foreground">{yardim}</p>
    </div>
  );
}

/** Başlıktaki durum hapı: Borçlu (koyu turuncu, agresif değil) / Alacaklı / Güncel. */
function DurumHapi({ satir }: { satir: DaireListeSatiri }) {
  const tone = satir.borcKurus > 0 ? "warning" : satir.alacakKurus > 0 ? "success" : "neutral";
  const ad = satir.borcKurus > 0 ? "Borçlu" : satir.alacakKurus > 0 ? "Alacaklı" : "Borcu yok";
  return <Badge tone={tone} className="ml-2 align-middle" data-testid="kart-durum-hapi">{ad}</Badge>;
}
