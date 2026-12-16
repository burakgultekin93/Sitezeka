"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Download, Eye, FileText, Gavel } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Pencere } from "@/components/ui/pencere";
import { Tutar } from "@/components/tutar";
import { useBirim } from "@/components/birim-baglam";
import { ilkBuyuk } from "@/lib/birim";
import { sonraYenile } from "@/lib/istemci-yenile";
import { tarihBicim } from "@/lib/format";
import { cezaSonuclandir, hukukaAktar, ihlalBelgeUret, ihlalIptalEt, ihtarVer, itirazKaydet, tutanakNoVer, uyariVer } from "@/lib/veri/ihlal-actions";
import type { BelgeTuru, CezaOzet, IhlalAyari, IhlalBelgesi, IhlalDetay } from "@/lib/veri/ihlal";

/** ihlal.ts sunucu modülüdür; istemci için aynı sıra burada (BELGE_TURLERI ile aynı). */
const BELGE_TURLERI: BelgeTuru[] = ["UYARI", "IHTAR", "CEZA_BILDIRIMI", "ITIRAZ_KABUL", "ITIRAZ_RET", "TUTANAK", "BASVURU"];
import { CezaKesPenceresi } from "./ceza-kes-penceresi";
import { FotoGaleri } from "./foto-galeri";
import { BilgiMetniKutusu, DAYANAK_AD, DurumRozeti, Haber, alanMetin, alanSinifi, ihlalDurumKodu } from "./ortak";

const BELGE_AD: Record<BelgeTuru, string> = {
  UYARI: "Yazılı uyarı (tutarsız)", IHTAR: "İhtar", CEZA_BILDIRIMI: "Ceza bildirimi", ITIRAZ_KABUL: "İtiraz cevabı (kabul)",
  ITIRAZ_RET: "İtiraz cevabı (ret)", TUTANAK: "İhlal tutanağı", BASVURU: "Belediye / kolluk başvuru taslağı",
};
type Islem = "UYARI" | "IHTAR" | "CEZA" | "ITIRAZ" | "SONUC" | "IPTAL" | "AKTAR" | null;
interface Eylem { etiket: string; testid: string; etkin: boolean; neden?: string | null; tikla: () => void }
interface Adim { anahtar: string; baslik: string; yapildi: boolean; icerik: React.ReactNode; eylemler: Eylem[] }

export function IhlalDetayEkrani({ ihlal, ayar, siteAdi, bugun, fotoHata }: { ihlal: IhlalDetay; ayar: IhlalAyari; siteAdi: string; bugun: string; fotoHata?: string }) {
  const b = useBirim();
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const [islem, setIslem] = React.useState<Islem>(null);
  const [haber, setHaber] = React.useState<{ tur: "ok" | "hata"; metin: string } | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  // alanlar
  const [sureGun, setSureGun] = React.useState("15");
  const [yontem, setYontem] = React.useState("taahhütlü mektup");
  const [gerekce, setGerekce] = React.useState("");
  const [sureAsimi, setSureAsimi] = React.useState(false);
  const [sonucTuru, setSonucTuru] = React.useState<"KESINLESTI" | "IPTAL">("KESINLESTI");
  const [aktarNot, setAktarNot] = React.useState("");
  // belgeler
  const [kurum, setKurum] = React.useState("Zabıta Müdürlüğü");
  const [belgeGerekce, setBelgeGerekce] = React.useState("");
  const [onizleme, setOnizleme] = React.useState<IhlalBelgesi | null>(null);

  const aktifCeza: CezaOzet | null = ihlal.cezalar.find((c) => c.durum !== "IPTAL") ?? null;
  const acik = ihlal.durum === "ACIK";
  const adimTur = (t: string) => ihlal.adimlar.filter((a) => a.tur === t);
  const kod = ihlalDurumKodu(ihlal);

  const ac = (i: Exclude<Islem, null>) => { setHata(null); setGerekce(""); setSureAsimi(false); setSonucTuru("KESINLESTI"); setIslem(i); };
  const kapat = () => setIslem(null);
  const bitir = (metin: string) => { setIslem(null); setHaber({ tur: "ok", metin }); sonraYenile(router); };
  const calistir = (f: () => Promise<{ ok: true } | { ok: false; hata: string }>, metin: string) => basla(async () => {
    setHata(null);
    const s = await f();
    if (!s.ok) return setHata(s.hata);
    bitir(metin);
  });

  // ---- eylem etkinlik kuralları (sunucu yine denetler)
  const ortakNeden = !ayar.ihlalModulu ? "Modül kapalı." : !acik ? "İhlal kaydı açık değil." : null;
  const yaziNeden = ortakNeden ?? (!ihlal.tutanakNo ? "Önce tutanak numarası verin." : null);
  const uyariAtlanabilir = (h: string) => h.startsWith("Ceza öncesi yazılı uyarı");
  const cezaEngelleri = ihlal.izin.cezaKesHatalari.filter((h) => !uyariAtlanabilir(h));
  const cezaNeden = cezaEngelleri.length ? cezaEngelleri.join(" ") : null;
  const itirazNeden = !aktifCeza ? "Önce ceza kararı verilmeli." : aktifCeza.durum === "ITIRAZLI" ? "İtiraz zaten kayıtlı." : aktifCeza.durum === "KESINLESTI" ? "Karar kesinleşti." : null;
  const sonucNeden = !aktifCeza ? "Önce ceza kararı verilmeli." : aktifCeza.durum === "KESINLESTI" ? "Karar zaten sonuçlandı." : null;
  const aktarNeden = ihlal.izin.aktarilabilir ? null : ihlal.izin.aktarimHatasi ?? "Hukuka aktarılamaz.";

  const belgeSecenek = { ...(aktifCeza ? { cezaId: aktifCeza.id } : {}), ...(kurum.trim() ? { kurum: kurum.trim() } : {}), ...(belgeGerekce.trim() ? { gerekce: belgeGerekce.trim() } : {}) };
  const belgeUrl = (t: BelgeTuru) => `/api/ihlal/belge?${new URLSearchParams({ ihlal: ihlal.id, tur: t, ...(t === "BASVURU" ? { kurum: kurum.trim() } : {}), ...(t.startsWith("ITIRAZ") ? { gerekce: belgeGerekce.trim() } : {}), ...(aktifCeza && t !== "TUTANAK" ? { ceza: aktifCeza.id } : {}) })}`;
  const belgeNeden = (t: BelgeTuru): string | null => {
    if (["CEZA_BILDIRIMI", "ITIRAZ_KABUL", "ITIRAZ_RET"].includes(t) && !ihlal.cezalar.length) return "Ceza kararı gerekli.";
    if (t === "TUTANAK" && !ihlal.tutanakNo) return "Tutanak numarası gerekli.";
    if (t === "BASVURU" && !kurum.trim()) return "Kurum adı gerekli.";
    return null;
  };
  const belgeOnizle = (t: BelgeTuru) => basla(async () => {
    setHaber(null);
    const s = await ihlalBelgeUret(ihlal.id, t, { ...belgeSecenek, ...(t === "BASVURU" ? { kurum: kurum.trim() } : {}) });
    if (!s.ok) return setHaber({ tur: "hata", metin: s.hata });
    setOnizleme(s.belge);
  });

  const adimlar: Adim[] = [
    {
      anahtar: "kayit", baslik: "Kayıt", yapildi: true,
      icerik: <p>{tarihBicim(ihlal.tarih)}{ihlal.saat ? ` ${ihlal.saat}` : ""} · {ihlal.yer} · tutanak <strong data-testid="tutanak-no">{ihlal.tutanakNo ?? "yok"}</strong></p>,
      eylemler: ihlal.tutanakNo ? [] : [{ etiket: "Tutanak numarası ver", testid: "tutanak-ver", etkin: !ortakNeden, neden: ortakNeden, tikla: () => calistir(() => tutanakNoVer(ihlal.id), "Tutanak numarası verildi.") }],
    },
    {
      anahtar: "uyari", baslik: "Uyarı", yapildi: adimTur("UYARI").length > 0,
      icerik: adimTur("UYARI").length ? <ul>{adimTur("UYARI").map((a) => <li key={a.id}>{tarihBicim(a.tarih)} · yazılı uyarı verildi</li>)}</ul> : <p className="text-muted-foreground">Henüz uyarı verilmedi. Uyarı tutarsızdır; yalnız bilgilendirir.</p>,
      eylemler: [{ etiket: "Uyarı ver", testid: "uyari-ver", etkin: !yaziNeden, neden: yaziNeden, tikla: () => ac("UYARI") }],
    },
    {
      anahtar: "ihtar", baslik: "İhtar", yapildi: adimTur("IHTAR").length > 0,
      icerik: adimTur("IHTAR").length ? <ul>{adimTur("IHTAR").map((a) => <li key={a.id}>{tarihBicim(a.tarih)} · {a.sureGun} gün süre{a.yontem ? ` · ${a.yontem}` : ""}</li>)}</ul> : <p className="text-muted-foreground">İsteğe bağlı ikinci bildirim. Süre verir, ceza kararı değildir.</p>,
      eylemler: [{ etiket: "İhtar ver", testid: "ihtar-ver", etkin: !yaziNeden, neden: yaziNeden, tikla: () => ac("IHTAR") }],
    },
    {
      anahtar: "ceza", baslik: "Ceza", yapildi: ihlal.cezalar.length > 0,
      icerik: ihlal.cezalar.length ? (
        <ul className="space-y-3">{ihlal.cezalar.map((c) => (
          <li key={c.id} data-testid="ceza-kart" data-durum={c.durum}>
            <p><Tutar kurus={c.tutarKurus} tur="borc" /> · {DAYANAK_AD[c.dayanakTuru]}{c.ypMadde ? ` (madde ${c.ypMadde})` : ""} · karar {tarihBicim(c.kararTarihi)}{c.kararNo ? ` / ${c.kararNo}` : ""} · muhatap {c.muhatap === "MALIK" ? "malik" : "kiracı"}{c.durum === "IPTAL" ? " · iptal edildi" : ""}</p>
            {c.uyariAtlandi && <p className="text-xs text-muted-foreground">Uyarı atlanarak kesildi (gerekçe kayıtlı).</p>}
            <div className="mt-2"><BilgiMetniKutusu metin={c.bilgiMetni} dayanakVar={c.dayanakTuru === "YP_MADDESI"} testid="detay-bilgi-metni" /></div>
          </li>
        ))}</ul>
      ) : <p className="text-muted-foreground">Ceza kararı yok.</p>,
      eylemler: [{ etiket: "Ceza kes", testid: "ceza-kes", etkin: !cezaNeden, neden: cezaNeden, tikla: () => ac("CEZA") }],
    },
    {
      anahtar: "itiraz", baslik: "İtiraz", yapildi: adimTur("ITIRAZ").length > 0,
      icerik: adimTur("ITIRAZ").length ? <ul>{adimTur("ITIRAZ").map((a) => <li key={a.id}>{tarihBicim(a.tarih)} · {a.olusturan === "sakin" ? "sakin itirazı" : "itiraz kaydı"}: {a.gerekce}</li>)}</ul>
        : aktifCeza ? <p className="text-muted-foreground">İtiraz son tarihi {tarihBicim(aktifCeza.itirazSonTarih)}. Sakin portalından ya da sizin kaydınızla itiraz gelebilir.</p> : <p className="text-muted-foreground">Ceza kesilince itiraz süresi başlar.</p>,
      eylemler: [{ etiket: "İtiraz kaydet", testid: "itiraz-kaydet", etkin: !itirazNeden, neden: itirazNeden, tikla: () => ac("ITIRAZ") }],
    },
    {
      anahtar: "sonuc", baslik: "Sonuç", yapildi: adimTur("SONUC").length > 0,
      icerik: adimTur("SONUC").length ? <ul>{adimTur("SONUC").map((a) => <li key={a.id}>{tarihBicim(a.tarih)} · {a.sonuc === "KESINLESTI" ? "Karar kesinleşti" : a.sonuc === "IPTAL" ? "Ceza iptal edildi" : "İhlal kaydı iptal edildi"}{a.gerekce ? `: ${a.gerekce}` : ""}</li>)}</ul> : <p className="text-muted-foreground">Süre dolunca ya da itiraz incelenince karar kesinleşir veya iptal edilir.</p>,
      eylemler: [
        { etiket: "Sonuçlandır", testid: "sonuclandir", etkin: !sonucNeden, neden: sonucNeden, tikla: () => ac("SONUC") },
        { etiket: "Hukuka aktar", testid: "hukuka-aktar", etkin: !aktarNeden, neden: aktarNeden, tikla: () => ac("AKTAR") },
      ],
    },
  ];

  const gerekceZorunlu = islem === "SONUC" || islem === "ITIRAZ" || islem === "IPTAL";
  const sonucKesin = sonucTuru === "KESINLESTI";

  return (
    <div data-testid="ihlal-detay" data-durum={kod}>
      {haber && <Haber tur={haber.tur}>{haber.metin}</Haber>}
      <Card className="mb-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">{ihlal.turAd} <DurumRozeti kod={kod} /></p>
            <p className="mt-1 text-sm text-muted-foreground">{ilkBuyuk(b.tekil)} {ihlal.daireKod} · {tarihBicim(ihlal.tarih)}{ihlal.saat ? ` ${ihlal.saat}` : ""} · {ihlal.yer} · yapan: {ihlal.ihlalEden === "MALIK" ? "malik" : ihlal.ihlalEden === "KIRACI" ? "kiracı" : "misafir"}</p>
          </div>
          {acik && !aktifCeza && <Button variant="ghost" size="sm" className="h-11" onClick={() => ac("IPTAL")} data-testid="ihlal-iptal">İhlal kaydını iptal et</Button>}
        </div>
        <p className="mt-3 whitespace-pre-line break-words text-sm">{ihlal.aciklama}</p>
        {ihlal.taniklar.length > 0 && <p className="mt-2 text-sm text-muted-foreground">Tanıklar: {ihlal.taniklar.join(", ")}</p>}
      </Card>

      <section aria-labelledby="zaman-baslik" className="mb-6">
        <h2 id="zaman-baslik" className="mb-3 text-base font-semibold">Adımlar</h2>
        <ol className="space-y-3" data-testid="zaman-cizelgesi">
          {adimlar.map((a) => (
            <li key={a.anahtar} data-testid={`adim-${a.anahtar}`} data-yapildi={a.yapildi} className="flex gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card">
              <span className={a.yapildi ? "text-success-text" : "text-muted-foreground"} aria-hidden>{a.yapildi ? <CheckCircle2 className="mt-0.5 size-5" /> : <Circle className="mt-0.5 size-5" />}</span>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">{a.baslik}<span className="sr-only">{a.yapildi ? " (yapıldı)" : " (bekliyor)"}</span></p>
                <div className="mt-1">{a.icerik}</div>
                {a.eylemler.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-3">
                    {a.eylemler.map((e) => (
                      <div key={e.testid} className="min-w-0">
                        <Button variant={e.etkin ? "default" : "outline"} className="h-11" disabled={!e.etkin || bekliyor} onClick={e.tikla} data-testid={e.testid} aria-describedby={e.etkin ? undefined : `${e.testid}-neden`}>{e.etiket}</Button>
                        {!e.etkin && e.neden && <p id={`${e.testid}-neden`} className="mt-1 max-w-xs text-xs text-muted-foreground" data-testid={`${e.testid}-neden`}>{e.neden}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="mb-6"><FotoGaleri ihlalId={ihlal.id} fotolar={ihlal.fotolar} eklenebilir={acik} ilkHata={fotoHata} /></div>

      <section aria-labelledby="belge-baslik" data-testid="belgeler">
        <h2 id="belge-baslik" className="mb-1 text-base font-semibold">Belgeler</h2>
        <p className="mb-3 text-xs text-muted-foreground">Hepsi TASLAK — AVUKAT ONAYI BEKLİYOR. Hiçbiri kendiliğinden gönderilmez.</p>
        <div className="mb-3 grid gap-3 sm:grid-cols-2">
          <label className={alanSinifi}>Başvuru kurumu (başvuru taslağı için)<Input value={kurum} onChange={(e) => setKurum(e.target.value)} /></label>
          <label className={alanSinifi}>İtiraz cevabı gerekçesi (cevap belgeleri için)<Input value={belgeGerekce} onChange={(e) => setBelgeGerekce(e.target.value)} /></label>
        </div>
        <ul className="divide-y divide-border rounded-[var(--radius-card)] border border-border bg-card shadow-card">
          {BELGE_TURLERI.map((t) => {
            const neden = belgeNeden(t);
            return (
              <li key={t} data-testid="belge-satir" data-tur={t} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <span className="flex min-w-0 items-center gap-2 text-sm font-medium"><FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />{BELGE_AD[t]}</span>
                <span className="flex flex-wrap items-center gap-2">
                  {neden && <span className="text-xs text-muted-foreground">{neden}</span>}
                  <Button variant="outline" size="sm" className="h-11" disabled={!!neden || bekliyor} onClick={() => belgeOnizle(t)} data-testid={`belge-onizle-${t}`}><Eye /> Önizle</Button>
                  {neden ? <Button variant="outline" size="sm" className="h-11" disabled><Download /> Word indir</Button>
                    : <a href={belgeUrl(t)} download data-testid={`belge-indir-${t}`} className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-muted"><Download className="size-4" aria-hidden /> Word indir</a>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---- pencereler */}
      <Pencere acik={onizleme !== null} kapat={() => setOnizleme(null)} baslik={onizleme?.baslik ?? ""} testid="belge-pencere">
        <pre className="mt-3 max-h-[60vh] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted p-3 text-xs" data-testid="belge-metin">{onizleme?.metin}</pre>
        <div className="mt-4 flex justify-end"><Button className="h-11" onClick={() => setOnizleme(null)}>Kapat</Button></div>
      </Pencere>

      <Pencere acik={islem === "UYARI"} kapat={kapat} baslik="Yazılı uyarı verilsin mi?" testid="uyari-pencere">
        <p className="mt-2 text-sm text-muted-foreground">Uyarı tutarsızdır; yalnız kuralı hatırlatır. Yazı taslağı Belgeler bölümünden indirilir. Dışarı kendiliğinden gönderilmez.</p>
        {hata && <div className="mt-3"><Haber tur="hata">{hata}</Haber></div>}
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" className="h-11" onClick={kapat}>Vazgeç</Button><Button className="h-11" disabled={bekliyor} onClick={() => calistir(() => uyariVer(ihlal.id), "Uyarı kaydedildi.")} data-testid="uyari-onayla">Uyarıyı kaydet</Button></div>
      </Pencere>

      <Pencere acik={islem === "IHTAR"} kapat={kapat} baslik="İhtar verilsin mi?" testid="ihtar-pencere">
        <p className="mt-2 text-sm text-muted-foreground">İhtar ceza kararı değildir; ihlalin giderilmesi için süre verir.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className={alanSinifi}>Süre (gün)<Input inputMode="numeric" value={sureGun} onChange={(e) => setSureGun(e.target.value)} data-testid="ihtar-sure" /></label>
          <label className={alanSinifi}>Gönderim yöntemi<Select value={yontem} onChange={(e) => setYontem(e.target.value)}><option value="taahhütlü mektup">Taahhütlü mektup</option><option value="noter">Noter</option><option value="elden teslim">Elden teslim</option></Select></label>
        </div>
        {hata && <div className="mt-3"><Haber tur="hata">{hata}</Haber></div>}
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" className="h-11" onClick={kapat}>Vazgeç</Button><Button className="h-11" disabled={bekliyor} onClick={() => calistir(() => ihtarVer(ihlal.id, { sureGun: Number(sureGun), yontem }), "İhtar kaydedildi.")} data-testid="ihtar-onayla">İhtarı kaydet</Button></div>
      </Pencere>

      <CezaKesPenceresi acik={islem === "CEZA"} kapat={kapat} ihlal={ihlal} ayar={ayar} siteAdi={siteAdi} bugun={bugun} bitti={() => { setHaber({ tur: "ok", metin: "Ceza kaydedildi." }); sonraYenile(router); }} />

      <Pencere acik={islem === "ITIRAZ" || islem === "SONUC" || islem === "IPTAL"} kapat={kapat}
        baslik={islem === "ITIRAZ" ? "İtiraz kaydet" : islem === "IPTAL" ? "İhlal kaydı iptal edilsin mi?" : "Cezayı sonuçlandır"} testid="gerekce-pencere">
        {islem === "ITIRAZ" && <p className="mt-2 text-sm text-muted-foreground">Sakinin size ilettiği itirazı onun adına kaydedersiniz. İtiraz açıkken hukuka aktarım yapılamaz.</p>}
        {islem === "IPTAL" && <p className="mt-2 text-sm text-muted-foreground">Kayıt silinmez; "iptal" olarak işaretlenir. Cezası olan ihlal önce ceza iptaliyle kapatılır.</p>}
        {islem === "SONUC" && (
          <fieldset className="mt-3 grid gap-2 text-sm">
            <legend className="mb-1 font-medium">Sonuç</legend>
            <label className="flex min-h-11 items-start gap-3 rounded-lg border border-border p-3"><input type="radio" name="sonuc" className="mt-0.5 size-5" checked={sonucKesin} onChange={() => setSonucTuru("KESINLESTI")} data-testid="sonuc-kesin" />
              <span><span className="font-medium">{aktifCeza?.durum === "ITIRAZLI" ? "İtirazı reddet, karar kesinleşsin" : "Karar kesinleşsin"}</span><span className="block text-muted-foreground">{aktifCeza?.durum === "ITIRAZLI" ? "Gerekçe sakine verilecek cevap belgesine yazılır." : "İtiraz süresi dolmuş olmalıdır."}</span></span></label>
            <label className="flex min-h-11 items-start gap-3 rounded-lg border border-border p-3"><input type="radio" name="sonuc" className="mt-0.5 size-5" checked={!sonucKesin} onChange={() => setSonucTuru("IPTAL")} data-testid="sonuc-iptal" />
              <span><span className="font-medium">{aktifCeza?.durum === "ITIRAZLI" ? "İtirazı kabul et, ceza iptal olsun" : "Cezayı iptal et"}</span><span className="block text-muted-foreground">Borç ters kayıtla kapanır; bakiye eski haline döner. Ödeme mahsup edilmişse önce tahsilat düzeltilir.</span></span></label>
          </fieldset>
        )}
        {islem === "ITIRAZ" && aktifCeza && bugun > aktifCeza.itirazSonTarih && (
          <label className="mt-3 flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-5" checked={sureAsimi} onChange={(e) => setSureAsimi(e.target.checked)} data-testid="itiraz-sure-asimi" /><span>İtiraz süresi {tarihBicim(aktifCeza.itirazSonTarih)} tarihinde doldu; yine de kabul ediyorum.</span></label>
        )}
        <label className={`${alanSinifi} mt-3`}>{islem === "SONUC" ? (sonucKesin ? "Gerekçe (zorunlu)" : "İptal gerekçesi (zorunlu)") : "Gerekçe (zorunlu)"}
          <textarea value={gerekce} onChange={(e) => setGerekce(e.target.value)} rows={3} className={alanMetin} data-testid="gerekce-alani" />
        </label>
        {hata && <div className="mt-3"><Haber tur="hata">{hata}</Haber></div>}
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" className="h-11" onClick={kapat}>Vazgeç</Button>
          <Button className="h-11" data-testid="gerekce-onayla" disabled={bekliyor || (gerekceZorunlu && gerekce.trim().length < 3)} onClick={() => {
            if (!aktifCeza && islem !== "IPTAL") return;
            if (islem === "ITIRAZ") calistir(() => itirazKaydet(aktifCeza!.id, { gerekce: gerekce.trim(), sureAsimiKabul: sureAsimi }), "İtiraz kaydedildi.");
            else if (islem === "SONUC") calistir(() => cezaSonuclandir(aktifCeza!.id, { sonuc: sonucTuru, gerekce: gerekce.trim() }), sonucKesin ? "Karar kesinleşti." : "Ceza iptal edildi; borç ters kayıtla kapandı.");
            else calistir(() => ihlalIptalEt(ihlal.id, gerekce.trim()), "İhlal kaydı iptal edildi.");
          }}>{islem === "ITIRAZ" ? "İtirazı kaydet" : islem === "IPTAL" ? "İhlali iptal et" : sonucKesin ? "Kesinleştir" : "Cezayı iptal et"}</Button></div>
      </Pencere>

      <Pencere acik={islem === "AKTAR"} kapat={kapat} baslik="Hukuk dosyasına aktarılsın mı?" testid="aktar-pencere">
        <p className="mt-2 text-sm text-muted-foreground"><Gavel className="mr-1 inline size-4" aria-hidden />Kesinleşmiş ceza, "Ceza dosyaları" bölümünde taslak dosya olarak açılır. Takip başlatılmaz; değerlendirmeyi avukat yapar.</p>
        <label className={`${alanSinifi} mt-3`}>Avukata not (isteğe bağlı)<Input value={aktarNot} onChange={(e) => setAktarNot(e.target.value)} data-testid="aktar-not" /></label>
        {hata && <div className="mt-3"><Haber tur="hata">{hata}</Haber></div>}
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" className="h-11" onClick={kapat}>Vazgeç</Button>
          <Button className="h-11" disabled={bekliyor} data-testid="aktar-onayla" onClick={() => aktifCeza && calistir(() => hukukaAktar(aktifCeza.id, aktarNot.trim() ? { not: aktarNot.trim() } : {}), "Hukuk ekranındaki ceza dosyalarına aktarıldı.")}>Hukuka aktar</Button></div>
      </Pencere>
    </div>
  );
}
