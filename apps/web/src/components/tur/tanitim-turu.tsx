"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Compass } from "lucide-react";

/** TUR-1: yeni yönetici tanıtım turu. Menü/kabuk koduna dokunmaz; hedefleri mevcut seçicilerle bulur, bulamazsa ortada kart gösterir. */
export interface TurAdimi { baslik: string; metin: string; /** İlk görünür olan seçici hedeflenir. */ secici: string[] }

export const TUR_ADIMLARI: TurAdimi[] = [
  { baslik: "Sitenizin adı burada", metin: "Birden fazla siteyi yönetiyorsanız buradan aralarında geçersiniz. Yeni site de bu listeden eklenir.", secici: ['[data-testid="site-secici"]'] },
  { baslik: "Her güne buradan başlayın", metin: "Gösterge Paneli; geciken ödemeleri, eşleşmeyi bekleyen banka hareketlerini ve eksik faturaları tek sayfada toplar.", secici: ['aside a[href="/panel"]', 'aside [data-testid="menu-grup-ana"] button'] },
  { baslik: "Üyeler", metin: "Üyeleri (malik, kiracı) ve taşınmazları (daireleri) burada tutarsınız. Bir kişiyi ya da daireyi açınca borç ve ödeme geçmişini görürsünüz.", secici: ['aside a[href="/daireler"]', 'aside [data-testid="menu-grup-daireler"] button'] },
  { baslik: "Borçlandır", metin: "Aylık aidatı ya da ek borcu (asansör, boya gibi) dairelere buradan yazarsınız. Kaydetmeden önce özetini görürsünüz.", secici: ['aside a[href="/borclandir"]', 'aside [data-testid="menu-grup-borclandir"] a, aside [data-testid="menu-grup-borclandir"] button'] },
  { baslik: "Tahsilat ve Kasa", metin: "Gelen ödemeleri buradan kaydedersiniz. Sakinlerin portaldan gönderdiği “ödedim” bildirimleri de sizin onayınızı bekler.", secici: ['aside a[href="/tahsilat"]', 'aside [data-testid="menu-grup-tahsilat"] button'] },
  { baslik: "Banka hareketleri", metin: "Banka ekstresini yükleyin; hareketlerin hangi daireye ait olduğunu size önerelim. Siz onaylamadan hiçbir şey kayda geçmez.", secici: ['aside a[href="/banka"]', 'aside [data-testid="menu-grup-tahsilat"] button'] },
  { baslik: "Giderler ve raporlar", metin: "Fatura ve giderleri buradan girersiniz. Gelir-gider, mizan gibi raporları Raporlar başlığından Excel olarak alırsınız.", secici: ['aside a[href="/giderler"]', 'aside [data-testid="menu-grup-gider"] button'] },
  { baslik: "Arama ve yapay zekâ asistanı", metin: "Ctrl+K ile daire, kişi ya da sayfa arayın; “tahsilat gir” yazıp işlemi başlatın. AI Asistan öneri hazırlar, siz onaylamadan işlem yapmaz.", secici: ['[data-testid="komut-ac"]'] },
  { baslik: "Abonelik", metin: "Deneme sürenizi ve ödeme bilgilerinizi buradan görür, yönetirsiniz. Turu istediğiniz zaman panelden yeniden açabilirsiniz.", secici: ['aside a[href="/abonelik"]', 'aside [data-testid="menu-grup-ayar"] button'] },
];

export const TUR_OLAYI = "sitezeka:tur-baslat";
const anahtar = (siteId: string, kullanici: string) => `sitezeka.tur.v1:${siteId}:${kullanici}`;
/** O3: tarayıcı genelinde "tur görüldü" işareti (site/kullanıcı fark etmeksizin); yeni girişte tur yeniden kapatmaya zorlamasın. */
export const TUR_TARAYICI_ANAHTARI = "sitezeka.tur.v1:tarayici";
const OTURUM_ANAHTARI = "sitezeka.tur.v1:oturum";

function gorunenHedef(secicler: string[]): HTMLElement | null {
  for (const s of secicler) {
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(s))) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
  }
  return null;
}

/** Panelde görünür "Tanıtım turunu başlat" bağlantısı. */
export function TurBaslatDugmesi() {
  return (
    <button type="button" data-testid="tur-baslat" onClick={() => window.dispatchEvent(new Event(TUR_OLAYI))}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-primary hover:bg-primary-soft print:hidden">
      <Compass className="size-4" aria-hidden /> Tanıtım turunu başlat
    </button>
  );
}

export function TanitimTuru({ siteId, kullanici, otomatik }: { siteId: string; kullanici: string; /** Gerçek (demo olmayan) oturumda ilk görünüşte kendiliğinden açılır. */ otomatik: boolean }) {
  const [acik, setAcik] = React.useState(false);
  const [i, setI] = React.useState(0);
  const [kutu, setKutu] = React.useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [konum, setKonum] = React.useState<{ top: number; left: number } | null>(null);
  const kart = React.useRef<HTMLDivElement>(null);
  const baslikId = React.useId();
  const metinId = React.useId();
  const son = TUR_ADIMLARI.length - 1;
  const adim = TUR_ADIMLARI[i]!;

  const [birDahaGosterme, setBirDahaGosterme] = React.useState(false);
  /** kalici=true: Atla / Bitir / "Bir daha gösterme" işaretliyken Esc ve dış tıklama. Aksi: yalnız bu oturumda kapanır. */
  const kapat = React.useCallback((kalici: boolean = true) => {
    try {
      if (kalici) { localStorage.setItem(anahtar(siteId, kullanici), "1"); localStorage.setItem(TUR_TARAYICI_ANAHTARI, "1"); }
      else sessionStorage.setItem(OTURUM_ANAHTARI, "1");
    } catch { /* depolama kapalı: yalnız bu oturumda kapanır */ }
    setAcik(false);
  }, [siteId, kullanici]);
  const hafifKapat = React.useCallback(() => kapat(birDahaGosterme), [kapat, birDahaGosterme]);
  const baslat = React.useCallback(() => { setI(0); setBirDahaGosterme(false); setAcik(true); }, []);

  // Otomatik açılış: ilk kez + (gerçek oturum veya ?yeni=1).
  React.useEffect(() => {
    let gordu = false;
    try { gordu = localStorage.getItem(anahtar(siteId, kullanici)) === "1" || localStorage.getItem(TUR_TARAYICI_ANAHTARI) === "1" || sessionStorage.getItem(OTURUM_ANAHTARI) === "1"; } catch { /* yok say */ }
    const yeni = new URLSearchParams(window.location.search).get("yeni") === "1";
    if (!gordu && (otomatik || yeni)) { const t = setTimeout(baslat, 600); return () => clearTimeout(t); }
  }, [siteId, kullanici, otomatik, baslat]);
  React.useEffect(() => { window.addEventListener(TUR_OLAYI, baslat); return () => window.removeEventListener(TUR_OLAYI, baslat); }, [baslat]);

  // Hedefi bul, görünür kıl, ölç.
  const olc = React.useCallback(() => {
    const el = gorunenHedef(adim.secici);
    if (!el) { setKutu(null); return; }
    const r = el.getBoundingClientRect();
    const pay = 6;
    setKutu({ top: r.top - pay, left: r.left - pay, width: r.width + pay * 2, height: r.height + pay * 2 });
  }, [adim]);
  React.useLayoutEffect(() => {
    if (!acik) return;
    gorunenHedef(adim.secici)?.scrollIntoView({ block: "nearest", behavior: "auto" });
    olc();
    window.addEventListener("resize", olc); window.addEventListener("scroll", olc, true);
    return () => { window.removeEventListener("resize", olc); window.removeEventListener("scroll", olc, true); };
  }, [acik, adim, olc]);

  // Kartı hedefin yanına (sağ > alt > üst) yerleştir; ekran dışına taşırma.
  React.useLayoutEffect(() => {
    if (!acik) return;
    const k = kart.current; if (!k) return;
    const vw = window.innerWidth, vh = window.innerHeight, w = k.offsetWidth, h = k.offsetHeight, m = 12;
    if (!kutu) { setKonum({ top: Math.max(m, (vh - h) / 2), left: Math.max(m, (vw - w) / 2) }); return; }
    const kisit = (v: number, a: number, b: number) => Math.min(Math.max(v, a), Math.max(a, b));
    if (kutu.left + kutu.width + m + w <= vw - m) setKonum({ left: kutu.left + kutu.width + m, top: kisit(kutu.top, m, vh - h - m) });
    else if (kutu.top + kutu.height + m + h <= vh - m) setKonum({ top: kutu.top + kutu.height + m, left: kisit(kutu.left, m, vw - w - m) });
    else if (kutu.top - m - h >= m) setKonum({ top: kutu.top - m - h, left: kisit(kutu.left, m, vw - w - m) });
    else setKonum({ top: Math.max(m, (vh - h) / 2), left: Math.max(m, (vw - w) / 2) });
  }, [acik, kutu, i]);

  React.useEffect(() => { if (acik) kart.current?.focus(); }, [acik, i]);

  // Klavye: Esc kapat, oklar gez, Tab kart içinde döner.
  React.useEffect(() => {
    if (!acik) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); hafifKapat(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); if (i < son) setI(i + 1); else kapat(true); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); if (i > 0) setI(i - 1); }
      else if (e.key === "Tab" && kart.current) {
        const o = Array.from(kart.current.querySelectorAll<HTMLElement>("button:not([disabled])"));
        if (!o.length) return;
        const ilk = o[0]!, sonE = o[o.length - 1]!, a = document.activeElement;
        if (e.shiftKey && (a === ilk || a === kart.current)) { e.preventDefault(); sonE.focus(); }
        else if (!e.shiftKey && a === sonE) { e.preventDefault(); ilk.focus(); }
        else if (!kart.current.contains(a)) { e.preventDefault(); ilk.focus(); }
      }
    };
    document.addEventListener("keydown", tus);
    return () => document.removeEventListener("keydown", tus);
  }, [acik, i, son, kapat, hafifKapat]);

  if (!acik || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] print:hidden" data-testid="tur">
      {/* Tıklamaları yakalar; hedef yoksa kendisi karartma olur. */}
      <div className={kutu ? "absolute inset-0" : "absolute inset-0 bg-black/55"} aria-hidden data-testid="tur-disi" onClick={hafifKapat} />
      {kutu && (
        <div aria-hidden data-testid="tur-isik" className="pointer-events-none absolute rounded-xl ring-2 ring-card shadow-[0_0_0_9999px_rgb(0_0_0/0.55)] transition-all duration-200 motion-reduce:transition-none"
          style={{ top: kutu.top, left: kutu.left, width: kutu.width, height: kutu.height }} />
      )}
      <div ref={kart} role="dialog" aria-modal="true" aria-labelledby={baslikId} aria-describedby={metinId} tabIndex={-1} data-testid="tur-kart"
        className="absolute w-[min(22rem,calc(100vw-1.5rem))] rounded-[var(--radius-card)] border border-border bg-card p-5 text-foreground shadow-xl outline-none"
        style={konum ?? { top: 0, left: 0, visibility: "hidden" }}>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary" data-testid="tur-ilerleme" aria-label={`Adım ${i + 1} / ${TUR_ADIMLARI.length}`}>{i + 1}/{TUR_ADIMLARI.length}</p>
        <h2 id={baslikId} className="mt-1 text-lg font-semibold leading-snug">{adim.baslik}</h2>
        <p id={metinId} className="mt-2 text-sm leading-relaxed text-muted-foreground">{adim.metin}</p>
        <div className="mt-4 flex items-center gap-1" aria-hidden>
          {TUR_ADIMLARI.map((_, n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= i ? "bg-primary" : "bg-muted"}`} />)}
        </div>
        <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" data-testid="tur-bir-daha-gosterme" checked={birDahaGosterme} onChange={(e) => setBirDahaGosterme(e.target.checked)} className="size-4 accent-[var(--color-primary,currentColor)]" />
          Bir daha gösterme
        </label>
        <div className="mt-1 flex items-center justify-between gap-2">
          <button type="button" onClick={() => kapat(true)} data-testid="tur-atla" className="min-h-11 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">Atla</button>
          <div className="flex gap-2">
            {i > 0 && <button type="button" onClick={() => setI(i - 1)} data-testid="tur-geri" className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"><ArrowLeft className="size-4" aria-hidden /> Geri</button>}
            <button type="button" onClick={() => (i < son ? setI(i + 1) : kapat(true))} data-testid="tur-ileri" className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
              {i < son ? <>İleri <ArrowRight className="size-4" aria-hidden /></> : "Bitir"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
