"use client";
import * as React from "react";
import { ChevronDown, FileSpreadsheet, FileText, Printer, ScrollText, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pencere } from "@/components/ui/pencere";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { hesapOzetiYazdirAdresi, listeYazdirAdresi, xlsxIndir, yazdirSayfasiAc, type ListeYazdirGirdi } from "@/lib/istemci-indir";
import { cn } from "@/lib/utils";

export interface IslemlerGirdi {
  ekran: "daireler" | "cari";
  /** Seçili satırların kimlikleri (daire kodu / cariId / eski kişide kisiId). */
  secili: string[];
  durum?: string; bakiye?: string; arama?: string;
  /** Filtredeki satır sayısı ("Tümünü" kapsamı). */
  filtredeAdet: number;
  /** Eski malik/kiracı sekmesinde hesap özeti yok. */
  hesapOzetiVar: boolean;
  adresEtiketi?: boolean;
  /** Hesap tarihi (yyyy-aa-gg): hesap özeti varsayılan aralığı yıl başı → bugün. */
  bugun: string;
}

/** "İşlemler" açılır menüsü: Excel / PDF / Yazdır (seçilenler ve tümü), seçilenlerin hesap özeti, adres etiketi. */
export function IslemlerMenusu(g: IslemlerGirdi) {
  const [acik, setAcik] = React.useState(false);
  const [ozetAcik, setOzetAcik] = React.useState(false);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [yuk, setYuk] = React.useState(false);
  const kap = React.useRef<HTMLDivElement>(null);
  const dugme = React.useRef<HTMLButtonElement>(null);
  const seciliVar = g.secili.length > 0;

  React.useEffect(() => {
    if (!acik) return;
    const dis = (e: MouseEvent) => { if (!kap.current?.contains(e.target as Node)) setAcik(false); };
    document.addEventListener("mousedown", dis);
    return () => document.removeEventListener("mousedown", dis);
  }, [acik]);
  React.useEffect(() => { if (acik) kap.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus(); }, [acik]);

  function tusla(e: React.KeyboardEvent) {
    if (e.key === "Escape") { setAcik(false); dugme.current?.focus(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const ogeler = [...(kap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];
    const i = ogeler.indexOf(document.activeElement as HTMLElement);
    ogeler[(i + (e.key === "ArrowDown" ? 1 : ogeler.length - 1)) % ogeler.length]?.focus();
  }

  const liste = (ids?: string[]): ListeYazdirGirdi => ({ ekran: g.ekran, ids, durum: g.durum, bakiye: g.bakiye, arama: g.arama });
  async function excel(ids?: string[]) {
    setAcik(false); setMesaj(null); setYuk(true);
    const m = await xlsxIndir("/api/rapor/liste", { ekran: g.ekran, ids, durum: g.durum, bakiye: g.bakiye, arama: g.arama }, `${g.ekran}.xlsx`);
    setYuk(false); if (m) setMesaj(m);
  }
  const yaz = (ids: string[] | undefined, oto: "yazdir" | "pdf") => { setAcik(false); yazdirSayfasiAc(listeYazdirAdresi(liste(ids), oto)); };

  const Oge = ({ ikon, children, onClick, pasif, testid, ipucu }: { ikon: React.ReactNode; children: React.ReactNode; onClick: () => void; pasif?: boolean; testid: string; ipucu?: string }) => (
    <button type="button" role="menuitem" disabled={pasif} onClick={onClick} data-testid={testid} title={pasif ? "Önce listeden satır seçin" : ipucu}
      className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-left text-sm hover:bg-muted focus-visible:bg-muted disabled:cursor-not-allowed disabled:text-muted-foreground disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0">{ikon}{children}</button>
  );
  const Baslik = ({ children }: { children: React.ReactNode }) => <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground" role="presentation">{children}</p>;

  return (
    <div className="relative" ref={kap} onKeyDown={tusla}>
      <Button ref={dugme as never} variant="outline" size="sm" className="max-sm:h-11" onClick={() => setAcik((a) => !a)} aria-haspopup="menu" aria-expanded={acik} data-testid="islemler" disabled={yuk}>
        {yuk ? "Hazırlanıyor…" : "İşlemler"} <ChevronDown className={cn("transition-transform", acik && "rotate-180")} aria-hidden />
      </Button>
      {acik && (
        <div role="menu" aria-label="İşlemler" data-testid="islemler-menu" className="absolute right-0 z-30 mt-1 w-[19rem] max-w-[calc(100vw-2rem)] rounded-[var(--radius-card)] border border-border bg-card p-1.5 shadow-xl">
          <Baslik>Seçilenler {seciliVar ? `(${g.secili.length})` : ""}</Baslik>
          <Oge testid="islem-secilen-excel" ikon={<FileSpreadsheet aria-hidden />} pasif={!seciliVar} onClick={() => excel(g.secili)}>Seçilenleri Excel</Oge>
          <Oge testid="islem-secilen-pdf" ikon={<FileText aria-hidden />} pasif={!seciliVar} onClick={() => yaz(g.secili, "pdf")}>Seçilenleri PDF</Oge>
          <Oge testid="islem-secilen-yazdir" ikon={<Printer aria-hidden />} pasif={!seciliVar} onClick={() => yaz(g.secili, "yazdir")}>Seçilenleri Yazdır</Oge>
          {g.hesapOzetiVar && <Oge testid="islem-hesap-ozeti" ikon={<ScrollText aria-hidden />} pasif={!seciliVar} onClick={() => { setAcik(false); setOzetAcik(true); }}>Seçilenlerin hesap özeti</Oge>}
          <div className="my-1 border-t border-border" role="separator" />
          <Baslik>Tümü ({g.filtredeAdet} kayıt, filtre uygulanmış)</Baslik>
          <Oge testid="islem-tum-excel" ikon={<FileSpreadsheet aria-hidden />} onClick={() => excel(undefined)}>Tümünü Excel</Oge>
          <Oge testid="islem-tum-pdf" ikon={<FileText aria-hidden />} onClick={() => yaz(undefined, "pdf")}>Tümünü PDF</Oge>
          <Oge testid="islem-tum-yazdir" ikon={<Printer aria-hidden />} onClick={() => yaz(undefined, "yazdir")}>Tümünü Yazdır</Oge>
          {g.adresEtiketi && (<><div className="my-1 border-t border-border" role="separator" /><Oge testid="toplu-etiket" ikon={<Tag aria-hidden />} pasif={!seciliVar} onClick={() => { setAcik(false); (document.getElementById("daire-secim") as HTMLFormElement | null)?.requestSubmit(); }}>Seçilenlere adres etiketi</Oge></>)}
        </div>
      )}
      {mesaj && <p role="alert" data-testid="islem-hata" className="absolute right-0 top-full z-20 mt-1 w-64 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning-text shadow">{mesaj}</p>}
      <SecilenlerOzetPenceresi acik={ozetAcik} kapat={() => setOzetAcik(false)} ekran={g.ekran} ids={g.secili} bugun={g.bugun} />
    </div>
  );
}

function SecilenlerOzetPenceresi({ acik, kapat, ekran, ids, bugun }: { acik: boolean; kapat: () => void; ekran: "daireler" | "cari"; ids: string[]; bugun: string }) {
  const [bas, setBas] = React.useState("");
  const [bit, setBit] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [yuk, setYuk] = React.useState(false);
  React.useEffect(() => {
    if (!acik) return;
    setBas(`${bugun.slice(0, 4)}-01-01`); setBit(bugun); setHata(null);
  }, [acik]); // eslint-disable-line react-hooks/exhaustive-deps
  const tur = ekran === "daireler" ? "daire" as const : "cari" as const;
  const gecerli = /^\d{4}-\d{2}-\d{2}$/.test(bas) && /^\d{4}-\d{2}-\d{2}$/.test(bit) && bas <= bit;
  async function excel() { setYuk(true); setHata(null); const m = await xlsxIndir("/api/rapor/hesap-ozeti", { tur, ids, bas, bit }, "hesap-ozeti.xlsx"); setYuk(false); if (m) setHata(m); else kapat(); }
  const yaz = (oto: "yazdir" | "pdf") => { yazdirSayfasiAc(hesapOzetiYazdirAdresi({ tur, ids, bas, bit }, oto)); kapat(); };
  return (
    <Pencere acik={acik} kapat={kapat} baslik={`Hesap özeti · ${ids.length} ${ekran === "daireler" ? "bölüm" : "hesap"}`} testid="hesap-ozeti-pencere">
      <p className="mt-2 text-sm text-muted-foreground">Seçtiğiniz her kayıt için tarih aralığındaki hareketler ve yürüyen bakiye hazırlanır.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <label className="grid gap-1 text-sm font-medium">Başlangıç<TarihAlani value={bas} onChange={(e) => setBas(e.target.value)} className="w-36" aria-label="Başlangıç tarihi" data-testid="ozet-bas" /></label>
        <label className="grid gap-1 text-sm font-medium">Bitiş<TarihAlani value={bit} onChange={(e) => setBit(e.target.value)} className="w-36" aria-label="Bitiş tarihi" data-testid="ozet-bit" /></label>
      </div>
      {!gecerli && bas && bit && <p role="alert" className="mt-2 text-sm text-warning-text">Tarihleri gg.aa.yyyy yazın; başlangıç bitişten sonra olamaz.</p>}
      {hata && <p role="alert" className="mt-2 text-sm text-warning-text">{hata}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={kapat}>Vazgeç</Button>
        <Button variant="outline" onClick={() => yaz("yazdir")} disabled={!gecerli} data-testid="pencere-ozet-yazdir"><Printer aria-hidden /> Yazdır</Button>
        <Button variant="outline" onClick={() => yaz("pdf")} disabled={!gecerli} data-testid="pencere-ozet-pdf"><FileText aria-hidden /> PDF</Button>
        <Button onClick={excel} disabled={!gecerli || yuk} data-testid="pencere-ozet-excel"><FileSpreadsheet aria-hidden /> {yuk ? "Hazırlanıyor…" : "Excel"}</Button>
      </div>
    </Pencere>
  );
}
