"use client";
import * as React from "react";
import Link from "next/link";
import { Eye, FileText, Receipt, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { YanPanel } from "@/components/ortak/yan-panel";
import { Tutar } from "@/components/tutar";
import { BorcDokumu } from "@/components/hesap/borc-dokumu";
import { HesapOzetiGorunum } from "@/components/hesap/hesap-ozeti-gorunum";
import { DaireTahsilatFormu } from "@/components/tahsilat/daire-tahsilat-formu";
import type { KasaSecenek } from "@/components/tahsilat/tahsilat-ekrani";
import { tarihBicim } from "@/lib/format";
import { borcDokumuAction } from "@/lib/veri/liste-filtre-actions";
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
          <p className="rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">Bu daire için henüz makbuz kesilmedi.</p>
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

type KartSekme = "ozet" | "cari" | "tahsilat" | "borc";
const SEKMELER = [{ value: "ozet", label: "Özet" }, { value: "cari", label: "Cari hesap" }, { value: "tahsilat", label: "Tahsilat" }, { value: "borc", label: "Borç dökümü" }];

/** Daire kartı (tur 1): üstte güncel durum, altta Özet / Cari hesap / Tahsilat / Borç dökümü. ?daire=A-3 ile derin bağlantı. */
export function DaireKarti({ satir, kod, kapat, baglam, onizleme }: { satir: DaireListeSatiri | null; kod: string | null; kapat: () => void; baglam: DaireBaglam; onizleme: boolean }) {
  const [sekme, setSekme] = React.useState<KartSekme>("ozet");
  React.useEffect(() => { setSekme("ozet"); }, [kod]);
  const bulunamadi = !!kod && !satir;
  return (
    <YanPanel acik={!!kod} kapat={kapat} testid="daire-karti" baslik={kod ? `${kod} · ${satir ? satir.malikler.join(", ") || "Malik girilmedi" : ""}` : ""} altBaslik={satir?.kiraci ? `Kiracı: ${satir.kiraci}` : satir ? "Kiracı yok" : undefined}>
      {bulunamadi && <p role="alert" className="rounded-lg bg-warning-soft px-3 py-3 text-sm text-warning-text">“{kod}” kodlu bir bağımsız bölüm bulunamadı. Adres bağlantısını kontrol edin.</p>}
      {satir && (
        <div className="grid gap-5">
          <section aria-label="Güncel durum" className="grid grid-cols-3 gap-2 max-sm:grid-cols-1 sm:gap-3">
            <Buyuk ad="Güncel borç" yardim="Vadesi gelmiş, gecikme bedeli dahil" kurus={satir.borcKurus} tur="borc" testid="kart-borc" />
            <Buyuk ad="Yaklaşan" yardim="Vadesi henüz gelmedi" kurus={satir.yaklasanKurus} tur="notr" testid="kart-yaklasan" />
            <Buyuk ad="Alacak" yardim="Fazla ödeme / avans" kurus={satir.alacakKurus} tur="alacak" testid="kart-alacak" />
          </section>
          <div className="flex flex-wrap gap-2">
            <HizliDugme onClick={() => setSekme("tahsilat")} ikon={<Wallet aria-hidden />} birincil testid="kart-hizli-tahsilat">Tahsilat işle</HizliDugme>
            <HizliDugme onClick={() => setSekme("borc")} ikon={<Receipt aria-hidden />}>Borç dökümü</HizliDugme>
            <HizliDugme onClick={() => setSekme("cari")} ikon={<FileText aria-hidden />}>Cari hesap</HizliDugme>
            {onizleme && <a href={`/sakin/${encodeURIComponent(satir.id)}?onizleme=1`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted"><Eye className="size-4" aria-hidden /> Sakin gözüyle</a>}
          </div>
          <div className="-mx-1 overflow-x-auto px-1"><Tabs label="Daire kartı bölümleri" items={SEKMELER} value={sekme} onChange={(v) => setSekme(v as KartSekme)} /></div>
          <div role="tabpanel" aria-labelledby={`tab-${sekme}`} data-testid={`kart-sekme-${sekme}`}>
            {sekme === "ozet" && <KartOzeti satir={satir} baglam={baglam} />}
            {sekme === "cari" && <HesapOzetiGorunum tur="daire" kimlik={satir.id} bugun={baglam.bugun} />}
            {sekme === "tahsilat" && <DaireTahsilatBolumu satir={satir} baglam={baglam} />}
            {sekme === "borc" && <BorcDokumu daireKod={satir.id} yenile={satir.borcKurus} tahsilatIsle={() => setSekme("tahsilat")} />}
          </div>
        </div>
      )}
    </YanPanel>
  );
}

function KartOzeti({ satir, baglam }: { satir: DaireListeSatiri; baglam: DaireBaglam }) {
  const makbuzlar = useDaireMakbuzlari(satir.id, satir.borcKurus);
  const [acikSayisi, setAcikSayisi] = React.useState<number | null>(null);
  React.useEffect(() => {
    let iptal = false;
    borcDokumuAction(satir.id).then((r) => { if (!iptal) setAcikSayisi(r.ok ? r.dokum.vadesiGelmis.satirlar.length + r.dokum.yaklasan.satirlar.length : null); });
    return () => { iptal = true; };
  }, [satir.id, satir.borcKurus]);
  const son = makbuzlar?.find((m) => m.durum === "AKTIF");
  const hisse = satir.arsaPayi > 0 ? `${satir.arsaPayi}/${satir.arsaPayiPayda}` : "girilmedi";
  const Satir = ({ ad, children, testid }: { ad: string; children: React.ReactNode; testid?: string }) => (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 last:border-0"><dt className="text-sm text-muted-foreground">{ad}</dt><dd className="text-right text-sm font-medium" data-testid={testid}>{children}</dd></div>
  );
  return (
    <dl className="rounded-[var(--radius-card)] border border-border bg-card px-4" data-testid="kart-ozet" data-bugun={baglam.bugun}>
      <Satir ad="Malik">{satir.malikler.length ? satir.malikler.join(", ") : "—"}</Satir>
      <Satir ad="Kiracı">{satir.kiraci ?? "—"}</Satir>
      <Satir ad="Bölüm türü">{bolumTuruAdi(satir.tur)}</Satir>
      <Satir ad="Alan (m²)"><span className="tabular-nums">{satir.m2.toLocaleString("tr-TR")}</span></Satir>
      <Satir ad="Arsa payı (hisse)"><span className="tabular-nums">{hisse}</span></Satir>
      <Satir ad="Son ödeme" testid="kart-son-odeme">{makbuzlar === null ? <span className="text-muted-foreground">okunuyor…</span> : son ? <span className="tabular-nums">{tarihBicim(son.tarih)} · <Tutar kurus={son.tutarKurus} tur="alacak" /></span> : <span className="text-muted-foreground">Henüz ödeme yok</span>}</Satir>
      <Satir ad="Açık borç kalemi" testid="kart-acik-kalem">{acikSayisi === null ? <span className="text-muted-foreground">…</span> : <span className="tabular-nums">{acikSayisi}</span>}</Satir>
    </dl>
  );
}

function Buyuk({ ad, yardim, kurus, tur, testid }: { ad: string; yardim: string; kurus: number; tur: "borc" | "alacak" | "notr"; testid: string }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-3" title={yardim}>
      <p className="text-xs font-medium text-muted-foreground">{ad}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight" data-testid={testid} data-kurus={kurus}><Tutar kurus={kurus} tur={tur} className="font-semibold" /></p>
      <p className="mt-0.5 text-xs text-muted-foreground">{yardim}</p>
    </div>
  );
}

function HizliDugme({ children, onClick, ikon, birincil, testid }: { children: React.ReactNode; onClick: () => void; ikon: React.ReactNode; birincil?: boolean; testid?: string }) {
  return <button type="button" onClick={onClick} data-testid={testid} className={`inline-flex h-11 items-center gap-2 rounded-lg px-4 text-sm font-medium [&_svg]:size-4 ${birincil ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-border bg-card hover:bg-muted"}`}>{ikon}{children}</button>;
}
