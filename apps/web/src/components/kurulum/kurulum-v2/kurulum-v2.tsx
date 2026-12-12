"use client";
// KR-2: Kurulum v2 sihirbazı (4 adım: Site, Kurulum tablosu, Aidat, Özet). Taslak sunucuda (800 ms debounce); localStorage yok.
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CloudOff, FileSpreadsheet, Loader2, Plus, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { cn } from "@/lib/utils";
import { siteKurV2, taslakKaydet, taslakSil, kurulumDosyaDoldur } from "@/lib/veri/kurulum-actions";
import {
  kurulumDogrula, type HucreHata, type KurulumDurumu, type KurulumSatiri, type KurulumV2Ozet, type KurulumDogrulamaSonucu, type TaslakOkuSonuc,
} from "@/lib/veri/kurulum-v2-tipler";
import { AdimSite } from "./adim-site";
import { AdimAidat } from "./adim-aidat";
import { AdimOzet, SitenizHazir } from "./adim-ozet";
import { KurulumTablosu, type SatirBilgi, type TabloKancasi } from "./kurulum-tablosu";
import { KurulumKartlari } from "./kurulum-kartlari";
import {
  SUTUNLAR, TURLER, baslikSatiriMi, blokAdiDegistir, blokSayisiAyarla, durumuToparla, metinDeger, ornekSatirlar, paylariEsitle, satirKodu,
  satirlariSenkronla, saatMetni, sayiBicim, tsvAyristir, varsayilanDurum, yapistirUygula, yeniSatir, type Sutun,
} from "./yardimcilar";

const ADIMLAR = ["Site", "Kurulum tablosu", "Aidat", "Özet"];
const BASLIKLAR = ["Sitenizi tanıtın", "Daireler ve kişiler", "Aidat nasıl alınsın?", "Her şey doğru mu?"];
const ADIM1_ALANLARI = ["ad", "il", "ilce", "adres", "acilisTarihi", "bloklar"];
const ADIM3_ALANLARI = ["aidatKurali", "aidatTutar", "vadeGunu"];

type TaslakGosterge = { tip: "yok" } | { tip: "bekliyor" } | { tip: "kaydedildi"; saat: string } | { tip: "hata"; mesaj: string } | { tip: "cakisma" };
type Vurgu = { tur: "PAY" | "M2" | "HATA"; sadece: boolean; /** girişte alınan satır görüntüsü: satırlar düzeltilirken kaybolmasın */ idx: number[] } | null;
interface DosyaNotu { uyarilar: string[]; hatalar: string[]; yoksayilan: string[]; ozet: string; adet: number }

function useMobil(): boolean {
  return React.useSyncExternalStore(
    (cb) => { const m = window.matchMedia("(max-width: 640px)"); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia("(max-width: 640px)").matches,
    () => false,
  );
}

/**
 * Kurulum sonucu bileşen DIŞINDA tutulur. Site kurulunca sunucu eylemi oturumu/menüyü yeniler ve yerleşim "sitesiz kabuk"tan
 * tam kabuğa geçer; bu, KurulumV2'yi yeniden bağlar (yerel state kaybolur) ve üretim derlemesinde "Siteniz hazır" ekranı hiç görünmezdi.
 */
let kurulumSonucu: KurulumV2Ozet | null = null;
let kurulumSonucuAn = 0;
const sonucOku = () => { if (kurulumSonucu && Date.now() - kurulumSonucuAn > 120_000) kurulumSonucu = null; return kurulumSonucu; }; // eski sonuç sonraki kurulumda görünmesin
const sonucDinleyicileri = new Set<() => void>();
const sonucAbone = (f: () => void) => { sonucDinleyicileri.add(f); return () => { sonucDinleyicileri.delete(f); }; };
const sonucYaz = (s: KurulumV2Ozet) => { kurulumSonucu = s; kurulumSonucuAn = Date.now(); sonucDinleyicileri.forEach((f) => f()); };

export function KurulumV2({ ilk, bugun, sitesiz }: { ilk: TaslakOkuSonuc; bugun: string; sitesiz: boolean }) {
  const router = useRouter();
  const mobil = useMobil();
  const ilkDurum = React.useMemo(() => (ilk.var ? durumuToparla(ilk.taslak.veri, bugun) : varsayilanDurum(bugun)), [ilk, bugun]);
  const [durum, setDurum] = React.useState<KurulumDurumu>(ilkDurum);
  const [adim, setAdim] = React.useState(ilk.var ? Math.min(4, Math.max(1, ilk.taslak.adim || 1)) : 1);
  const sonuc = React.useSyncExternalStore(sonucAbone, sonucOku, () => null);
  const [kurHata, setKurHata] = React.useState("");
  const [kurDog, setKurDog] = React.useState<KurulumDogrulamaSonucu | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const [goster, setGoster] = React.useState(false);
  const [vurgu, setVurgu] = React.useState<Vurgu>(null);
  const [aktif, setAktif] = React.useState<{ r: number; k: Sutun } | null>(null);
  const [bildirim, setBildirim] = React.useState("");
  const [dosyaNotu, setDosyaNotu] = React.useState<DosyaNotu | null>(null);
  const [yapistirOnay, setYapistirOnay] = React.useState<{ r: number; c: number; tsv: string[][]; eklenecek: number } | null>(null);
  const [dosyaOnay, setDosyaOnay] = React.useState<{ satirlar: KurulumSatiri[]; payda?: string; not: DosyaNotu } | null>(null);
  const [silOnay, setSilOnay] = React.useState(false);
  const [silinen, setSilinen] = React.useState<{ r: number; satir: KurulumSatiri } | null>(null);
  const [dosyaYukleniyor, setDosyaYukleniyor] = React.useState(false);
  const [toplu, setToplu] = React.useState<{ k: Sutun; v: string }>({ k: "kat", v: "" });
  const [td, setTd] = React.useState<TaslakGosterge>(ilk.var ? { tip: "kaydedildi", saat: saatMetni(new Date(ilk.taslak.guncellendi)) } : { tip: "yok" });
  const [devamNotu] = React.useState(ilk.var ? `Kaldığınız yerden devam ediyorsunuz (${ADIMLAR[Math.min(4, Math.max(1, ilk.taslak.adim || 1)) - 1]}, ${saatMetni(new Date(ilk.taslak.guncellendi))}).` : !ilk.var && ilk.silindi ? "Önceki taslak süresi dolduğu ya da sürüm uyumsuzluğu nedeniyle silindi; yeni kurulum başlıyor." : "");

  const durumRef = React.useRef(durum); durumRef.current = durum;
  const adimRef = React.useRef(adim); adimRef.current = adim;
  const kirli = React.useRef(false);
  const bitti = React.useRef(sonucOku() !== null);
  const kuruyor = React.useRef(false);
  const guncel = React.useRef<string | undefined>(ilk.var ? ilk.taslak.guncellendi : undefined);
  const kaydediyor = React.useRef(false);
  const tekrar = React.useRef(false);
  const kanca = React.useRef<TabloKancasi | null>(null);
  const baslikRef = React.useRef<HTMLHeadingElement>(null);
  const dosyaRef = React.useRef<HTMLInputElement>(null);

  const degistir = React.useCallback((f: (d: KurulumDurumu) => KurulumDurumu) => { kirli.current = true; setDurum(f); }, []);

  // ---- Taslak (sunucu)
  const kaydet = React.useCallback(async () => {
    if (bitti.current || !kirli.current) return;
    if (kaydediyor.current) { tekrar.current = true; return; }
    kaydediyor.current = true;
    const s = await taslakKaydet({ adim: adimRef.current, veri: durumRef.current, beklenenGuncellendi: guncel.current });
    kaydediyor.current = false;
    if (s.tamam) {
      guncel.current = s.guncellendi;
      setTd({ tip: "kaydedildi", saat: saatMetni() });
      if (tekrar.current) { tekrar.current = false; void kaydet(); }
    } else if (s.cakisma) {
      setTd({ tip: "cakisma" });
    } else if (/^Oturum gerekli/.test(s.mesaj)) {
      // Demo (girişsiz) kullanımda sunucu taslağı yok: sessizce vazgeç, tekrar deneme yok
      kirli.current = false;
      setTd({ tip: "hata", mesaj: "Giriş yapılmadığı için taslak kaydedilmiyor; sayfayı yenilerseniz bilgiler kaybolur." });
    } else {
      setTd({ tip: "hata", mesaj: s.mesaj });
      setTimeout(() => void kaydet(), 8000);
    }
  }, []);
  React.useEffect(() => {
    if (!kirli.current || bitti.current) return;
    setTd((t) => (t.tip === "cakisma" ? t : { tip: "bekliyor" }));
    const z = setTimeout(() => void kaydet(), 800);
    return () => clearTimeout(z);
  }, [durum, adim, kaydet]);

  async function benimkiniKaydet() {
    const s = await taslakKaydet({ adim: adimRef.current, veri: durumRef.current, zorla: true });
    if (s.tamam) { guncel.current = s.guncellendi; setTd({ tip: "kaydedildi", saat: saatMetni() }); } else setTd({ tip: "hata", mesaj: s.mesaj });
  }
  async function taslagiSil() {
    setSilOnay(false);
    await taslakSil();
    kirli.current = false; guncel.current = undefined;
    setDurum(varsayilanDurum(bugun)); setAdim(1); setTd({ tip: "yok" }); setVurgu(null); setDosyaNotu(null); setGoster(false);
  }

  // ---- Doğrulama (saf; sunucu da aynısını yapar)
  const ertelenmis = React.useDeferredValue(durum);
  const dogErtelenmis = React.useMemo(() => kurulumDogrula(ertelenmis, bugun), [ertelenmis, bugun]);
  const dogSon = React.useMemo(() => (adim === 4 ? kurulumDogrula(durum, bugun) : null), [adim, durum, bugun]);
  const dog = dogSon ?? dogErtelenmis;
  const tablo = dog.tablo;
  const gercekSatir = durum.satirlar.filter((s) => !s.ornek).length;

  const bilgiler = React.useMemo(() => {
    const m = new Map<number, SatirBilgi>();
    const ekle = (h: HucreHata, tip: "hata" | "uyari") => {
      if (h.satir < 0 || h.sutun === "genel") return;
      const b = m.get(h.satir) ?? { hata: {}, uyari: {}, anahtar: "" };
      b[tip][h.sutun as Sutun] = h.mesaj;
      m.set(h.satir, b);
    };
    tablo.hatalar.forEach((h) => ekle(h, "hata"));
    tablo.uyarilar.forEach((h) => ekle(h, "uyari"));
    m.forEach((b) => { b.anahtar = JSON.stringify([b.hata, b.uyari]); });
    return m;
  }, [tablo]);
  const hataSatirlari = React.useMemo(() => [...new Set(tablo.hatalar.filter((h) => h.satir >= 0).map((h) => h.satir))].sort((a, b) => a - b), [tablo]);

  // Daire kodlarını tablo satır indekslerine çevirir (hata içeren satırlar "hazır satırlar" listesinde yoktur; bu yüzden ham satırlardan)
  const kodlarIndekse = React.useCallback((kodlar: Set<string>): Set<number> => {
    const k = new Set<number>();
    durum.satirlar.forEach((s, r) => { if (!s.ornek && kodlar.has(satirKodu(s, r))) k.add(r); });
    return k;
  }, [durum.satirlar]);
  const eksikKumesi = React.useMemo(() => {
    if (!vurgu) return null;
    if (vurgu.tur === "HATA") return new Set(hataSatirlari);
    return kodlarIndekse(new Set(vurgu.tur === "PAY" ? tablo.eksikPayDaireler : tablo.eksikM2Daireler));
  }, [vurgu, tablo, hataSatirlari, kodlarIndekse]);
  const vurguKumesi = eksikKumesi;
  const gorunen = React.useMemo(() => {
    const hepsi = durum.satirlar.map((_, i) => i);
    if (!vurgu?.sadece) return hepsi;
    const gor = new Set(vurgu.idx);
    return hepsi.filter((i) => gor.has(i));
  }, [durum.satirlar, vurgu]);
  const blokAdlari = React.useMemo(() => durum.bloklar.map((b) => b.ad.trim()).filter(Boolean), [durum.bloklar]);

  // ---- Tablo işlemleri
  const onDeger = React.useCallback((r: number, k: Sutun, v: string) => {
    degistir((d) => { const s = d.satirlar.slice(); s[r] = { ...s[r]!, [k]: v }; return { ...d, satirlar: s }; });
  }, [degistir]);
  const sonBlok = (d: KurulumDurumu) => metinDeger(d.satirlar.filter((s) => !s.ornek).at(-1)?.blok) || d.bloklar[0]?.ad || "";
  const ornekleriAt = (s: KurulumSatiri[]) => s.filter((x) => !x.ornek);
  const onEkle = React.useCallback((r: number) => {
    degistir((d) => {
      const gercek = d.satirlar[r]?.ornek ? ornekleriAt(d.satirlar) : d.satirlar;
      const konum = d.satirlar[r]?.ornek ? gercek.length : r + 1;
      const s = gercek.slice();
      s.splice(konum, 0, yeniSatir(metinDeger(d.satirlar[r]?.ornek ? sonBlok(d) : d.satirlar[r]?.blok) || sonBlok(d), ""));
      return { ...d, satirlar: s };
    });
  }, [degistir]);
  const onSil = React.useCallback((r: number) => {
    setSilinen({ r, satir: durumRef.current.satirlar[r]! });
    degistir((d) => ({ ...d, satirlar: d.satirlar.filter((_, i) => i !== r) }));
  }, [degistir]);
  React.useEffect(() => { if (!silinen) return; const z = setTimeout(() => setSilinen(null), 8000); return () => clearTimeout(z); }, [silinen]);
  function silmeyiGeriAl() {
    if (!silinen) return;
    const { r, satir } = silinen;
    degistir((d) => { const s = d.satirlar.slice(); s.splice(Math.min(r, s.length), 0, satir); return { ...d, satirlar: s }; });
    setSilinen(null);
  }
  function satirEkleSon(n: number) {
    degistir((d) => {
      let s = ornekleriAt(d.satirlar);
      const blok = sonBlok(d);
      const sonNo = metinDeger(s.at(-1)?.no).trim();
      let sayi = /^\d+$/.test(sonNo) ? Number(sonNo) : null;
      for (let i = 0; i < n; i++) { sayi = sayi === null ? null : sayi + 1; s = [...s, yeniSatir(blok, sayi === null ? "" : String(sayi))]; }
      return { ...d, satirlar: s };
    });
    setTimeout(() => { const son = durumRef.current.satirlar.length - 1; if (son >= 0) kanca.current?.git(son, "no"); }, 80);
  }

  function yapistirUygulaHemen(r: number, c: number, tsv: string[][]) {
    degistir((d) => {
      const taban = d.satirlar[r]?.ornek ? ornekleriAt(d.satirlar) : d.satirlar;
      const bas = d.satirlar[r]?.ornek ? 0 : r;
      return { ...d, satirlar: yapistirUygula(taban, bas, c, tsv, sonBlok(d)).satirlar };
    });
    setBildirim(`${tsv.length} satır yapıştırıldı.`);
  }
  const onYapistir = React.useCallback((r: number, c: number, metin: string) => {
    const tsv = tsvAyristir(metin);
    if (tsv.length && baslikSatiriMi(tsv[0]!)) tsv.shift();
    if (!tsv.length) return;
    const d = durumRef.current;
    const ornekte = !!d.satirlar[r]?.ornek;
    const taban = ornekte ? 0 : r;
    const uzunluk = ornekte ? 0 : d.satirlar.length;
    const eklenecek = Math.max(0, taban + tsv.length - uzunluk);
    if (eklenecek > 0 && !ornekte && d.satirlar.length > 0) setYapistirOnay({ r, c, tsv, eklenecek });
    else yapistirUygulaHemen(r, c, tsv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function duzelt(h: HucreHata) {
    if (h.satir < 0 || h.sutun === "genel") return;
    if (h.duzelt) {
      onDeger(h.satir, "pay", String(h.duzelt.pay));
      degistir((d) => (d.site.payda === undefined || d.site.payda === null || String(d.site.payda).trim() === "" ? { ...d, site: { ...d.site, payda: String(h.duzelt!.payda) } } : d));
    } else if (h.oneri !== undefined) onDeger(h.satir, h.sutun as Sutun, h.oneri);
  }
  const aktifHata = aktif ? (tablo.hatalar.find((h) => h.satir === aktif.r && h.sutun === aktif.k) ?? null) : null;
  const aktifUyari = aktif ? (tablo.uyarilar.find((h) => h.satir === aktif.r && h.sutun === aktif.k) ?? null) : null;

  function paylariEsitleBas() {
    const s = paylariEsitle(durum.satirlar, tablo.payda);
    degistir((d) => ({ ...d, satirlar: s.satirlar, site: { ...d.site, payda: String(s.payda) } }));
    setVurgu(null);
    setBildirim(`Paylar eşitlendi (payda ${sayiBicim(s.payda)})${s.artik ? `; kalan ${s.artik} pay son daireye eklendi` : ""}.`);
  }
  function sutunuDoldur() {
    if (toplu.v.trim() === "") return;
    degistir((d) => ({ ...d, satirlar: d.satirlar.map((s) => (s.ornek ? s : { ...s, [toplu.k]: toplu.v })) }));
    setBildirim(`Tüm satırlarda “${SUTUNLAR.find((x) => x.k === toplu.k)?.kisa}” = ${toplu.v}.`);
  }

  // ---- Excel dosyasından doldur
  async function dosyaSecildi(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setDosyaYukleniyor(true); setBildirim("");
    const fd = new FormData();
    fd.set("dosya", f);
    fd.set("blokAdlari", JSON.stringify(blokAdlari));
    const s = await kurulumDosyaDoldur(fd);
    setDosyaYukleniyor(false);
    if (!s.tamam) { setDosyaNotu({ uyarilar: [], hatalar: [s.mesaj], yoksayilan: [], ozet: "", adet: 0 }); return; }
    const not: DosyaNotu = { uyarilar: s.uyarilar, hatalar: s.hatalar, yoksayilan: s.yoksayilanSutunlar, ozet: s.ozet, adet: s.satirlar.length };
    const mevcutDolu = durum.satirlar.some((x) => !x.ornek && (metinDeger(x.malikAd) || metinDeger(x.pay) || metinDeger(x.m2) || metinDeger(x.malikAcilis) || metinDeger(x.kiraciAd)));
    if (mevcutDolu) setDosyaOnay({ satirlar: s.satirlar, payda: s.payda, not });
    else dosyaUygula(s.satirlar, s.payda, not);
  }
  function dosyaUygula(satirlar: KurulumSatiri[], payda: string | undefined, not: DosyaNotu) {
    degistir((d) => {
      const bilinen = new Set(d.bloklar.map((b) => b.ad.trim()));
      const yeniler = [...new Set(satirlar.map((s) => metinDeger(s.blok).trim()).filter((b) => b && !bilinen.has(b)))];
      const bloklar = [...d.bloklar.filter((b) => b.ad.trim() !== "" || yeniler.length === 0), ...yeniler.map((ad) => ({ ad }))].slice(0, 26);
      return { ...d, bloklar, satirlar, site: payda ? { ...d.site, payda } : d.site };
    });
    setDosyaNotu(not); setDosyaOnay(null);
  }

  // ---- Adım geçişleri
  const adimaGit = (n: number) => { setGoster(false); setAdim(n); setKurHata(""); setKurDog(null); };
  React.useEffect(() => { baslikRef.current?.focus(); window.scrollTo({ top: 0 }); }, [adim]);

  function ileri() {
    if (adim === 1) {
      if (dog.siteHatalari.some((h) => ADIM1_ALANLARI.includes(h.alan))) return setGoster(true);
      degistir((d) => {
        const s = satirlariSenkronla(d);
        return { ...d, satirlar: s.length ? s : ornekSatirlar() };
      });
      return adimaGit(2);
    }
    if (adim === 2) return adimaGit(3);
    if (adim === 3) {
      const kural = durum.aidat.kural;
      const eksik = kural === "ARSA_PAYI" ? tablo.eksikPayDaireler.length : kural === "M2" ? tablo.eksikM2Daireler.length : 0;
      if (dog.siteHatalari.some((h) => ADIM3_ALANLARI.includes(h.alan)) || eksik > 0) return setGoster(true);
      return adimaGit(4);
    }
  }
  function kur() {
    if (kuruyor.current || bekliyor || !dog.gecerli) return;
    kuruyor.current = true;
    setKurHata(""); setKurDog(null);
    basla(async () => {
      try {
        const s = await siteKurV2(durumRef.current);
        if (!s.tamam) { setKurHata(s.mesaj); setKurDog(s.dogrulama ?? null); return; }
        bitti.current = true;
        sonucYaz(s);
      } finally { kuruyor.current = false; }
    });
  }
  const tabloyaDon = (tur: "PAY" | "M2" | "HATA") => {
    const kodlar = new Set(tur === "PAY" ? tablo.eksikPayDaireler : tur === "M2" ? tablo.eksikM2Daireler : []);
    const idx = tur === "HATA" ? hataSatirlari : [...kodlarIndekse(kodlar)];
    setVurgu({ tur, sadece: tur !== "HATA", idx }); adimaGit(2); setTimeout(() => { if (tur === "HATA" && hataSatirlari[0] !== undefined) kanca.current?.git(hataSatirlari[0], "no"); }, 150); };

  if (sonuc) return <SitenizHazir s={sonuc} />;

  const adimHatalari = goster ? dog.siteHatalari.filter((h) => (adim === 1 ? ADIM1_ALANLARI : adim === 3 ? ADIM3_ALANLARI : []).includes(h.alan)) : [];
  const genis = adim === 2;
  const p = tablo.paySaglik;
  const paydaMetni = durum.site.payda === undefined || durum.site.payda === null ? "" : String(durum.site.payda);
  const toplamSorun = tablo.hatalar.length;
  const kodHata = (h: HucreHata) => (h.satir >= 0 ? `${satirKodu(durum.satirlar[h.satir] ?? ({ blok: "", no: "" } as KurulumSatiri), h.satir)} · ${SUTUNLAR.find((x) => x.k === h.sutun)?.kisa ?? ""}` : "Tablo");

  return (
    <div className={cn("space-y-4", !genis ? "mx-auto max-w-3xl" : sitesiz ? "relative left-1/2 w-[min(96vw,1360px)] -translate-x-1/2" : "max-w-none")} data-testid="kurulum-v2">
      <ol className="flex items-center gap-2" aria-label="Adımlar">
        {ADIMLAR.map((ad, i) => {
          const no = i + 1;
          return (
            <li key={ad} className="flex flex-1 items-center gap-2" aria-current={no === adim ? "step" : undefined}>
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold", no < adim ? "bg-success text-white" : no === adim ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                {no < adim ? <Check className="size-4" aria-label="Tamamlandı" /> : no}
              </span>
              <span className={cn("hidden truncate text-sm sm:block", no === adim ? "font-semibold" : "text-muted-foreground")}>{ad}</span>
              {no < ADIMLAR.length && <span className="h-px flex-1 bg-border" aria-hidden />}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm" data-testid="taslak-bar">
        <p data-testid="taslak-durum" role="status" aria-live="polite" className={cn("flex items-center gap-1.5", td.tip === "hata" ? "text-warning-text" : "text-muted-foreground")}>
          {td.tip === "kaydedildi" && <><Check className="size-4 text-success" aria-hidden /> Kaydedildi · {td.saat}</>}
          {td.tip === "bekliyor" && <><Loader2 className="size-4 animate-spin" aria-hidden /> Kaydediliyor…</>}
          {td.tip === "hata" && <><CloudOff className="size-4" aria-hidden /> Kaydedilemedi, tekrar denenecek. {td.mesaj}</>}
          {td.tip === "cakisma" && <><AlertTriangle className="size-4" aria-hidden /> Taslak başka bir sekmede değişti.</>}
          {td.tip === "yok" && "Taslak otomatik kaydedilir."}
        </p>
        {(td.tip === "kaydedildi" || td.tip === "hata" || td.tip === "bekliyor") && <Button variant="ghost" size="sm" onClick={() => setSilOnay(true)} data-testid="taslak-sil"><Trash2 /> Taslağı sil, baştan başla</Button>}
      </div>
      {td.tip === "cakisma" && (
        <div role="alert" data-testid="taslak-cakisma" className="flex flex-wrap items-center gap-2 rounded-lg bg-warning-soft p-3 text-sm text-warning-text">
          <span className="font-medium">Başka sekmede değişti.</span>
          <Button size="sm" variant="outline" onClick={() => location.reload()}>Yeniden yükle</Button>
          <Button size="sm" onClick={benimkiniKaydet}>Benimkini kaydet</Button>
        </div>
      )}
      {devamNotu && <p className="rounded-lg bg-primary-soft px-3 py-2 text-sm text-primary" data-testid="devam-notu">{devamNotu}</p>}

      <Card>
        <CardContent className="space-y-5 p-4 pt-4 sm:p-6">
          <h2 ref={baslikRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">{adim}. adım: {BASLIKLAR[adim - 1]}</h2>

          {adim === 1 && (
            <AdimSite durum={durum} hatalar={adimHatalari} bugun={bugun}
              siteDegistir={(pp) => degistir((d) => ({ ...d, site: { ...d.site, ...pp } }))}
              blokSayisi={(n) => degistir((d) => blokSayisiAyarla(d, n))}
              blokAdi={(i, ad) => degistir((d) => {
                const eski = d.bloklar[i]?.ad.trim() ?? "";
                return { ...d, bloklar: d.bloklar.map((b, j) => (j === i ? { ...b, ad } : b)), satirlar: eski && ad.trim() ? blokAdiDegistir(d.satirlar, eski, ad.trim()) : d.satirlar };
              })}
              blokDaire={(i, n) => degistir((d) => ({ ...d, bloklar: d.bloklar.map((b, j) => (j === i ? { ...b, daireSayisi: n } : b)) }))} />
          )}

          {adim === 2 && (
            <div className="space-y-4" data-testid="adim-2">
              <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="payda" className="block text-sm font-medium">Arsa payı paydası</label>
                  <Input id="payda" data-testid="payda" inputMode="numeric" value={paydaMetni} onChange={(e) => degistir((d) => ({ ...d, site: { ...d.site, payda: e.target.value } }))} placeholder="Örnek: 12000" className="w-36 text-right tabular-nums" />
                </div>
                <p data-testid="pay-ozeti" role="status" aria-live="polite" className={cn("rounded-lg px-3 py-2 text-sm font-medium", p.durum === "ESIT" ? "bg-success-soft text-success-text" : p.durum === "YOK" ? "bg-muted text-muted-foreground" : "bg-warning-soft text-warning-text")}>
                  {p.durum === "YOK" ? "Arsa payı henüz girilmedi." : <>Pay toplamı {sayiBicim(p.toplam)}{p.payda ? ` / ${sayiBicim(p.payda)}` : " (payda girilmedi)"}{p.durum === "EKSIK" ? ` — eksik ${sayiBicim(p.fark)}` : p.durum === "FAZLA" ? ` — fazla ${sayiBicim(-p.fark)}` : p.durum === "ESIT" ? " — eşit" : ""}</>}
                </p>
              </div>

              <div className="flex flex-wrap gap-2" data-testid="tablo-araclari">
                <Button variant="outline" onClick={() => satirEkleSon(1)} data-testid="satir-ekle"><Plus /> Satır ekle</Button>
                {!mobil && <Button variant="outline" onClick={() => satirEkleSon(5)}><Plus /> 5 satır ekle</Button>}
                <Button variant="outline" onClick={() => dosyaRef.current?.click()} disabled={dosyaYukleniyor} data-testid="excel-doldur">{dosyaYukleniyor ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />} Excel dosyasından doldur</Button>
                <input ref={dosyaRef} type="file" accept=".xlsx,.csv" className="sr-only" tabIndex={-1} aria-hidden data-testid="excel-dosya" onChange={dosyaSecildi} />
                {!mobil && (
                  <>
                    <Button variant="outline" onClick={paylariEsitleBas} disabled={gercekSatir === 0} data-testid="paylari-esitle">Payları eşitle</Button>
                    <Button variant="outline" onClick={() => { degistir((d) => ({ ...d, satirlar: d.satirlar.map((s) => (s.ornek ? s : { ...s, tur: "Konut" })) })); }} disabled={gercekSatir === 0}>Tümünü Konut yap</Button>
                  </>
                )}
                {durum.satirlar.some((s) => s.ornek) && <Button variant="ghost" onClick={() => degistir((d) => ({ ...d, satirlar: ornekleriAt(d.satirlar) }))} data-testid="ornek-temizle">Örnekleri temizle</Button>}
              </div>

              {!mobil && gercekSatir > 0 && (
                <div className="flex flex-wrap items-end gap-2 text-sm" data-testid="sutun-doldur">
                  <label className="space-y-1"><span className="block text-xs font-medium text-muted-foreground">Bir sütunu tüm satırlara yaz</span>
                    <select value={toplu.k} onChange={(e) => setToplu((t) => ({ ...t, k: e.target.value as Sutun, v: "" }))} className="h-10 rounded-lg border border-border bg-card px-2">
                      {SUTUNLAR.filter((s) => ["tur", "kat", "m2", "pay", "aidatIstisna"].includes(s.k)).map((s) => <option key={s.k} value={s.k}>{s.kisa}</option>)}
                    </select></label>
                  {toplu.k === "tur"
                    ? <select aria-label="Tür değeri" value={toplu.v} onChange={(e) => setToplu((t) => ({ ...t, v: e.target.value }))} className="h-10 rounded-lg border border-border bg-card px-2"><option value=""></option>{TURLER.map((t) => <option key={t}>{t}</option>)}</select>
                    : <Input aria-label="Yazılacak değer" value={toplu.v} onChange={(e) => setToplu((t) => ({ ...t, v: e.target.value }))} className="h-10 w-32" />}
                  <Button variant="outline" size="sm" onClick={sutunuDoldur} disabled={toplu.v.trim() === ""}>Tümüne yaz</Button>
                </div>
              )}

              {!mobil && <p className="text-xs text-muted-foreground">Excel&apos;den kopyalayıp bir hücreye yapıştırın (Ctrl+V). Sütun sırası: Blok, No, Tür, Kat, m², Pay, Malik (ad, tel, açılış bakiyesi, B/A), Kiracı (ad, tel, açılış bakiyesi, B/A), Aidat istisnası. Oklar, Enter ve Tab ile hücreler arasında gezinebilirsiniz.</p>}

              {bildirim && <p role="status" data-testid="tablo-bildirim" className="rounded-lg bg-primary-soft px-3 py-2 text-sm text-primary">{bildirim}</p>}

              {dosyaNotu && (
                <div className={cn("space-y-1 rounded-lg border p-3 text-sm", dosyaNotu.hatalar.length ? "border-warning/40 bg-warning-soft text-warning-text" : "border-border bg-muted")} data-testid="dosya-notu">
                  <p className="font-semibold">{dosyaNotu.adet > 0 ? `${sayiBicim(dosyaNotu.adet)} satır tabloya dolduruldu. Siteyi kurmak için son adıma kadar ilerleyin.` : "Dosyadan satır alınamadı."}</p>
                  {dosyaNotu.yoksayilan.length > 0 && <p>Alınmayan sütunlar: {dosyaNotu.yoksayilan.join(", ")} (kimlik gibi kişisel bilgiler tabloya alınmaz).</p>}
                  {dosyaNotu.ozet && <p>{dosyaNotu.ozet}</p>}
                  {[...dosyaNotu.uyarilar, ...dosyaNotu.hatalar].slice(0, 8).map((u, i) => <p key={i}>• {u}</p>)}
                  <button type="button" className="text-xs underline" onClick={() => setDosyaNotu(null)}>Kapat</button>
                </div>
              )}

              {vurgu && vurgu.tur !== "HATA" && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg bg-accent-soft p-3 text-sm" data-testid="vurgu-bar">
                  <span className="font-medium">{vurguKumesi?.size ?? 0} dairede {vurgu.tur === "PAY" ? "arsa payı" : "m²"} eksik{vurgu.sadece ? " (yalnız eksikler gösteriliyor)" : ""}.</span>
                  <Button size="sm" variant="outline" onClick={() => setVurgu({ ...vurgu, sadece: !vurgu.sadece })}>{vurgu.sadece ? "Tüm satırları göster" : "Yalnız eksikleri göster"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setVurgu(null)}>Vurguyu kapat</Button>
                </div>
              )}

              {toplamSorun > 0 && (
                <div role="alert" data-testid="sorun-ozeti" className="flex flex-wrap items-center gap-3 rounded-lg bg-danger-soft px-3 py-2 text-sm font-medium text-danger">
                  <span>{hataSatirlari.length} satırda {toplamSorun} sorun.</span>
                  <Button size="sm" variant="outline" onClick={() => (mobil ? undefined : hataSatirlari[0] !== undefined && kanca.current?.git(hataSatirlari[0], (tablo.hatalar.find((h) => h.satir === hataSatirlari[0])?.sutun as Sutun) ?? "no"))} className={cn(mobil && "hidden")} data-testid="ilk-hataya-git">İlkine git</Button>
                </div>
              )}

              {mobil ? (
                <KurulumKartlari satirlar={durum.satirlar} gorunen={gorunen} bilgiler={bilgiler} vurgu={vurguKumesi} kural={durum.aidat.kural} blokAdlari={blokAdlari}
                  onDeger={onDeger} onEkle={onEkle} onSil={onSil} ilkHataSira={hataSatirlari[0] ?? null} />
              ) : (
                <>
                  <KurulumTablosu satirlar={durum.satirlar} gorunen={gorunen} bilgiler={bilgiler} vurgu={vurguKumesi} kural={durum.aidat.kural} blokAdlari={blokAdlari}
                    onDeger={onDeger} onEkle={onEkle} onSil={onSil} onYapistir={onYapistir} onAktif={setAktif} kanca={kanca} />
                  <div className="min-h-10 text-sm" aria-live="polite" data-testid="hucre-mesaji">
                    {(aktifHata || aktifUyari) && (
                      <p className={cn("flex flex-wrap items-center gap-2 rounded-lg px-3 py-2", aktifHata ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning-text")}>
                        <span className="font-medium">{kodHata((aktifHata ?? aktifUyari)!)}: {(aktifHata ?? aktifUyari)!.mesaj}</span>
                        {aktifHata && (aktifHata.duzelt || aktifHata.oneri !== undefined) && (
                          <Button size="sm" variant="outline" onClick={() => duzelt(aktifHata)} data-testid="hucre-duzelt">{aktifHata.duzelt ? `Düzelt: pay ${aktifHata.duzelt.pay}, payda ${aktifHata.duzelt.payda}` : `Düzelt: “${aktifHata.oneri}”`}</Button>
                        )}
                      </p>
                    )}
                  </div>
                  {toplamSorun > 0 && (
                    <details className="rounded-lg border border-border p-3 text-sm" data-testid="sorun-listesi">
                      <summary className="cursor-pointer font-semibold">Sorunların listesi ({toplamSorun})</summary>
                      <ul className="mt-2 space-y-1.5">
                        {tablo.hatalar.slice(0, 40).map((h, i) => (
                          <li key={i} className="flex flex-wrap items-center gap-2">
                            <span><strong>{kodHata(h)}</strong>: {h.mesaj}</span>
                            {h.satir >= 0 && h.sutun !== "genel" && <Button size="sm" variant="ghost" onClick={() => kanca.current?.git(h.satir, h.sutun as Sutun)}>Git</Button>}
                            {(h.duzelt || h.oneri !== undefined) && <Button size="sm" variant="outline" onClick={() => duzelt(h)}>Düzelt</Button>}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </>
              )}

              <div className="space-y-0.5 rounded-lg border border-border p-3 text-xs text-muted-foreground">
                <p className="font-semibold">TASLAK — AVUKAT ONAYI BEKLİYOR</p>
                <p>Girdiğiniz kişi bilgileri (ad, telefon) yalnızca site yönetimi işleri için kullanılır. Kişilerin aydınlatılması yönetici olarak sizin de sorumluluğunuzdadır. Telefon zorunlu değildir; kimlik numarası ve IBAN istenmez.</p>
              </div>
              {silinen && (
                <p role="status" className="flex items-center gap-3 rounded-lg bg-muted px-3 py-2 text-sm" data-testid="silme-bildirimi">Satır silindi. <Button size="sm" variant="outline" onClick={silmeyiGeriAl}><Undo2 /> Geri al</Button></p>
              )}
            </div>
          )}

          {adim === 3 && (
            <AdimAidat durum={durum} tablo={tablo} hatalar={adimHatalari}
              aidatDegistir={(pp) => degistir((d) => ({ ...d, aidat: { ...d.aidat, ...pp } }))}
              tabloyaDon={(tur) => tabloyaDon(tur)}
              sabiteGec={() => degistir((d) => ({ ...d, aidat: { ...d.aidat, kural: "SABIT" } }))}
              esitDagit={paylariEsitleBas} />
          )}

          {adim === 4 && (
            <>
              <AdimOzet durum={durum} dog={dog} tabloyaDon={() => tabloyaDon("HATA")} adimaGit={adimaGit} />
              {kurHata && (
                <div role="alert" data-testid="kur-hata" className="space-y-1 rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger">
                  <p>{kurHata}</p>
                  {kurDog && kurDog.tablo.hatalar.slice(0, 10).map((h, i) => <p key={i} className="font-normal">• {kodHata(h)}: {h.mesaj}</p>)}
                  {kurDog && kurDog.siteHatalari.slice(0, 5).map((h, i) => <p key={`s${i}`} className="font-normal">• {h.mesaj}</p>)}
                </div>
              )}
            </>
          )}

          <div className={cn("flex items-center justify-between gap-3 border-t border-border pt-4", mobil && "sticky bottom-0 -mx-4 -mb-4 bg-card px-4 pb-4")}>
            <Button variant="outline" onClick={() => (adim === 1 ? router.push("/panel") : adimaGit(adim - 1))} disabled={bekliyor || (sitesiz && adim === 1)} data-testid="geri">
              <ArrowLeft /> {adim === 1 ? "Vazgeç" : "Geri"}
            </Button>
            {mobil && td.tip === "kaydedildi" && <span className="text-xs text-muted-foreground">Kaydedildi · {td.saat}</span>}
            {adim < 4 ? (
              <Button onClick={ileri} data-testid="devam">Devam <ArrowRight /></Button>
            ) : (
              <div className="flex flex-col items-end gap-1">
                <Button onClick={kur} disabled={bekliyor || !dog.gecerli} data-testid="kur" className="h-12 px-6 text-base">
                  {bekliyor ? <><Loader2 className="animate-spin" /> Kuruluyor…</> : "Kur"}
                </Button>
                {!dog.gecerli && dog.ilkHata && <p className="max-w-xs text-right text-xs text-danger" data-testid="kur-neden">{dog.ilkHata}</p>}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Pencere acik={!!yapistirOnay} kapat={() => setYapistirOnay(null)} baslik={`${yapistirOnay?.eklenecek ?? 0} yeni satır eklensin mi?`} testid="yapistir-onay">
        <p className="mt-2 text-sm text-muted-foreground">Yapıştırdığınız veri mevcut satırlardan fazla. Eksik satırlar tablonun sonuna eklenir.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setYapistirOnay(null)}>Vazgeç</Button>
          <Button data-testid="yapistir-evet" onClick={() => { const y = yapistirOnay; setYapistirOnay(null); if (y) yapistirUygulaHemen(y.r, y.c, y.tsv); }}>Satırları ekle ve yapıştır</Button>
        </div>
      </Pencere>
      <Pencere acik={!!dosyaOnay} kapat={() => setDosyaOnay(null)} baslik="Tablodaki satırlar değişsin mi?" testid="dosya-onay">
        <p className="mt-2 text-sm text-muted-foreground">Dosyadan {dosyaOnay?.satirlar.length ?? 0} satır geldi. Devam ederseniz tablodaki mevcut {gercekSatir} satır bu verilerle değiştirilir.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDosyaOnay(null)}>Vazgeç</Button>
          <Button data-testid="dosya-evet" onClick={() => dosyaOnay && dosyaUygula(dosyaOnay.satirlar, dosyaOnay.payda, dosyaOnay.not)}>Satırları değiştir</Button>
        </div>
      </Pencere>
      <Pencere acik={silOnay} kapat={() => setSilOnay(false)} baslik="Taslak silinsin mi?" testid="taslak-sil-onay">
        <p className="mt-2 text-sm text-muted-foreground">Girdiğiniz tüm bilgiler silinir ve kurulum baştan başlar. Bu işlem geri alınamaz.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setSilOnay(false)}>Vazgeç</Button>
          <Button data-testid="taslak-sil-evet" onClick={taslagiSil}>Taslağı sil</Button>
        </div>
      </Pencere>
    </div>
  );
}
