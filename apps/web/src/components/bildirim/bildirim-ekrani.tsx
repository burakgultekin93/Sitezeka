"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertCircle, CheckCircle2, HandCoins, Landmark, Receipt, Search, XCircle } from "lucide-react";
import { BosDurum } from "@/components/bos-durum";
import { Alan } from "@/components/borclandir/ortak";
import { ListeAltBilgi, ListeAraclari, topla, useListe } from "@/components/liste/liste-arac";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { paraBicim, tarihBicim } from "@/lib/format";
import { bildirimOnayla, bildirimReddet } from "@/lib/veri/bildirim-actions";
import { tahsilatOnizle } from "@/lib/veri/tahsilat-actions";
import type { BildirimOnaySonuc, BildirimOzet, EslesmeAdayi, EslesmeOnerisi } from "@/lib/veri/bildirim";
import type { TahsilatOnizleme } from "@/lib/veri/tahsilat";

export interface BildirimKarti { bildirim: BildirimOzet; oneri: EslesmeOnerisi | null }
type Bitmis = { id: string; daireKod: string; tur: "onay"; sonuc: BildirimOnaySonuc } | { id: string; daireKod: string; tur: "red" };

export function BildirimEkrani({ kartlar, yazabilir, hata, kasaId }: { kartlar: BildirimKarti[]; yazabilir: boolean; hata: string | null; kasaId: string }) {
  const router = useRouter();
  const liste = useListe(kartlar, (k) => `${k.bildirim.daireKod} ${k.bildirim.bildiren} ${k.bildirim.not ?? ""} ${tarihBicim(k.bildirim.tarih)}`);
  const [bitenler, setBitenler] = React.useState<Bitmis[]>([]);
  const [onayHedef, setOnayHedef] = React.useState<{ k: BildirimKarti; hareketId?: string } | null>(null);
  const [redHedef, setRedHedef] = React.useState<BildirimKarti | null>(null);
  const [secimler, setSecimler] = React.useState<Record<string, string>>({});

  if (hata) return <div role="alert" className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text"><AlertCircle className="size-5" aria-hidden />{hata}</div>;

  return (
    <div className="grid min-w-0 gap-4 [&>*]:min-w-0">
      {bitenler.map((b) => (
        <div key={b.id} role="status" data-testid="bildirim-sonuc" data-tur={b.tur} data-makbuz={b.tur === "onay" ? b.sonuc.makbuzNo : undefined}
          className={`rounded-[var(--radius-card)] border p-5 ${b.tur === "onay" ? "border-success/40 bg-success-soft" : "border-border bg-muted"}`}>
          {b.tur === "onay" ? (<>
            <p className="flex items-center gap-2 font-semibold text-success-text"><CheckCircle2 className="size-5" aria-hidden /> {b.daireKod} ödemesi onaylandı · Makbuz no {b.sonuc.makbuzNo}</p>
            <p className="mt-1 text-sm">{paraBicim(b.sonuc.mahsupToplamKurus)} borca düştü{b.sonuc.avansKurus > 0 ? `, ${paraBicim(b.sonuc.avansKurus)} avans olarak hesapta kaldı` : ""}. Kalan borç: {paraBicim(b.sonuc.kalanBorcKurus)}.</p>
            <div className="mt-3"><LinkButton href={`/makbuz/${b.sonuc.makbuzNo}`} data-testid="bildirim-makbuz"><Receipt aria-hidden /> Makbuzu aç ve yazdır</LinkButton></div>
          </>) : (
            <p className="flex items-center gap-2 font-medium"><XCircle className="size-5" aria-hidden /> {b.daireKod} bildirimi reddedildi; kuyruktan çıkarıldı.</p>
          )}
        </div>
      ))}

      {!yazabilir && <p role="note" className="rounded-lg bg-muted p-3 text-sm text-muted-foreground" data-testid="salt-okunur">Denetçi rolüyle bildirimleri yalnız görebilirsiniz; onaylamak ve reddetmek yöneticiye aittir.</p>}

      {kartlar.length === 0 ? (
        <BosDurum ikon={HandCoins} baslik="Onay bekleyen bildirim yok" aciklama="Sakinler portaldan “ödedim” bildirimi gönderdiğinde burada görünür." eylem={{ href: "/tahsilat", etiket: "Tahsilata dön" }} />
      ) : (<>
        <ListeAraclari liste={liste} aramaYer="Daire, kişi veya not ara…" eylemsiz />
        <ul className="grid min-w-0 gap-4 [&>*]:min-w-0" data-testid="bildirim-liste">
          {(liste.gorunen as BildirimKarti[]).map((k) => (
            <li key={k.bildirim.id}>
              <Card className="grid gap-4 p-5 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] [&>*]:min-w-0" data-testid="bildirim-kart" data-daire={k.bildirim.daireKod}>
                <div className="grid content-start gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-lg font-semibold">Daire {k.bildirim.daireKod}</p>
                    <Tutar kurus={k.bildirim.tutarKurus} tur="alacak" className="text-lg font-semibold" />
                  </div>
                  <p className="text-sm text-muted-foreground">Ödeme tarihi: {tarihBicim(k.bildirim.tarih)} · Bildiren: {k.bildirim.bildiren}</p>
                  <p className="rounded-lg bg-muted p-3 text-sm">{k.bildirim.not ? `“${k.bildirim.not}”` : "Sakin not bırakmadı."}</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <Button variant="accent" disabled={!yazabilir} onClick={() => setOnayHedef({ k, hareketId: onerilen(k.oneri, secimler[k.bildirim.id]) })} data-testid="bildirim-onayla" aria-label={`${k.bildirim.daireKod} bildirimini onayla`}>Onayla</Button>
                    <Button variant="outline" disabled={!yazabilir} onClick={() => setRedHedef(k)} data-testid="bildirim-reddet" aria-label={`${k.bildirim.daireKod} bildirimini reddet`}>Reddet</Button>
                  </div>
                </div>
                <EslesmeKarti oneri={k.oneri} secili={secimler[k.bildirim.id]} sec={(id) => setSecimler((s) => ({ ...s, [k.bildirim.id]: id }))} />
              </Card>
            </li>
          ))}
        </ul>
        <ListeAltBilgi liste={liste} toplamlar={[{ etiket: "Toplam bildirilen", kurus: topla(kartlar, (k) => k.bildirim.tutarKurus) }]} />
      </>)}

      <OnayPenceresi hedef={onayHedef} kasaId={kasaId} kapat={() => setOnayHedef(null)}
        bitti={(k, sonuc) => { setOnayHedef(null); setBitenler((b) => [{ id: k.bildirim.id, daireKod: k.bildirim.daireKod, tur: "onay", sonuc }, ...b]); sonraYenile(router); }} />
      <RedPenceresi hedef={redHedef} kapat={() => setRedHedef(null)}
        bitti={(k) => { setRedHedef(null); setBitenler((b) => [{ id: k.bildirim.id, daireKod: k.bildirim.daireKod, tur: "red" }, ...b]); sonraYenile(router); }} />
    </div>
  );
}

/** Net eşleşmede otomatik seçili; aday listesinde yalnız yöneticinin seçtiği kullanılır. */
function onerilen(o: EslesmeOnerisi | null, secili?: string): string | undefined {
  if (!o) return undefined;
  if (o.net) return o.net.bankaHareketId;
  return secili || undefined;
}

function EslesmeKarti({ oneri, secili, sec }: { oneri: EslesmeOnerisi | null; secili?: string; sec: (id: string) => void }) {
  if (!oneri) return <div className="rounded-lg border border-border p-4 text-sm text-muted-foreground">Eşleşme önerisi şu an alınamadı. Yine de onaylayabilirsiniz.</div>;
  if (oneri.net) {
    return (
      <div className="rounded-lg border border-success/40 bg-success-soft p-4" data-testid="eslesme-net">
        <p className="flex items-center gap-2 font-semibold text-success-text"><Landmark className="size-4" aria-hidden /> Bankada bulundu: {oneri.net.aciklama}</p>
        <p className="mt-1 text-sm">{tarihBicim(oneri.net.tarih)} · {paraBicim(oneri.net.tutarKurus)}</p>
        <Nedenler a={oneri.net} />
        <p className="mt-2 text-xs text-muted-foreground">Öneridir; onayladığınızda bu banka hareketi ödemeye bağlanır.</p>
      </div>
    );
  }
  if (oneri.adaylar.length > 0) {
    return (
      <fieldset className="rounded-lg border border-warning/40 bg-warning-soft p-4" data-testid="eslesme-aday">
        <legend className="px-1 text-sm font-semibold text-warning-text">Olası banka hareketleri · hangisi bu ödeme?</legend>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 [&>*]:min-w-0">
          {oneri.adaylar.map((a) => (
            <label key={a.bankaHareketId} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg bg-card p-3 text-sm">
              <input type="radio" className="mt-1 size-4" name={`aday-${oneri.bildirimId}`} checked={secili === a.bankaHareketId} onChange={() => sec(a.bankaHareketId)} data-testid="aday-sec" />
              <span className="grid min-w-0 gap-1 break-words"><span className="font-medium">{a.aciklama}</span><span className="text-muted-foreground">{tarihBicim(a.tarih)} · {paraBicim(a.tutarKurus)} · uyum %{a.puan}</span><Nedenler a={a} /></span>
            </label>
          ))}
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg bg-card p-3 text-sm">
            <input type="radio" className="size-4" name={`aday-${oneri.bildirimId}`} checked={!secili} onChange={() => sec("")} /> Hiçbiri; bankada görünmüyor
          </label>
        </div>
      </fieldset>
    );
  }
  return (
    <div className="rounded-lg border border-border bg-muted p-4 text-sm" data-testid="eslesme-yok">
      <p className="flex items-center gap-2 font-semibold"><Search className="size-4" aria-hidden /> Eşleşme bulunamadı</p>
      <p className="mt-1 text-muted-foreground">Bankada henüz görünmüyor; yine de kasaya/bankaya tahsilat olarak onaylayabilirsiniz.</p>
    </div>
  );
}

const Nedenler = ({ a }: { a: EslesmeAdayi }) => <span className="mt-1 flex flex-wrap gap-1.5">{a.nedenler.map((n) => <Badge key={n} tone="success" className="whitespace-normal rounded-lg text-left">{n}</Badge>)}</span>;

function OnayPenceresi({ hedef, kasaId, kapat, bitti }: { hedef: { k: BildirimKarti; hareketId?: string } | null; kasaId: string; kapat: () => void; bitti: (k: BildirimKarti, s: BildirimOnaySonuc) => void }) {
  const [on, setOn] = React.useState<TahsilatOnizleme | null>(null);
  const [yukleniyor, setYukleniyor] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const bid = hedef?.k.bildirim.id;
  React.useEffect(() => {
    setOn(null); setHata(null);
    if (!hedef) return;
    let iptal = false;
    const b = hedef.k.bildirim;
    setYukleniyor(true);
    tahsilatOnizle({ daireKod: b.daireKod, tutarKurus: b.tutarKurus, tarih: b.tarih, kasaId, odeyenSifat: "MALIK", adinaOdenen: "MALIK", yontem: "HAVALE_EFT" }).then((s) => {
      if (iptal) return;
      if (s.ok) setOn(s.onizleme); else setHata(s.hata);
      setYukleniyor(false);
    });
    return () => { iptal = true; };
  }, [bid]); // eslint-disable-line react-hooks/exhaustive-deps

  function onayla() {
    if (!hedef) return;
    basla(async () => {
      const s = await bildirimOnayla(hedef.k.bildirim.id, { bankaHareketId: hedef.hareketId, kasaId: kasaId || undefined });
      if (!s.ok) { setHata(s.hata); return; }
      bitti(hedef.k, s.sonuc);
    });
  }
  const b = hedef?.k.bildirim;
  return (
    <Pencere acik={!!hedef} kapat={kapat} baslik={b ? `Daire ${b.daireKod} · ${paraBicim(b.tutarKurus)} onaylansın mı?` : "Onay"} testid="bildirim-onay-pencere">
      <div className="mt-3 grid gap-3 text-sm">
        <p>{hedef?.hareketId ? "Seçili banka hareketi ödemeye bağlanacak." : "Banka hareketi bağlanmayacak; ödeme bankaya havale/EFT olarak yazılacak."} Onayladığınızda makbuz kesilir.</p>
        {yukleniyor && <p role="status" className="text-muted-foreground">Paranın hangi borçlara düşeceği hesaplanıyor…</p>}
        {on && (
          <div data-testid="onay-ozet" className="grid gap-3">
            <p className="font-medium">Para şu borçlara düşecek ({on.cariAd}):</p>
            {on.kirilim.length === 0 ? <p className="text-muted-foreground">Açık borç yok; tutarın tamamı avans olarak hesapta tutulur.</p> : (
              <Table>
                <THead><TR className="hover:bg-transparent"><TH>Dönem</TH><TH>Kalem</TH><TH align="right">Düşen</TH></TR></THead>
                <TBody>{on.kirilim.map((k, i) => (
                  <TR key={`${k.tahakkukId}-${k.tur}-${i}`}><TD className="whitespace-nowrap">{k.donem}</TD><TD>{k.kalemAd}{k.tur === "TAZMINAT" ? " (gecikme bedeli)" : ""}</TD><TD align="right"><Tutar kurus={k.tutarKurus} tur="alacak" /></TD></TR>
                ))}</TBody>
              </Table>
            )}
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div><dt className="text-muted-foreground">Borca düşen</dt><dd className="font-semibold"><Tutar kurus={on.mahsupToplamKurus} tur="alacak" /></dd></div>
              <div><dt className="text-muted-foreground">Avans</dt><dd className="font-semibold"><Tutar kurus={on.avansKurus} tur="alacak" /></dd></div>
              <div><dt className="text-muted-foreground">Kalan borç</dt><dd className="font-semibold"><Tutar kurus={on.kalanBorcKurus} tur="borc" /></dd></div>
            </dl>
            {on.uyarilar.length > 0 && <ul className="list-disc rounded-lg bg-warning-soft p-3 pl-7 text-warning-text">{on.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>}
          </div>
        )}
        {hata && <p role="alert" className="rounded-lg bg-warning-soft p-3 text-warning-text">{hata}</p>}
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="outline" onClick={kapat} disabled={bekliyor}>Vazgeç</Button>
          <Button variant="accent" onClick={onayla} disabled={bekliyor} data-testid="bildirim-onay-son">{bekliyor ? "Kaydediliyor…" : "Onayla ve makbuz kes"}</Button>
        </div>
      </div>
    </Pencere>
  );
}

function RedPenceresi({ hedef, kapat, bitti }: { hedef: BildirimKarti | null; kapat: () => void; bitti: (k: BildirimKarti) => void }) {
  const [neden, setNeden] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  React.useEffect(() => { setNeden(""); setHata(null); }, [hedef?.bildirim.id]);
  function gonder() {
    if (!hedef) return;
    if (neden.trim().length < 3) { setHata("Reddetme nedenini en az 3 karakterle yazın; sakin bu nedeni görür."); return; }
    basla(async () => {
      const s = await bildirimReddet(hedef.bildirim.id, neden.trim());
      if (!s.ok) { setHata(s.hata); return; }
      bitti(hedef);
    });
  }
  return (
    <Pencere acik={!!hedef} kapat={kapat} baslik={hedef ? `Daire ${hedef.bildirim.daireKod} bildirimini reddet` : "Reddet"} testid="bildirim-red-pencere">
      <div className="mt-3 grid gap-3">
        <p className="text-sm text-muted-foreground">Hiçbir ödeme kaydedilmez. Neden kayda geçer.</p>
        <Alan etiket="Neden" htmlFor="red-neden"><Input id="red-neden" value={neden} onChange={(e) => { setNeden(e.target.value); setHata(null); }} placeholder="Örn. Bankada böyle bir ödeme görünmüyor" data-testid="red-neden" /></Alan>
        {hata && <p role="alert" className="text-sm text-warning-text">{hata}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={kapat} disabled={bekliyor}>Vazgeç</Button>
          <Button variant="accent" onClick={gonder} disabled={bekliyor} data-testid="red-gonder">{bekliyor ? "Kaydediliyor…" : "Reddet"}</Button>
        </div>
      </div>
    </Pencere>
  );
}
