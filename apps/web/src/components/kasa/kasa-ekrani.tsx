"use client";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import { ListeAltBilgi, ListeAraclari, topla, useListe } from "@/components/liste/liste-arac";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { ArrowLeftRight, Banknote, Landmark, Plus, Trash2, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { Select } from "@/components/ui/select";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { SilinenlerPaneli } from "@/components/silme/silinenler-paneli";
import { DuzenleDugmesi } from "@/components/duzenle/duzenle-dugmesi";
import { GelirDuzenleFormu } from "@/components/duzenle/gelir-duzenle-formu";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { Alan } from "@/components/borclandir/ortak";
import { paraBicim, tarihBicim, tutarMetniniCevir } from "@/lib/format";
import { hariciGelir, hariciGelirIptal, kasaAcilisBakiyesi, kasaDefteri, kasaHesabiEkle, virman } from "@/lib/veri/kasa-actions";
import type { HariciGelirKaydi, HariciGelirTuru, KasaOzet } from "@/lib/veri/kasa";

type Defter = Extract<Awaited<ReturnType<typeof kasaDefteri>>, { ok: true }>["defter"];
type Pencereler = null | "virman" | "gelir" | "hesap";
const GELIR_ADI: Record<HariciGelirTuru, string> = { KIRA: "Kira (ortak alan, dükkân)", REKLAM: "Reklam", FAIZ: "Banka faizi", DIGER: "Diğer" };

export function KasaEkrani({ kasalar, genelToplamKurus, gelirler, bugun }: { kasalar: KasaOzet[]; genelToplamKurus: number; gelirler: HariciGelirKaydi[]; bugun: string }) {
  const router = useRouter();
  const { izinVar } = useYetki();
  const aktifler = kasalar.filter((k) => k.aktif);
  const [secili, setSecili] = React.useState(aktifler[0]?.id ?? "");
  const [pen, setPen] = React.useState<Pencereler>(null);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [baslangic, setBaslangic] = React.useState("");
  const [bitis, setBitis] = React.useState("");
  const [defter, setDefter] = React.useState<Defter | null>(null);
  const [defterHata, setDefterHata] = React.useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = React.useState(false);
  const dl = useListe(React.useMemo(() => defter?.satirlar ?? [], [defter]), (x) => `${x.aciklama} ${x.fisNo ?? ""} ${tarihBicim(x.tarih)}`, 50);
  const gl = useListe(gelirler, (g) => `${g.tur} ${g.aciklama ?? ""} ${tarihBicim(g.tarih)}`);
  const [iptalHedef, setIptalHedef] = React.useState<HariciGelirKaydi | null>(null);
  const imza = kasalar.map((k) => `${k.id}:${k.bakiyeKurus}`).join("|");

  React.useEffect(() => {
    if (!secili) return;
    let iptal = false;
    setYukleniyor(true);
    kasaDefteri(secili, { ...(baslangic ? { baslangic } : {}), ...(bitis ? { bitis } : {}) }).then((s) => {
      if (iptal) return;
      setYukleniyor(false);
      if (s.ok) { setDefter(s.defter); setDefterHata(null); } else { setDefter(null); setDefterHata(s.hata); }
    });
    return () => { iptal = true; };
  }, [secili, baslangic, bitis, imza]);

  const bitti = (m: string) => { setPen(null); setMesaj(m); sonraYenile(router); };
  const seciliKasa = kasalar.find((k) => k.id === secili);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Button onClick={() => { setPen("virman"); setMesaj(null); }} data-testid="virman-ac"><ArrowLeftRight aria-hidden /> Virman (hesaplar arası aktarım)</Button>
        <Button variant="outline" onClick={() => { setPen("gelir"); setMesaj(null); }} data-testid="gelir-ac"><Banknote aria-hidden /> Diğer gelir</Button>
        <Button variant="ghost" onClick={() => { setPen("hesap"); setMesaj(null); }} data-testid="hesap-ac"><Plus aria-hidden /> Hesap ekle</Button>
      </div>
      {mesaj && <p role="status" data-testid="kasa-mesaj" className="rounded-lg border border-success/40 bg-success-soft p-3 text-sm text-success-text print:hidden">{mesaj}</p>}

      <section aria-label="Kasa ve banka hesapları" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        {aktifler.map((k) => {
          const Ikon = k.tur === "KASA" ? Wallet : Landmark;
          return (
            <button key={k.id} type="button" onClick={() => setSecili(k.id)} aria-pressed={k.id === secili} data-testid="kasa-kart" data-id={k.id} data-ad={k.ad} data-bakiye={k.bakiyeKurus}
              className={cn("flex min-h-24 flex-col items-start justify-between gap-2 rounded-[var(--radius-card)] border bg-card p-4 text-left shadow-card transition-colors", k.id === secili ? "border-primary ring-2 ring-primary/30" : "border-border hover:bg-muted/50")}>
              <span className="flex items-center gap-2 text-sm font-medium"><Ikon className="size-4 text-primary" aria-hidden /> {k.ad}</span>
              <span className="text-xl font-semibold tabular-nums"><Tutar kurus={k.bakiyeKurus} tur={k.bakiyeKurus < 0 ? "borc" : "notr"} className="text-xl" /></span>
            </button>
          );
        })}
        <div className="flex min-h-24 flex-col items-start justify-between gap-2 rounded-[var(--radius-card)] border border-primary/30 bg-primary-soft p-4" data-testid="kasa-toplam" data-kurus={genelToplamKurus}>
          <span className="text-sm font-medium">Toplam (kasa + banka)</span>
          <span className="text-xl font-semibold tabular-nums">{paraBicim(genelToplamKurus)}</span>
        </div>
      </section>

      <AcilisKarti kasalar={aktifler} bugun={bugun} bitti={bitti} />

      <Card>
        <CardHeader className="print:hidden">
          <CardTitle>Kasa defteri{seciliKasa ? `: ${seciliKasa.ad}` : ""}</CardTitle>
          <CardDescription>Seçili hesaba giren ve çıkan her para, sırasıyla.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="hidden border-b border-black pb-2 print:block"><p className="text-lg font-bold">Kasa defteri: {seciliKasa?.ad}</p><p className="text-sm">Dönem: {baslangic ? tarihBicim(baslangic) : "başlangıç"} – {bitis ? tarihBicim(bitis) : tarihBicim(bugun)}</p></div>
          <form className="flex flex-wrap items-end gap-3 print:hidden" aria-label="Dönem filtresi" onSubmit={(e) => e.preventDefault()}>
            <div className="grid gap-1"><label htmlFor="k-bas" className="text-sm font-medium">Başlangıç</label><TarihAlani id="k-bas" value={baslangic} onChange={(e) => setBaslangic(e.target.value)} className="w-44" /></div>
            <div className="grid gap-1"><label htmlFor="k-bit" className="text-sm font-medium">Bitiş</label><TarihAlani id="k-bit" value={bitis} onChange={(e) => setBitis(e.target.value)} className="w-44" /></div>
            <Button variant="ghost" type="button" onClick={() => { setBaslangic(`${bugun.slice(0, 4)}-01-01`); setBitis(""); }}>Bu yıl</Button>
            <Button variant="ghost" type="button" onClick={() => { setBaslangic(""); setBitis(""); }}>Tümü</Button>
          </form>
          {defterHata && <p role="alert" className="text-sm font-medium text-danger">{defterHata}</p>}
          {yukleniyor && !defter && <div role="status" aria-label="Defter yükleniyor" className="grid gap-2">{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded bg-muted" />)}</div>}
          {defter && (defter.satirlar.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground" data-testid="defter-bos">Bu aralıkta bu hesapta hareket yok. Tarih aralığını genişletin.</p>
          ) : (<>
            <ListeAraclari liste={dl} aramaYer="Açıklama veya fiş no ara…" excel={{ baslik: `Kasa defteri${seciliKasa ? ` - ${seciliKasa.ad}` : ""}`, dosya: "kasa-defteri", sutunlar: [{ ad: "Tarih", tur: "TARIH" }, { ad: "Fiş no", tur: "METIN" }, { ad: "Açıklama", tur: "METIN" }, { ad: "Giriş", tur: "TUTAR", topla: true }, { ad: "Çıkış", tur: "TUTAR", topla: true }, { ad: "Bakiye", tur: "TUTAR" }], satirlar: dl.suzulen.map((x) => [x.tarih, x.fisNo === null || x.fisNo === undefined ? "" : String(x.fisNo), x.aciklama, x.girisKurus, x.cikisKurus, x.bakiyeKurus]) }} />
            <Table>
              <THead><TR className="hover:bg-transparent"><TH>Tarih</TH><TH>Fiş no</TH><TH>Açıklama</TH><TH align="right">Giriş</TH><TH align="right">Çıkış</TH><TH align="right">Bakiye</TH></TR></THead>
              <TBody>
                <TR className="bg-muted/50 hover:bg-muted/50"><TD colSpan={5} className="font-medium">Devreden bakiye</TD><TD align="right" className="font-medium">{paraBicim(defter.acilisBakiyeKurus)}</TD></TR>
                {dl.gorunen.map((s, i) => (
                  <TR key={`${s.fisId}-${i}`} data-testid="defter-satir">
                    <TD className="whitespace-nowrap">{tarihBicim(s.tarih)}</TD><TD>{s.fisNo ?? "—"}</TD><TD className="min-w-56">{s.aciklama}</TD>
                    <TD align="right">{s.girisKurus ? <Tutar kurus={s.girisKurus} tur="alacak" /> : <span className="text-muted-foreground">—</span>}</TD>
                    <TD align="right">{s.cikisKurus ? <Tutar kurus={s.cikisKurus} tur="borc" /> : <span className="text-muted-foreground">—</span>}</TD>
                    <TD align="right" className="whitespace-nowrap">{paraBicim(s.bakiyeKurus)}</TD>
                  </TR>
                ))}
                <TR className="bg-muted/50 font-semibold hover:bg-muted/50"><TD colSpan={3}>Toplam / kapanış</TD><TD align="right"><Tutar kurus={defter.toplamGirisKurus} tur="notr" /></TD><TD align="right"><Tutar kurus={defter.toplamCikisKurus} tur="notr" /></TD><TD align="right" data-testid="defter-kapanis" data-kurus={defter.kapanisBakiyeKurus}>{paraBicim(defter.kapanisBakiyeKurus)}</TD></TR>
              </TBody>
            </Table>
            <ListeAltBilgi liste={dl} toplamlar={dl.q ? [{ etiket: "Giriş", kurus: topla(dl.suzulen, (x) => x.girisKurus) }, { etiket: "Çıkış", kurus: topla(dl.suzulen, (x) => x.cikisKurus) }] : undefined} />
          </>))}
        </CardContent>
      </Card>

      <Card className="print:hidden">
        <CardHeader><CardTitle>Diğer gelirler</CardTitle><CardDescription>Aidat dışı gelirler (kira, reklam, faiz). Hatalı girileni düzenleyebilir ya da silebilirsiniz; kayıt gerçekte silinmez, iz kalır.</CardDescription></CardHeader>
        <CardContent className="px-0 pb-2">
          {gelirler.length === 0 ? <p className="px-5 pb-4 text-sm text-muted-foreground">Henüz diğer gelir girilmedi.</p> : (<>
            <div className="px-5"><ListeAraclari liste={gl} aramaYer="Tür veya açıklama ara…" excel={{ baslik: "Diğer gelirler", dosya: "diger-gelirler", sutunlar: [{ ad: "Tarih", tur: "TARIH" }, { ad: "Tür", tur: "METIN" }, { ad: "Açıklama", tur: "METIN" }, { ad: "Tutar", tur: "TUTAR", topla: true }, { ad: "Durum", tur: "METIN" }], satirlar: gl.suzulen.map((g) => [g.tarih, g.tur, g.aciklama ?? "", g.tutarKurus, g.durum === "IPTAL" ? "İptal" : "Geçerli"]) }} /></div>
            <Table>
              <THead><TR className="hover:bg-transparent"><TH>Tarih</TH><TH>Tür</TH><TH>Hesap</TH><TH>Açıklama</TH><TH align="right">Tutar</TH><TH><span className="sr-only">İşlem</span></TH></TR></THead>
              <TBody>
                {gl.gorunen.map((g) => (
                  <TR key={g.id} data-testid="gelir-satir" data-durum={g.durum}>
                    <TD className="whitespace-nowrap">{tarihBicim(g.tarih)}</TD><TD>{g.tur}</TD><TD>{kasalar.find((k) => k.id === g.kasaId)?.ad ?? "—"}</TD><TD>{g.aciklama ?? "—"}</TD>
                    <TD align="right"><Tutar kurus={g.tutarKurus} tur="alacak" className={g.durum === "IPTAL" ? "line-through" : ""} /></TD>
                    <TD align="right" className="w-px whitespace-nowrap max-sm:whitespace-normal">
                      {g.durum === "IPTAL" ? <Badge tone="warning">İptal</Badge> : (
                        <span className="inline-flex items-center justify-end max-sm:max-w-[6rem] max-sm:flex-wrap max-sm:justify-end" data-testid="gelir-eylemler">
                          <DuzenleDugmesi ozet={`${g.tur} geliri · ${paraBicim(g.tutarKurus)}`} testid="gelir-duzenle" baslik="Geliri düzenle">
                            {({ kapat }) => <GelirDuzenleFormu g={g} kasalar={aktifler} bugun={bugun} kapat={kapat} bitti={(m) => setMesaj(m)} />}
                          </DuzenleDugmesi>
                          {izinVar("kayit.iptal") && (
                            <button type="button" data-testid="gelir-iptal" aria-label={`Sil: ${g.tur} geliri · ${paraBicim(g.tutarKurus)}`} title="Sil (iptal edilir, iz kalır, geri alınabilir)" onClick={() => setIptalHedef(g)}
                              className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><Trash2 className="size-4" aria-hidden /></button>
                          )}
                        </span>
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <div className="px-5"><SilinenlerPaneli tur="HARICI_GELIR" etiket="harici gelir" testid="silinenler-harici" /></div>
            <div className="px-5"><ListeAltBilgi liste={gl} toplamlar={[{ etiket: "Geçerli gelir", kurus: topla(gl.suzulen.filter((g) => g.durum === "AKTIF"), (g) => g.tutarKurus) }]} /></div>
          </>)}
        </CardContent>
      </Card>

      <VirmanPenceresi acik={pen === "virman"} kapat={() => setPen(null)} kasalar={aktifler} bugun={bugun} bitti={bitti} varsayilanKaynak={secili} />
      <GelirPenceresi acik={pen === "gelir"} kapat={() => setPen(null)} kasalar={aktifler} bugun={bugun} bitti={bitti} varsayilanKasa={secili} />
      <HesapPenceresi acik={pen === "hesap"} kapat={() => setPen(null)} bitti={bitti} />
      <GelirIptalPenceresi hedef={iptalHedef} kapat={() => setIptalHedef(null)} bitti={(m) => { setIptalHedef(null); bitti(m); }} />
    </div>
  );
}

function AcilisKarti({ kasalar, bugun, bitti }: { kasalar: KasaOzet[]; bugun: string; bitti: (m: string) => void }) {
  const girilenler = kasalar.filter((k) => k.acilis);
  const bekleyenler = kasalar.filter((k) => !k.acilis);
  const [kasa, setKasa] = React.useState(bekleyenler[0]?.id ?? "");
  const [tutar, setTutar] = React.useState("");
  const [tarih, setTarih] = React.useState(bugun);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const gecerliKasa = bekleyenler.some((k) => k.id === kasa) ? kasa : bekleyenler[0]?.id ?? "";
  function gonder() {
    const t = tutarMetniniCevir(tutar);
    if (t === null || t <= 0) { setHata("Tutarı 12.500,00 gibi yazın. Sıfırdan büyük olmalı."); return; }
    if (!tarih) { setHata("Tarihi seçin."); return; }
    if (tarih > bugun) { setHata(`İleri tarihli açılış girilemez (en geç ${tarihBicim(bugun)}).`); return; }
    basla(async () => {
      const s = await kasaAcilisBakiyesi({ kasaId: gecerliKasa, tutarKurus: t, tarih });
      if (!s.ok) { setHata(s.hata); return; }
      setTutar(""); setHata(null);
      bitti(`Açılış bakiyesi kaydedildi: ${paraBicim(t)} (fiş no ${s.sonuc.fisNo}).`);
    });
  }
  if (kasalar.length === 0) return null;
  return (
    <Card className="print:hidden" data-testid="acilis-karti">
      <CardHeader>
        <CardTitle>Açılış bakiyesi</CardTitle>
        <CardDescription>Önceki yönetimden devraldığınız kasa/banka parası. Tarih olarak parayı devraldığınız günü yazın (bugünden ileri olamaz). Her hesap için bir kez girilir; yanlışsa kayıt silinmez, düzeltme için destek isteyin.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {girilenler.length > 0 && (
          <ul className="grid gap-1 text-sm" data-testid="acilis-liste">
            {girilenler.map((k) => <li key={k.id} data-testid="acilis-bilgi" data-kasa={k.ad}><strong>{k.ad}</strong> · Açılış: {paraBicim(k.acilis!.tutarKurus)} ({tarihBicim(k.acilis!.tarih)})</li>)}
          </ul>
        )}
        {bekleyenler.length === 0 ? (
          <p className="text-sm text-muted-foreground" data-testid="acilis-tamam">Tüm hesapların açılış bakiyesi girilmiş.</p>
        ) : (
          <form noValidate className="grid gap-3 sm:grid-cols-4 sm:items-end" aria-label="Açılış bakiyesi formu" onSubmit={(e) => { e.preventDefault(); gonder(); }}>
            <Alan etiket="Hesap" htmlFor="a-kasa"><Select id="a-kasa" value={gecerliKasa} onChange={(e) => { setKasa(e.target.value); setHata(null); }}>{bekleyenler.map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}</Select></Alan>
            <Alan etiket="Açılış tutarı (₺)" htmlFor="a-tutar"><Input id="a-tutar" inputMode="decimal" placeholder="Örn. 12.500,00" value={tutar} onChange={(e) => { setTutar(e.target.value); setHata(null); }} /></Alan>
            <Alan etiket="Açılış tarihi" htmlFor="a-tarih"><TarihAlani id="a-tarih" max={bugun} value={tarih} onChange={(e) => { setTarih(e.target.value); setHata(null); }} /></Alan>
            <Button type="submit" variant="accent" disabled={bekliyor} data-testid="acilis-kaydet">{bekliyor ? "Kaydediliyor…" : "Açılışı kaydet"}</Button>
          </form>
        )}
        <Hata m={hata} />
      </CardContent>
    </Card>
  );
}

function Hata({ m }: { m: string | null }) { return m ? <p role="alert" data-testid="pencere-hata" className="mt-2 text-sm font-medium text-danger">{m}</p> : null; }
function Altlik({ kapat, bekliyor, etiket, bekleEtiket, onay, testid }: { kapat: () => void; bekliyor: boolean; etiket: string; bekleEtiket: string; onay: () => void; testid: string }) {
  return (
    <div className="mt-5 flex justify-end gap-2">
      <Button variant="outline" onClick={kapat} disabled={bekliyor}>Vazgeç</Button>
      <Button variant="accent" onClick={onay} disabled={bekliyor} data-testid={testid}>{bekliyor ? bekleEtiket : etiket}</Button>
    </div>
  );
}

function VirmanPenceresi({ acik, kapat, kasalar, bugun, bitti, varsayilanKaynak }: { acik: boolean; kapat: () => void; kasalar: KasaOzet[]; bugun: string; bitti: (m: string) => void; varsayilanKaynak: string }) {
  return (
    <Pencere acik={acik} kapat={kapat} baslik="Virman: hesaplar arası aktarım" testid="virman-pencere">
      <VirmanFormu kapat={kapat} kasalar={kasalar} bugun={bugun} bitti={bitti} varsayilanKaynak={varsayilanKaynak} />
    </Pencere>
  );
}
function VirmanFormu({ kapat, kasalar, bugun, bitti, varsayilanKaynak }: { kapat: () => void; kasalar: KasaOzet[]; bugun: string; bitti: (m: string) => void; varsayilanKaynak: string }) {
  const ilkKaynak = (kasalar.find((x) => x.id === varsayilanKaynak) ?? kasalar[0])?.id ?? "";
  const [kaynak, setKaynak] = React.useState(ilkKaynak);
  const [hedef, setHedef] = React.useState(kasalar.find((x) => x.id !== ilkKaynak)?.id ?? "");
  const [tutar, setTutar] = React.useState("");
  const [tarih, setTarih] = React.useState(bugun);
  const [aciklama, setAciklama] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const kasaAd = (id: string) => kasalar.find((k) => k.id === id);
  const t = tutarMetniniCevir(tutar);
  const yetersiz = t !== null && t > 0 && (kasaAd(kaynak)?.bakiyeKurus ?? 0) < t;
  function gonder() {
    if (t === null || t <= 0) { setHata("Tutarı 500,00 gibi yazın."); return; }
    if (kaynak === hedef) { setHata("Kaynak ve hedef hesap aynı olamaz."); return; }
    basla(async () => {
      const s = await virman({ kaynak, hedef, tutarKurus: t, tarih, aciklama: aciklama.trim() || undefined });
      if (!s.ok) { setHata(s.hata); return; }
      bitti(`Virman yapıldı: ${paraBicim(t)} · ${kasaAd(kaynak)?.ad} → ${kasaAd(hedef)?.ad} (fiş no ${s.sonuc.fisNo}).`);
    });
  }
  return (
    <>
      <p className="mt-2 text-sm text-muted-foreground">Örneğin kasadaki parayı bankaya yatırmak. Toplam para değişmez, yalnızca yeri değişir.</p>
      <div className="mt-4 grid gap-3">
        <Alan etiket="Paranın çıktığı hesap" htmlFor="v-kaynak"><Select id="v-kaynak" value={kaynak} onChange={(e) => { setKaynak(e.target.value); setHata(null); }}>{kasalar.map((k) => <option key={k.id} value={k.id}>{k.ad} ({paraBicim(k.bakiyeKurus)})</option>)}</Select></Alan>
        <Alan etiket="Paranın gireceği hesap" htmlFor="v-hedef"><Select id="v-hedef" value={hedef} onChange={(e) => { setHedef(e.target.value); setHata(null); }}>{kasalar.map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}</Select></Alan>
        <div className="grid gap-3 sm:grid-cols-2">
          <Alan etiket="Tutar (₺)" htmlFor="v-tutar"><Input id="v-tutar" inputMode="decimal" placeholder="Örn. 500,00" value={tutar} onChange={(e) => { setTutar(e.target.value); setHata(null); }} /></Alan>
          <Alan etiket="Tarih" htmlFor="v-tarih"><TarihAlani id="v-tarih" max={bugun} value={tarih} onChange={(e) => setTarih(e.target.value)} /></Alan>
        </div>
        <Alan etiket="Açıklama (isteğe bağlı)" htmlFor="v-acik"><Input id="v-acik" maxLength={200} value={aciklama} onChange={(e) => setAciklama(e.target.value)} /></Alan>
        {yetersiz && <p role="status" data-testid="virman-uyari" className="rounded-lg bg-warning-soft p-3 text-sm text-warning-text">Dikkat: {kasaAd(kaynak)?.ad} hesabında {paraBicim(kasaAd(kaynak)?.bakiyeKurus ?? 0)} var; bu tutar yetmiyor, hesap eksiye düşer. Yine de yapabilirsiniz.</p>}
      </div>
      <Hata m={hata} />
      <Altlik kapat={kapat} bekliyor={bekliyor} etiket="Virman yap" bekleEtiket="Yapılıyor…" onay={gonder} testid="virman-onayla" />
    </>
  );
}

function GelirPenceresi({ acik, kapat, kasalar, bugun, bitti, varsayilanKasa }: { acik: boolean; kapat: () => void; kasalar: KasaOzet[]; bugun: string; bitti: (m: string) => void; varsayilanKasa: string }) {
  return (
    <Pencere acik={acik} kapat={kapat} baslik="Diğer gelir ekle" testid="gelir-pencere">
      <GelirFormu kapat={kapat} kasalar={kasalar} bugun={bugun} bitti={bitti} varsayilanKasa={varsayilanKasa} />
    </Pencere>
  );
}
function GelirFormu({ kapat, kasalar, bugun, bitti, varsayilanKasa }: { kapat: () => void; kasalar: KasaOzet[]; bugun: string; bitti: (m: string) => void; varsayilanKasa: string }) {
  const [tur, setTur] = React.useState<HariciGelirTuru>("KIRA");
  const [kasa, setKasa] = React.useState(varsayilanKasa || kasalar[0]?.id || "");
  const [tutar, setTutar] = React.useState("");
  const [tarih, setTarih] = React.useState(bugun);
  const [aciklama, setAciklama] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  function gonder() {
    const t = tutarMetniniCevir(tutar);
    if (t === null || t <= 0) { setHata("Tutarı 2.500,00 gibi yazın."); return; }
    basla(async () => {
      const s = await hariciGelir({ tur, tutarKurus: t, kasaId: kasa, tarih, aciklama: aciklama.trim() || undefined });
      if (!s.ok) { setHata(s.hata); return; }
      bitti(`${GELIR_ADI[tur].split(" (")[0]} geliri kaydedildi: ${paraBicim(t)} (fiş no ${s.sonuc.fisNo}).`);
    });
  }
  return (
    <>
      <p className="mt-2 text-sm text-muted-foreground">Aidat dışında siteye giren para: ortak alan kirası, reklam, banka faizi gibi.</p>
      <div className="mt-4 grid gap-3">
        <Alan etiket="Gelir türü" htmlFor="g-tur"><Select id="g-tur" value={tur} onChange={(e) => setTur(e.target.value as HariciGelirTuru)}>{(Object.keys(GELIR_ADI) as HariciGelirTuru[]).map((k) => <option key={k} value={k}>{GELIR_ADI[k]}</option>)}</Select></Alan>
        <Alan etiket="Para nereye girdi?" htmlFor="g-kasa"><Select id="g-kasa" value={kasa} onChange={(e) => setKasa(e.target.value)}>{kasalar.map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}</Select></Alan>
        <div className="grid gap-3 sm:grid-cols-2">
          <Alan etiket="Tutar (₺)" htmlFor="g-tutar"><Input id="g-tutar" inputMode="decimal" placeholder="Örn. 2.500,00" value={tutar} onChange={(e) => { setTutar(e.target.value); setHata(null); }} /></Alan>
          <Alan etiket="Tarih" htmlFor="g-tarih"><TarihAlani id="g-tarih" max={bugun} value={tarih} onChange={(e) => setTarih(e.target.value)} /></Alan>
        </div>
        <Alan etiket="Açıklama (isteğe bağlı)" htmlFor="g-acik"><Input id="g-acik" maxLength={200} value={aciklama} onChange={(e) => setAciklama(e.target.value)} /></Alan>
      </div>
      <Hata m={hata} />
      <Altlik kapat={kapat} bekliyor={bekliyor} etiket="Geliri kaydet" bekleEtiket="Kaydediliyor…" onay={gonder} testid="gelir-onayla" />
    </>
  );
}

function HesapPenceresi({ acik, kapat, bitti }: { acik: boolean; kapat: () => void; bitti: (m: string) => void }) {
  return (
    <Pencere acik={acik} kapat={kapat} baslik="Kasa / banka hesabı ekle" testid="hesap-pencere">
      <HesapFormu kapat={kapat} bitti={bitti} />
    </Pencere>
  );
}
function HesapFormu({ kapat, bitti }: { kapat: () => void; bitti: (m: string) => void }) {
  const [ad, setAd] = React.useState("");
  const [tur, setTur] = React.useState<"KASA" | "BANKA">("BANKA");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  function gonder() {
    basla(async () => {
      const s = await kasaHesabiEkle({ ad, tur });
      if (!s.ok) { setHata(s.hata); return; }
      bitti(`"${s.kasa.ad}" hesabı eklendi.`);
    });
  }
  return (
    <>
      <div className="mt-4 grid gap-3">
        <Alan etiket="Hesap adı" htmlFor="h-ad"><Input id="h-ad" maxLength={60} placeholder="Örn. Banka-3 (yedek)" value={ad} onChange={(e) => { setAd(e.target.value); setHata(null); }} /></Alan>
        <Alan etiket="Türü" htmlFor="h-tur"><Select id="h-tur" value={tur} onChange={(e) => setTur(e.target.value as "KASA" | "BANKA")}><option value="BANKA">Banka hesabı</option><option value="KASA">Nakit kasa</option></Select></Alan>
      </div>
      <Hata m={hata} />
      <Altlik kapat={kapat} bekliyor={bekliyor} etiket="Hesabı ekle" bekleEtiket="Ekleniyor…" onay={gonder} testid="hesap-onayla" />
    </>
  );
}

function GelirIptalPenceresi({ hedef, kapat, bitti }: { hedef: HariciGelirKaydi | null; kapat: () => void; bitti: (m: string) => void }) {
  const [gerekce, setGerekce] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  React.useEffect(() => { setGerekce(""); setHata(null); }, [hedef?.id]);
  function gonder() {
    if (!hedef) return;
    if (gerekce.trim().length < 3) { setHata("İptal gerekçesini yazın (en az 3 harf)."); return; }
    basla(async () => {
      const s = await hariciGelirIptal(hedef.id, gerekce.trim());
      if (!s.ok) { setHata(s.hata); return; }
      bitti(`Gelir kaydı iptal edildi (ters fiş no ${s.tersFisNo}).`);
    });
  }
  return (
    <Pencere acik={!!hedef} kapat={kapat} baslik="Gelir kaydını iptal et" testid="gelir-iptal-pencere">
      {hedef && (
        <>
          <p className="mt-3 text-sm"><strong>{hedef.tur}</strong> · {paraBicim(hedef.tutarKurus)} · {tarihBicim(hedef.tarih)}</p>
          <label htmlFor="gi-gerekce" className="mt-4 block text-sm font-medium">Gerekçe (zorunlu)</label>
          <textarea id="gi-gerekce" value={gerekce} onChange={(e) => { setGerekce(e.target.value); setHata(null); }} rows={3} className="mt-1.5 w-full rounded-lg border border-border bg-card p-3 text-sm" />
          <Hata m={hata} />
          <Altlik kapat={kapat} bekliyor={bekliyor} etiket="Geliri iptal et" bekleEtiket="İptal ediliyor…" onay={gonder} testid="gelir-iptal-onayla" />
        </>
      )}
    </Pencere>
  );
}
