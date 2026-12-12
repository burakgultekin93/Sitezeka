"use client";
import * as React from "react";
import { Bell, HelpCircle, Pencil, Printer, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { BosDurum } from "@/components/bos-durum";
import { Tutar } from "@/components/tutar";
import { PanelAltCubuk, PanelSekmeleri } from "@/components/ortak/yan-panel";
import { KisayolYardimi, tutarAlaninaOdaklan, useKartKlavye } from "@/components/ortak/kart-klavye";
import { HesapOzetiGorunum } from "@/components/hesap/hesap-ozeti-gorunum";
import { DaireTahsilatFormu } from "@/components/tahsilat/daire-tahsilat-formu";
import type { KasaSecenek } from "@/components/tahsilat/tahsilat-ekrani";
import { AdimBasligi, EpostaBaglantisi, HataKutusu, IletisimEylemleri, RolRozeti, TelBaglantisi, Yukleniyor } from "@/components/kisi/kisi-ortak";
import { KisiBilgiFormu } from "@/components/kisi/kisi-bilgi-formu";
import { tarihBicim } from "@/lib/format";
import { kisiKartiGetir, type KisiKarti, type KisiKartiCari } from "@/lib/veri/kisi-karti-actions";
import { Users } from "lucide-react";
import { KisayolCubugu, type Kisayol } from "@/components/ortak/kisayol-cubugu";
import { kartKisayollariUret } from "@/components/daire/daire-kisayollari";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import type { DaireSekmeIstegi } from "@/components/daire/daire-islemleri";

type Durum = { id: string; kart?: KisiKarti; hata?: string };
/** Kişi kartı verisi. Yenilenirken eski veri ekranda kalır (form durumu kaybolmaz). null = ilk yükleme. */
export function useKisiKarti(kisiId: string | null, anahtar: number): Durum | null {
  const [s, setS] = React.useState<Durum | null>(null);
  React.useEffect(() => {
    if (!kisiId) { setS(null); return; }
    let iptal = false;
    kisiKartiGetir(kisiId).then((r) => { if (!iptal) setS(r.ok ? { id: kisiId, kart: r.kart } : { id: kisiId, hata: r.hata }); }).catch(() => { if (!iptal) setS({ id: kisiId, hata: "Kişi kartı okunamadı. Sayfayı yenileyip tekrar deneyin." }); });
    return () => { iptal = true; };
  }, [kisiId, anahtar]);
  return s && s.id === kisiId ? s : null;
}

export function kisiBasligi(k: KisiKarti | undefined): { baslik: string; alt: string } {
  if (!k) return { baslik: "Kişi kartı", alt: "" };
  const roller = [...new Set(k.aktifDaireler.flatMap((d) => d.roller))].map((r) => (r === "MALIK" ? "Malik" : "Kiracı"));
  return { baslik: k.kisi.adSoyad, alt: roller.length ? `${roller.join(" · ")} · ${k.aktifDaireler.map((d) => d.daireKodu).join(", ")}` : "Şu an aktif görevi yok" };
}

type Sekme = "ozet" | "daireler" | "cari" | "tahsilat" | "gecmis";
const SEKMELER = [{ value: "ozet", label: "Özet" }, { value: "daireler", label: "Daireler" }, { value: "cari", label: "Cari" }, { value: "tahsilat", label: "Tahsilat" }, { value: "gecmis", label: "Geçmiş" }];

export function KisiKartiGovde({ durum, kasalar, bugun, daireAc, yenile, tumunuYenile, geriDaire }: {
  durum: Durum | null; kasalar: KasaSecenek[]; bugun: string; daireAc: (kod: string, sekme?: DaireSekmeIstegi) => void; yenile: () => void; tumunuYenile: () => void; /** Daire kartından gelindiyse ← tuşu buna bağlanır. */ geriDaire?: () => void;
}) {
  const [sekme, setSekme] = React.useState<Sekme>("ozet");
  const [adim, setAdim] = React.useState<null | "duzenle" | { cari: KisiKartiCari }>(null);
  const [bilgi, setBilgi] = React.useState<string | null>(null);
  const [secim, setSecim] = React.useState<null | "daire" | "eski" | "yazi">(null);
  const { izinVar } = useYetki();
  const kisiId = durum?.id;
  const [yardim, setYardim] = React.useState(false);
  React.useEffect(() => { setSekme("ozet"); setAdim(null); setBilgi(null); setSecim(null); setYardim(false); }, [kisiId]);
  const kartHazir = durum?.kart;
  // KART-2: tahsilat/hatırlatma için öncelikli bölüm = en çok vadesi gelmiş borcu olan aktif bölüm (borç yoksa ilki).
  const oncelikli = kartHazir ? [...kartHazir.aktifDaireler].sort((a, b) => b.vadesiGelmisKurus - a.vadesiGelmisKurus)[0] : undefined;
  const tahsilatYetki = izinVar("tahsilat.gir");
  const yaziKodlari = kartHazir ? kartHazir.aktifDaireler.filter((d) => d.vadesiGelmisKurus > 0).map((d) => d.daireKodu) : [];
  const yaziHrefTek = kartHazir && yaziKodlari.length === 1 ? `/yazdir/borc-yazisi?daire=${encodeURIComponent(yaziKodlari[0]!)}&kisi=${encodeURIComponent(kartHazir.kisi.id)}` : undefined;
  const tekKod = kartHazir ? [...new Set(kartHazir.roller.map((r) => r.daireKodu))] : [];
  useKartKlavye(!!kartHazir && adim === null, {
    t: tahsilatYetki && oncelikli ? () => { setSekme("tahsilat"); setSecim(null); tutarAlaninaOdaklan(); } : undefined,
    k: tekKod.length === 1 ? () => daireAc(tekKod[0]!) : oncelikli ? () => daireAc(oncelikli.daireKodu) : undefined,
    y: yaziHrefTek && izinVar("okuma.mali") && izinVar("okuma.kisi") ? () => window.open(yaziHrefTek, "_blank", "noopener,noreferrer") : undefined,
    sol: geriDaire,
  }, () => setYardim((a) => !a));

  if (!durum) return <Yukleniyor etiket="Kişi kartı yükleniyor" />;
  if (!durum.kart) return <HataKutusu testid="kisi-hata">{durum.hata ?? "Kişi kartı açılamadı."}</HataKutusu>;
  const kart = durum.kart;
  const k = kart.kisi;

  if (adim === "duzenle") return <KisiBilgiFormu kisi={k} geri={() => setAdim(null)} kaydedildi={(m) => { setAdim(null); setBilgi(m); setSekme("ozet"); yenile(); tumunuYenile(); }} />;
  if (adim && typeof adim === "object") {
    const c = adim.cari;
    return <div><AdimBasligi baslik={`Hesap özeti · ${c.daireKodu ?? c.tur}`} geri={() => setAdim(null)} /><HesapOzetiGorunum tur="cari" kimlik={c.cariId} bugun={bugun} /></div>;
  }

  return (
    <div className="grid gap-4" data-testid="kisi-karti-govde">
      <PanelSekmeleri><Tabs label="Kişi kartı bölümleri" items={SEKMELER} value={sekme} onChange={(v) => setSekme(v as Sekme)} /></PanelSekmeleri>
      <KisiKisayollari kart={kart} izinVar={izinVar} secim={secim} setSecim={setSecim} sekmeGit={(s) => { setSekme(s); setSecim(null); }} daireAc={daireAc} />
      <KisayolYardimi acik={yardim} kapat={() => setYardim(false)} satirlar={[{ tus: "T", ad: "Tahsilat formunu aç" }, { tus: "K", ad: "Daire kartını aç" }, { tus: "Y", ad: "Borç yazısı yazdır" }, ...(geriDaire ? [{ tus: "←", ad: "Daire kartına dön" }] : []), { tus: "?", ad: "Bu listeyi göster/gizle" }]} />
      <section aria-label="Güncel durum" className="grid grid-cols-[1.4fr_1fr_1fr] gap-2 sm:gap-3">
        <Kutu ad="Borç" yardim="Vadesi gelmiş" kurus={kart.toplam.vadesiGelmisKurus} tur="borc" testid="kisi-borc" ana />
        <Kutu ad="Yaklaşan" yardim="Vadesi gelmedi" kurus={kart.toplam.yaklasanKurus} tur="notr" testid="kisi-yaklasan" />
        <Kutu ad="Avans" yardim="Fazla ödeme" kurus={kart.toplam.avansKurus} tur="alacak" testid="kisi-avans" />
      </section>
      {bilgi && <p role="status" data-testid="kisi-bilgi" className="rounded-lg bg-success-soft px-3 py-2.5 text-sm text-success-text">{bilgi}</p>}
      <div role="tabpanel" aria-labelledby={`tab-${sekme}`} data-testid={`kisi-sekme-${sekme}`}>
        {sekme === "ozet" && <Ozet kart={kart} duzenle={() => { setBilgi(null); setAdim("duzenle"); }} />}
        {sekme === "daireler" && <Daireler kart={kart} daireAc={daireAc} />}
        {sekme === "cari" && <Cariler kart={kart} ac={(c) => setAdim({ cari: c })} />}
        {sekme === "tahsilat" && <Tahsilat kart={kart} onsecili={oncelikli?.daireKodu} kasalar={kasalar} bugun={bugun} kaydedildi={() => { yenile(); tumunuYenile(); }} />}
        {sekme === "gecmis" && <Gecmis kart={kart} />}
      </div>
      {oncelikli && (
        <PanelAltCubuk>
          <div className="flex w-full items-center gap-2">
            <button type="button" onClick={() => setYardim((a) => !a)} aria-label="Klavye kısayolları (?)" title="Klavye kısayolları (?)" aria-pressed={yardim} data-testid="kisayol-yardim-ac" className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted max-sm:hidden sm:mr-auto"><HelpCircle className="size-5" aria-hidden /></button>
            {izinVar("okuma.kisi") && <Button variant="outline" onClick={() => daireAc(oncelikli.daireKodu, "bildirim")} data-testid="kisi-hatirlatma" title={`Borç hatırlatması için taslak hazırla (${oncelikli.daireKodu}; hiçbir şey gönderilmez)`} className="max-sm:flex-1"><Bell aria-hidden /> Hatırlatma taslağı</Button>}
            {tahsilatYetki && sekme !== "tahsilat" && <Button onClick={() => { setSekme("tahsilat"); setSecim(null); tutarAlaninaOdaklan(); }} data-testid="kisi-hizli-tahsilat" title="Tahsilat işle (T)" className="max-sm:flex-1"><Wallet aria-hidden /> Tahsilat işle{kart.aktifDaireler.length > 1 ? ` · ${oncelikli.daireKodu}` : ""}</Button>}
          </div>
        </PanelAltCubuk>
      )}
    </div>
  );
}

function Kutu({ ad, yardim, kurus, tur, testid, ana }: { ad: string; yardim: string; kurus: number; tur: "borc" | "alacak" | "notr"; testid: string; ana?: boolean }) {
  return (
    <div className="min-w-0 rounded-[var(--radius-card)] border border-border bg-card px-3 py-2.5 sm:px-4 sm:py-3" title={yardim}>
      <p className="text-xs font-medium text-muted-foreground">{ad}<span className="font-normal max-sm:hidden"> · {yardim}</span></p>
      <p className={`mt-0.5 font-semibold tracking-tight ${ana ? "text-xl sm:text-2xl" : "text-base sm:text-xl"}`} data-testid={testid} data-kurus={kurus}><Tutar kurus={kurus} tur={tur} className="font-semibold" /></p>
    </div>
  );
}

function Satir({ ad, children, testid }: { ad: string; children: React.ReactNode; testid?: string }) {
  return <div className="flex items-baseline justify-between gap-4 border-b border-border py-1.5 last:border-0"><dt className="shrink-0 text-sm text-muted-foreground">{ad}</dt><dd className="min-w-0 text-right text-sm font-medium" data-testid={testid}>{children}</dd></div>;
}

function Ozet({ kart, duzenle }: { kart: KisiKarti; duzenle: () => void }) {
  const k = kart.kisi;
  return (
    <div className="grid gap-3">
      {k.maskeli && <p role="note" data-testid="kisi-maskeli" className="rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">Kişi bilgileri gizli: bu bilgileri görme yetkiniz yok. Düzenleme kapalıdır.</p>}
      <dl className="rounded-[var(--radius-card)] border border-border bg-card px-4" data-testid="kisi-ozet">
        <Satir ad="Ad soyad" testid="kisi-adsoyad">{k.adSoyad}</Satir>
        <Satir ad="Telefon"><span className="flex flex-col items-end gap-1"><TelBaglantisi telefon={k.telefon} /><IletisimEylemleri telefon={k.telefon} maskeli={k.maskeli} ad={k.adSoyad} kisiId={k.id} className="justify-end" /></span></Satir>
        <Satir ad="E-posta"><EpostaBaglantisi eposta={k.eposta} /></Satir>
        <Satir ad="Adres" testid="kisi-adres">{k.adres ? <span className="whitespace-pre-line break-words">{k.adres}</span> : <span className="text-muted-foreground">—</span>}</Satir>
      </dl>
      {!k.maskeli && <div><Button type="button" variant="outline" onClick={duzenle} data-testid="kisi-duzenle"><Pencil aria-hidden /> Düzenle</Button></div>}
    </div>
  );
}

function Daireler({ kart, daireAc }: { kart: KisiKarti; daireAc: (kod: string) => void }) {
  if (kart.roller.length === 0) return <BosDurum ikon={Users} baslik="Bu kişi hiçbir bağımsız bölümde kayıtlı değil" aciklama="Daire kartından malik ya da kiracı olarak eklenebilir." />;
  return (
    <ul className="grid gap-2" data-testid="kisi-daireler">
      {kart.roller.map((r, i) => (
        <li key={`${r.daireId}-${r.rol}-${r.baslangic}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-card px-3 py-2" data-testid="kisi-rol-satir">
          <button type="button" onClick={() => daireAc(r.daireKodu)} data-testid="kisi-daire-ac" title="Daire kartını aç" className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-2 hover:underline">{r.daireKodu}</button>
          <RolRozeti rol={r.rol} />
          <span className="text-sm tabular-nums text-muted-foreground">{tarihBicim(r.baslangic)} – {r.bitis ? tarihBicim(r.bitis) : "devam ediyor"}</span>
          {r.bitis && <Badge tone="neutral">Eski</Badge>}
        </li>
      ))}
    </ul>
  );
}

function Cariler({ kart, ac }: { kart: KisiKarti; ac: (c: KisiKartiCari) => void }) {
  const Liste = ({ liste, baslik, testid }: { liste: KisiKartiCari[]; baslik: string; testid: string }) => liste.length === 0 ? null : (
    <section aria-label={baslik} className="grid gap-2">
      <h3 className="text-sm font-semibold">{baslik}</h3>
      <ul className="grid gap-2" data-testid={testid}>
        {liste.map((c) => (
          <li key={c.cariId}>
            <button type="button" onClick={() => ac(c)} data-testid="kisi-cari-ac" className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-left hover:bg-muted">
              <span className="text-sm font-medium">{c.daireKodu ?? "Dairesiz"} · {c.tur === "UYE_MALIK" ? "Malik hesabı" : c.tur === "UYE_KIRACI" ? "Kiracı hesabı" : "Hesap"}{!c.aktif && <Badge tone="neutral" className="ml-2">Kapalı</Badge>}</span>
              <Tutar kurus={c.netKurus} tur={c.netKurus < 0 ? "alacak" : "borc"} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
  if (kart.cariler.length === 0 && kart.eskiCariler.length === 0) return <BosDurum ikon={Users} baslik="Bu kişinin ayrı cari hesabı yok" aciklama="Cari hesap, kiracı eklendiğinde ya da borç yazıldığında açılır." />;
  return (
    <div className="grid gap-5" data-testid="kisi-cariler">
      <Liste liste={kart.cariler} baslik="Aktif hesaplar" testid="kisi-cari-aktif" />
      <Liste liste={kart.eskiCariler} baslik="Eski hesaplar (toplama katılmaz)" testid="kisi-cari-eski" />
      <p className="text-xs text-muted-foreground">Bir hesaba tıklayın: hareketleri ve bakiyesi açılır.</p>
    </div>
  );
}

function Tahsilat({ kart, onsecili, kasalar, bugun, kaydedildi }: { kart: KisiKarti; onsecili?: string; kasalar: KasaSecenek[]; bugun: string; kaydedildi: () => void }) {
  const [daire, setDaire] = React.useState(onsecili ?? kart.aktifDaireler[0]?.daireKodu ?? "");
  React.useEffect(() => { if (!kart.aktifDaireler.some((d) => d.daireKodu === daire)) setDaire(kart.aktifDaireler[0]?.daireKodu ?? ""); }, [kart, daire]);
  if (kart.aktifDaireler.length === 0) return <BosDurum ikon={Users} baslik="Tahsilat için aktif bağımsız bölüm yok" aciklama="Tahsilat bir bağımsız bölümün hesabına işlenir. Kişi şu an hiçbir bölümde aktif değil." />;
  const d = kart.aktifDaireler.find((x) => x.daireKodu === daire) ?? kart.aktifDaireler[0]!;
  return (
    <div className="grid gap-4" data-testid="kisi-tahsilat">
      {kart.aktifDaireler.length > 1 ? (
        <label className="grid gap-1 text-sm font-medium">Hangi bağımsız bölüme işlensin?
          <Select value={d.daireKodu} onChange={(e) => setDaire(e.target.value)} data-testid="kisi-tahsilat-daire">{kart.aktifDaireler.map((x) => <option key={x.daireId} value={x.daireKodu}>{x.daireKodu}</option>)}</Select>
        </label>
      ) : <p className="text-sm">Tahsilat <strong>{d.daireKodu}</strong> bölümünün hesabına işlenir.</p>}
      <p className="text-sm text-muted-foreground">Güncel borç: <Tutar kurus={d.vadesiGelmisKurus} tur="borc" />. Para bölümün hesabına işlenir; fazla ödeme avans olarak görünür.</p>
      <DaireTahsilatFormu daireKod={d.daireKodu} borcKurus={d.vadesiGelmisKurus} kasalar={kasalar} bugun={bugun} kaydedildi={kaydedildi} />
    </div>
  );
}

function Gecmis({ kart }: { kart: KisiKarti }) {
  if (kart.sonIslemler.length === 0) return <BosDurum ikon={Users} baslik="Henüz kayıtlı işlem yok" aciklama="Bu kişiyle ilgili düzeltme, tahsilat ve görev değişiklikleri burada listelenir." />;
  return (
    <ol className="grid gap-2" data-testid="kisi-gecmis">
      {kart.sonIslemler.map((i) => (
        <li key={i.id} className="rounded-lg border border-border bg-card px-3 py-2.5" data-testid="kisi-gecmis-satir">
          <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm"><span className="font-medium">{i.tabloEtiket} · {i.islemEtiket}</span><span className="tabular-nums text-xs text-muted-foreground">{i.zamanMetni} · {i.kullaniciAd}</span></p>
          {i.neden && <p className="mt-0.5 text-xs text-muted-foreground">{i.neden}</p>}
          {i.degisiklikler.length > 0 && (
            <ul className="mt-1.5 grid gap-0.5 text-sm">
              {i.degisiklikler.map((d, j) => <li key={j}><span className="text-muted-foreground">{d.alan}:</span> <span className="line-through decoration-muted-foreground/50">{d.onceki || "—"}</span> → <strong>{d.sonraki || "—"}</strong></li>)}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

/**
 * KS-1: kişi kartı kısayolları. Kişi birden çok bölümdeyse "Daire kartı", "Eski malikler" ve "Borç yazısı" önce hangi bölüm
 * olduğunu sorar (küçük seçim şeridi); tek bölümde doğrudan açılır.
 */
function KisiKisayollari({ kart, izinVar, secim, setSecim, sekmeGit, daireAc }: {
  kart: KisiKarti; izinVar: (i: string) => boolean; secim: null | "daire" | "eski" | "yazi"; setSecim: (s: null | "daire" | "eski" | "yazi") => void;
  sekmeGit: (s: Sekme) => void; daireAc: (kod: string, sekme?: DaireSekmeIstegi) => void;
}) {
  const k = kart.kisi.id;
  const aktif = kart.aktifDaireler;
  const tumKodlar = [...new Set(kart.roller.map((r) => r.daireKodu))];
  const borclu = aktif.filter((d) => d.vadesiGelmisKurus > 0);
  const yaziUrl = (kod: string) => `/yazdir/borc-yazisi?daire=${encodeURIComponent(kod)}&kisi=${encodeURIComponent(k)}`;
  const sec = (tur: "daire" | "eski", kodlar: string[], git: (kod: string) => void) => () => { if (kodlar.length === 1) git(kodlar[0]!); else setSecim(secim === tur ? null : tur); };
  const { ogeler, diger } = kartKisayollariUret({
    kod: tumKodlar[0] ?? "", izinVar,
    daire: tumKodlar.length > 0 ? sec("daire", tumKodlar, (kod) => daireAc(kod)) : undefined,
    eskiKisiler: tumKodlar.length > 0 ? sec("eski", tumKodlar, (kod) => daireAc(kod, "gecmis")) : undefined,
    yaziHref: borclu.length === 1 ? yaziUrl(borclu[0]!.daireKodu) : undefined,
  });
  // Birden çok borçlu bölümde "Borç yazısı" da önce bölüm sordurur (bağlantı yerine düğme).
  if (borclu.length > 1 && izinVar("okuma.mali") && izinVar("okuma.kisi")) ogeler.push({ id: "yazi", etiket: "Borç yazısı yazdır", ikon: Printer, onClick: () => setSecim(secim === "yazi" ? null : "yazi"), testid: "kisayol-yazi" });
  if (ogeler.length === 0 && diger.length === 0) return null;
  const kodlar = secim === "yazi" ? borclu.map((d) => d.daireKodu) : tumKodlar;
  const soru = secim === "daire" ? "Hangi daire kartı açılsın?" : secim === "eski" ? "Hangi dairenin eski malik ve kiracıları?" : "Hangi daire için borç yazısı?";
  return (
    <div className="grid gap-2">
      <KisayolCubugu ogeler={ogeler} diger={diger} testid="kisayol-cubugu-kisi" />
      {secim && (
        <div role="group" aria-label={soru} data-testid="kisayol-daire-sec" className="flex flex-wrap items-center gap-2 rounded-[var(--radius-card)] border border-border bg-muted/50 px-3 py-2">
          <span className="text-sm font-medium">{soru}</span>
          {kodlar.map((kod) => secim === "yazi"
            ? <a key={kod} href={yaziUrl(kod)} target="_blank" rel="noopener noreferrer" data-testid="kisayol-daire-secenek" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-semibold text-primary hover:bg-primary-soft">{kod}</a>
            : <button key={kod} type="button" data-testid="kisayol-daire-secenek" onClick={() => { setSecim(null); daireAc(kod, secim === "eski" ? "gecmis" : undefined); }} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-semibold text-primary hover:bg-primary-soft">{kod}</button>)}
        </div>
      )}
    </div>
  );
}
