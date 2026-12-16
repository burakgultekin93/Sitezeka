"use client";
import * as React from "react";
import { AlertTriangle, Check, CheckCircle2, ClipboardCopy, Loader2, MessageSquareText, Save, Search, Send, Sparkles } from "lucide-react";
import type { Adim, Cevap, Taslak, Ton } from "@sitezeka/asistan";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { soruSor, taslakKaydet, taslaklariListele, type TaslakKayit } from "@/lib/veri/asistan-actions";

const ARAC_ETIKET: Record<Adim["arac"], string> = {
  borclu_daireler: "Borç listesi hesap motorundan alındı",
  daire_ozeti: "Daire bakiyesi hesap motorundan alındı",
  eksik_yukumlulukler: "Yükümlülük takvimi kontrol edildi",
  tahsilat_ozeti: "Tahsilat özeti hesap motorundan alındı",
  banka_bekleyen: "Eşleşmeyi bekleyen banka hareketleri listelendi",
  hatirlatma_taslagi: "Her daire için ayrı hatırlatma taslağı yazıldı",
  genel_kurul_durumu: "Genel kurul durumu kontrol edildi",
};
/** Motor "1.234,56 TL" üretir; ekranda tasarım sistemi gereği "₺" gösterilir (yalnızca görünüm). */
const para = (m: string) => m.replace(/(\d) TL\b/g, "$1 ₺");
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Tur { id: number; soru: string; cevap: Cevap | null; gorunenAdim: number; bitti: boolean; hata?: string }

function KaynakRozeti({ metin }: { metin: string }) {
  const m = /^(.*?) (\d{2}\.\d{2}\.\d{4})$/.exec(metin);
  return <Badge tone="primary">{m ? `${m[1]} · ${m[2]}` : metin}</Badge>;
}

function CevapTablosu({ tablo }: { tablo: NonNullable<Cevap["tablo"]> }) {
  const sag = tablo.basliklar.map((_, i) => tablo.satirlar.length > 0 && tablo.satirlar.every((r) => /(₺|TL)\s*$/.test(r[i] ?? "")));
  return (
    <div className="rounded-lg border border-border bg-card" data-testid="asistan-tablo">
      <Table>
        <THead>
          <TR className="hover:bg-transparent">{tablo.basliklar.map((b, i) => <TH key={b} align={sag[i] ? "right" : undefined}>{b}</TH>)}</TR>
        </THead>
        <TBody>
          {tablo.satirlar.map((r, ri) => (
            <TR key={ri} data-testid="asistan-tablo-satir">{r.map((h, i) => <TD key={i} align={sag[i] ? "right" : undefined} className={sag[i] ? "whitespace-nowrap font-medium" : ""}>{para(h)}</TD>)}</TR>
          ))}
          {tablo.toplam && (
            <TR className="bg-muted font-semibold hover:bg-muted" data-testid="asistan-tablo-toplam">
              {tablo.toplam.map((h, i) => <TD key={i} align={sag[i] ? "right" : undefined} className="whitespace-nowrap">{para(h)}</TD>)}
            </TR>
          )}
        </TBody>
      </Table>
    </div>
  );
}

function TaslakKarti({ taslak, kaydedildi, onKaydet }: { taslak: Taslak; kaydedildi: boolean; onKaydet: () => Promise<void> }) {
  const [kopya, setKopya] = React.useState(false);
  const [kaydediliyor, setKaydediliyor] = React.useState(false);
  async function kopyala() {
    try { await navigator.clipboard.writeText(taslak.metin); } catch { /* panoya erişilemedi: sessiz */ }
    setKopya(true);
    setTimeout(() => setKopya(false), 2000);
  }
  return (
    <Card className="overflow-hidden p-0" data-testid="taslak-karti">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-warning-soft px-4 py-2">
        <p className="text-xs font-bold tracking-wide text-warning-text">TASLAK — YÖNETİCİ ONAYI BEKLİYOR (gönderilmedi)</p>
        {taslak.kanal && <Badge tone="neutral">{taslak.kanal === "EPOSTA" ? "E-posta" : taslak.kanal === "SMS" ? "SMS" : "Portal"} için</Badge>}
      </div>
      <div className="p-4">
        <p className="text-sm font-semibold">{taslak.daire} <span className="font-normal text-muted-foreground">· {taslak.alici}</span></p>
        <p className="mt-2 whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm leading-relaxed">{taslak.metin}</p>
        {taslak.uyari && taslak.uyari.length > 0 && (
          <ul className="mt-2 list-disc pl-5 text-xs text-muted-foreground">{taslak.uyari.map((u) => <li key={u}>{u}</li>)}</ul>
        )}
        {taslak.ortakAlanUyarisi && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text" data-testid="ortak-alan-uyarisi">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {taslak.ortakAlanUyarisi}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={kopyala}>
            {kopya ? <Check /> : <ClipboardCopy />} {kopya ? "Kopyalandı" : "Kopyala"}
          </Button>
          {kaydedildi ? (
            <Badge tone="success" className="px-3 py-1.5 text-sm" data-testid="kaydedildi-rozeti"><CheckCircle2 className="size-4" aria-hidden /> Kaydedildi</Badge>
          ) : (
            <Button size="sm" disabled={kaydediliyor} onClick={async () => { setKaydediliyor(true); try { await onKaydet(); } finally { setKaydediliyor(false); } }}>
              {kaydediliyor ? <Loader2 className="animate-spin" /> : <Save />} Taslak olarak kaydet
            </Button>
          )}
          <span className="text-xs text-muted-foreground">Gönderim pilot aşamasında (SMS/e-posta)</span>
        </div>
      </div>
    </Card>
  );
}

function TurGorunumu({ tur, kayitliAnahtarlar, onKaydet, onTon, oneriSec }: {
  tur: Tur; kayitliAnahtarlar: Set<string>; onKaydet: (t: Taslak) => Promise<void>; onTon: (ton: Ton) => Promise<void>; oneriSec: (s: string) => void;
}) {
  const c = tur.cevap;
  const ton = c?.taslaklar?.[0]?.ton;
  const [tonBekliyor, setTonBekliyor] = React.useState(false);
  return (
    <div className="grid gap-3" data-testid="asistan-tur">
      <div className="flex justify-end">
        <p className="max-w-[90%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">{tur.soru}</p>
      </div>
      <Card className="border-accent/30 bg-accent-soft/50 p-4 sm:p-5" data-testid="asistan-cevap-karti">
        <div className="flex items-center gap-2 text-sm font-semibold text-accent">
          <Sparkles className="size-4" aria-hidden /> Doku Yönetim Asistan
          <Badge tone="accent" className="ml-1">Öneri — siz onaylarsınız</Badge>
        </div>

        {tur.hata && <p role="alert" className="mt-3 text-sm text-warning-text">{tur.hata}</p>}

        {!c && !tur.hata && <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground" role="status"><Loader2 className="size-4 animate-spin" aria-hidden /> Düşünüyorum…</p>}

        {c && c.adimlar.length > 0 && (
          <ol className="mt-3 grid gap-1.5" aria-label="Düşünme izi" data-testid="dusunme-izi">
            {c.adimlar.slice(0, tur.gorunenAdim).map((a, i) => {
              const son = i === tur.gorunenAdim - 1 && !tur.bitti;
              return (
                <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                  {son ? <Loader2 className="size-4 animate-spin text-accent" aria-hidden /> : <CheckCircle2 className="size-4 text-success" aria-hidden />}
                  {ARAC_ETIKET[a.arac] ?? a.arac}
                </li>
              );
            })}
          </ol>
        )}

        {c && tur.bitti && (
          <div className="mt-4 grid gap-3" data-testid="asistan-cevap">
            <p className="text-[15px] leading-relaxed">{para(c.cevapMetni)}</p>
            {c.not && <p className="text-xs text-muted-foreground">{c.not}</p>}
            {c.filtre && (
              <p className="flex items-start gap-2 text-sm text-muted-foreground" data-testid="filtre-satiri">
                <Search className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>Sorguladım: {c.filtre.replace(/^Sorguladım:\s*/i, "")}</span>
              </p>
            )}
            {c.tablo && <CevapTablosu tablo={c.tablo} />}
            {c.kaynaklar.length > 0 && (
              <div className="flex flex-wrap items-center gap-2" data-testid="kaynak-rozetleri">
                <span className="text-xs text-muted-foreground">Kaynak:</span>
                {c.kaynaklar.map((k) => <KaynakRozeti key={k} metin={k} />)}
              </div>
            )}
            {c.desteklenmiyor && c.oneriler && (
              <div className="flex flex-wrap gap-2" data-testid="oneri-cipleri-cevap">
                {c.oneriler.map((o) => (
                  <button key={o} type="button" onClick={() => oneriSec(o)} className="min-h-11 rounded-full border border-accent/30 bg-card px-4 py-2 text-left text-sm text-accent hover:bg-accent-soft">{o}</button>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {c?.taslaklar && c.taslaklar.length > 0 && tur.bitti && (
        <section aria-label="Hatırlatma taslakları" className="grid gap-3" data-testid="taslaklar">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">{c.taslaklar.length} taslak hazır <span className="text-sm font-normal text-muted-foreground">· her daire için ayrı</span></h2>
            <div className="flex items-center gap-2" role="group" aria-label="Ton seçimi">
              <span className="text-sm text-muted-foreground">Ton:</span>
              {(["NAZIK", "RESMI"] as const).map((t) => (
                <Button
                  key={t} size="sm" variant={ton === t ? "default" : "outline"} aria-pressed={ton === t} disabled={tonBekliyor}
                  onClick={async () => { if (ton === t) return; setTonBekliyor(true); try { await onTon(t); } finally { setTonBekliyor(false); } }}
                >{t === "NAZIK" ? "Nazik" : "Resmi"}</Button>
              ))}
              {tonBekliyor && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Yeniden yazılıyor" />}
            </div>
          </div>
          <div className="grid gap-3 xl:grid-cols-2">
            {c.taslaklar.map((t) => (
              <TaslakKarti key={`${t.daire}|${t.ton}`} taslak={t} kaydedildi={kayitliAnahtarlar.has(`${t.daire}|${t.ton}|${t.metin}`)} onKaydet={() => onKaydet(t)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

const tarihSaat = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("tr-TR")} ${d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}`;
};

export function AsistanEkrani({ oneriler, kayitlilar, baslangicSorusu }: { oneriler: string[]; kayitlilar: TaslakKayit[]; /** Komut çubuğundan ("AI'a sor") gelen soru: sayfa açılınca bir kez sorulur. */ baslangicSorusu?: string }) {
  const [soru, setSoru] = React.useState("");
  const [turlar, setTurlar] = React.useState<Tur[]>([]);
  const [kayit, setKayit] = React.useState<TaslakKayit[]>(kayitlilar);
  const [kayitSet, setKayitSet] = React.useState<Set<string>>(new Set());
  const sayac = React.useRef(0);
  const mesgul = turlar.some((t) => !t.bitti && !t.hata);

  const guncelle = (id: number, y: Partial<Tur>) => setTurlar((l) => l.map((t) => (t.id === id ? { ...t, ...y } : t)));

  const baslandi = React.useRef(false);
  React.useEffect(() => {
    if (!baslangicSorusu || baslandi.current) return;
    baslandi.current = true;
    window.history.replaceState(null, "", "/asistan"); // yenilemede aynı soru tekrar sorulmasın
    void sor(baslangicSorusu);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  async function sor(metin: string) {
    const s = metin.trim();
    if (!s || mesgul) return;
    setSoru("");
    const id = ++sayac.current;
    setTurlar((l) => [{ id, soru: s, cevap: null, gorunenAdim: 0, bitti: false }, ...l]);
    try {
      const cevap = await soruSor(s);
      guncelle(id, { cevap });
      for (let i = 1; i <= cevap.adimlar.length; i++) {
        guncelle(id, { gorunenAdim: i });
        await bekle(400);
      }
      guncelle(id, { bitti: true });
    } catch {
      guncelle(id, { hata: "Şu an yanıt veremedim. Lütfen biraz sonra yeniden deneyin." });
    }
  }

  async function tonDegistir(tur: Tur, ton: Ton) {
    const temiz = tur.soru.replace(/resmi( ton\w*)?/gi, "").replace(/\s+/g, " ").trim();
    const yeniSoru = ton === "RESMI" ? `${temiz} resmi ton` : temiz;
    const cevap = await soruSor(yeniSoru);
    guncelle(tur.id, { cevap, gorunenAdim: cevap.adimlar.length });
  }

  async function kaydet(t: Taslak) {
    await taslakKaydet({ daire: t.daire, ton: t.ton, metin: t.metin });
    setKayitSet((s) => new Set(s).add(`${t.daire}|${t.ton}|${t.metin}`));
    setKayit(await taslaklariListele());
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid content-start gap-5">
        <Card className="border-accent/30 p-4 sm:p-5">
          <form onSubmit={(e) => { e.preventDefault(); void sor(soru); }}>
            <label htmlFor="asistan-soru" className="flex items-center gap-2 text-sm font-semibold"><MessageSquareText className="size-4 text-accent" aria-hidden /> Ne öğrenmek veya hazırlatmak istersiniz?</label>
            <textarea
              id="asistan-soru" value={soru} onChange={(e) => setSoru(e.target.value)} rows={3} maxLength={1000}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sor(soru); } }}
              placeholder="Örn. B blokta 3 aydan fazla borcu olanları listele ve hatırlatma yazısı hazırla"
              className="mt-2 w-full resize-none rounded-lg border border-border bg-card p-3 text-base focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">Asistan hiçbir şey göndermez, silmez, değiştirmez. Yalnızca bilgi verir ve taslak yazar.</p>
              <Button type="submit" disabled={!soru.trim() || mesgul}><Send /> Sor</Button>
            </div>
          </form>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Örnek sorular" data-testid="oneri-cipleri">
            {oneriler.map((o) => (
              <button key={o} type="button" disabled={mesgul} onClick={() => void sor(o)}
                className="min-h-11 rounded-full border border-accent/30 bg-accent-soft px-4 py-2 text-left text-sm text-accent hover:bg-accent/10 disabled:opacity-50">{o}</button>
            ))}
          </div>
        </Card>

        {turlar.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-10 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent"><Sparkles className="size-7" aria-hidden /></span>
            <h2 className="text-lg font-semibold">Bir soru sorun veya örneklerden birini seçin</h2>
            <p className="max-w-md text-sm text-muted-foreground">Borçlu daireleri bulur, tabloya döker, kişiye özel hatırlatma taslakları yazar. Sayıları hesap motoru üretir; yapay zekâ sayı uydurmaz.</p>
          </div>
        )}

        {turlar.map((t) => (
          <TurGorunumu key={t.id} tur={t} kayitliAnahtarlar={kayitSet} onKaydet={kaydet} onTon={(ton) => tonDegistir(t, ton)} oneriSec={(s) => void sor(s)} />
        ))}
      </div>

      <aside aria-label="Kaydedilen taslaklar" className="lg:sticky lg:top-6 lg:self-start">
        <Card className="p-4" data-testid="kayitli-taslaklar">
          <h2 className="text-base font-semibold">Kaydedilen taslaklar <Badge tone="neutral" className="ml-1">{kayit.length}</Badge></h2>
          {kayit.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Henüz taslak kaydetmediniz. Kaydettikleriniz burada görünür; hiçbiri gönderilmez.</p>
          ) : (
            <ul className="mt-3 grid max-h-[28rem] gap-2 overflow-y-auto">
              {kayit.map((k) => (
                <li key={k.id} className="rounded-lg border border-border p-3 text-sm" data-testid="kayitli-taslak">
                  <p className="flex items-center justify-between gap-2 font-medium">{k.daire ?? "Genel"} <span className="text-xs font-normal text-muted-foreground">{tarihSaat(k.tarih)}</span></p>
                  <p className="mt-1 line-clamp-2 text-muted-foreground">{k.metin}</p>
                  <Badge tone="warning" className="mt-1.5">Taslak · gönderilmedi</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  );
}
