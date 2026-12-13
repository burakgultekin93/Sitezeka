"use client";
import { useBirim } from "@/components/birim-baglam";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import { ListeAltBilgi, ListeAraclari, topla, useListe } from "@/components/liste/liste-arac";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { CheckCircle2, Eye, Plus, Printer, Receipt, Search, Trash2, UserRound } from "lucide-react";
import { UstSerit } from "@/components/ortak/ust-serit";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { Select } from "@/components/ui/select";
import { BosDurum } from "@/components/bos-durum";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { Alan } from "@/components/borclandir/ortak";
import { bildir } from "@/components/ortak/bildirim";
import { DuzenleDugmesi } from "@/components/duzenle/duzenle-dugmesi";
import { TahsilatDuzenleFormu } from "@/components/duzenle/tahsilat-duzenle-formu";
import { SilinenlerPaneli } from "@/components/silme/silinenler-paneli";
import { PanelAltCubuk } from "@/components/ortak/katman";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { DuzeltmeDugmesi } from "@/components/duzeltme/duzeltme-dugmesi";
import { DegisiklikIzi } from "@/components/duzeltme/degisiklik-izi";
import { paraBicim, tarihBicim, tutarMetniniCevir } from "@/lib/format";
import { tahsilatIptal, tahsilatKaydet, tahsilatOnizle } from "@/lib/veri/tahsilat-actions";
import type { MakbuzOzet, OdemeYontemi, OdeyenSifat, TahsilatGirdi, TahsilatOnizleme, TahsilatSonuc } from "@/lib/veri/tahsilat";
import { aramaEslesir } from "@/lib/arama-normal";
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const donemYazi = (d: string) => (/^\d{4}-\d{2}$/.test(d) ? `${AYLAR[Number(d.slice(5)) - 1]} ${d.slice(0, 4)}` : d);

function oneriBorcMetni(d: DaireSecenek): string {
  const gelmis = d.vadesiGelmisKurus ?? d.borcKurus;
  const yak = d.yaklasanKurus ?? 0;
  if (gelmis <= 0 && yak <= 0) return "borcu yok";
  const p = [`Borç (vadesi gelmiş) ${paraBicim(gelmis)}`];
  if (yak > 0) p.push(`Yaklaşan ${paraBicim(yak)}`);
  return p.join(" · ");
}
export interface DaireSecenek { kod: string; sakin: string; malik?: string; kiraci?: string | null; borcKurus: number; /** Vadesi gelmiş borç (motor: vadesiGelmisKurus). */ vadesiGelmisKurus?: number; /** Vadesi gelmemiş (motor: yaklasanKurus). */ yaklasanKurus?: number }
export interface KasaSecenek { id: string; ad: string; tur: "KASA" | "BANKA" }

const sifatAdi = (sahibi: string): Record<OdeyenSifat, string> => ({ MALIK: `${sahibi} (malik)`, KIRACI: "Kiracı", DIGER: "Başka biri" });
const YONTEM_ADI: Record<OdemeYontemi, string> = { NAKIT: "Nakit", HAVALE_EFT: "Havale / EFT", KART: "Kart", CEK: "Çek" };

export function TahsilatEkrani({ daireler, kasalar, makbuzlar, bugun, ilkDaire, bekleyenBildirim = 0 }: { daireler: DaireSecenek[]; kasalar: KasaSecenek[]; makbuzlar: MakbuzOzet[]; bugun: string; ilkDaire?: string; bekleyenBildirim?: number }) {
  const b = useBirim();
  const { izinVar } = useYetki();
  const SIFAT_ADI = sifatAdi(`${b.tekil} sahibi`);
  const [durumSuzgec, setDurumSuzgec] = React.useState<"HEPSI" | "AKTIF" | "IPTAL">("HEPSI");
  const ml = useListe(React.useMemo(() => makbuzlar.filter((m) => durumSuzgec === "HEPSI" || m.durum === durumSuzgec), [makbuzlar, durumSuzgec]), (m) => `${m.makbuzNo} ${m.daireKod} ${tarihBicim(m.tarih)}`);
  const ozetler = React.useMemo(() => {
    const ay = bugun.slice(0, 7);
    const gecerli = makbuzlar.filter((m) => m.durum === "AKTIF");
    const buAy = gecerli.filter((m) => m.tarih.slice(0, 7) === ay);
    const iptal = makbuzlar.length - gecerli.length;
    return [
      { etiket: "Bu ay", deger: `${buAy.length} makbuz · ${paraBicim(topla(buAy, (m) => m.tutarKurus))}`, ipucu: `${donemYazi(ay)} içinde kesilen geçerli makbuz sayısı ve toplam tutarı` },
      { etiket: "Geçerli", deger: `${gecerli.length} · ${paraBicim(topla(gecerli, (m) => m.tutarKurus))}`, ipucu: "Listelenen tüm geçerli makbuzların sayısı ve tutarı", ton: "basari" as const },
      ...(iptal > 0 ? [{ etiket: "İptal", deger: String(iptal), ipucu: "İptal edilmiş makbuz sayısı; kayıtlar silinmez, İPTAL damgalı kalır", ton: "uyari" as const }] : []),
    ];
  }, [makbuzlar, bugun]);
  const router = useRouter();
  const yol = usePathname();
  const sp = useSearchParams();
  // DZ-2: daire kodu → daire kartı (?kartDaire=), kişi adı → kişi kartı (?kisi=); katman sayfadaki KartKatmani'nda açılır.
  const kartAc = (anahtar: "kartDaire" | "kisi", deger: string) => { const p = new URLSearchParams(sp.toString()); p.delete("kartDaire"); p.delete("kisi"); p.delete("ds"); p.set(anahtar, deger); router.push(`${yol}?${p}`, { scroll: false }); };
  const ilk = ilkDaire ? daireler.find((d) => d.kod === ilkDaire) : undefined;
  const [arama, setArama] = React.useState(ilk ? ilk.kod : "");
  const [acik, setAcik] = React.useState(false);
  const [secili, setSecili] = React.useState<DaireSecenek | null>(ilk ?? null);
  const [tutar, setTutar] = React.useState("");
  const [tarih, setTarih] = React.useState(bugun);
  const [kasaId, setKasaId] = React.useState(kasalar.find((k) => k.tur === "KASA")?.id ?? kasalar[0]?.id ?? "");
  const [yontem, setYontem] = React.useState<OdemeYontemi>("NAKIT");
  const [sifat, setSifat] = React.useState<OdeyenSifat>("MALIK");
  const [adina, setAdina] = React.useState<"MALIK" | "KIRACI">("MALIK");
  const [aciklama, setAciklama] = React.useState("");
  const [on, setOn] = React.useState<TahsilatOnizleme | null>(null);
  const [sonuc, setSonuc] = React.useState<TahsilatSonuc | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const [iptalHedef, setIptalHedef] = React.useState<MakbuzOzet | null>(null);
  const [iptalMesaj, setIptalMesaj] = React.useState<string | null>(null);
  const listeId = React.useId();
  const sonucRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { if (sonuc) sonucRef.current?.scrollIntoView({ block: "center" }); }, [sonuc]);

  // Aynı kodlu kayıt (ör. iki blok adı aynı koda inen veri) listede iki kez görünmesin; tahsilat zaten koda göre çalışır.
  const tekDaireler = React.useMemo(() => { const m = new Map<string, DaireSecenek>(); for (const d of daireler) if (!m.has(d.kod)) m.set(d.kod, d); return [...m.values()]; }, [daireler]);
  const oneriler = React.useMemo(() => {
    const q = arama.trim();
    if (!q) return tekDaireler.slice().sort((a, b) => b.borcKurus - a.borcKurus).slice(0, 8);
    return tekDaireler.filter((d) => aramaEslesir([d.kod, d.sakin, d.malik, d.kiraci], q)).slice(0, 8);
  }, [arama, tekDaireler]);

  const degisti = () => { setOn(null); setHata(null); };
  function kasaSec(id: string) {
    setKasaId(id);
    const k = kasalar.find((x) => x.id === id);
    if (k) setYontem(k.tur === "BANKA" ? "HAVALE_EFT" : "NAKIT");
    degisti();
  }
  function girdi(): TahsilatGirdi | null {
    if (!secili) { setHata(`Önce ${b.kucukTekil} seçin. ${b.tekil} kodunu (ör. B-7) ya da kişinin adını yazın.`); return null; }
    const t = tutarMetniniCevir(tutar);
    if (t === null || t <= 0) { setHata("Tutarı 1.000,00 gibi yazın."); return null; }
    if (!kasaId) { setHata("Paranın gireceği kasa ya da bankayı seçin."); return null; }
    return { daireKod: secili.kod, tutarKurus: t, tarih, kasaId, odeyenSifat: sifat, adinaOdenen: adina, yontem, aciklama: aciklama.trim() || undefined };
  }
  function onizle() {
    setSonuc(null);
    const g = girdi();
    if (!g) return;
    basla(async () => {
      const s = await tahsilatOnizle(g);
      if (!s.ok) { setHata(s.hata); setOn(null); return; }
      setHata(null); setOn(s.onizleme);
    });
  }
  function kaydet() {
    const g = girdi();
    if (!g) return;
    basla(async () => {
      const s = await tahsilatKaydet(g);
      if (!s.ok) { setHata(s.hata); return; }
      const sn = s.sonuc;
      setSonuc(sn); setOn(null); setHata(null); setTutar(""); setAciklama("");
      sonraYenile(router);
      bildir({
        baslik: "Tahsilat işlendi", nesne: `${g.daireKod} · Makbuz ${sn.makbuzNo}`, tutarKurus: g.tutarKurus,
        baglanti: { href: `/makbuz/${sn.makbuzNo}`, etiket: "Makbuzu aç", yeniSekme: true },
        geriAl: izinVar("kayit.iptal") ? {
          calistir: async () => {
            const r = await tahsilatIptal(sn.odemeId, "Tahsilat, işlem bildiriminden geri alındı");
            if (!r.ok) return { ok: false, hata: r.hata };
            setSonuc(null); sonraYenile(router);
            bildir({ baslik: "Tahsilat geri alındı", nesne: `${g.daireKod} · Makbuz ${sn.makbuzNo}`, aciklama: `Ters fiş no ${r.sonuc.tersFisNo}. Makbuz silinmez, İPTAL damgasıyla kalır.`, testid: "bildirim-geri-alindi" });
            return { ok: true };
          },
        } : undefined,
      });
    });
  }
  function yeni() { setSonuc(null); setSecili(null); setArama(""); setTutar(""); setOn(null); setHata(null); }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {sonuc && (
        <div ref={sonucRef} role="status" data-testid="tahsilat-sonuc" data-makbuz={sonuc.makbuzNo} className="rounded-[var(--radius-card)] border border-success/40 bg-success-soft p-5">
          <p className="flex items-center gap-2 font-semibold text-success-text"><CheckCircle2 className="size-5" aria-hidden /> Tahsilat kaydedildi · Makbuz no {sonuc.makbuzNo}</p>
          <p className="mt-1 text-sm">{paraBicim(sonuc.mahsupToplamKurus)} borca düştü{sonuc.avansKurus > 0 ? `, ${paraBicim(sonuc.avansKurus)} avans olarak hesapta kaldı` : ""}. Kalan borç: {paraBicim(sonuc.kalanBorcKurus)}.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton href={`/makbuz/${sonuc.makbuzNo}`} data-testid="makbuz-ac"><Receipt aria-hidden /> Makbuzu aç ve yazdır</LinkButton>
            <Button variant="outline" onClick={yeni}>Yeni tahsilat</Button>
          </div>
        </div>
      )}

      <section aria-label="Makbuz listesi" data-testid="makbuz-liste">
          {iptalMesaj && <p role="status" data-testid="iptal-sonuc" className="mb-3 rounded-lg border border-border bg-muted p-3 text-sm">{iptalMesaj}</p>}
          {makbuzlar.length === 0 ? <div className="rounded-[var(--radius-card)] border border-border bg-card px-5 py-4"><BosDurum ikon={Receipt} baslik="Henüz tahsilat yok" aciklama="Bir ödeme aldığınızda aşağıdan tutarı girin; makbuz burada listelenir. Banka ekstresinden de eşleştirebilirsiniz." eylem={{ href: "/banka", etiket: "Banka ekstresine git" }} /></div> : (<>
            <UstSerit etiket="Makbuz özeti ve araçlar" ozetler={ozetler} onEk={bekleyenBildirim > 0 ? <Link href="/tahsilat/bildirimler" data-testid="bildirim-baglanti" title="Sakinlerin gönderdiği ödeme bildirimleri onayınızı bekliyor" className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-full border border-primary/30 bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary hover:underline">{bekleyenBildirim} bildirim bekliyor →</Link> : undefined}>
              <ListeAraclari sade liste={ml} aramaYer="Makbuz no ara…" excel={{ baslik: "Makbuzlar", dosya: "makbuzlar", sutunlar: [{ ad: "Makbuz no", tur: "METIN" }, { ad: "Tarih", tur: "TARIH" }, { ad: b.tekil, tur: "METIN" }, { ad: "Tutar", tur: "TUTAR", topla: true }, { ad: "Durum", tur: "METIN" }], satirlar: ml.suzulen.map((m) => [m.makbuzNo, m.tarih, m.daireKod, m.tutarKurus, m.durum === "IPTAL" ? "İptal" : "Geçerli"]) }}>
                <select aria-label="Durum süzgeci" value={durumSuzgec} onChange={(e) => setDurumSuzgec(e.target.value as typeof durumSuzgec)} className="h-11 w-24 rounded-lg border border-border bg-card px-2 text-sm sm:w-auto sm:px-3" data-testid="makbuz-durum">
                  <option value="HEPSI">Tümü</option><option value="AKTIF">Geçerli</option><option value="IPTAL">İptal</option>
                </select>
                <LinkButton href="#yeni-tahsilat" size="sm" className="max-sm:h-11" data-testid="yeni-tahsilat-git" aria-label="Yeni tahsilat"><Plus aria-hidden /> <span className="max-sm:sr-only">Yeni tahsilat</span></LinkButton>
              </ListeAraclari>
            </UstSerit>
            <Card className="overflow-hidden"><KaydirmaliTablo etiket="Tahsilat listesi" ilkSutunSabit>
              <THead><TR className="hover:bg-transparent"><TH>Makbuz no</TH><TH className="hidden md:table-cell">Tarih</TH><TH className="hidden md:table-cell">{b.tekil}</TH><TH className="hidden lg:table-cell">Hesap sahibi</TH><TH align="right">Tutar</TH><TH className="hidden md:table-cell">Durum</TH><TH><span className="sr-only">İşlem</span></TH></TR></THead>
              <TBody>
                {ml.gorunen.map((m) => (
                  <TR key={m.makbuzNo} data-testid="makbuz-satir" data-no={m.makbuzNo} data-durum={m.durum} data-daire={m.daireKod}>
                    <TD><Link href={`/makbuz/${m.makbuzNo}`} className="flex min-h-11 items-center font-medium text-primary hover:underline">{m.makbuzNo}</Link><span className="block text-xs text-muted-foreground md:hidden"><button type="button" data-testid="makbuz-daire-baglanti-mobil" onClick={() => kartAc("kartDaire", m.daireKod)} aria-label={`${m.daireKod} kartını aç`} className="inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline">{m.daireKod}</button> · {tarihBicim(m.tarih)}{m.durum === "IPTAL" ? " · İptal" : ""}</span></TD>
                    <TD className="hidden whitespace-nowrap md:table-cell">{tarihBicim(m.tarih)}</TD>
                    <TD className="hidden md:table-cell"><button type="button" data-testid="makbuz-daire-baglanti" onClick={() => kartAc("kartDaire", m.daireKod)} title="Daire kartını aç" aria-label={`${m.daireKod} kartını aç`} className="inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline">{m.daireKod}</button></TD>
                    <TD className="hidden lg:table-cell">{m.kisiId && m.kisiAd ? <button type="button" data-testid="makbuz-kisi-baglanti" onClick={() => kartAc("kisi", m.kisiId!)} title="Kişi kartını aç" aria-label={`${m.kisiAd} kişi kartını aç`} className="inline-flex min-h-11 items-center text-left text-primary underline-offset-2 hover:underline">{m.kisiAd}</button> : <span className="text-muted-foreground">—</span>}</TD>
                    <TD align="right"><Tutar kurus={m.tutarKurus} tur="notr" className={cn(m.durum === "IPTAL" && "line-through text-muted-foreground")} /></TD>
                    <TD className="hidden md:table-cell">{m.durum === "IPTAL" ? <Badge tone="warning">İptal</Badge> : <Badge tone="success">Geçerli</Badge>}</TD>
                    <TD align="right" className="w-px whitespace-nowrap max-sm:whitespace-normal">
                      <span className="inline-flex items-center justify-end gap-1 max-sm:max-w-[6rem] max-sm:flex-wrap max-sm:justify-end" data-testid="makbuz-eylemler">
                        {m.kisiId && <button type="button" data-testid="makbuz-kisi-karti" onClick={() => kartAc("kisi", m.kisiId!)} aria-label={`${m.kisiAd ?? "Kişi"} kişi kartını aç`} title="Kişi kartı" className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><UserRound className="size-4" aria-hidden /></button>}
                        <LinkButton href={`/makbuz/${m.makbuzNo}`} variant="ghost" size="icon" className="max-sm:hidden" aria-label={`${m.makbuzNo} makbuzunu aç`} title="Makbuzu aç"><Printer aria-hidden /></LinkButton>
                        {m.durum === "AKTIF" && <DuzeltmeDugmesi tur="ODEME" kayitId={m.odemeId} baglam={`${m.daireKod} ${m.makbuzNo}`} kompakt />}
                        <DegisiklikIzi tur="ODEME" kayitId={m.odemeId} baglam={`${m.daireKod} ${m.makbuzNo}`} />
                        {m.durum === "AKTIF" && (
                          <DuzenleDugmesi ozet={`${m.daireKod} · ${m.makbuzNo} · ${paraBicim(m.tutarKurus)}`} testid="tahsilat-duzenle" baslik="Tahsilatı düzenle">
                            {({ kapat }) => <TahsilatDuzenleFormu m={m} daireler={daireler} bugun={bugun} kapat={kapat} />}
                          </DuzenleDugmesi>
                        )}
                        {m.durum === "AKTIF" && izinVar("kayit.iptal") && (
                          <button type="button" data-testid="makbuz-iptal" aria-label={`Sil: ${m.daireKod} · ${m.makbuzNo} · ${paraBicim(m.tutarKurus)}`} title="Sil (makbuz iptal edilir, iz kalır, geri alınabilir)" onClick={() => { setIptalHedef(m); setIptalMesaj(null); }}
                            className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><Trash2 className="size-4" aria-hidden /></button>
                        )}
                      </span>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </KaydirmaliTablo></Card>
            <SilinenlerPaneli tur="TAHSILAT" etiket="tahsilat" testid="silinenler-tahsilat" />
            <div><ListeAltBilgi liste={ml} toplamlar={[{ etiket: "Geçerli makbuz tutarı", kurus: topla(ml.suzulen.filter((m) => m.durum === "AKTIF"), (m) => m.tutarKurus) }]} /></div>
          </>)}
      </section>

      <Card id="yeni-tahsilat" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Yeni tahsilat</CardTitle>
          <CardDescription>Gelen ödemeyi kaydedin. Para, en eski borçtan başlayarak kalemlere düşer; kaydetmeden önce nasıl düşeceğini görürsünüz. “Önizle”de hiçbir şey kaydedilmez.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className="grid gap-1.5">
            <label htmlFor="t-daire" className="text-sm font-medium">{b.tekil} ya da kişi</label>
            <div className="relative max-w-xl">
              <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" aria-hidden />
              <Input id="t-daire" role="combobox" aria-expanded={acik} aria-controls={listeId} aria-autocomplete="list" autoComplete="off" className="pl-9"
                placeholder="Örn. B-7 ya da Karaca" value={arama}
                onFocus={() => setAcik(true)} onBlur={() => setTimeout(() => setAcik(false), 150)}
                onChange={(e) => { setArama(e.target.value); setSecili(null); setAcik(true); degisti(); }}
                onKeyDown={(e) => { if (e.key === "Escape") setAcik(false); if (e.key === "Enter" && acik && oneriler[0] && !secili) { e.preventDefault(); setSecili(oneriler[0]); setArama(oneriler[0].kod); setAcik(false); degisti(); } }} />
              {acik && !secili && (
                <ul id={listeId} role="listbox" aria-label={`${b.tekil} önerileri`} className="absolute z-10 mt-1 max-h-80 w-full overflow-auto rounded-lg border border-border bg-card p-1 shadow-xl">
                  {oneriler.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground">Eşleşen {b.kucukTekil} yok.</li>}
                  {oneriler.map((d) => (
                    <li key={d.kod} role="option" aria-selected={false}>
                      <button type="button" data-testid="daire-oneri" data-daire={d.kod} onMouseDown={(e) => e.preventDefault()}
                        onClick={() => { setSecili(d); setArama(d.kod); setAcik(false); degisti(); }}
                        className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm hover:bg-muted">
                        {d.kod} · {d.sakin} · {oneriBorcMetni(d)}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {secili && (
              <p className="text-sm" data-testid="secili-daire" data-borc={secili.borcKurus}>
                <strong>{secili.kod}</strong> · {secili.sakin} · borç (vadesi gelmiş) <Tutar kurus={secili.vadesiGelmisKurus ?? secili.borcKurus} tur="borc" />{(secili.yaklasanKurus ?? 0) > 0 && <> · Yaklaşan <Tutar kurus={secili.yaklasanKurus ?? 0} tur="notr" /></>}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Alan etiket="Tutar (₺)" htmlFor="t-tutar"><Input id="t-tutar" inputMode="decimal" placeholder="Örn. 1.000,00" value={tutar} onChange={(e) => { setTutar(e.target.value); degisti(); }} /></Alan>
            <Alan etiket="Tahsilat tarihi" htmlFor="t-tarih"><TarihAlani id="t-tarih" max={bugun} value={tarih} onChange={(e) => { setTarih(e.target.value); degisti(); }} /></Alan>
            <Alan etiket="Para nereye girdi?" htmlFor="t-kasa">
              <Select id="t-kasa" value={kasaId} onChange={(e) => kasaSec(e.target.value)}>{kasalar.map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}</Select>
            </Alan>
            <Alan etiket="Ödeme şekli" htmlFor="t-yontem">
              <Select id="t-yontem" value={yontem} onChange={(e) => { setYontem(e.target.value as OdemeYontemi); degisti(); }}>{(Object.keys(YONTEM_ADI) as OdemeYontemi[]).map((y) => <option key={y} value={y}>{YONTEM_ADI[y]}</option>)}</Select>
            </Alan>
            <Alan etiket="Parayı kim ödedi?" htmlFor="t-sifat">
              <Select id="t-sifat" value={sifat} onChange={(e) => { setSifat(e.target.value as OdeyenSifat); degisti(); }}>{(Object.keys(SIFAT_ADI) as OdeyenSifat[]).map((s) => <option key={s} value={s}>{SIFAT_ADI[s]}</option>)}</Select>
            </Alan>
            <Alan etiket="Kimin borcuna sayılsın?" htmlFor="t-adina" ipucu="Kiracı hesabı yoksa seçim malik hesabına yazılır.">
              <Select id="t-adina" value={adina} onChange={(e) => { setAdina(e.target.value as "MALIK" | "KIRACI"); degisti(); }}><option value="MALIK">Malik hesabı</option><option value="KIRACI">Kiracı hesabı</option></Select>
            </Alan>
          </div>
          <Alan etiket="Açıklama (isteğe bağlı)" htmlFor="t-aciklama"><Input id="t-aciklama" maxLength={200} placeholder="Örn. Elden teslim alındı" value={aciklama} onChange={(e) => setAciklama(e.target.value)} className="max-w-xl" /></Alan>

          {hata && <p role="alert" data-testid="tahsilat-hata" className="text-sm font-medium text-danger">{hata}</p>}
          <div className="flex flex-wrap gap-2">
            <Button onClick={onizle} disabled={bekliyor} data-testid="tahsilat-onizle"><Eye aria-hidden /> {bekliyor && !on ? "Hazırlanıyor…" : "Önizle"}</Button>
          </div>
        </CardContent>
      </Card>

      {on && (
        <Card data-testid="tahsilat-onizleme">
          <CardHeader>
            <CardTitle>Önizleme: {on.daireKod} · {on.cariAd}</CardTitle>
            <CardDescription>{on.neden}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {on.kirilim.length === 0 ? <p className="text-sm text-muted-foreground" data-testid="onizleme-avans-notu">{(secili?.yaklasanKurus ?? 0) > 0 ? "Vadesi gelmiş açık borç yok. Vadesi gelmemiş borca avans olarak işlenir; vade gününde düşülür." : "Açık borç yok; tutarın tamamı avans olarak hesapta tutulur."}</p> : (
              <KaydirmaliTablo etiket="Ödemenin dağılımı">
                <THead><TR className="hover:bg-transparent"><TH>Dönem</TH><TH>Kalem</TH><TH>Ne için</TH><TH>Vade</TH><TH align="right">Düşen tutar</TH></TR></THead>
                <TBody>
                  {on.kirilim.map((k, i) => (
                    <TR key={`${k.tahakkukId}-${k.tur}-${i}`} data-testid="onizleme-kirilim">
                      <TD className="whitespace-nowrap">{donemYazi(k.donem)}</TD><TD>{k.kalemAd}</TD>
                      <TD>{k.tur === "TAZMINAT" ? <Badge tone="warning">Gecikme bedeli</Badge> : <Badge tone="neutral">Ana borç</Badge>}</TD>
                      <TD className="whitespace-nowrap">{tarihBicim(k.vade)}</TD>
                      <TD align="right"><Tutar kurus={k.tutarKurus} tur="alacak" /></TD>
                    </TR>
                  ))}
                </TBody>
              </KaydirmaliTablo>
            )}
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div><dt className="text-muted-foreground">Ödenen</dt><dd className="font-semibold" data-testid="onizleme-tutar"><Tutar kurus={on.tutarKurus} tur="notr" /></dd></div>
              <div><dt className="text-muted-foreground">Borca düşen</dt><dd className="font-semibold"><Tutar kurus={on.mahsupToplamKurus} tur="alacak" /></dd></div>
              <div><dt className="text-muted-foreground">Avans (fazla ödeme)</dt><dd className="font-semibold"><Tutar kurus={on.avansKurus} tur="alacak" /></dd></div>
              <div><dt className="text-muted-foreground">Kalan borç</dt><dd className="font-semibold" data-testid="onizleme-kalan" data-kurus={on.kalanBorcKurus}><Tutar kurus={on.kalanBorcKurus} tur="borc" /></dd></div>
            </dl>
            {on.uyarilar.length > 0 && <ul className="list-disc rounded-lg bg-warning-soft p-3 pl-7 text-sm text-warning-text">{on.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>}
            <div><Button variant="accent" onClick={kaydet} disabled={bekliyor} data-testid="tahsilat-kaydet"><Receipt aria-hidden /> {bekliyor ? "Kaydediliyor…" : "Kaydet ve makbuz kes"}</Button></div>
          </CardContent>
        </Card>
      )}

      <IptalPenceresi hedef={iptalHedef} kapat={() => setIptalHedef(null)} bitti={(m) => { setIptalHedef(null); setIptalMesaj(m); sonraYenile(router); }} />
    </div>
  );
}

function IptalPenceresi({ hedef, kapat, bitti }: { hedef: MakbuzOzet | null; kapat: () => void; bitti: (m: string) => void }) {
  const b = useBirim();
  const [gerekce, setGerekce] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  React.useEffect(() => { setGerekce(""); setHata(null); }, [hedef?.makbuzNo]);
  function gonder() {
    if (!hedef) return;
    if (gerekce.trim().length < 3) { setHata("İptal gerekçesini yazın (en az 3 harf)."); return; }
    basla(async () => {
      const s = await tahsilatIptal(hedef.odemeId, gerekce.trim());
      if (!s.ok) { setHata(s.hata); return; }
      bildir({ baslik: "Makbuz iptal edildi", nesne: `${hedef.daireKod} · ${hedef.makbuzNo}`, tutarKurus: hedef.tutarKurus, aciklama: `Kalan borç ${paraBicim(s.sonuc.kalanBorcKurus)} oldu. Ters fiş no ${s.sonuc.tersFisNo}.`, testid: "bildirim-iptal" });
      bitti(`Makbuz ${hedef.makbuzNo} iptal edildi. ${hedef.daireKod} için kalan borç ${paraBicim(s.sonuc.kalanBorcKurus)} oldu (ters fiş no ${s.sonuc.tersFisNo}).`);
    });
  }
  return (
    <Pencere acik={!!hedef} kapat={kapat} baslik="Makbuzu iptal et" testid="iptal-pencere" kirli={gerekce.trim() !== ""}>
      {hedef && (
        <>
          <div className="mt-2 rounded-[var(--radius-card)] border border-border bg-muted/50 p-4">
            <p className="text-sm text-muted-foreground"><strong className="text-foreground">{hedef.makbuzNo}</strong> · {hedef.daireKod}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums" data-testid="iptal-tutar">{paraBicim(hedef.tutarKurus)}</p>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Ödeme geri alınır ve borç yeniden yazılır; ters fiş kesilir. Makbuz silinmez, “İPTAL” damgasıyla kalır. Banka hareketinden gelen ödemeler buradan iptal edilemez.</p>
          <label htmlFor="iptal-gerekce" className="mt-4 block text-sm font-medium">Gerekçe (zorunlu)</label>
          <textarea id="iptal-gerekce" value={gerekce} onChange={(e) => { setGerekce(e.target.value); setHata(null); }} rows={3} placeholder={`Örn. Yanlış ${b.yonelme} girildi`} className="mt-1.5 w-full rounded-lg border border-border bg-card p-3 text-sm" />
          {hata && <p role="alert" data-testid="iptal-hata" className="mt-2 text-sm font-medium text-danger">{hata}</p>}
          <PanelAltCubuk>
            <Button variant="outline" onClick={kapat} disabled={bekliyor} className="sm:mr-auto" data-testid="iptal-vazgec">Vazgeç</Button>
            <Button variant="outline" onClick={gonder} disabled={bekliyor} data-testid="iptal-onayla" className="border-danger/60 text-danger hover:bg-danger-soft">{bekliyor ? "İptal ediliyor…" : "Makbuzu iptal et"}</Button>
          </PanelAltCubuk>
        </>
      )}
    </Pencere>
  );
}
