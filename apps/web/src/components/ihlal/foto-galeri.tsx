"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";
import { sonraYenile } from "@/lib/istemci-yenile";
import { ihlalFotoEkle, ihlalFotoGetir } from "@/lib/veri/ihlal-actions";
import type { FotoBilgisi } from "@/lib/veri/ihlal";
import { Haber } from "./ortak";

const MAKS_BOYUT = 5 * 1024 * 1024;
const MAKS_ADET = 10;

function Kucuk({ ihlalId, foto }: { ihlalId: string; foto: FotoBilgisi }) {
  const [src, setSrc] = React.useState<string | null>(null);
  const [hata, setHata] = React.useState(false);
  React.useEffect(() => {
    let iptal = false;
    ihlalFotoGetir(ihlalId, foto.id).then((s) => { if (iptal) return; if (s.ok) setSrc(`data:${s.mime};base64,${s.base64}`); else setHata(true); });
    return () => { iptal = true; };
  }, [ihlalId, foto.id]);
  return (
    <li className="overflow-hidden rounded-lg border border-border bg-muted" data-testid="foto-kart">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <a href={src} target="_blank" rel="noreferrer" aria-label={`${foto.ad} dosyasını büyük aç`}><img src={src} alt={`İhlal fotoğrafı: ${foto.ad}`} className="aspect-[4/3] w-full object-cover" /></a>
      ) : (
        <div className="grid aspect-[4/3] place-items-center px-2 text-center text-xs text-muted-foreground">{hata ? "Fotoğraf açılamadı" : "Yükleniyor…"}</div>
      )}
      <p className="truncate px-2 py-1 text-xs text-muted-foreground">{foto.ad}</p>
    </li>
  );
}

export function FotoGaleri({ ihlalId, fotolar, eklenebilir, ilkHata }: { ihlalId: string; fotolar: FotoBilgisi[]; eklenebilir: boolean; ilkHata?: string }) {
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const [hata, setHata] = React.useState<string | null>(ilkHata ?? null);
  const yukle = (l: FileList | null) => {
    if (!l || l.length === 0) return;
    const dosyalar = Array.from(l);
    basla(async () => {
      setHata(null);
      const sorun: string[] = [];
      let adet = fotolar.length;
      for (const f of dosyalar) {
        if (!/\.(jpe?g|png)$/i.test(f.name)) { sorun.push(`${f.name}: yalnız JPG veya PNG.`); continue; }
        if (f.size > MAKS_BOYUT) { sorun.push(`${f.name}: en fazla 5 MB.`); continue; }
        if (adet >= MAKS_ADET) { sorun.push(`En fazla ${MAKS_ADET} fotoğraf.`); break; }
        const fd = new FormData(); fd.set("dosya", f);
        const s = await ihlalFotoEkle(ihlalId, fd);
        if (!s.ok) sorun.push(`${f.name}: ${s.hata}`); else adet++;
      }
      if (sorun.length) setHata(sorun.join(" "));
      sonraYenile(router);
    });
  };
  return (
    <section aria-labelledby="foto-baslik" data-testid="foto-galeri">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id="foto-baslik" className="text-base font-semibold">Fotoğraflar <span className="text-sm font-normal text-muted-foreground">({fotolar.length}/{MAKS_ADET})</span></h2>
        {eklenebilir && fotolar.length < MAKS_ADET && (
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted focus-within:outline-2">
            <ImagePlus className="size-4" aria-hidden /> {bekliyor ? "Yükleniyor…" : "Fotoğraf ekle"}
            <input type="file" accept="image/jpeg,image/png" multiple className="sr-only" disabled={bekliyor} onChange={(e) => { yukle(e.target.files); e.target.value = ""; }} data-testid="detay-foto-ekle" />
          </label>
        )}
      </div>
      {hata && <Haber tur="hata">{hata}</Haber>}
      {fotolar.length === 0 ? <p className="text-sm text-muted-foreground">Fotoğraf eklenmemiş. Fotoğraflar yalnız yöneticiye ve avukata görünür, sakin portalında gösterilmez.</p> : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{fotolar.map((f) => <Kucuk key={f.id} ihlalId={ihlalId} foto={f} />)}</ul>
      )}
    </section>
  );
}
