"use client";
// GD-1: iki seviyeli gider grubu seçici (ana grup -> alt grup, aramalı) + "Grupları yönet" penceresi.
// Gider, tedarikçi ve fatura ekranları aynı bileşeni kullanır. Seçilen değer her zaman ALT grup id'sidir.
import * as React from "react";
import { Pencil, Plus, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { Select } from "@/components/ui/select";
import { Alan } from "@/components/borclandir/ortak";
import { giderGrubuAdlandir, giderGrubuDurum, giderGrubuEkle, giderGruplari } from "@/lib/veri/gider-actions";
import type { GiderGrubuOzet } from "@/lib/veri/gider-yonetim";
import { aramaNormal } from "@/lib/arama-normal";

const kucuk = aramaNormal;

/** Seçilebilir (aktif alt grup + aktif ana grup) alt gruplar. */
export function secilebilirAltGruplar(gruplar: GiderGrubuOzet[]): GiderGrubuOzet[] {
  const anaAktif = new Set(gruplar.filter((g) => !g.ustGrupId && g.aktif).map((g) => g.id));
  return gruplar.filter((g) => g.ustGrupId && g.aktif && anaAktif.has(g.ustGrupId));
}

/** Gruplar yeniden yükleme kancası: sunucudan güncel ağacı çeker. */
export function useGruplar(ilk: GiderGrubuOzet[]) {
  const [gruplar, setGruplar] = React.useState(ilk);
  React.useEffect(() => { setGruplar(ilk); }, [ilk]);
  const yenile = React.useCallback(async () => { const r = await giderGruplari(); if (r.ok) setGruplar(r.gruplar); }, []);
  return { gruplar, yenile };
}

export function GrupSecici({ gruplar, deger, onDegis, id = "g-grup", yonet, kompakt }: {
  gruplar: GiderGrubuOzet[]; deger: string; onDegis: (altId: string) => void; id?: string; yonet?: () => void;
  /** Kendi etiketli kutusu olan formlar için (fatura): yalnız iki liste + arama, etiket sarmalayıcısı yok. */
  kompakt?: boolean;
}) {
  const alt = React.useMemo(() => secilebilirAltGruplar(gruplar), [gruplar]);
  const anaLar = React.useMemo(() => gruplar.filter((g) => !g.ustGrupId && g.aktif && alt.some((a) => a.ustGrupId === g.id)), [gruplar, alt]);
  const [ara, setAra] = React.useState("");
  const secili = alt.find((a) => a.id === deger) ?? null;
  const [anaId, setAnaId] = React.useState(secili?.ustGrupId ?? anaLar[0]?.id ?? "");
  React.useEffect(() => { if (secili && secili.ustGrupId !== anaId) setAnaId(secili.ustGrupId!); }, [secili, anaId]);
  React.useEffect(() => { if (!anaLar.some((a) => a.id === anaId) && anaLar[0]) setAnaId(anaLar[0].id); }, [anaLar, anaId]);

  const q = kucuk(ara.trim());
  const eslesen = (a: GiderGrubuOzet) => !q || kucuk(a.ad).includes(q) || kucuk(a.anaGrupAd ?? "").includes(q);
  const anaGorunen = q ? anaLar.filter((a) => alt.some((x) => x.ustGrupId === a.id && eslesen(x))) : anaLar;
  const altTum = alt.filter((a) => a.ustGrupId === anaId);
  const altGorunen = q && altTum.some(eslesen) ? altTum.filter(eslesen) : altTum;

  function aramaDegis(v: string) {
    setAra(v);
    const t = kucuk(v.trim());
    if (!t) return;
    const hit = alt.filter((a) => kucuk(a.ad).includes(t) || kucuk(a.anaGrupAd ?? "").includes(t));
    if (hit.length > 0 && !hit.some((a) => a.id === deger)) { setAnaId(hit[0]!.ustGrupId!); onDegis(hit[0]!.id); }
  }
  function anaDegis(yeniAna: string) {
    setAnaId(yeniAna);
    const ilk = alt.find((a) => a.ustGrupId === yeniAna);
    if (ilk) onDegis(ilk.id);
  }
  if (kompakt) {
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        <Input id={`${id}-ara`} type="search" autoComplete="off" aria-label="Grup ara" value={ara} onChange={(e) => aramaDegis(e.target.value)} placeholder="Grup ara: asansör, maaş…" className="sm:col-span-2" data-testid="grup-ara" />
        <Select id={`${id}-ana`} aria-label="Ana grup" value={anaId} onChange={(e) => anaDegis(e.target.value)} data-testid="ana-grup">
          {anaGorunen.map((a) => <option key={a.id} value={a.id}>{a.ad}</option>)}
        </Select>
        <Select id={id} aria-label="Alt grup" value={secili?.id ?? ""} onChange={(e) => onDegis(e.target.value)} data-testid="alt-grup">
          {!secili && <option value="">Alt grup seçin…</option>}
          {altGorunen.map((a) => <option key={a.id} value={a.id}>{a.ad}</option>)}
        </Select>
        {yonet && <button type="button" className="min-h-11 text-left text-sm text-primary hover:underline sm:col-span-2" onClick={yonet} data-testid="yeni-grup">Grupları yönet / yeni alt grup ekle</button>}
      </div>
    );
  }
  return (
    <>
      <div className="sm:col-span-2">
        <Alan etiket="Grup ara" htmlFor={`${id}-ara`}>
          <Input id={`${id}-ara`} type="search" autoComplete="off" value={ara} onChange={(e) => aramaDegis(e.target.value)} placeholder="Örn. asansör, maaş, kırtasiye…" data-testid="grup-ara" />
        </Alan>
      </div>
      <Alan etiket="Ana grup" htmlFor={`${id}-ana`}>
        <Select id={`${id}-ana`} value={anaId} onChange={(e) => anaDegis(e.target.value)} data-testid="ana-grup">
          {anaGorunen.map((a) => <option key={a.id} value={a.id}>{a.ad}</option>)}
        </Select>
      </Alan>
      <Alan etiket="Alt grup" htmlFor={id}>
        <div className="flex gap-2">
          <Select id={id} value={secili?.id ?? ""} onChange={(e) => onDegis(e.target.value)} data-testid="alt-grup">
            {!secili && <option value="">Seçin…</option>}
            {altGorunen.map((a) => <option key={a.id} value={a.id}>{a.ad}</option>)}
          </Select>
          {yonet && <Button type="button" variant="outline" className="shrink-0" onClick={yonet} data-testid="yeni-grup"><Plus aria-hidden /> Grupları yönet</Button>}
        </div>
      </Alan>
    </>
  );
}

/** Tedarikçi gibi isteğe bağlı tek alanlı yerler için: optgroup'lu tek liste (ana grup başlık, alt grup seçenek). */
export function GrupListesi({ gruplar, deger, onDegis, id, bos }: { gruplar: GiderGrubuOzet[]; deger: string; onDegis: (v: string) => void; id: string; bos?: string }) {
  const alt = secilebilirAltGruplar(gruplar);
  const anaLar = gruplar.filter((g) => !g.ustGrupId && alt.some((a) => a.ustGrupId === g.id));
  return (
    <Select id={id} value={deger} onChange={(e) => onDegis(e.target.value)}>
      {bos !== undefined && <option value="">{bos}</option>}
      {anaLar.map((a) => <optgroup key={a.id} label={a.ad}>{alt.filter((x) => x.ustGrupId === a.id).map((x) => <option key={x.id} value={x.id}>{x.ad}</option>)}</optgroup>)}
    </Select>
  );
}

export function GrupYonetimi({ acik, kapat, gruplar, yenile, anaSecili, eklendi }: {
  acik: boolean; kapat: () => void; gruplar: GiderGrubuOzet[]; yenile: () => Promise<void>; anaSecili?: string; eklendi?: (g: GiderGrubuOzet) => void;
}) {
  const anaAktifler = gruplar.filter((g) => !g.ustGrupId && g.aktif);
  const [ad, setAd] = React.useState("");
  const [ust, setUst] = React.useState(anaSecili ?? "");
  const [altAd, setAltAd] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const [duzenle, setDuzenle] = React.useState<{ id: string; ad: string } | null>(null);
  React.useEffect(() => { if (acik) { setUst(anaSecili && anaAktifler.some((a) => a.id === anaSecili) ? anaSecili : anaAktifler[0]?.id ?? "__yeni"); setHata(null); } }, [acik]); // eslint-disable-line react-hooks/exhaustive-deps
  const yeniAna = ust === "__yeni";

  function ekle() {
    basla(async () => {
      const r = await giderGrubuEkle(yeniAna ? { ad, altAd } : { ad, ustGrupId: ust });
      if (!r.ok) { setHata(r.hata); return; }
      await yenile();
      eklendi?.(r.grup);
      setAd(""); setAltAd(""); setHata(null); kapat();
    });
  }
  function adlandir() {
    if (!duzenle) return;
    basla(async () => {
      const r = await giderGrubuAdlandir(duzenle);
      if (!r.ok) { setHata(r.hata); return; }
      await yenile(); setDuzenle(null); setHata(null);
    });
  }
  function durum(g: GiderGrubuOzet) {
    basla(async () => {
      const r = await giderGrubuDurum({ id: g.id, aktif: !g.aktif });
      if (!r.ok) { setHata(r.hata); return; }
      await yenile(); setHata(null);
    });
  }
  const satir = (g: GiderGrubuOzet, ana: boolean) => (
    <li key={g.id} data-testid="grup-satir" data-ad={g.ad} data-aktif={g.aktif ? "1" : "0"} className={`flex flex-wrap items-center justify-between gap-2 py-1 ${ana ? "mt-2 font-semibold" : "pl-5 text-sm"}`}>
      {duzenle?.id === g.id ? (
        <span className="flex flex-1 items-center gap-2">
          <Input aria-label="Yeni ad" maxLength={60} autoFocus value={duzenle.ad} onChange={(e) => setDuzenle({ id: g.id, ad: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); adlandir(); } }} data-testid="grup-ad-giris" />
          <Button type="button" size="sm" className="h-11" disabled={bekliyor} onClick={adlandir} data-testid="grup-ad-kaydet">Kaydet</Button>
        </span>
      ) : (
        <>
          <span className={g.aktif ? "" : "text-muted-foreground line-through"}>{g.ad}{!g.aktif && <span className="ml-2 text-xs no-underline">(pasif)</span>}{g.kullanimSayisi > 0 && <span className="ml-2 text-xs font-normal text-muted-foreground">{g.kullanimSayisi} kayıt</span>}</span>
          <span className="inline-flex gap-1">
            <Button type="button" size="sm" variant="outline" className="h-11" aria-label={`${g.ad} adını değiştir`} onClick={() => setDuzenle({ id: g.id, ad: g.ad })} data-testid="grup-adlandir"><Pencil aria-hidden /></Button>
            <Button type="button" size="sm" variant="outline" className="h-11" aria-label={`${g.ad} ${g.aktif ? "pasifleştir" : "etkinleştir"}`} disabled={bekliyor} onClick={() => durum(g)} data-testid="grup-durum"><Power aria-hidden /> {g.aktif ? "Pasifleştir" : "Etkinleştir"}</Button>
          </span>
        </>
      )}
    </li>
  );
  return (
    <Pencere acik={acik} kapat={kapat} baslik="Gider grupları" testid="grup-pencere">
      <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); ekle(); }}>
        <Alan etiket="Grup adı" htmlFor="yg-ad"><Input id="yg-ad" maxLength={60} autoFocus value={ad} onChange={(e) => { setAd(e.target.value); setHata(null); }} placeholder="Örn. Peyzaj ve bahçe" /></Alan>
        <Alan etiket="Nereye eklensin?" htmlFor="yg-ust">
          <Select id="yg-ust" value={ust} onChange={(e) => { setUst(e.target.value); setHata(null); }}>
            {anaAktifler.map((a) => <option key={a.id} value={a.id}>{a.ad} grubunun alt grubu</option>)}
            <option value="__yeni">Yeni ana grup</option>
          </Select>
        </Alan>
        {yeniAna && <Alan etiket="İlk alt grup adı" htmlFor="yg-alt" ipucu="Ana grup en az bir alt grupla açılır; gider alt gruba yazılır."><Input id="yg-alt" maxLength={60} value={altAd} onChange={(e) => { setAltAd(e.target.value); setHata(null); }} /></Alan>}
        {hata && <p role="alert" data-testid="grup-hata" className="text-sm font-medium text-danger">{hata}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={kapat}>Kapat</Button>
          <Button type="submit" disabled={bekliyor} data-testid="grup-kaydet">{bekliyor ? "Ekleniyor…" : "Grubu ekle"}</Button>
        </div>
      </form>
      <div className="mt-4 border-t border-border pt-3">
        <p className="text-sm font-medium">Mevcut gruplar</p>
        <p className="text-xs text-muted-foreground">Silme yok: kullanılmayan grubu pasifleştirin. Pasif grup yeni girişte çıkmaz; eski kayıtlar olduğu gibi kalır.</p>
        <ul className="mt-2 max-h-[40vh] overflow-y-auto pr-1">
          {gruplar.filter((g) => !g.ustGrupId).map((a) => (
            <React.Fragment key={a.id}>{satir(a, true)}{gruplar.filter((x) => x.ustGrupId === a.id).map((x) => satir(x, false))}</React.Fragment>
          ))}
        </ul>
      </div>
    </Pencere>
  );
}
