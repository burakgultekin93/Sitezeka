"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * UI-1 tek katman çatısı: YanPanel (sağdan) ve Pencere (ortada; mobilde alt sayfa) bunun iki varyantıdır.
 * Ortak iskelet: sticky başlık bandı + sticky sekme yuvası + tek kaydırma alanı + sticky alt eylem çubuğu.
 * Davranış: Esc en üst katmanı kapatır, kapanış animasyonu (140 ms), kirli form kapatma onayı, odak kapanışta tetikleyene döner,
 * arka plan kaydırması kilitlenir, prefers-reduced-motion'da animasyon yok. Katman üstüne katman açılmaz (yalnız küçük onay penceresi).
 * Yüzey tamamen opaktır; animasyon yalnız transform kullanır (yüzeyde opacity yok, yalnız arka örtü ayrı katman olarak solar).
 */
interface KatmanBaglamDegeri {
  sekme: HTMLElement | null;
  alt: HTMLElement | null;
  kirliKaydet: (anahtar: string, kirli: boolean) => void;
  istekKapat: () => void;
}
const Baglam = React.createContext<KatmanBaglamDegeri>({ sekme: null, alt: null, kirliKaydet: () => {}, istekKapat: () => {} });

/** Katmanın gövdesinden, başlığın altındaki sabit sekme yuvasına çizer. */
export function PanelSekmeleri({ children }: { children: React.ReactNode }) {
  const { sekme } = React.useContext(Baglam);
  return sekme ? createPortal(<div className="border-b border-border bg-card px-4 py-2 sm:px-6"><div className="-mx-1 overflow-x-auto px-1">{children}</div></div>, sekme) : null;
}
/** Katmanın gövdesinden, altta sabit eylem çubuğuna çizer (sağda birincil, solda ikincil). */
export function PanelAltCubuk({ children }: { children: React.ReactNode }) {
  const { alt } = React.useContext(Baglam);
  return alt ? createPortal(<div data-testid="panel-alt-cubuk" className="flex flex-col-reverse gap-2 border-t border-border bg-card px-4 py-3 shadow-[var(--shadow-alt-cubuk)] sm:flex-row sm:items-center sm:justify-end sm:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{children}</div>, alt) : null;
}
/** Bir form "kaydedilmemiş değişiklik" taşıyorsa true bildirir; kapatma onay ister. Katman dışında çağrılırsa etkisizdir. */
export function useKatmanKirli(kirli: boolean) {
  const { kirliKaydet } = React.useContext(Baglam);
  const anahtar = React.useId();
  React.useEffect(() => {
    kirliKaydet(anahtar, kirli);
    return () => kirliKaydet(anahtar, false);
  }, [kirli, anahtar, kirliKaydet]);
}
/** İçerikten katmanı (animasyonlu) kapatmak için. */
export function useKatmanKapat() {
  return React.useContext(Baglam).istekKapat;
}

// Arka plan kaydırma kilidi (iç içe katmanlarda sayaçlı).
let kilitSayisi = 0;
let eskiTasma = "";
function kaydirmaKilitle() { if (kilitSayisi++ === 0) { eskiTasma = document.body.style.overflow; document.body.style.overflow = "hidden"; } }
function kaydirmaAc() { if (kilitSayisi > 0 && --kilitSayisi === 0) document.body.style.overflow = eskiTasma; }
const hareketAzalt = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const KAPANIS_MS = 140;

export interface KatmanProps {
  acik: boolean;
  kapat: () => void;
  baslik: React.ReactNode;
  altBaslik?: React.ReactNode;
  children: React.ReactNode;
  testid?: string;
  tur?: "panel" | "pencere";
  /** panel: "720px" gibi CSS genişliği. pencere: "32rem". */
  genislik?: string;
  /** Kaydedilmemiş değişiklik var mı? (Formlar `useKatmanKirli` ile de bildirebilir.) */
  kirli?: boolean;
}

export function Katman({ acik, kapat, baslik, altBaslik, children, testid, tur = "panel", genislik, kirli = false }: KatmanProps) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const onayRef = React.useRef<HTMLDialogElement>(null);
  const id = React.useId();
  const [sekmeYuva, setSekmeYuva] = React.useState<HTMLElement | null>(null);
  const [altYuva, setAltYuva] = React.useState<HTMLElement | null>(null);
  const [kapaniyor, setKapaniyor] = React.useState(false);
  const [onay, setOnay] = React.useState(false);
  const [kaydi, setKaydi] = React.useState(false);
  const oncekiOdak = React.useRef<HTMLElement | null>(null);
  const acikRef = React.useRef(acik);
  acikRef.current = acik;
  const kapatRef = React.useRef(kapat);
  kapatRef.current = kapat;
  const kirliRef = React.useRef(kirli);
  kirliRef.current = kirli;
  const kirliAnahtarlar = React.useRef(new Set<string>());
  const kirliKaydet = React.useCallback((anahtar: string, k: boolean) => { if (k) kirliAnahtarlar.current.add(anahtar); else kirliAnahtarlar.current.delete(anahtar); }, []);
  const zamanlayici = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Açılış/kapanış: yerel <dialog> (odak hapsi + Esc); kapanışta odak tetikleyene döner; arka plan kaydırması kilitli.
  React.useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (acik && !d.open) {
      oncekiOdak.current = document.activeElement as HTMLElement | null;
      d.showModal();
      kaydirmaKilitle();
      (d.querySelector("h2") as HTMLElement | null)?.focus();
    }
    if (!acik && d.open) {
      d.close();
      kaydirmaAc();
      setKapaniyor(false); setOnay(false); setKaydi(false);
      kirliAnahtarlar.current.clear();
      const o = oncekiOdak.current; oncekiOdak.current = null;
      if (o && o.isConnected) o.focus();
    }
  }, [acik]);
  // Sayfadan ayrılırken (bileşen sökülürken) kilit açık kalmasın.
  React.useEffect(() => () => { const d = ref.current; if (d?.open) { d.close(); kaydirmaAc(); } if (zamanlayici.current) clearTimeout(zamanlayici.current); }, []);

  const istekKapat = React.useCallback((zorla = false) => {
    if (!acikRef.current) return;
    if (!zorla && (kirliRef.current || kirliAnahtarlar.current.size > 0)) { setOnay(true); return; }
    if (hareketAzalt() || !ref.current?.open) { kapatRef.current(); return; }
    setKapaniyor(true);
    if (zamanlayici.current) clearTimeout(zamanlayici.current);
    zamanlayici.current = setTimeout(() => {
      kapatRef.current();
      // Üst bileşen kapatmayı reddederse (ör. sayfa durumu değişmedi) katman donup kalmasın.
      setTimeout(() => { if (acikRef.current) setKapaniyor(false); }, 80);
    }, KAPANIS_MS);
  }, []);
  const istekKapatBaglam = React.useCallback(() => istekKapat(false), [istekKapat]);

  // Kirli form onayı: küçük iç içe onay penceresi (tek istisna).
  React.useEffect(() => {
    const d = onayRef.current;
    if (!d) return;
    if (onay && !d.open) d.showModal();
    if (!onay && d.open) d.close();
  }, [onay]);

  const baglam = React.useMemo(() => ({ sekme: sekmeYuva, alt: altYuva, kirliKaydet, istekKapat: istekKapatBaglam }), [sekmeYuva, altYuva, kirliKaydet, istekKapatBaglam]);
  const panel = tur === "panel";
  const kapatEtiket = panel ? "Paneli kapat" : "Pencereden çık";

  return (
    <dialog
      ref={ref} aria-labelledby={id} data-testid={testid} data-katman={tur} data-kapaniyor={kapaniyor ? "true" : undefined}
      onCancel={(e) => { if (e.target !== ref.current || onay) return; e.preventDefault(); istekKapat(); }}
      onClose={(e) => { if (e.target !== ref.current) return; if (acikRef.current && !onay) kapatRef.current(); }}
      onClick={(e) => { if (e.target === ref.current) istekKapat(); }}
      style={{ ["--katman-genislik" as string]: genislik ?? (panel ? "720px" : "32rem") }}
      className={cn(
        "katman m-0 max-h-none max-w-none border border-border bg-card p-0 text-foreground print:hidden",
        panel
          ? "katman-panel ml-auto h-dvh w-full rounded-none border-y-0 border-r-0 bg-background shadow-katman sm:w-[min(100vw,var(--katman-genislik))]"
          : "katman-pencere m-auto w-[min(92vw,var(--katman-genislik))] rounded-katman shadow-katman",
      )}
    >
      {acik && (
        <Baglam.Provider value={baglam}>
          <div className={cn("flex flex-col", panel ? "h-full" : "max-h-[90dvh]")}>
            <header className={cn("flex shrink-0 items-start justify-between gap-3 border-b bg-card px-4 sm:px-6", panel ? "py-3" : "py-3.5", kaydi ? "border-border shadow-[var(--shadow-baslik)]" : "border-transparent sm:border-border")}>
              <div className="min-w-0">
                <h2 id={id} tabIndex={-1} style={{ outline: "none" }} className="truncate text-lg font-semibold tracking-tight">{baslik}</h2>
                {altBaslik && <p className="mt-0.5 truncate text-sm text-muted-foreground">{altBaslik}</p>}
              </div>
              <button type="button" onClick={() => istekKapat()} aria-label={kapatEtiket} title="Çık (Esc)" data-testid={panel ? "panel-kapat" : "pencere-kapat"} className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-kontrol text-muted-foreground hover:bg-muted hover:text-foreground"><X className="size-5" aria-hidden /></button>
            </header>
            <div ref={setSekmeYuva} className="shrink-0 empty:hidden" />
            <div onScroll={(e) => setKaydi(e.currentTarget.scrollTop > 2)} className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6", panel ? "py-4" : "pb-6 pt-1")} data-testid="katman-govde">{children}</div>
            <div ref={setAltYuva} className="shrink-0 empty:hidden" />
          </div>
          <dialog
            ref={onayRef} aria-labelledby={`${id}-onay`} data-testid="katman-kirli-onay"
            onClose={(e) => {
              e.stopPropagation();
              // "close" olayı eşzamansızdır: hızlı Esc'te önceki kapanışın olayı, diyalog yeniden açıldıktan sonra gelir. Yalnız gerçekten kapalıysa durumu sıfırla.
              if (!e.currentTarget.open) setOnay(false);
            }} onCancel={(e) => { e.stopPropagation(); e.preventDefault(); setOnay(false); }}
            className="katman-onay m-auto w-[min(92vw,26rem)] rounded-katman border border-border bg-card p-0 text-foreground shadow-katman"
          >
            {onay && (
              <div className="p-5">
                <h3 id={`${id}-onay`} className="text-base font-semibold">Değişiklikler kaydedilmedi</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">Şimdi kapatırsanız yazdıklarınız kaybolur.</p>
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" data-testid="katman-kirli-kapat" onClick={() => { setOnay(false); kirliAnahtarlar.current.clear(); kirliRef.current = false; istekKapat(true); }} className="inline-flex h-11 items-center justify-center rounded-lg border border-danger/50 bg-card px-4 text-sm font-medium text-danger hover:bg-danger-soft">Kaydetmeden kapat</button>
                  <button type="button" autoFocus data-testid="katman-kirli-don" onClick={() => setOnay(false)} className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">Düzenlemeye dön</button>
                </div>
              </div>
            )}
          </dialog>
        </Baglam.Provider>
      )}
    </dialog>
  );
}
