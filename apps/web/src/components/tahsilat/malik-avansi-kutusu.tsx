"use client";
// RP-8 (ONAY-80 A): "Malik avansını kiracı borcuna uygula". Malik devir (açılış) alacağı kiracı dönemi borcuna KENDİLİĞİNDEN düşmez;
// yönetici tutarı seçip onaylar. Sunucu tutarı doğrular (en çok bekleyen avans ve kiracının vadesi gelmiş borcu); hesap burada yapılmaz.
import * as React from "react";
import { Undo2, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tutar } from "@/components/tutar";
import { Alan } from "@/components/borclandir/ortak";
import { bildir } from "@/components/ortak/bildirim";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { paraBicim, tarihBicim, tutarMetniniCevir } from "@/lib/format";
import { malikAvansiDurum, malikAvansiGeriAl, malikAvansiUygula } from "@/lib/veri/devir-avans-actions";
import type { MalikAvansiDurum } from "@/lib/veri/devir-avans";

const tutarMetni = (k: number) => paraBicim(k).replace(/\s?₺$/, "");
const VARSAYILAN_NEDEN = "Yönetici onayı: malik avansı kiracı borcuna uygulandı";

export function MalikAvansiKutusu({ daireKod, yenilemeAnahtari, degisti }: { daireKod: string; yenilemeAnahtari: number; degisti?: () => void }) {
  const { izinVar } = useYetki();
  const [d, setD] = React.useState<MalikAvansiDurum | null>(null);
  const [tutar, setTutar] = React.useState("");
  const [neden, setNeden] = React.useState(VARSAYILAN_NEDEN);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const [sayac, setSayac] = React.useState(0);

  React.useEffect(() => {
    let iptal = false;
    malikAvansiDurum(daireKod).then((r) => { if (!iptal) setD(r.ok ? r.durum : null); }).catch(() => { if (!iptal) setD(null); });
    return () => { iptal = true; };
  }, [daireKod, yenilemeAnahtari, sayac]);
  React.useEffect(() => { setTutar(""); setHata(null); }, [daireKod]);

  if (!d || (d.bekleyenKurus <= 0 && d.uygulamalar.length === 0)) return null;
  const yazabilir = izinVar("tahsilat.gir");
  const geriAlabilir = izinVar("kayit.iptal");

  function uygula() {
    const t = tutarMetniniCevir(tutar);
    if (t === null || t <= 0) { setHata("Tutarı 1.000,00 gibi yazın."); return; }
    basla(async () => {
      const r = await malikAvansiUygula({ daireKod, tutarKurus: t, neden });
      if (!r.ok) { setHata(r.hata); return; }
      setHata(null); setTutar(""); setSayac((n) => n + 1); degisti?.();
      bildir({ baslik: "Malik avansı kiracı borcuna uygulandı", nesne: daireKod, tutarKurus: r.sonuc.uygulananKurus, aciklama: `Muhasebe fişi no ${r.sonuc.fisNolari.join(", ")}.`, testid: "bildirim-avans-uygulandi" });
    });
  }
  function geriAl(odemeId: string) {
    basla(async () => {
      const r = await malikAvansiGeriAl(odemeId, "Malik avansı uygulaması yönetici tarafından geri alındı");
      if (!r.ok) { setHata(r.hata); return; }
      setHata(null); setSayac((n) => n + 1); degisti?.();
      bildir({ baslik: "Uygulama geri alındı", nesne: daireKod, aciklama: `Ters fiş no ${r.sonuc.tersFisNolari.join(", ")}. Avans malik hesabında beklemeye döndü.`, testid: "bildirim-avans-geri-alindi" });
    });
  }

  return (
    <section aria-label="Malik avansı" data-testid="malik-avansi-kutusu" data-bekleyen={d.bekleyenKurus} data-uygulanabilir={d.uygulanabilirKurus} className="grid gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4">
      <div>
        <h3 className="font-semibold">Malik avansı (kiracı borcuna uygulanmadı)</h3>
        <p className="text-sm text-muted-foreground">
          Açılıştan gelen malik alacağı, kiracının sorumlu olduğu borca kendiliğinden düşmez; malik hesabında bekler. Gerekirse siz onaylayarak uygulayın.
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-muted-foreground">Bekleyen malik avansı</dt><dd className="font-semibold" data-testid="malik-avansi-bekleyen"><Tutar kurus={d.bekleyenKurus} tur="alacak" /></dd></div>
        <div><dt className="text-muted-foreground">Kiracı borcuna uygulanabilir</dt><dd className="font-semibold" data-testid="malik-avansi-uygulanabilir"><Tutar kurus={d.uygulanabilirKurus} tur="notr" /></dd></div>
      </dl>
      {yazabilir && d.uygulanabilirKurus > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Alan etiket="Uygulanacak tutar (₺)" htmlFor={`ma-tutar-${daireKod}`}>
            <Input id={`ma-tutar-${daireKod}`} data-testid="malik-avansi-tutar" inputMode="decimal" placeholder="Örn. 500,00" value={tutar} onChange={(e) => { setTutar(e.target.value); setHata(null); }} />
            <button type="button" className="mt-1 min-h-8 text-left text-xs text-primary underline underline-offset-2" data-testid="malik-avansi-tumu" onClick={() => setTutar(tutarMetni(d.uygulanabilirKurus))}>En çok uygulanabilir tutarı yaz</button>
          </Alan>
          <Alan etiket="Neden (zorunlu)" htmlFor={`ma-neden-${daireKod}`}>
            <Input id={`ma-neden-${daireKod}`} data-testid="malik-avansi-neden" maxLength={300} value={neden} onChange={(e) => setNeden(e.target.value)} />
          </Alan>
          <div className="sm:col-span-2">
            <Button onClick={uygula} disabled={bekliyor} data-testid="malik-avansi-uygula"><ArrowRightLeft aria-hidden /> {bekliyor ? "Uygulanıyor…" : "Malik avansını kiracı borcuna uygula"}</Button>
          </div>
        </div>
      )}
      {hata && <p role="alert" data-testid="malik-avansi-hata" className="text-sm font-medium text-danger">{hata}</p>}
      {d.uygulamalar.length > 0 && (
        <ul className="grid gap-2 text-sm" data-testid="malik-avansi-uygulamalar">
          {d.uygulamalar.map((u) => (
            <li key={u.odemeId} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2" data-testid="malik-avansi-uygulama" data-kurus={u.tutarKurus}>
              <span>{tarihBicim(u.tarih)} · <Tutar kurus={u.tutarKurus} tur="notr" /> kiracı borcuna uygulandı</span>
              {geriAlabilir && <Button variant="outline" onClick={() => geriAl(u.odemeId)} disabled={bekliyor} data-testid="malik-avansi-geri-al"><Undo2 aria-hidden /> Geri al</Button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
