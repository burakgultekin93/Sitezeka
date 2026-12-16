"use client";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import { ListeAltBilgi, ListeAraclari, topla, useListe } from "@/components/liste/liste-arac";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { Camera, CheckCircle2, ChevronRight, Plus, ReceiptText, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { Select } from "@/components/ui/select";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { Tutar } from "@/components/tutar";
import { Alan } from "@/components/borclandir/ortak";
import { DuzeltmeDugmesi } from "@/components/duzeltme/duzeltme-dugmesi";
import { DegisiklikIzi } from "@/components/duzeltme/degisiklik-izi";
import { paraBicim, tarihBicim, tutarMetni, tutarMetniniCevir } from "@/lib/format";
import { GrupListesi, GrupSecici, GrupYonetimi, secilebilirAltGruplar, useGruplar } from "@/components/gider/grup-secici";
import { GiderEylemleri } from "@/components/gider/gider-eylemleri";
import { DagitimBaglantisi, TedarikciBaglantisi } from "@/components/gider/gider-baglantilari";
import { TumGiderler } from "@/components/gider/tum-giderler";
import { SilinenlerPaneli } from "@/components/silme/silinenler-paneli";
import { giderKaydet, giderOde, giderOdemeIptal, odenecekler, tedarikciEkle } from "@/lib/veri/gider-actions";
import type { GiderGrubuOzet, OdenecekListesi, OdenecekSatiri, TedarikciOzet } from "@/lib/veri/gider-yonetim";

export type GiderSekme = "odenecek" | "kayit" | "tedarikci" | "liste";
export interface GiderKasa { id: string; ad: string; tur: "KASA" | "BANKA"; bakiyeKurus: number }
type Aralik = "" | "GECIKMIS" | "BU_HAFTA" | "BU_AY";

export function GiderEkrani({ ilkSekme, ilkListe, tedarikciler, gruplar: gruplarIlk, kasalar, bugun }: { ilkSekme: GiderSekme; ilkListe: OdenecekListesi; tedarikciler: TedarikciOzet[]; gruplar: GiderGrubuOzet[]; kasalar: GiderKasa[]; bugun: string }) {
  const router = useRouter();
  const { gruplar, yenile: gruplariYenile } = useGruplar(gruplarIlk);
  const [sekme, setSekme] = React.useState<GiderSekme>(ilkSekme);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [geriAl, setGeriAl] = React.useState<{ id: string; ozet: string } | null>(null);
  const [geriAlHedef, setGeriAlHedef] = React.useState<{ id: string; ozet: string } | null>(null);
  const [liste, setListe] = React.useState(ilkListe);
  const [aralik, setAralik] = React.useState<Aralik>("");
  const [tedFiltre, setTedFiltre] = React.useState("");
  const [grupFiltre, setGrupFiltre] = React.useState("");
  const [surum, setSurum] = React.useState(0);
  React.useEffect(() => { setListe(ilkListe); setSurum((x) => x + 1); }, [ilkListe]); // sunucu verisi tazelenince (router.refresh) "Tüm giderler" de yeniden okunur

  const yenile = React.useCallback(async (a: Aralik, t: string, g: string = "") => {
    const s = await odenecekler({ ...(a ? { aralik: a } : {}), ...(t ? { tedarikciId: t } : {}), ...(g ? { giderGrubuId: g } : {}) });
    if (s.ok) setListe(s.liste);
  }, []);
  const filtre = (a: Aralik, t: string, g: string = grupFiltre) => { setAralik(a); setTedFiltre(t); setGrupFiltre(g); void yenile(a, t, g); };
  const islemBitti = (m: string, geri?: { id: string; ozet: string }) => { setMesaj(m); setGeriAl(geri ?? null); void yenile(aralik, tedFiltre, grupFiltre); setSurum((x) => x + 1); sonraYenile(router); };
  /** DZ-1: düzenle/sil sonrası (kendi bildirimini gösterir) iki listeyi de tazele. */
  const degisti = () => { void yenile(aralik, tedFiltre, grupFiltre); setSurum((x) => x + 1); };

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-full overflow-x-auto">
          <Tabs label="Gider bölümleri" value={sekme} onChange={(v) => setSekme(v as GiderSekme)}
            items={[{ value: "odenecek", label: `Ödenecekler${liste.satirlar.length ? ` (${liste.satirlar.length})` : ""}` }, { value: "liste", label: "Tüm giderler" }, { value: "kayit", label: "Gider kaydı" }, { value: "tedarikci", label: "Tedarikçiler" }]} />
        </div>
        <LinkButton href="/faturalar" variant="outline" data-testid="foto-fatura"><Camera aria-hidden /> Fotoğraftan fatura gir</LinkButton>
      </div>

      {mesaj && (
        <div role="status" data-testid="gider-mesaj" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success/40 bg-success-soft p-3 text-sm text-success-text">
          <span className="flex items-center gap-2"><CheckCircle2 className="size-4" aria-hidden /> {mesaj}</span>
          {geriAl && <Button variant="outline" size="sm" data-testid="odeme-geri-al" onClick={() => setGeriAlHedef(geriAl)}>Bu ödemeyi geri al</Button>}
        </div>
      )}

      <div role="tabpanel" aria-labelledby={`tab-${sekme}`}>
        {sekme === "odenecek" && <Odenecekler liste={liste} tedarikciler={tedarikciler} gruplar={gruplar} grupFiltre={grupFiltre} aralik={aralik} tedFiltre={tedFiltre} filtre={filtre} kasalar={kasalar} bugun={bugun} bitti={islemBitti} degisti={degisti} />}
        {sekme === "liste" && <TumGiderler tedarikciler={tedarikciler} gruplar={gruplar} surum={surum} degisti={degisti} />}
        {sekme === "kayit" && <GiderKaydi tedarikciler={tedarikciler} gruplar={gruplar} gruplariYenile={gruplariYenile} bugun={bugun} bitti={(m) => { islemBitti(m); setSekme("odenecek"); }} />}
        {sekme === "tedarikci" && <Tedarikciler liste={tedarikciler} gruplar={gruplar} bitti={(m) => { setMesaj(m); setGeriAl(null); sonraYenile(router); }} />}
      </div>
      <GeriAlPenceresi hedef={geriAlHedef} kapat={() => setGeriAlHedef(null)} bitti={(m) => { setGeriAlHedef(null); islemBitti(m); }} />
    </div>
  );
}

function Hata({ m }: { m: string | null }) { return m ? <p role="alert" data-testid="gider-hata" className="text-sm font-medium text-danger">{m}</p> : null; }

// ---------------------------------------------------------------- ödenecekler
function Odenecekler({ liste, tedarikciler, gruplar, grupFiltre, aralik, tedFiltre, filtre, kasalar, bugun, bitti, degisti }: {
  degisti: () => void; liste: OdenecekListesi; tedarikciler: TedarikciOzet[]; gruplar: GiderGrubuOzet[]; grupFiltre: string; aralik: Aralik; tedFiltre: string; filtre: (a: Aralik, t: string, g?: string) => void; kasalar: GiderKasa[]; bugun: string;
  bitti: (m: string, geri?: { id: string; ozet: string }) => void;
}) {
  const [hedef, setHedef] = React.useState<OdenecekSatiri | null>(null);
  const ol = useListe(liste.satirlar, (s) => `${s.tedarikci} ${s.anaGrup ?? ""} ${s.giderGrubu ?? ""} ${s.belgeNo ?? ""}`);
  const ARALIKLAR: { v: Aralik; ad: string }[] = [{ v: "", ad: "Hepsi" }, { v: "GECIKMIS", ad: "Gecikmiş" }, { v: "BU_HAFTA", ad: "Bu hafta" }, { v: "BU_AY", ad: "Bu ay" }];
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="rounded-[var(--radius-card)] border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Toplam ödenecek</p><p className="mt-1 text-lg font-semibold" data-testid="odenecek-toplam" data-kurus={liste.toplamKalanKurus}><Tutar kurus={liste.toplamKalanKurus} tur="borc" className="text-lg" /></p></div>
        <div className="rounded-[var(--radius-card)] border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Vadesi geçmiş</p><p className="mt-1 text-lg font-semibold"><Tutar kurus={liste.gecikmisKalanKurus} tur="borc" className="text-lg" /></p></div>
      </div>
      <ListeAraclari liste={ol} aramaYer="Tedarikçi, grup veya belge no ara…" excel={{ baslik: "Ödenecek giderler", dosya: "odenecek-giderler", sutunlar: [{ ad: "Vade", tur: "TARIH" }, { ad: "Tedarikçi", tur: "METIN" }, { ad: "Ana grup", tur: "METIN" }, { ad: "Alt grup", tur: "METIN" }, { ad: "Belge no", tur: "METIN" }, { ad: "Tutar", tur: "TUTAR", topla: true }, { ad: "Ödenen", tur: "TUTAR", topla: true }, { ad: "Kalan", tur: "TUTAR", topla: true }], satirlar: ol.suzulen.map((s) => [s.vade, s.tedarikci, s.anaGrup ?? "", s.giderGrubu ?? "", s.belgeNo ?? "", s.tutarKurus, s.odenenKurus, s.kalanKurus]) }}>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Süre filtresi">
        {ARALIKLAR.map((a) => (
          <Button key={a.v} size="sm" variant={a.v === aralik ? "default" : "outline"} aria-pressed={a.v === aralik} className="h-11" onClick={() => filtre(a.v, tedFiltre, grupFiltre)}>{a.ad}</Button>
        ))}
        <Select aria-label="Tedarikçiye göre süz" value={tedFiltre} onChange={(e) => filtre(aralik, e.target.value, grupFiltre)} className="w-56">
          <option value="">Tüm tedarikçiler</option>{tedarikciler.map((t) => <option key={t.id} value={t.id}>{t.ad}</option>)}
        </Select>
        <Select aria-label="Gider grubuna göre süz" data-testid="grup-filtre" value={grupFiltre} onChange={(e) => filtre(aralik, tedFiltre, e.target.value)} className="w-56">
          <option value="">Tüm gruplar</option>
          {gruplar.filter((g) => !g.ustGrupId).map((a) => (
            <optgroup key={a.id} label={a.ad}><option value={a.id}>{a.ad} (tümü)</option>{gruplar.filter((x) => x.ustGrupId === a.id).map((x) => <option key={x.id} value={x.id}>{x.ad}{x.aktif ? "" : " (pasif)"}</option>)}</optgroup>
          ))}
        </Select>
        </div>
      </ListeAraclari>
      {liste.muhasebeyeBaglanmamisSayisi > 0 && <p className="rounded-lg bg-warning-soft p-3 text-sm text-warning-text">{liste.muhasebeyeBaglanmamisSayisi} gider henüz muhasebe kaydına bağlanmamış; ödeme yapılamaz.</p>}
      {liste.satirlar.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-14 text-center" data-testid="odenecek-bos">
          <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><ReceiptText className="size-7" aria-hidden /></span>
          <h2 className="text-lg font-semibold">Ödenecek gider yok</h2>
          <p className="max-w-md text-sm text-muted-foreground">{aralik || tedFiltre || grupFiltre ? "Bu süzgece uyan ödeme yok. Süzgeci değiştirin." : "Tüm giderler ödenmiş görünüyor. Yeni fatura geldiğinde “Gider kaydı” sekmesinden ya da fotoğraftan girin."}</p>
        </div>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <THead><TR className="hover:bg-transparent"><TH className="hidden md:table-cell">Vade</TH><TH>Tedarikçi</TH><TH className="hidden md:table-cell">Grup</TH><TH className="hidden md:table-cell">Belge</TH><TH align="right" className="hidden md:table-cell">Tutar</TH><TH align="right" className="hidden md:table-cell">Ödenen</TH><TH align="right" className="hidden md:table-cell">Kalan</TH><TH><span className="sr-only">İşlem</span></TH></TR></THead>
            <TBody>
              {ol.gorunen.map((s) => (
                <TR key={s.giderId} data-testid="odenecek-satir" data-gider={s.giderId} data-tedarikci={s.tedarikci} data-kalan={s.kalanKurus} data-belge={s.belgeTarihi ?? ""}>
                  <TD className="hidden whitespace-nowrap md:table-cell">{s.vade ? tarihBicim(s.vade) : "—"}{s.gecikmisMi && <Badge tone="warning" className="ml-2">{s.gecikmeGun} gün geçti</Badge>}</TD>
                  <TD className="font-medium md:min-w-44"><TedarikciBaglantisi ad={s.tedarikci} cariId={tedarikciler.find((t) => t.id === s.tedarikciId)?.cariId} /><span className="block"><DagitimBaglantisi giderId={s.giderId} adet={s.dagitimAdet} /></span><span className="mt-1 block text-xs font-normal text-muted-foreground md:hidden">Vade {s.vade ? tarihBicim(s.vade) : "—"}{s.gecikmisMi ? ` · ${s.gecikmeGun} gün geçti` : ""}</span><span className="mt-0.5 block text-sm font-normal md:hidden">Kalan <Tutar kurus={s.kalanKurus} tur="borc" /></span></TD>
                  <TD className="hidden md:table-cell">{s.giderGrubu ?? "—"}{s.anaGrup && <span className="block text-xs text-muted-foreground">{s.anaGrup}</span>}</TD>
                  <TD className="hidden whitespace-nowrap md:table-cell">{s.belgeNo ?? "—"}{s.belgeTarihi && <span className="block text-xs text-muted-foreground">{tarihBicim(s.belgeTarihi)}</span>}</TD>
                  <TD align="right" className="hidden md:table-cell"><Tutar kurus={s.tutarKurus} tur="notr" /></TD>
                  <TD align="right" className="hidden md:table-cell"><Tutar kurus={s.odenenKurus} tur="alacak" /></TD>
                  <TD align="right" className="hidden md:table-cell"><Tutar kurus={s.kalanKurus} tur="borc" /></TD>
                  <TD align="right"><span className="inline-flex flex-wrap items-center justify-end gap-1"><GiderEylemleri giderId={s.giderId} tedarikci={s.tedarikci} tutarKurus={s.tutarKurus} odenenKurus={s.odenenKurus} tedarikciler={tedarikciler} gruplar={gruplar} degisti={degisti} /><DuzeltmeDugmesi tur="GIDER" kayitId={s.giderId} baglam={`${s.tedarikci} gideri`} kompakt /><DegisiklikIzi tur="GIDER" kayitId={s.giderId} baglam={`${s.tedarikci} gideri`} /><Button size="sm" variant="outline" className="h-11" data-testid="ode" onClick={() => setHedef(s)}><Wallet aria-hidden /> {s.odenenKurus > 0 ? "Kalanı öde" : "Öde"}</Button></span></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}
      <SilinenlerPaneli tur="GIDER" etiket="gider" testid="silinenler-gider" />
      <SilinenlerPaneli tur="GIDER_ODEME" etiket="gider ödemesi" testid="silinenler-gider-odeme" />
      <ListeAltBilgi liste={ol} toplamlar={[{ etiket: "Tutar", kurus: topla(ol.suzulen, (s) => s.tutarKurus) }, { etiket: "Ödenen", kurus: topla(ol.suzulen, (s) => s.odenenKurus) }, { etiket: "Kalan", kurus: topla(ol.suzulen, (s) => s.kalanKurus) }]} />
      <OdePenceresi hedef={hedef} kapat={() => setHedef(null)} kasalar={kasalar} bugun={bugun} bitti={(m, g) => { setHedef(null); bitti(m, g); }} />
    </div>
  );
}

function OdePenceresi({ hedef, kapat, kasalar, bugun, bitti }: { hedef: OdenecekSatiri | null; kapat: () => void; kasalar: GiderKasa[]; bugun: string; bitti: (m: string, g?: { id: string; ozet: string }) => void }) {
  return (
    <Pencere acik={!!hedef} kapat={kapat} baslik="Gider ödemesi" testid="ode-pencere">
      {hedef && <OdeFormu key={hedef.giderId} hedef={hedef} kapat={kapat} kasalar={kasalar} bugun={bugun} bitti={bitti} />}
    </Pencere>
  );
}
function OdeFormu({ hedef, kapat, kasalar, bugun, bitti }: { hedef: OdenecekSatiri; kapat: () => void; kasalar: GiderKasa[]; bugun: string; bitti: (m: string, g?: { id: string; ozet: string }) => void }) {
  const [tutar, setTutar] = React.useState(tutarMetni(hedef.kalanKurus));
  const [kasaId, setKasaId] = React.useState(kasalar[0]?.id ?? "");
  const [tarih, setTarih] = React.useState(bugun);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const kasa = kasalar.find((k) => k.id === kasaId);
  const t = tutarMetniniCevir(tutar);
  function gonder() {
    if (t === null || t <= 0) { setHata("Tutarı 1.000,00 gibi yazın."); return; }
    if (t > hedef.kalanKurus) { setHata(`Ödeme, kalan tutarı (${paraBicim(hedef.kalanKurus)}) geçemez.`); return; }
    basla(async () => {
      const s = await giderOde({ giderId: hedef.giderId, tutarKurus: t, kasaId, tarih, yontem: kasa?.tur === "BANKA" ? "HAVALE_EFT" : "NAKIT" });
      if (!s.ok) { setHata(s.hata); return; }
      const ozet = `${hedef.tedarikci}: ${paraBicim(t)} ödeme`;
      bitti(`${ozet} yapıldı (${kasa?.ad}). Kalan: ${paraBicim(s.sonuc.kalanKurus)}.`, { id: s.sonuc.giderOdemeId, ozet });
    });
  }
  return (
    <>
          <p className="mt-3 text-sm"><strong>{hedef.tedarikci}</strong>{hedef.belgeNo ? ` · ${hedef.belgeNo}` : ""} · kalan <Tutar kurus={hedef.kalanKurus} tur="borc" /></p>
          <p className="mt-1 text-xs text-muted-foreground">Tutarı azaltırsanız kısmi ödeme yapılır; kalan, listede durmaya devam eder.</p>
          <div className="mt-4 grid gap-3">
            <Alan etiket="Ödenecek tutar (₺)" htmlFor="o-tutar"><Input id="o-tutar" inputMode="decimal" value={tutar} onChange={(e) => { setTutar(e.target.value); setHata(null); }} /></Alan>
            <Alan etiket="Para hangi hesaptan çıksın?" htmlFor="o-kasa"><Select id="o-kasa" value={kasaId} onChange={(e) => setKasaId(e.target.value)}>{kasalar.map((k) => <option key={k.id} value={k.id}>{k.ad} ({paraBicim(k.bakiyeKurus)})</option>)}</Select></Alan>
            <Alan etiket="Ödeme tarihi" htmlFor="o-tarih"><TarihAlani id="o-tarih" max={bugun} value={tarih} onChange={(e) => setTarih(e.target.value)} /></Alan>
            {kasa && t !== null && t > kasa.bakiyeKurus && <p role="status" className="rounded-lg bg-warning-soft p-3 text-sm text-warning-text">Dikkat: {kasa.ad} hesabında {paraBicim(kasa.bakiyeKurus)} var; bu ödeme hesabı eksiye düşürür.</p>}
          </div>
          <div className="mt-2"><Hata m={hata} /></div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={kapat} disabled={bekliyor}>Vazgeç</Button>
            <Button variant="accent" onClick={gonder} disabled={bekliyor} data-testid="ode-onayla">{bekliyor ? "Ödeniyor…" : "Öde"}</Button>
          </div>
        </>
  );
}

function GeriAlPenceresi({ hedef, kapat, bitti }: { hedef: { id: string; ozet: string } | null; kapat: () => void; bitti: (m: string) => void }) {
  const [gerekce, setGerekce] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  React.useEffect(() => { setGerekce(""); setHata(null); }, [hedef?.id]);
  function gonder() {
    if (!hedef) return;
    if (gerekce.trim().length < 3) { setHata("Gerekçeyi yazın (en az 3 harf)."); return; }
    basla(async () => {
      const s = await giderOdemeIptal(hedef.id, gerekce.trim());
      if (!s.ok) { setHata(s.hata); return; }
      bitti(`Ödeme geri alındı. Kalan borç: ${paraBicim(s.kalanKurus)} (ters fiş no ${s.tersFisNo}).`);
    });
  }
  return (
    <Pencere acik={!!hedef} kapat={kapat} baslik="Ödemeyi geri al" testid="geri-al-pencere">
      {hedef && (
        <>
          <p className="mt-3 text-sm">{hedef.ozet}. Geri alınca tutar yeniden ödenecekler listesine döner; kayıt silinmez, ters fişle düzeltilir.</p>
          <label htmlFor="ga-gerekce" className="mt-4 block text-sm font-medium">Gerekçe (zorunlu)</label>
          <textarea id="ga-gerekce" value={gerekce} onChange={(e) => { setGerekce(e.target.value); setHata(null); }} rows={3} className="mt-1.5 w-full rounded-lg border border-border bg-card p-3 text-sm" />
          <div className="mt-2"><Hata m={hata} /></div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={kapat} disabled={bekliyor}>Vazgeç</Button>
            <Button variant="accent" onClick={gonder} disabled={bekliyor} data-testid="geri-al-onayla">{bekliyor ? "Geri alınıyor…" : "Geri al"}</Button>
          </div>
        </>
      )}
    </Pencere>
  );
}

// ---------------------------------------------------------------- gider kaydı
function GiderKaydi({ tedarikciler, gruplar, gruplariYenile, bugun, bitti }: { tedarikciler: TedarikciOzet[]; gruplar: GiderGrubuOzet[]; gruplariYenile: () => Promise<void>; bugun: string; bitti: (m: string) => void }) {
  const [grupPenceresi, setGrupPenceresi] = React.useState(false);
  const [tedId, setTedId] = React.useState(tedarikciler[0]?.id ?? "");
  const [yeniAd, setYeniAd] = React.useState("");
  const secilebilir = React.useMemo(() => secilebilirAltGruplar(gruplar), [gruplar]);
  const [grupId, setGrupId] = React.useState(() => secilebilir.find((g) => g.id === tedarikciler[0]?.giderGrubuId)?.id ?? secilebilir[0]?.id ?? "");
  const seciliAna = secilebilir.find((g) => g.id === grupId)?.ustGrupId ?? undefined;
  const [tutar, setTutar] = React.useState("");
  const [tarih, setTarih] = React.useState(bugun);
  const [vade, setVade] = React.useState(bugun);
  const [belgeNo, setBelgeNo] = React.useState("");
  const [aciklama, setAciklama] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [uyarilar, setUyarilar] = React.useState<string[]>([]);
  const [bekliyor, basla] = React.useTransition();
  const yeni = tedId === "__yeni";
  const aciklamaYetersiz = aciklama.trim().length < 3;
  function tedSec(id: string) {
    setTedId(id); setHata(null);
    const t = tedarikciler.find((x) => x.id === id);
    if (t?.giderGrubuId && secilebilir.some((g) => g.id === t.giderGrubuId)) setGrupId(t.giderGrubuId);
  }
  function gonder() {
    const t = tutarMetniniCevir(tutar);
    if (t === null || t <= 0) { setHata("Tutarı 1.250,00 gibi yazın."); return; }
    if (!grupId) { setHata("Alt grubu seçin."); return; }
    if (aciklamaYetersiz) { setHata("Açıklama yazılmadan gider kaydedilemez."); return; }
    if (vade < tarih) { setHata("Son ödeme tarihi, fatura tarihinden önce olamaz."); return; }
    basla(async () => {
      let id = tedId;
      if (yeni) {
        const e = await tedarikciEkle({ ad: yeniAd, tur: "FIRMA", giderGrubuId: grupId });
        if (!e.ok) { setHata(e.hata); return; }
        id = e.tedarikci.id;
      }
      if (!id) { setHata("Tedarikçiyi seçin."); return; }
      const s = await giderKaydet({ tedarikciId: id, giderGrubuId: grupId, tutarKurus: t, tarih, vade, belgeNo: belgeNo.trim() || undefined, aciklama: aciklama.trim() });
      if (!s.ok) { setHata(s.hata); return; }
      setUyarilar(s.sonuc.uyarilar);
      setTutar(""); setBelgeNo(""); setAciklama(""); setYeniAd(""); setHata(null);
      bitti(`Gider kaydedildi: ${paraBicim(t)} (fiş no ${s.sonuc.fisNo}). Ödenecekler listesine eklendi.`);
    });
  }
  return (
    <Card>
      <CardHeader><CardTitle>Gider kaydı</CardTitle><CardDescription>Elinizdeki faturayı ya da masrafı yazın; ödeme vadesi gelince “Ödenecekler”de çıkar. Fatura fotoğrafınız varsa “Fotoğraftan fatura gir” daha hızlıdır.</CardDescription></CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Alan etiket="Tedarikçi" htmlFor="g-ted">
            <Select id="g-ted" value={tedId} onChange={(e) => tedSec(e.target.value)}>
              {tedarikciler.map((t) => <option key={t.id} value={t.id}>{t.ad}</option>)}<option value="__yeni">+ Yeni tedarikçi ekle…</option>
            </Select>
          </Alan>
          {yeni ? <Alan etiket="Yeni tedarikçi adı" htmlFor="g-yeni"><Input id="g-yeni" maxLength={100} value={yeniAd} onChange={(e) => setYeniAd(e.target.value)} placeholder="Örn. Bahçe bakım firması" /></Alan> : <div />}
          <GrupSecici gruplar={gruplar} deger={grupId} onDegis={(id) => { setGrupId(id); setHata(null); }} yonet={() => setGrupPenceresi(true)} />
          <Alan etiket="Tutar (₺)" htmlFor="g-tutar"><Input id="g-tutar" inputMode="decimal" placeholder="Örn. 1.250,00" value={tutar} onChange={(e) => { setTutar(e.target.value); setHata(null); }} /></Alan>
          <Alan etiket="Fatura tarihi" htmlFor="g-tarih"><TarihAlani id="g-tarih" max={bugun} value={tarih} onChange={(e) => setTarih(e.target.value)} /></Alan>
          <Alan etiket="Son ödeme tarihi (vade)" htmlFor="g-vade"><TarihAlani id="g-vade" value={vade} onChange={(e) => setVade(e.target.value)} /></Alan>
          <Alan etiket="Belge no (isteğe bağlı)" htmlFor="g-belge"><Input id="g-belge" maxLength={40} value={belgeNo} onChange={(e) => setBelgeNo(e.target.value)} placeholder="Fatura numarası" /></Alan>
          <Alan etiket="Açıklama *" htmlFor="g-acik" ipucu="Ne için yapıldığını kısaca yazın (en az 3 karakter)."><Input id="g-acik" maxLength={200} required aria-required="true" aria-invalid={aciklamaYetersiz} aria-describedby={aciklamaYetersiz ? "g-acik-hata" : undefined} value={aciklama} onChange={(e) => { setAciklama(e.target.value); setHata(null); }} placeholder="Örn. Ocak ayı asansör bakımı" />{aciklamaYetersiz && <p id="g-acik-hata" data-testid="gider-aciklama-hata" className="text-sm font-medium text-danger">Açıklama yazılmadan gider kaydedilemez.</p>}</Alan>
        </div>
        <p className="text-xs text-muted-foreground">Bu kayıt giderin kendisini yazar; daire borcu oluşturmaz. Aidatla karşılanan giderler (maaş, asansör bakımı gibi) için uygundur. Dairelere dağıtılacak faturalar için “Fotoğraftan fatura gir”i kullanın.</p>
        {uyarilar.length > 0 && <ul className="list-disc rounded-lg bg-warning-soft p-3 pl-7 text-sm text-warning-text">{uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>}
        <Hata m={hata} />
        <div><Button onClick={gonder} disabled={bekliyor || aciklamaYetersiz} title={aciklamaYetersiz ? "Önce açıklama ekleyin" : undefined} data-testid="gider-kaydet"><Plus aria-hidden /> {bekliyor ? "Kaydediliyor…" : "Gideri kaydet"}</Button></div>
      </CardContent>
      <GrupYonetimi acik={grupPenceresi} kapat={() => setGrupPenceresi(false)} gruplar={gruplar} yenile={gruplariYenile} anaSecili={seciliAna} eklendi={(g) => setGrupId(g.id)} />
    </Card>
  );
}

// ---------------------------------------------------------------- tedarikçiler
function Tedarikciler({ liste, gruplar, bitti }: { liste: TedarikciOzet[]; gruplar: GiderGrubuOzet[]; bitti: (m: string) => void }) {
  const [ad, setAd] = React.useState("");
  const [tur, setTur] = React.useState<"FIRMA" | "PERSONEL">("FIRMA");
  const [grup, setGrup] = React.useState("");
  const [turSuz, setTurSuz] = React.useState<"" | "FIRMA" | "PERSONEL">("");
  const tl = useListe(React.useMemo(() => liste.filter((t) => !turSuz || t.tur === turSuz), [liste, turSuz]), (t) => `${t.ad} ${t.giderGrubuAd ?? ""}`);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  function ekle() {
    basla(async () => {
      const s = await tedarikciEkle({ ad, tur, giderGrubuId: grup || undefined });
      if (!s.ok) { setHata(s.hata); return; }
      setAd(""); setHata(null); bitti(`"${s.tedarikci.ad}" eklendi.`);
    });
  }
  return (
    <div className="grid gap-5">
      <Card className="overflow-hidden">
        {liste.length === 0 ? <p className="p-6 text-sm text-muted-foreground">Henüz tedarikçi yok. Aşağıdan ekleyin.</p> : (<>
          <div className="px-4 pt-4"><ListeAraclari liste={tl} aramaYer="Tedarikçi ara…" excel={{ baslik: "Tedarikçiler", dosya: "tedarikciler", sutunlar: [{ ad: "Ad", tur: "METIN" }, { ad: "Tür", tur: "METIN" }, { ad: "Gider grubu", tur: "METIN" }, { ad: "Ödenecek", tur: "TUTAR", topla: true }], satirlar: tl.suzulen.map((t) => [t.ad, t.tur === "PERSONEL" ? "Personel" : "Firma", t.giderGrubuAd ?? "", t.odenecekKurus]) }}>
            <Select aria-label="Türe göre süz" value={turSuz} onChange={(e) => setTurSuz(e.target.value as typeof turSuz)} className="w-44"><option value="">Tüm türler</option><option value="FIRMA">Firma</option><option value="PERSONEL">Personel</option></Select>
          </ListeAraclari></div>
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Ad</TH><TH>Tür</TH><TH>Gider grubu</TH><TH align="right">Ödenecek</TH><TH><span className="sr-only">Ekstre</span></TH></TR></THead>
            <TBody>
              {tl.gorunen.map((t) => (
                <TR key={t.id} data-testid="tedarikci-satir" data-ad={t.ad}>
                  <TD className="font-medium">{t.cariId ? <Link href={`/cari/${t.cariId}`} className="flex min-h-11 items-center hover:underline">{t.ad}</Link> : t.ad}</TD>
                  <TD>{t.tur === "PERSONEL" ? "Personel" : "Firma"}</TD><TD>{t.giderGrubuAd ?? "—"}</TD>
                  <TD align="right"><Tutar kurus={t.odenecekKurus} tur="borc" /></TD>
                  <TD align="right">{t.cariId && <Link href={`/cari/${t.cariId}`} aria-label={`${t.ad} cari ekstresi`} data-testid="ekstre-bag" className="inline-flex h-11 items-center gap-1 px-2 text-sm text-primary hover:underline">Ekstre <ChevronRight className="size-4" aria-hidden /></Link>}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <div className="px-4 pb-4"><ListeAltBilgi liste={tl} toplamlar={[{ etiket: "Ödenecek", kurus: topla(tl.suzulen, (t) => t.odenecekKurus) }]} /></div>
        </>)}
      </Card>
      <Card>
        <CardHeader><CardTitle>Tedarikçi ekle</CardTitle><CardDescription>Her tedarikçinin ayrı bir hesabı (cari) açılır.</CardDescription></CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Alan etiket="Ad" htmlFor="t-ad"><Input id="t-ad" maxLength={100} value={ad} onChange={(e) => { setAd(e.target.value); setHata(null); }} /></Alan>
            <Alan etiket="Tür" htmlFor="t-tur"><Select id="t-tur" value={tur} onChange={(e) => setTur(e.target.value as "FIRMA" | "PERSONEL")}><option value="FIRMA">Firma</option><option value="PERSONEL">Personel</option></Select></Alan>
            <Alan etiket="Gider grubu (isteğe bağlı)" htmlFor="t-grup"><GrupListesi id="t-grup" gruplar={gruplar} deger={grup} onDegis={setGrup} bos="Seçilmedi" /></Alan>
          </div>
          <Hata m={hata} />
          <div><Button onClick={ekle} disabled={bekliyor}><Plus aria-hidden /> {bekliyor ? "Ekleniyor…" : "Tedarikçiyi ekle"}</Button></div>
        </CardContent>
      </Card>
    </div>
  );
}
