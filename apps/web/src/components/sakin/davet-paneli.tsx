"use client";
// A6: yönetici "Sakin davetleri". Akış: liste oluştur -> telefonları kontrol et + onayla -> SMS önizle -> Gönder (demo). Gerçek SMS HİÇ gönderilmez.
import * as React from "react";
import { AlertCircle, CheckCircle2, ExternalLink, MessageSquareText, PhoneOff, Send, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { sakinDavetGonderDemo, sakinDavetListele, sakinDavetListesiOlustur, sakinDavetOnayla, sakinDavetOnizle } from "@/lib/veri/sakin-davet-actions";
import { tarihBicim } from "@/lib/format";

type Liste = Extract<Awaited<ReturnType<typeof sakinDavetListele>>, { ok: true }>["liste"];
type Onizleme = Extract<Awaited<ReturnType<typeof sakinDavetOnizle>>, { ok: true }>["onizleme"];
type Gonderim = Extract<Awaited<ReturnType<typeof sakinDavetGonderDemo>>, { ok: true }>["sonuc"];
type Atlanan = { daire: string; neden: string }[];

const TON = { TASLAK: "warning", ONAYLANDI: "primary", GONDERILDI_DEMO: "accent" } as const;
type Satir = Liste["davetler"][number];
const notMetni = (d: Satir) => d.girisYapti ? `Giriş: ${tarih(d.girisTarihi)}` : d.jetonSuresiDoldu ? "Bağlantı süresi doldu" : d.durum === "GONDERILDI_DEMO" ? `Bağlantı ${tarih(d.sonGecerlilik)} tarihine kadar geçerli` : d.durum === "ONAYLANDI" ? `Onay: ${tarih(d.onayTarihi)}` : "Telefon numarasını kontrol edin";
const tarih = (iso: string | null) => (iso ? tarihBicim(iso.slice(0, 10)) : "—");

export function DavetPaneli({ ilk }: { ilk: Liste }) {
  const [liste, setListe] = React.useState<Liste>(ilk);
  const [secili, setSecili] = React.useState<Set<string>>(new Set());
  const [atlanan, setAtlanan] = React.useState<Atlanan>([]);
  const [onizleme, setOnizleme] = React.useState<Onizleme | null>(null);
  const [gonderim, setGonderim] = React.useState<Gonderim | null>(null);
  const [mesaj, setMesaj] = React.useState<{ tur: "hata" | "bilgi"; metin: string } | null>(null);
  const [mesgul, basla] = React.useTransition();

  const yenile = async () => { const r = await sakinDavetListele(); if (r.ok) setListe(r.liste); else setMesaj({ tur: "hata", metin: r.hata }); };
  const seciliSatirlar = liste.davetler.filter((d) => secili.has(d.id));
  const onaylanabilir = seciliSatirlar.filter((d) => d.durum === "TASLAK" && !d.girisYapti);
  const gonderilebilir = seciliSatirlar.filter((d) => d.durum === "ONAYLANDI");
  const secilebilir = liste.davetler.filter((d) => !d.girisYapti);
  const degistir = (id: string) => setSecili((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const hepsi = () => setSecili((s) => (s.size === secilebilir.length ? new Set() : new Set(secilebilir.map((d) => d.id))));

  const olustur = () => basla(async () => {
    setMesaj(null); setGonderim(null);
    const r = await sakinDavetListesiOlustur();
    if (!r.ok) return setMesaj({ tur: "hata", metin: r.hata });
    setAtlanan(r.sonuc.atlanan);
    await yenile();
    setMesaj({ tur: "bilgi", metin: r.sonuc.olusan.length ? `${r.sonuc.olusan.length} yeni davet taslağı oluşturuldu.` : "Yeni davet gerekmiyor; tüm uygun daireler zaten listede." });
  });
  const onayla = () => basla(async () => {
    setMesaj(null);
    const r = await sakinDavetOnayla(onaylanabilir.map((d) => d.id));
    if (!r.ok) return setMesaj({ tur: "hata", metin: r.hata });
    setAtlanan(r.sonuc.atlanan);
    await yenile();
    setMesaj({ tur: "bilgi", metin: `${r.sonuc.islenen.length} davet onaylandı. Artık "Gönder (demo)" yapabilirsiniz.` });
  });
  const onizle = () => basla(async () => {
    setMesaj(null);
    const r = await sakinDavetOnizle(seciliSatirlar.length ? seciliSatirlar.map((d) => d.id) : undefined);
    if (!r.ok) return setMesaj({ tur: "hata", metin: r.hata });
    setOnizleme(r.onizleme);
  });
  const gonder = () => basla(async () => {
    setMesaj(null);
    const r = await sakinDavetGonderDemo(gonderilebilir.map((d) => d.id));
    if (!r.ok) return setMesaj({ tur: "hata", metin: r.hata });
    setGonderim(r.sonuc); setAtlanan(r.sonuc.atlanan); setSecili(new Set());
    await yenile();
  });

  return (
    <div className="space-y-5" data-testid="davet-paneli">
      <Card className="flex items-start gap-3 border-accent/30 bg-accent-soft p-4 text-sm" role="note">
        <MessageSquareText className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
        <p><strong>Demo:</strong> Bu ekranda gerçek SMS gönderilmez. &quot;Gönder (demo)&quot; yalnızca mesajın nasıl görüneceğini ve sakinin giriş bağlantısını üretir. Sakin şifre kullanmaz; telefonuna gelen kodla girer. Gönderimden önce telefon listesini siz onaylarsınız.</p>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5" data-testid="davet-sayilar">
        {([["Toplam", liste.sayilar.toplam], ["Onay bekleyen", liste.sayilar.taslak], ["Onaylandı", liste.sayilar.onaylandi], ["Gönderildi (demo)", liste.sayilar.gonderildi], ["Giriş yaptı", liste.sayilar.girisYapti]] as const).map(([ad, n]) => (
          <Card key={ad} className="p-3"><p className="text-xs text-muted-foreground">{ad}</p><p className="text-2xl font-semibold tabular-nums">{n}</p></Card>
        ))}
      </div>

      {mesaj && (
        <p role={mesaj.tur === "hata" ? "alert" : "status"} data-testid="davet-mesaj" className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${mesaj.tur === "hata" ? "border-warning/40 bg-warning-soft text-warning-text" : "border-success/30 bg-success-soft text-success-text"}`}>
          {mesaj.tur === "hata" ? <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />}{mesaj.metin}
        </p>
      )}

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={olustur} disabled={mesgul} data-testid="davet-olustur"><UserPlus /> Davet listesi oluştur</Button>
          <Button onClick={onayla} disabled={mesgul || onaylanabilir.length === 0} data-testid="davet-onayla">Seçilenlerin telefonlarını onayla ({onaylanabilir.length})</Button>
          <Button variant="outline" onClick={onizle} disabled={mesgul || liste.davetler.length === 0} data-testid="davet-onizle"><MessageSquareText /> SMS önizle</Button>
          <Button variant="accent" onClick={gonder} disabled={mesgul || gonderilebilir.length === 0} data-testid="davet-gonder"><Send /> Gönder (demo) ({gonderilebilir.length})</Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Sıra: listeyi oluşturun, satırları seçip telefonları kontrol ederek onaylayın, önizleyin, gönderin.</p>
      </Card>

      {liste.davetler.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-8 text-center" data-testid="davet-bos">
          <UserPlus className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">Henüz davet listesi yok.</p>
          <p className="text-sm text-muted-foreground">&quot;Davet listesi oluştur&quot; ile telefonu kayıtlı dairelerden liste hazırlayın.</p>
        </Card>
      ) : (
        <Card className="overflow-x-auto max-md:hidden" data-testid="davet-liste">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="w-14 px-3 py-3"><input type="checkbox" className="size-5" aria-label="Hepsini seç" checked={secilebilir.length > 0 && secili.size === secilebilir.length} onChange={hepsi} /></th>
                <th scope="col" className="px-3 py-3">Daire</th><th scope="col" className="px-3 py-3">Telefon (maskeli)</th><th scope="col" className="px-3 py-3">Durum</th><th scope="col" className="px-3 py-3">Not</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {liste.davetler.map((d) => (
                <tr key={d.id} data-testid="davet-satir" data-daire={d.daireKod}>
                  <td className="px-3 py-2"><input type="checkbox" className="size-5" aria-label={`${d.daireKod} dairesini seç`} checked={secili.has(d.id)} disabled={d.girisYapti} onChange={() => degistir(d.id)} /></td>
                  <td className="px-3 py-3 font-medium">{d.daireKod}</td>
                  <td className="px-3 py-3 tabular-nums">{d.telefonMaskeli}</td>
                  <td className="px-3 py-3"><Badge tone={d.girisYapti ? "success" : TON[d.durum]}>{d.durumEtiketi}</Badge></td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">
                    {d.girisYapti ? `Giriş: ${tarih(d.girisTarihi)}` : d.jetonSuresiDoldu ? "Bağlantı süresi doldu" : d.durum === "GONDERILDI_DEMO" ? `Bağlantı ${tarih(d.sonGecerlilik)} tarihine kadar geçerli` : d.durum === "ONAYLANDI" ? `Onay: ${tarih(d.onayTarihi)}` : "Telefon numarasını kontrol edin"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {liste.davetler.length > 0 && (
        <ul className="space-y-2 md:hidden" data-testid="davet-kartlar" aria-label="Davet listesi">
          {liste.davetler.map((d) => (
            <li key={d.id}><Card className="flex items-start gap-3 p-3" data-testid="davet-kart" data-daire={d.daireKod}>
              <input type="checkbox" className="mt-1 size-6 shrink-0" aria-label={`${d.daireKod} dairesini seç`} checked={secili.has(d.id)} disabled={d.girisYapti} onChange={() => degistir(d.id)} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{d.daireKod}</span><Badge tone={d.girisYapti ? "success" : TON[d.durum]}>{d.durumEtiketi}</Badge></div>
                <p className="text-sm tabular-nums">{d.telefonMaskeli}</p>
                <p className="text-xs text-muted-foreground">{notMetni(d)}</p>
              </div>
            </Card></li>
          ))}
        </ul>
      )}

      {onizleme && (
        <Card className="space-y-3 p-5" data-testid="davet-onizleme">
          <h2 className="text-base font-semibold">SMS önizleme</h2>
          <p className="rounded-lg bg-muted p-3 font-mono text-sm break-words" data-testid="sms-metin">{onizleme.metin}</p>
          <p className="text-sm text-muted-foreground"><span data-testid="sms-karakter">{onizleme.karakter}</span> karakter (hedef en çok 160) · {onizleme.kisiSayisi} kişiye gidecek{onizleme.daireler.length > 0 && <>: {onizleme.daireler.join(", ")}</>}</p>
          <p className="text-xs text-muted-foreground">Bağlantı kısmı (yıldızlar) gönderimde kişiye özel üretilir. Metinde tutar, borç veya isim yoktur. Metin taslaktır; avukat onayı bekliyor.</p>
          {onizleme.uyari && <p role="alert" className="text-sm text-warning-text">{onizleme.uyari}</p>}
        </Card>
      )}

      {gonderim && (
        <Card className="space-y-3 border-success/30 p-5" data-testid="davet-sonuc">
          <h2 className="flex items-center gap-2 text-base font-semibold text-success-text"><CheckCircle2 className="size-5" aria-hidden /> {gonderim.mesajlar.length} davet hazırlandı (demo)</h2>
          <p className="text-sm" data-testid="gercek-sms-yok"><strong>Gerçek SMS gönderilmedi.</strong> Aşağıdaki bağlantılar demoda sakin telefonuna giden bağlantıyı temsil eder; tıklayarak sakin girişini deneyebilirsiniz.</p>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {gonderim.mesajlar.map((m) => (
              <li key={m.daireKod} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm" data-testid="demo-baglanti">
                <span><strong>{m.daireKod}</strong> · {m.telefonMaskeli}</span>
                <a href={`/d/${m.demoJeton}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-primary underline">Demo bağlantısını aç <ExternalLink className="size-4" aria-hidden /></a>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {atlanan.length > 0 && (
        <Card className="space-y-2 p-5" data-testid="davet-atlanan">
          <h2 className="flex items-center gap-2 text-base font-semibold"><AlertCircle className="size-5 text-warning-text" aria-hidden /> Atlanan daireler ve nedenleri</h2>
          <ul className="space-y-1 text-sm">{atlanan.map((a, i) => <li key={`${a.daire}-${i}`}><strong>{a.daire}:</strong> <span className="text-muted-foreground">{a.neden}</span></li>)}</ul>
        </Card>
      )}

      {liste.telefonsuz.length > 0 && (
        <Card className="space-y-2 p-5" data-testid="davet-telefonsuz">
          <h2 className="flex items-center gap-2 text-base font-semibold"><PhoneOff className="size-5 text-warning-text" aria-hidden /> Telefonu kayıtlı olmayan daireler ({liste.telefonsuz.length})</h2>
          <p className="text-sm text-muted-foreground">Bu dairelere davet gönderilemez. Daireler ve kişiler ekranından telefon ekleyin.</p>
          <p className="text-sm font-medium">{liste.telefonsuz.join(", ")}</p>
        </Card>
      )}
    </div>
  );
}
