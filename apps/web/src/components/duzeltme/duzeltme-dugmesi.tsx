"use client";
// KY-F: kayıtların yanındaki "Düzeltme talep et" düğmesi + diyalog. Yalnız talep.olustur izni olup doğrudan düzeltme yetkisi olmayan rol görür.
// Yetki sunucuda ayrıca denetlenir (duzeltmeTalebiOlustur). Hesap yok: tutar metni -> kuruş çevrimi lib/format.tutarMetniniCevir.
import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ClipboardEdit, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { duzeltmeAlanlari, duzeltmeTalebiOlustur } from "@/lib/veri/duzeltme-actions";
import type { AlanTanimi, KayitTuru } from "@/lib/veri/duzeltme";
import { tutarMetniniCevir } from "@/lib/format";
import { KVKK_TALEP_UYARISI, SIFAT_ADI, degerYaz } from "./ortak";
import { useYetki } from "./yetki-baglami";

type Yuk = { ozet: string; alanlar: AlanTanimi[]; engeller: string[]; bekleyenTalepId: string | null };
const GEREKCE_MIN = 10;

export function DuzeltmeDugmesi({ tur, kayitId, baglam, kompakt = false }: { tur: KayitTuru; kayitId: string; /** Ekran okuyucu için: "A-3 tahsilatı" gibi. */ baglam?: string; kompakt?: boolean }) {
  const { talepEdebilir } = useYetki();
  const [acik, setAcik] = React.useState(false);
  if (!talepEdebilir) return null;
  return (
    <>
      <Button type="button" size={kompakt ? "sm" : "default"} variant="outline" data-testid="duzeltme-talep-et" data-tur={tur} data-kayit={kayitId}
        aria-label={`Düzeltme talep et${baglam ? `: ${baglam}` : ""}`} onClick={() => setAcik(true)} className={kompakt ? "h-11" : undefined}>
        <ClipboardEdit aria-hidden /> Düzeltme talep et
      </Button>
      <Pencere acik={acik} kapat={() => setAcik(false)} baslik="Düzeltme talep et" testid="duzeltme-pencere">
        {acik && <Form tur={tur} kayitId={kayitId} kapat={() => setAcik(false)} />}
      </Pencere>
    </>
  );
}

function Form({ tur, kayitId, kapat }: { tur: KayitTuru; kayitId: string; kapat: () => void }) {
  const [yuk, setYuk] = React.useState<Yuk | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [yeni, setYeni] = React.useState<Record<string, string>>({});
  const [gerekce, setGerekce] = React.useState("");
  const [bitti, setBitti] = React.useState(false);
  const [bekliyor, basla] = React.useTransition();

  React.useEffect(() => {
    let iptal = false;
    duzeltmeAlanlari(tur, kayitId).then((r) => { if (iptal) return; if (r.ok) setYuk(r); else setHata(r.hata); });
    return () => { iptal = true; };
  }, [tur, kayitId]);

  function degisenler(): { alan: string; sonra: unknown }[] | string {
    const l: { alan: string; sonra: unknown }[] = [];
    for (const a of yuk?.alanlar ?? []) {
      const ham = (yeni[a.alan] ?? "").trim();
      if (!ham) continue;
      if (a.tip === "KURUS") {
        const k = tutarMetniniCevir(ham);
        if (k === null || k <= 0) return `${a.etiket}: geçerli bir tutar yazın (ör. 1.520,00).`;
        if (k !== a.mevcut) l.push({ alan: a.alan, sonra: k });
      } else if (ham !== String(a.mevcut ?? "")) l.push({ alan: a.alan, sonra: ham });
    }
    return l;
  }
  function gonder() {
    setHata(null);
    const d = degisenler();
    if (typeof d === "string") return setHata(d);
    if (d.length === 0) return setHata("Değiştirmek istediğiniz en az bir alana yeni değer yazın.");
    if (gerekce.trim().length < GEREKCE_MIN) return setHata(`Gerekçeyi yazın (en az ${GEREKCE_MIN} karakter): yönetici neden düzeltildiğini bilmeli.`);
    basla(async () => {
      const r = await duzeltmeTalebiOlustur({ kayitTuru: tur, kayitId, degisiklik: d, gerekce: gerekce.trim() });
      if (!r.ok) return setHata(r.hata);
      setBitti(true);
    });
  }

  if (bitti) {
    return (
      <div className="mt-3 space-y-4" data-testid="duzeltme-sonuc">
        <p className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm text-success-text" role="status"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />Talebiniz yöneticiye iletildi. Kayıt henüz değişmedi; yönetici onaylayınca düzeltilir. Sonucu “Taleplerim” sayfasında görürsünüz.</p>
        <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={kapat}>Kapat</Button><Link href="/duzeltme-talepleri" className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">Taleplerime git</Link></div>
      </div>
    );
  }
  if (!yuk && !hata) return <div role="status" aria-label="Yükleniyor" className="mt-3 space-y-2"><div className="h-6 w-2/3 animate-pulse rounded bg-muted" /><div className="h-24 animate-pulse rounded bg-muted" /></div>;
  if (!yuk) return <div className="mt-3 space-y-3"><p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p><div className="flex justify-end"><Button variant="outline" onClick={kapat}>Kapat</Button></div></div>;

  const engelli = yuk.engeller.length > 0;
  return (
    <div className="mt-2 max-h-[72vh] space-y-4 overflow-y-auto pr-1">
      <p className="text-sm text-muted-foreground" data-testid="duzeltme-ozet">{yuk.ozet}</p>
      {engelli ? (
        <div role="alert" data-testid="duzeltme-engel" className="space-y-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">
          <p className="font-medium">Bu kayıt için şu an talep açılamıyor:</p>
          <ul className="list-disc pl-5">{yuk.engeller.map((e) => <li key={e}>{e}</li>)}</ul>
          {yuk.bekleyenTalepId && <Link href="/duzeltme-talepleri" className="font-semibold underline">Bekleyen talebi gör</Link>}
        </div>
      ) : (
        <>
          <p className="text-sm">Yalnız değişmesi gereken alana yeni değeri yazın; boş bıraktığınız alan değişmez. Kayıt, yönetici onaylayana kadar aynı kalır.</p>
          {tur === "DAIRE_KISI" && (
            <p className="flex items-start gap-2 rounded-lg bg-accent-soft p-3 text-sm" data-testid="kvkk-uyari"><Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>{KVKK_TALEP_UYARISI} <span className="text-xs text-muted-foreground">(TASLAK)</span></span></p>
          )}
          <div className="space-y-3">
            {yuk.alanlar.map((a) => {
              const id = `dz-${a.alan}`;
              return (
                <div key={a.alan} className="space-y-1">
                  <label htmlFor={id} className="text-sm font-medium">{a.etiket}</label>
                  <p className="text-xs text-muted-foreground">Şu an: <span className="font-medium text-foreground">{degerYaz(a.alan, a.mevcut)}</span></p>
                  {a.tip === "SIFAT" ? (
                    <select id={id} data-testid={`alan-${a.alan}`} value={yeni[a.alan] ?? ""} onChange={(e) => setYeni({ ...yeni, [a.alan]: e.target.value })} className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm">
                      <option value="">Değişmesin</option>{Object.entries(SIFAT_ADI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  ) : (
                    <Input id={id} data-testid={`alan-${a.alan}`} type={a.tip === "TARIH" ? "date" : "text"} inputMode={a.tip === "KURUS" ? "decimal" : a.tip === "TELEFON" ? "tel" : undefined}
                      placeholder={a.tip === "KURUS" ? "Yeni tutar, ör. 1.520,00" : "Yeni değer"} value={yeni[a.alan] ?? ""} onChange={(e) => setYeni({ ...yeni, [a.alan]: e.target.value })} />
                  )}
                </div>
              );
            })}
          </div>
          <div className="space-y-1">
            <label htmlFor="dz-gerekce" className="text-sm font-medium">Gerekçe (neden düzeltilmeli?)</label>
            <textarea id="dz-gerekce" data-testid="duzeltme-gerekce" rows={3} value={gerekce} onChange={(e) => setGerekce(e.target.value)} placeholder="Ör. rakamlar yer değiştirmiş, makbuzda 1.520,00 yazıyor"
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm placeholder:text-muted-foreground" aria-describedby="dz-say" />
            <p id="dz-say" className={`text-xs ${gerekce.trim().length >= GEREKCE_MIN ? "text-success-text" : "text-muted-foreground"}`}>{gerekce.trim().length} / en az {GEREKCE_MIN} karakter</p>
          </div>
        </>
      )}
      {hata && <p role="alert" data-testid="duzeltme-hata" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={kapat}>Vazgeç</Button>
        {!engelli && <Button type="button" data-testid="duzeltme-gonder" onClick={gonder} disabled={bekliyor}>{bekliyor ? "Gönderiliyor…" : "Talebi gönder"}</Button>}
      </div>
    </div>
  );
}
