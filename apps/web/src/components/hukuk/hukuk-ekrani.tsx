"use client";
import { useBirim } from "@/components/birim-baglam";
import { ilkBuyuk } from "@/lib/birim";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import { aramaEslesir } from "@/lib/arama-normal";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertTriangle, CheckCircle2, Download, FileText, Gavel, Info, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Pencere } from "@/components/ui/pencere";
import { BosDurum } from "@/components/bos-durum";
import { Tutar } from "@/components/tutar";
import { cn } from "@/lib/utils";
import { paraBicim, tarihBicim } from "@/lib/format";
import { antetliEvrakHazirla, hukukDurumGuncelle, icraOnBilgiUret, topluIhtarUret } from "@/lib/veri/hukuk-actions";
import type { HukukAsamaKodu, HukukDosyaOzeti, IhtarAdayi, TopluIhtarSonucu } from "@/lib/veri/hukuk";

export const ASAMA: Record<HukukAsamaKodu, { ad: string; tone: "warning" | "primary" | "neutral" | "success" }> = {
  IHTAR: { ad: "İhtar", tone: "primary" },
  ICRA_HAZIRLIK: { ad: "İcra hazırlığı", tone: "warning" },
  ICRADA: { ad: "İcrada", tone: "warning" },
  KAPANDI: { ad: "Kapandı", tone: "neutral" },
};
const SEKMELER = [["adaylar", "İhtar adayları"], ["dosyalar", "Hukuk dosyaları"], ["ceza", "Ceza dosyaları"], ["antetli", "Antetli evrak"]] as const;
type Sekme = (typeof SEKMELER)[number][0];

function Haber({ tur, children, testid }: { tur: "ok" | "hata"; children: React.ReactNode; testid?: string }) {
  return (
    <p role={tur === "hata" ? "alert" : "status"} data-testid={testid ?? "hukuk-bildirim"} className={cn("mb-4 flex items-start gap-2 rounded-lg border px-4 py-3 text-sm", tur === "hata" ? "border-warning/40 bg-warning-soft text-warning-text" : "border-success/30 bg-success-soft text-success-text")}>
      {tur === "hata" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <span>{children}</span>
    </p>
  );
}

export function HukukEkrani({ adaylar, dosyalar, bugun, ilkSekme }: { adaylar: IhtarAdayi[]; dosyalar: HukukDosyaOzeti[]; bugun: string; ilkSekme?: string }) {
  const [sekme, setSekme] = React.useState<Sekme>(SEKMELER.some(([k]) => k === ilkSekme) ? (ilkSekme as Sekme) : "adaylar");
  const [haber, setHaber] = React.useState<{ tur: "ok" | "hata"; metin: string } | null>(null);
  const aidatDosyalari = dosyalar.filter((d) => d.konu !== "CEZA");
  const cezaDosyalari = dosyalar.filter((d) => d.konu === "CEZA");
  const acik = aidatDosyalari.filter((d) => d.asama !== "KAPANDI");
  const cezaAcik = cezaDosyalari.filter((d) => d.asama !== "KAPANDI");
  return (
    <div data-testid="hukuk-ekrani">
      <div role="tablist" aria-label="Hukuk bölümleri" className="mb-5 inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
        {SEKMELER.map(([k, ad]) => (
          <button key={k} role="tab" type="button" aria-selected={sekme === k} onClick={() => { setSekme(k); setHaber(null); }} data-testid={`sekme-${k}`}
            className={cn("h-10 rounded-md px-4 text-sm font-medium", sekme === k ? "bg-card shadow-card" : "text-muted-foreground hover:text-foreground")}>
            {ad}{k === "adaylar" && adaylar.filter((a) => a.gecikmeAy >= 3).length > 0 && <span className="ml-1.5 text-xs text-muted-foreground">({adaylar.filter((a) => a.gecikmeAy >= 3).length})</span>}{k === "dosyalar" && acik.length > 0 && <span className="ml-1.5 text-xs text-muted-foreground">({acik.length})</span>}{k === "ceza" && cezaAcik.length > 0 && <span className="ml-1.5 text-xs text-muted-foreground">({cezaAcik.length})</span>}
          </button>
        ))}
      </div>
      {haber && <Haber tur={haber.tur}>{haber.metin}</Haber>}
      {sekme === "adaylar" && <Adaylar adaylar={adaylar} bugun={bugun} haber={setHaber} />}
      {sekme === "dosyalar" && <Dosyalar dosyalar={aidatDosyalari} haber={setHaber} />}
      {sekme === "ceza" && <Dosyalar dosyalar={cezaDosyalari} haber={setHaber} ceza />}
      {sekme === "antetli" && <Antetli haber={setHaber} />}
    </div>
  );
}

// ------------------------------------------------------------------ ihtar adayları
function Adaylar({ adaylar: tumAdaylar, bugun, haber }: { adaylar: IhtarAdayi[]; bugun: string; haber: (h: { tur: "ok" | "hata"; metin: string } | null) => void }) {
  const b = useBirim();
  const router = useRouter();
  // Varsayılan liste: 3 ay ve üzeri. "Tüm borçlu daireler": ihtar her zaman çekilebilir; 3 ay eşiği yalnız öneridir.
  const [tum, setTum] = React.useState(false);
  const adaylar = tum ? tumAdaylar : tumAdaylar.filter((a) => a.gecikmeAy >= 3);
  // Açık İCRA/hazırlık dosyası olanlar hariç hepsi seçilebilir (sunucu da aynı kuralı uygular).
  const secilebilir = adaylar.filter((a) => !a.hukukDurumu || a.hukukDurumu.asama === "IHTAR");
  const [secili, setSecili] = React.useState<Set<string>>(new Set());
  const [ara, setAra] = React.useState("");
  const gorunenAdaylar = adaylar.filter((a) => aramaEslesir([a.daireKod, a.malikAd], ara));
  const [pencere, setPencere] = React.useState(false);
  const [tarih, setTarih] = React.useState(bugun);
  const [gun, setGun] = React.useState("15");
  const [yontem, setYontem] = React.useState("taahhütlü mektup");
  const [sonuc, setSonuc] = React.useState<TopluIhtarSonucu | null>(null);
  const [bekliyor, basla] = React.useTransition();

  const degistir = (k: string) => setSecili((s) => { const y = new Set(s); if (y.has(k)) y.delete(k); else y.add(k); return y; });
  const hepsi = secilebilir.length > 0 && secili.size === secilebilir.length;

  const uret = () => basla(async () => {
    haber(null);
    const s = await topluIhtarUret([...secili], { tarih, sonOdemeGunu: Number(gun), gonderimYontemi: yontem });
    setPencere(false);
    if (!s.ok) return haber({ tur: "hata", metin: s.hata });
    setSonuc(s.sonuc);
    setSecili(new Set());
    sonraYenile(router);
  });

  if (tumAdaylar.length === 0 && !sonuc) return <BosDurum ikon={Gavel} baslik={`Borçlu ${b.kucukTekil} yok`} aciklama={`Borcu olan ${b.kucukTekil} çıktığında burada listelenir; ihtar her zaman hazırlanabilir.`} />;
  return (
    <div className="space-y-5">
      <p role="note" data-testid="ihtar-bilgi" className="flex items-start gap-2 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span><strong className="text-foreground">Bilgi:</strong> Bazı durumlarda (ör. yönetim planında vade belirliyse) temerrüt için ihtar gerekmeyebilir. Bu yalnızca bilgilendirmedir; ihtarı yine de çekebilirsiniz. Karar sizin, emin değilseniz avukatınıza danışın. (TASLAK, avukat teyidi bekliyor)</span>
      </p>
      {sonuc && <Sonuc sonuc={sonuc} />}
      {tumAdaylar.length > 0 && (
        <section aria-labelledby="aday-baslik" className="rounded-[var(--radius-card)] border border-border bg-card shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
            <div>
              <h2 id="aday-baslik" className="text-base font-semibold">Uzun süredir borcu olanlar</h2>
              <p className="text-sm text-muted-foreground">{tum ? `Borcu olan tüm ${b.kucukCogul}.` : `En eski borcu 3 ay ve üzeri olan ${b.kucukCogul}.`} İhtar çıkarılacakları seçin.</p>
              <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={tum} onChange={(e) => { setTum(e.target.checked); setSecili(new Set()); }} data-testid="ihtar-tum" /> Tüm borçlu {b.cogulBelirtme} göster (3 aydan kısa olanlar dahil)</label>
            </div>
            <Button disabled={secili.size === 0} onClick={() => { haber(null); setPencere(true); }} data-testid="ihtar-hazirla">{secili.size > 0 ? `${secili.size} ${b.kucukTekil} için ihtar hazırla` : "İhtar hazırla"}</Button>
          </div>
          <div className="border-b border-border p-3"><Input type="search" value={ara} onChange={(e) => setAra(e.target.value)} placeholder={`${b.tekil} veya malik adı ara…`} aria-label={`${b.tekil} veya malik adı ara`} className="max-w-sm" data-testid="aday-ara" /></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <caption className="sr-only">İhtar adayı {b.kucukCogul}</caption>
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="w-14 px-4 py-2"><input type="checkbox" className="size-5" aria-label="Tümünü seç" checked={hepsi} onChange={() => setSecili(hepsi ? new Set() : new Set(secilebilir.map((a) => a.daireKod)))} /></th>
                  <th scope="col" className="px-2 py-2 font-medium">{b.tekil}</th><th scope="col" className="px-2 py-2 font-medium">Malik</th><th scope="col" className="px-2 py-2 font-medium">En eski vade</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">Gecikme</th><th scope="col" className="px-2 py-2 text-right font-medium">Anapara</th><th scope="col" className="px-2 py-2 text-right font-medium">Gecikme tazminatı</th><th scope="col" className="px-4 py-2 text-right font-medium">Toplam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {gorunenAdaylar.map((a) => (
                  <tr key={a.daireKod} data-testid="aday-satir" data-daire={a.daireKod}>
                    <td className="px-4 py-2"><input type="checkbox" className="size-5" aria-label={`${a.daireKod} seç`} disabled={!!a.hukukDurumu && a.hukukDurumu.asama !== "IHTAR"} checked={secili.has(a.daireKod)} onChange={() => degistir(a.daireKod)} /></td>
                    <th scope="row" className="px-2 py-2 text-left font-semibold">{a.daireKod}{a.hukukDurumu && <Badge tone={ASAMA[a.hukukDurumu.asama].tone} className="ml-2">{a.icrada ? "İcrada" : "Dosya açık"}</Badge>}</th>
                    <td className="px-2 py-2">{a.malikAd}</td>
                    <td className="px-2 py-2 tabular-nums">{tarihBicim(a.enEskiVade)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{a.gecikmeAy} ay</td>
                    <td className="px-2 py-2 text-right"><Tutar kurus={a.anaparaKurus} tur="borc" /></td>
                    <td className="px-2 py-2 text-right"><Tutar kurus={a.tazminatKurus} tur="borc" /></td>
                    <td className="px-4 py-2 text-right"><Tutar kurus={a.toplamKurus} tur="borc" className="font-semibold" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <Pencere acik={pencere} kapat={() => setPencere(false)} baslik={`${secili.size} ${b.kucukTekil} için ihtar hazırlansın mı?`} testid="ihtar-pencere">
        <p className="mt-2 text-sm text-muted-foreground">Her {b.kucukTekil} için ayrı bir Word belgesi oluşur. Belgeler taslaktır; avukatınız onaylamadan göndermeyin.</p>
        <div className="mt-4 grid gap-3">
          <label className="grid gap-1 text-sm font-medium">İhtar tarihi<TarihAlani value={tarih} onChange={(e) => setTarih(e.target.value)} /></label>
          <label className="grid gap-1 text-sm font-medium">Ödeme için tanınan gün<Input inputMode="numeric" value={gun} onChange={(e) => setGun(e.target.value.replace(/\D/g, ""))} /></label>
          <label className="grid gap-1 text-sm font-medium">Gönderim yöntemi
            <Select value={yontem} onChange={(e) => setYontem(e.target.value)}><option value="taahhütlü mektup">Taahhütlü mektup</option><option value="noter">Noter</option><option value="elden teslim">Elden teslim</option></Select>
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setPencere(false)}>Vazgeç</Button><Button onClick={uret} disabled={bekliyor || !gun} data-testid="ihtar-uret">Belgeleri hazırla</Button></div>
      </Pencere>
    </div>
  );
}

function Sonuc({ sonuc }: { sonuc: TopluIhtarSonucu }) {
  const b = useBirim();
  return (
    <section aria-labelledby="sonuc-baslik" data-testid="ihtar-sonuc" className="rounded-[var(--radius-card)] border border-success/30 bg-card p-4 shadow-card">
      <h2 id="sonuc-baslik" className="flex items-center gap-2 text-base font-semibold"><CheckCircle2 className="size-5 text-success-text" aria-hidden /> {sonuc.belgeler.length} ihtar belgesi hazır</h2>
      <ul className="mt-3 divide-y divide-border">
        {sonuc.belgeler.map((b) => (
          <li key={b.belgeId} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="text-sm"><strong>{b.daireKod}</strong> · {b.ihtarNo} · {paraBicim(b.toplamKurus)}{b.uyarilar.length > 0 && <span className="block text-xs text-muted-foreground">{b.uyarilar.join(" · ")}</span>}</span>
            <a href={b.indirUrl} download data-testid="ihtar-indir" className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-medium text-primary hover:bg-muted"><Download className="size-4" aria-hidden /> {b.dosyaAd}</a>
          </li>
        ))}
      </ul>
      {sonuc.atlanan.length > 0 && <p className="mt-2 text-sm text-warning-text">Atlanan: {sonuc.atlanan.map((a) => `${a.daireKod} (${a.neden})`).join("; ")}</p>}
      {sonuc.birlesikUrl && (
        <div className="mt-4 rounded-lg bg-muted p-3">
          <p className="flex items-start gap-2 text-sm"><ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning-text" aria-hidden /> <span><strong>Yalnız yönetici içindir.</strong> Birleşik dosyada birden çok kişinin borç bilgisi bulunur; başkalarına göndermeyin. {ilkBuyuk(b.cogulYonelme)} ayrı ayrı belgeleri verin.</span></p>
          <a href={sonuc.birlesikUrl} download data-testid="ihtar-birlesik" className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-muted"><Download className="size-4" aria-hidden /> Hepsini tek dosyada indir</a>
        </div>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ hukuk dosyaları
function Dosyalar({ dosyalar, haber, ceza = false }: { dosyalar: HukukDosyaOzeti[]; haber: (h: { tur: "ok" | "hata"; metin: string } | null) => void; ceza?: boolean }) {
  const b = useBirim();
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const [islem, setIslem] = React.useState<{ dosya: HukukDosyaOzeti; hedef: "ICRADA" | "KAPANDI" } | null>(null);
  const [not, setNot] = React.useState("");
  const [avukat, setAvukat] = React.useState("");

  const icraOn = (d: HukukDosyaOzeti) => basla(async () => {
    haber(null);
    const s = await icraOnBilgiUret(d.id);
    if (!s.ok) return haber({ tur: "hata", metin: s.hata });
    haber({ tur: "ok", metin: `${d.daireKod} için icra ön bilgi formu hazırlandı. Dosya satırından indirebilirsiniz; avukata iletilecek taslaktır.` });
    sonraYenile(router);
  });
  const guncelle = () => basla(async () => {
    if (!islem) return;
    const s = await hukukDurumGuncelle(islem.dosya.id, islem.hedef, not.trim(), avukat.trim() || undefined);
    if (!s.ok) { haber({ tur: "hata", metin: s.hata }); return setIslem(null); }
    haber({ tur: "ok", metin: islem.hedef === "ICRADA" ? `${islem.dosya.daireKod} icrada olarak işaretlendi.` : `${islem.dosya.daireKod} dosyası kapatıldı.` });
    setIslem(null); setNot(""); setAvukat("");
    sonraYenile(router);
  });

  if (dosyalar.length === 0) return ceza
    ? <BosDurum ikon={FileText} baslik="Henüz ceza dosyası yok" aciklama="Kesinleşen kural ihlali cezalarını ihlal kaydından hukuka aktardığınızda burada görünür. Aidat dosyalarından ayrı tutulur." eylem={{ href: "/ihlaller", etiket: "Kural ihlallerine git" }} />
    : <BosDurum ikon={FileText} baslik="Henüz hukuk dosyası yok" aciklama={`İhtar hazırladığınızda her ${b.kucukTekil} için bir dosya açılır ve burada izlenir.`} />;
  return (
    <>
      <ul className="space-y-3" data-testid="dosya-listesi">
        {dosyalar.map((d) => {
          const a = ASAMA[d.asama];
          return (
            <li key={d.id} data-testid="dosya-kart" data-daire={d.daireKod} data-asama={d.asama} className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-semibold">{d.daireKod} <Badge tone={a.tone} data-testid="asama-rozet">{a.ad}</Badge>{ceza && <Badge tone="neutral">Kural ihlali cezası</Badge>}</p>
                  <p className="text-sm text-muted-foreground">{d.malikAd} · açılış {tarihBicim(d.acilis)} · açılıştaki borç {paraBicim(d.borcAcilisKurus)}{d.avukatAd && <> · avukat {d.avukatAd}</>}</p>
                  {d.not && <p className="mt-1 text-sm">Not: {d.not}</p>}
                </div>
                {d.asama !== "KAPANDI" && (
                  <div className="flex flex-wrap gap-2">
                    {!ceza && <Button variant="outline" size="sm" onClick={() => icraOn(d)} disabled={bekliyor} data-testid="icra-on-bilgi">İcra ön bilgi formu</Button>}
                    {!ceza && d.asama !== "ICRADA" && <Button variant="outline" size="sm" onClick={() => setIslem({ dosya: d, hedef: "ICRADA" })} data-testid="icrada-isaretle">İcrada olarak işaretle</Button>}
                    <Button variant="ghost" size="sm" onClick={() => setIslem({ dosya: d, hedef: "KAPANDI" })} data-testid="dosya-kapat">Dosyayı kapat</Button>
                  </div>
                )}
              </div>
              {d.belgeler.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Belgeler">
                  {d.belgeler.map((b) => (
                    <li key={b.id}><a href={b.indirUrl} download data-testid="dosya-belge" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-muted"><Download className="size-4" aria-hidden /> {b.tur === "IHTAR" ? "İhtar" : "İcra ön bilgi"}{b.no ? ` ${b.no}` : ""} · {tarihBicim(b.olusturma)}</a></li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <Pencere acik={islem !== null} kapat={() => setIslem(null)} baslik={islem?.hedef === "KAPANDI" ? `${islem.dosya.daireKod} dosyası kapatılsın mı?` : `${islem?.dosya.daireKod} icrada olarak işaretlensin mi?`} testid="durum-pencere">
        <p className="mt-2 text-sm text-muted-foreground">{islem?.hedef === "KAPANDI" ? "Kapanan dosya yeniden açılmaz. Kapatma nedenini yazın (örn. borç ödendi)." : "Bu yalnızca kayıttır; icra takibini avukatınız başlatır."}</p>
        <label className="mt-3 grid gap-1 text-sm font-medium">{islem?.hedef === "KAPANDI" ? "Neden (zorunlu)" : "Not (isteğe bağlı)"}<Input value={not} onChange={(e) => setNot(e.target.value)} data-testid="durum-not" /></label>
        {islem?.hedef === "ICRADA" && <label className="mt-3 grid gap-1 text-sm font-medium">Avukat (isteğe bağlı)<Input value={avukat} onChange={(e) => setAvukat(e.target.value)} placeholder="Avukatın adı soyadı" /></label>}
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setIslem(null)}>Vazgeç</Button><Button onClick={guncelle} disabled={bekliyor || (islem?.hedef === "KAPANDI" && not.trim().length < 3)} data-testid="durum-onayla">{islem?.hedef === "KAPANDI" ? "Dosyayı kapat" : "İcrada olarak işaretle"}</Button></div>
      </Pencere>
    </>
  );
}

// ------------------------------------------------------------------ antetli evrak
function Antetli({ haber }: { haber: (h: { tur: "ok" | "hata"; metin: string } | null) => void }) {
  const [konu, setKonu] = React.useState("");
  const [metin, setMetin] = React.useState("");
  const [url, setUrl] = React.useState<{ ad: string; href: string } | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const hazirla = () => basla(async () => {
    haber(null); setUrl(null);
    const s = await antetliEvrakHazirla({ konu: konu.trim(), ...(metin.trim() ? { metin: metin.trim() } : {}) });
    if (!s.ok) return haber({ tur: "hata", metin: s.hata });
    setUrl({ ad: s.dosyaAd, href: s.indirUrl });
  });
  return (
    <section aria-labelledby="antetli-baslik" className="max-w-2xl rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card">
      <h2 id="antetli-baslik" className="text-base font-semibold">Antetli yazı</h2>
      <p className="mt-1 text-sm text-muted-foreground">Site antetiyle boş bir yazı oluşturur; konuyu ve metni siz belirlersiniz.</p>
      <div className="mt-4 grid gap-3">
        <label className="grid gap-1 text-sm font-medium">Konu<Input value={konu} onChange={(e) => setKonu(e.target.value)} placeholder="örn. Asansör bakımı hakkında bilgilendirme" data-testid="antetli-konu" /></label>
        <label className="grid gap-1 text-sm font-medium">Metin (isteğe bağlı)<textarea value={metin} onChange={(e) => setMetin(e.target.value)} rows={6} className="rounded-lg border border-border bg-card p-3 text-sm" data-testid="antetli-metin" /></label>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={hazirla} disabled={bekliyor || konu.trim().length < 3} data-testid="antetli-hazirla">Belgeyi hazırla</Button>
          {url && <a href={url.href} download data-testid="antetli-indir" className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium text-primary hover:bg-muted"><Download className="size-4" aria-hidden /> {url.ad}</a>}
        </div>
      </div>
    </section>
  );
}
