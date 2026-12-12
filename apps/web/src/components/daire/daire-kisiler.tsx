"use client";
import * as React from "react";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { PanelAltCubuk } from "@/components/ortak/yan-panel";
import { varsayilanBaslangic, type DaireDuzenleVeri } from "@/components/daire/daire-duzenle";
import { KisiBilgiFormu } from "@/components/kisi/kisi-bilgi-formu";
import { AdimBasligi, EpostaBaglantisi, HataKutusu, KisiAdiDugmesi, RolRozeti, TelBaglantisi, Yukleniyor } from "@/components/kisi/kisi-ortak";
import { tarihBicim } from "@/lib/format";
import { daireKisiDegistir, daireKiraciCikar, daireMalikCikar, daireMalikEkle } from "@/lib/veri/daire-actions";
import { daireKisiGecmisi, kisiKartiGetir, type DaireKisiGecmisi, type DaireKisiGecmisiSatir, type KisiKartiKisi } from "@/lib/veri/kisi-karti-actions";

type Adim =
  | null
  | { tur: "bilgi"; kisiId: string }
  | { tur: "yeni"; rol: "MALIK" | "KIRACI"; mod: "DEGISTIR" | "EKLE"; degisenKisiId?: string; degisenAd?: string }
  | { tur: "cikar"; rol: "MALIK" | "KIRACI"; kisiId?: string; ad: string };

/** Panel içi adım için yeni kişi formu (alt eylem çubuğu portalla). */
function YeniKisiAdimi({ rol, baslik, bugun, ipucu, mesgul, hata, onKaydet, geri }: { rol: "MALIK" | "KIRACI"; baslik: string; bugun: string; ipucu?: string; mesgul: boolean; hata: string | null; geri: () => void; onKaydet: (v: { ad: string; soyad: string; telefon?: string; baslangic: string }) => void }) {
  const [ad, setAd] = React.useState(""); const [soyad, setSoyad] = React.useState(""); const [tel, setTel] = React.useState(""); const [bas, setBas] = React.useState(bugun);
  const k = rol.toLowerCase();
  return (
    <div>
      <AdimBasligi baslik={baslik} geri={geri} />
      <form id="yeni-kisi-formu" className="grid gap-4" onSubmit={(e) => { e.preventDefault(); onKaydet({ ad: ad.trim(), soyad: soyad.trim(), telefon: tel.trim() || undefined, baslangic: bas }); }}>
        {hata && <HataKutusu testid="duzenle-hata">{hata}</HataKutusu>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">Ad<Input value={ad} onChange={(e) => setAd(e.target.value)} required autoComplete="off" data-testid={`${k}-ad`} /></label>
          <label className="grid gap-1 text-sm font-medium">Soyad<Input value={soyad} onChange={(e) => setSoyad(e.target.value)} required autoComplete="off" data-testid={`${k}-soyad`} /></label>
        </div>
        <label className="grid gap-1 text-sm font-medium">Telefon (isteğe bağlı)<Input value={tel} onChange={(e) => setTel(e.target.value)} inputMode="tel" autoComplete="off" data-testid={`${k}-tel`} /></label>
        <label className="grid gap-1 text-sm font-medium">Başlangıç tarihi<TarihAlani value={bas} onChange={(e) => setBas(e.target.value)} name={`${k}-baslangic`} />{ipucu && <span className="text-xs font-normal text-muted-foreground" data-testid={`${k}-ipucu`}>{ipucu}</span>}</label>
      </form>
      <PanelAltCubuk>
        <Button type="button" variant="outline" onClick={geri} disabled={mesgul} className="max-sm:w-full">Vazgeç</Button>
        <Button type="submit" form="yeni-kisi-formu" disabled={mesgul || !ad.trim() || !soyad.trim() || !bas} data-testid={`${k}-kaydet`} className="max-sm:w-full">{mesgul ? "Kaydediliyor…" : "Kaydet"}</Button>
      </PanelAltCubuk>
    </div>
  );
}

function CikisAdimi({ baslik, aciklama, bugun, mesgul, hata, onKaydet, geri, testid }: { baslik: string; aciklama: string; bugun: string; mesgul: boolean; hata: string | null; geri: () => void; onKaydet: (bitis: string) => void; testid: string }) {
  const [bitis, setBitis] = React.useState(bugun);
  return (
    <div data-testid={testid}>
      <AdimBasligi baslik={baslik} geri={geri} />
      <form id="cikis-formu" className="grid gap-4" onSubmit={(e) => { e.preventDefault(); onKaydet(bitis); }}>
        {hata && <HataKutusu testid="duzenle-hata">{hata}</HataKutusu>}
        <label className="grid gap-1 text-sm font-medium">Çıkış tarihi<TarihAlani value={bitis} onChange={(e) => setBitis(e.target.value)} name="cikis-bitis" /></label>
        <p className="text-sm text-muted-foreground">{aciklama} Kayıt silinmez, geçmişte kalır.</p>
      </form>
      <PanelAltCubuk>
        <Button type="button" variant="outline" onClick={geri} disabled={mesgul} className="max-sm:w-full">Vazgeç</Button>
        <Button type="submit" form="cikis-formu" disabled={mesgul || !bitis} data-testid="cikis-onay" className="max-sm:w-full">{mesgul ? "Kaydediliyor…" : "Çıkışı kaydet"}</Button>
      </PanelAltCubuk>
    </div>
  );
}

/** Daire kartı "Kişiler" sekmesi: aktif malik/kiracılar (iletişim, düzenle/değiştir/çıkar) + altta geçmiş. */
export function KisilerSekmesi({ daireKod, duzenle, bugun, kisiAc, yenile, gecmiseKaydir = 0 }: { gecmiseKaydir?: number; daireKod: string; duzenle?: DaireDuzenleVeri; bugun: string; kisiAc: (kisiId: string) => void; yenile: () => void }) {
  const [sayac, setSayac] = React.useState(0);
  const [gecmis, setGecmis] = React.useState<DaireKisiGecmisi | null>(null);
  const [kisiler, setKisiler] = React.useState<Record<string, KisiKartiKisi>>({});
  const [hata, setHata] = React.useState<string | null>(null);
  const [adim, setAdim] = React.useState<Adim>(null);
  const [mesgul, setMesgul] = React.useState(false);
  const [adimHata, setAdimHata] = React.useState<string | null>(null);
  const [bilgi, setBilgi] = React.useState<{ metin: string; uyari?: string } | null>(null);
  // KS-1: "Eski malikler ve kiracılar" kısayolu geçmiş bölümüne kaydırır (veri yüklenince).
  React.useEffect(() => {
    if (gecmiseKaydir === 0 || !gecmis) return;
    document.querySelector('[data-testid="kisi-gecmis-bolumu"]')?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [gecmiseKaydir, gecmis]);

  React.useEffect(() => {
    let iptal = false;
    (async () => {
      const r = await daireKisiGecmisi(daireKod);
      if (iptal) return;
      if (!r.ok) { setHata(r.hata); return; }
      setHata(null); setGecmis(r.gecmis);
      const ids = [...new Set(r.gecmis.kayitlar.filter((x) => x.aktif).map((x) => x.kisiId))];
      const kartlar = await Promise.all(ids.map((id) => kisiKartiGetir(id)));
      if (iptal) return;
      const harita: Record<string, KisiKartiKisi> = {};
      kartlar.forEach((k, i) => { if (k.ok) harita[ids[i]!] = k.kart.kisi; });
      setKisiler(harita);
    })().catch(() => { if (!iptal) setHata("Kişiler okunamadı. Sayfayı yenileyip tekrar deneyin."); });
    return () => { iptal = true; };
  }, [daireKod, sayac]);

  const duzenleyebilir = !!duzenle;
  const aktif = (gecmis?.kayitlar ?? []).filter((x) => x.aktif);
  const malikler = aktif.filter((x) => x.rol === "MALIK");
  const kiraci = aktif.find((x) => x.rol === "KIRACI");

  async function calistir(is: () => Promise<{ ok: boolean; hata?: string; uyari?: string }>, tamam: string) {
    setMesgul(true); setAdimHata(null);
    try {
      const s = await is();
      if (!s.ok) { setAdimHata(s.hata ?? "İşlem yapılamadı."); return; }
      setBilgi({ metin: tamam, uyari: s.uyari }); setAdim(null); setSayac((n) => n + 1); yenile();
    } catch { setAdimHata("İşlem sırasında bir sorun oluştu. Tekrar deneyin."); } finally { setMesgul(false); }
  }
  const geri = () => { setAdim(null); setAdimHata(null); };
  const ac = (a: Adim) => { setAdimHata(null); setBilgi(null); setAdim(a); };

  if (adim?.tur === "bilgi") {
    const k = kisiler[adim.kisiId];
    if (!k || k.maskeli) return <div><AdimBasligi baslik="Kişi bilgisini düzenle" geri={geri} /><HataKutusu>Bu kişinin bilgilerini düzenleme yetkiniz yok.</HataKutusu></div>;
    return <KisiBilgiFormu kisi={k} geri={geri} kaydedildi={(m) => { setAdim(null); setBilgi({ metin: m }); setSayac((n) => n + 1); yenile(); }} />;
  }
  if (adim?.tur === "yeni" && duzenle) {
    const bas = adim.rol === "MALIK" ? duzenle.malikBaslangic : duzenle.kiraciBaslangic;
    const v = adim.mod === "EKLE" ? { tarih: bugun, ipucu: undefined } : varsayilanBaslangic(bugun, bas);
    const baslik = adim.rol === "MALIK" ? (adim.mod === "EKLE" ? "Yeni hissedar (mevcut malikler kalır)" : adim.degisenAd ? `Yeni malik (${adim.degisenAd} yerine)` : "Yeni malik") : (kiraci ? "Yeni kiracı (eski kiracı geçmişte kalır)" : "Yeni kiracı");
    return <YeniKisiAdimi rol={adim.rol} baslik={baslik} bugun={v.tarih} ipucu={v.ipucu} mesgul={mesgul} hata={adimHata} geri={geri}
      onKaydet={(f) => void calistir(() => {
        const yeniKisi = { ad: f.ad, soyad: f.soyad, telefon: f.telefon };
        if (adim.mod === "EKLE") return daireMalikEkle({ daireId: duzenle.daireId, yeniKisi, baslangic: f.baslangic });
        return daireKisiDegistir({ daireId: duzenle.daireId, rol: adim.rol, yeniKisi, baslangic: f.baslangic, ...(adim.degisenKisiId ? { degisenKisiId: adim.degisenKisiId } : {}) });
      }, adim.mod === "EKLE" ? "Hissedar eklendi." : adim.rol === "MALIK" ? "Malik güncellendi. Eski kayıt geçmişte kalır." : "Kiracı kaydedildi. Eski kayıt geçmişte kalır.")} />;
  }
  if (adim?.tur === "cikar" && duzenle) {
    return <CikisAdimi testid={adim.rol === "MALIK" ? "malik-cikar-form" : "kiraci-cikar-form"} baslik={`${adim.ad} ${adim.rol === "MALIK" ? "maliklikten" : "kiracılıktan"} çıkarılsın mı?`} aciklama={adim.rol === "MALIK" ? "En az bir malik kalmalıdır." : "Daire kiracısız görünür."} bugun={bugun} mesgul={mesgul} hata={adimHata} geri={geri}
      onKaydet={(bitis) => void calistir(() => adim.rol === "MALIK" ? daireMalikCikar({ daireId: duzenle.daireId, kisiId: adim.kisiId!, bitis }) : daireKiraciCikar({ daireId: duzenle.daireId, bitis }), adim.rol === "MALIK" ? "Malik çıkarıldı. Kayıt geçmişte kalır." : "Kiracı çıkışı kaydedildi.")} />;
  }

  if (hata) return <HataKutusu testid="kisiler-hata">{hata}</HataKutusu>;
  if (!gecmis) return <Yukleniyor etiket="Kişiler yükleniyor" />;

  const kisiSatiri = (k: DaireKisiGecmisiSatir) => {
    const bilgiK = kisiler[k.kisiId];
    return (
      <li key={k.daireKisiId} className="grid gap-1 rounded-lg border border-border bg-card px-3 py-2.5" data-testid={k.rol === "MALIK" ? "malik-satir" : "kiraci-satir"}>
        <div className="flex flex-wrap items-center gap-2">
          <KisiAdiDugmesi ad={k.ad} onClick={() => kisiAc(k.kisiId)} testid="kisi-ad" />
          <RolRozeti rol={k.rol} />
          <span className="text-xs tabular-nums text-muted-foreground">{tarihBicim(k.baslangic)} tarihinden beri</span>
        </div>
        <div className="flex flex-wrap gap-x-5 text-sm"><TelBaglantisi telefon={bilgiK?.telefon ?? null} /><EpostaBaglantisi eposta={bilgiK?.eposta ?? null} /></div>
        {duzenleyebilir && (
          <div className="flex flex-wrap gap-2 pt-1">
            {bilgiK && !bilgiK.maskeli && <Button type="button" variant="outline" size="sm" className="max-sm:h-11" onClick={() => ac({ tur: "bilgi", kisiId: k.kisiId })} data-testid="kisi-duzenle" aria-label={`${k.ad} bilgilerini düzenle`}>Düzenle</Button>}
            {k.rol === "MALIK" ? (<>
              <Button type="button" variant="outline" size="sm" className="max-sm:h-11" onClick={() => ac({ tur: "yeni", rol: "MALIK", mod: "DEGISTIR", degisenKisiId: k.kisiId, degisenAd: k.ad })} data-testid="malik-degistir" aria-label={`${k.ad} kaydını değiştir`}>Değiştir</Button>
              <Button type="button" variant="ghost" size="sm" className="max-sm:h-11" disabled={malikler.length < 2} title={malikler.length < 2 ? "En az bir malik kalmalı" : undefined} onClick={() => ac({ tur: "cikar", rol: "MALIK", kisiId: k.kisiId, ad: k.ad })} data-testid="malik-cikar" aria-label={`${k.ad} kaydını çıkar`}>Çıkar</Button>
            </>) : (<>
              <Button type="button" variant="outline" size="sm" className="max-sm:h-11" onClick={() => ac({ tur: "yeni", rol: "KIRACI", mod: "DEGISTIR" })} data-testid="kiraci-degistir">Kiracıyı değiştir</Button>
              <Button type="button" variant="ghost" size="sm" className="max-sm:h-11" onClick={() => ac({ tur: "cikar", rol: "KIRACI", ad: k.ad })} data-testid="kiraci-cikar">Kiracı çıktı</Button>
            </>)}
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="grid gap-5" data-testid="kisiler-sekmesi">
      {bilgi && <div role="status" data-testid="kisiler-bilgi" className="rounded-lg bg-success-soft px-3 py-2.5 text-sm text-success-text">{bilgi.metin}{bilgi.uyari && <span className="mt-1 block rounded bg-warning-soft px-2 py-1 text-warning-text">{bilgi.uyari}</span>}</div>}
      <section aria-label="Malik" className="grid gap-2">
        <h3 className="text-sm font-semibold">{malikler.length > 1 ? "Malikler (hissedarlar)" : "Malik"}</h3>
        {malikler.length === 0 && <p className="text-sm text-muted-foreground">Malik kaydı yok.</p>}
        <ul className="grid gap-2" data-testid="malik-listesi">{malikler.map(kisiSatiri)}</ul>
        {duzenleyebilir && (malikler.length > 0
          ? <div><Button type="button" variant="outline" className="max-sm:w-full" onClick={() => ac({ tur: "yeni", rol: "MALIK", mod: "EKLE" })} data-testid="hissedar-ekle"><Plus aria-hidden /> Hissedar ekle</Button></div>
          : <div><Button type="button" variant="outline" className="max-sm:w-full" onClick={() => ac({ tur: "yeni", rol: "MALIK", mod: "DEGISTIR" })} data-testid="malik-degistir">Malik ekle</Button></div>)}
      </section>
      <section aria-label="Kiracı" className="grid gap-2">
        <h3 className="text-sm font-semibold">Kiracı</h3>
        {kiraci ? <ul className="grid gap-2">{kisiSatiri(kiraci)}</ul> : <p className="text-sm text-muted-foreground" data-testid="kiraci-yok">Kiracı yok.</p>}
        {duzenleyebilir && !kiraci && <div><Button type="button" variant="outline" className="max-sm:w-full" onClick={() => ac({ tur: "yeni", rol: "KIRACI", mod: "DEGISTIR" })} data-testid="kiraci-degistir">Kiracı ekle</Button></div>}
      </section>
      <section aria-label="Geçmiş" className="grid gap-2 border-t border-border pt-4" data-testid="kisi-gecmis-bolumu">
        <h3 className="text-sm font-semibold">Geçmiş</h3>
        <p className="text-xs text-muted-foreground">Eski malik ve kiracılar tarihleriyle; her kaydı kimin, ne zaman değiştirdiği.</p>
        {gecmis.kayitlar.length === 0 && <p className="text-sm text-muted-foreground">Kayıt yok.</p>}
        <ol className="grid gap-2">
          {gecmis.kayitlar.map((k) => (
            <li key={k.daireKisiId} className="rounded-lg border border-border px-3 py-2" data-testid="gecmis-satir" data-aktif={k.aktif}>
              <p className="flex flex-wrap items-center gap-2 text-sm"><KisiAdiDugmesi ad={k.ad} onClick={() => kisiAc(k.kisiId)} testid="gecmis-kisi-ad" /><RolRozeti rol={k.rol} /><span className="tabular-nums text-muted-foreground">{tarihBicim(k.baslangic)} – {k.bitis ? tarihBicim(k.bitis) : "devam ediyor"}</span>{k.aktif ? <Badge tone="success">Şu an</Badge> : <Badge tone="neutral">Eski</Badge>}</p>
              {k.degisiklikler.length > 0 && (
                <ul className="mt-1 grid gap-0.5 text-xs text-muted-foreground">
                  {k.degisiklikler.map((o) => <li key={o.id}><span className="tabular-nums">{o.zamanMetni}</span> · {o.kullaniciAd} · {o.islemEtiket}{o.neden ? ` — ${o.neden}` : ""}</li>)}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
