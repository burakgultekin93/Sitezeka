"use client";
// KY-F: kaydın altında "şu tarihte şu kişi tarafından değiştirildi" izi (DenetimIzi'nden, salt okur). Düğme -> pencere.
import * as React from "react";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pencere } from "@/components/ui/pencere";
import { degisiklikIzi, type IzSatiri, type IzTablo } from "@/lib/veri/kayit-iz-actions";
import { ALAN_ADI, tarihSaat } from "./ortak";

const TABLO: Record<string, IzTablo> = { ODEME: "Odeme", GIDER: "Gider", BORC_SATIRI: "Tahakkuk", DAIRE_KISI: "Kisi" };

export function DegisiklikIzi({ tur, kayitId, baglam }: { tur: keyof typeof TABLO; kayitId: string; baglam?: string }) {
  const [acik, setAcik] = React.useState(false);
  return (
    <>
      <Button type="button" size="sm" variant="ghost" className="h-11" data-testid="iz-ac" aria-label={`Değişiklik geçmişi${baglam ? `: ${baglam}` : ""}`} onClick={() => setAcik(true)}>
        <History aria-hidden /> <span className="hidden sm:inline">Geçmiş</span>
      </Button>
      <Pencere acik={acik} kapat={() => setAcik(false)} baslik="Değişiklik geçmişi" testid="iz-pencere">
        {acik && <Icerik tablo={TABLO[tur]!} kayitId={kayitId} kapat={() => setAcik(false)} />}
      </Pencere>
    </>
  );
}

function Icerik({ tablo, kayitId, kapat }: { tablo: IzTablo; kayitId: string; kapat: () => void }) {
  const [izler, setIzler] = React.useState<IzSatiri[] | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  React.useEffect(() => { let i = false; degisiklikIzi(tablo, kayitId).then((r) => { if (i) return; if (r.ok) setIzler(r.izler); else setHata(r.hata); }); return () => { i = true; }; }, [tablo, kayitId]);
  return (
    <div className="mt-3 space-y-3">
      {hata ? <p role="alert" className="rounded-lg bg-warning-soft p-3 text-sm text-warning-text">{hata}</p>
        : !izler ? <div role="status" aria-label="Yükleniyor" className="h-16 animate-pulse rounded bg-muted" />
        : <IzListesi izler={izler} />}
      <div className="flex justify-end"><Button variant="outline" onClick={kapat}>Kapat</Button></div>
    </div>
  );
}

/** Kaydın altına gömülebilen liste. */
export function IzListesi({ izler }: { izler: IzSatiri[] }) {
  if (izler.length === 0) return <p className="text-sm text-muted-foreground" data-testid="iz-bos">Bu kayıt girildiğinden beri değiştirilmedi.</p>;
  return (
    <ul className="divide-y divide-border text-sm" data-testid="iz-liste">
      {izler.map((s) => (
        <li key={s.id} className="py-2.5" data-testid="iz-satir" data-islem={s.islem}>
          <p><span className="font-medium">{tarihSaat(s.zaman)}</span> · {s.islem === "IPTAL" ? "iptal edildi" : "değiştirildi"}{s.onaylayan || s.kullanici ? <> — <span className="font-medium">{s.onaylayan ?? s.kullanici}</span> tarafından</> : null}</p>
          {s.talepEden && <p className="text-muted-foreground">Talep eden: {s.talepEden}</p>}
          {s.alanlar.length > 0 && <p className="text-muted-foreground">Değişen: {s.alanlar.map((a) => ALAN_ADI[a] ?? a).join(", ")}</p>}
          {s.neden && <p className="text-muted-foreground">Neden: {s.neden}</p>}
        </li>
      ))}
    </ul>
  );
}
