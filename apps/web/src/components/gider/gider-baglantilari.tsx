"use client";
// DZ-2: gider satırından gezinme. Tedarikçi adı → tedarikçinin cari ekstresi (/cari/<cariId>); "N daireye dağıtıldı" → daire payları katmanı, her satır daire kartına gider.
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Pencere } from "@/components/ui/pencere";
import { Tutar } from "@/components/tutar";
import { giderDagitimListesiEylem } from "@/lib/veri/duzenle-actions";
import type { GiderDagitimSatiri } from "@/lib/veri/duzenle";

const BAGLANTI = "inline-flex min-h-11 items-center text-left font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Tedarikçi adı: cari hesabı varsa ekstreye bağlantı, yoksa düz metin. */
export function TedarikciBaglantisi({ ad, cariId }: { ad: string; cariId?: string | null }) {
  if (!cariId) return <>{ad}</>;
  return <Link href={`/cari/${cariId}`} prefetch={false} data-testid="tedarikci-ekstre-baglanti" title="Tedarikçi cari ekstresini aç" aria-label={`${ad} cari ekstresini aç`} className={BAGLANTI}>{ad}</Link>;
}

/** "N daireye dağıtıldı" bağlantısı + daire payları penceresi. Dağıtımsız giderde hiçbir şey çizmez. */
export function DagitimBaglantisi({ giderId, adet, birim = "daire" }: { giderId: string; adet?: number; birim?: string }) {
  const router = useRouter(); const yol = usePathname(); const sp = useSearchParams();
  const [acik, setAcik] = React.useState(false);
  const [liste, setListe] = React.useState<GiderDagitimSatiri[] | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!acik) return;
    let iptal = false;
    setListe(null); setHata(null);
    giderDagitimListesiEylem(giderId).then((r) => { if (iptal) return; if (r.ok) setListe(r.dagitim); else setHata(r.hata); });
    return () => { iptal = true; };
  }, [acik, giderId]);
  if (!adet || adet <= 0) return null;
  const kartAc = (kod: string) => { setAcik(false); const p = new URLSearchParams(sp.toString()); p.delete("kisi"); p.delete("ds"); p.set("kartDaire", kod); router.push(`${yol}?${p}`, { scroll: false }); };
  return (
    <>
      <button type="button" onClick={() => setAcik(true)} data-testid="dagitim-baglanti" className={`${BAGLANTI} text-xs`}>{adet} {birim}ye dağıtıldı</button>
      <Pencere acik={acik} kapat={() => setAcik(false)} baslik="Dağıtılan daireler" testid="dagitim-pencere">
        {hata ? <p role="alert" className="mt-2 text-sm text-danger">{hata}</p> : liste === null ? <div role="status" aria-label="Yükleniyor" className="mt-3 h-24 animate-pulse rounded-lg bg-muted" /> : (
          <ul className="mt-2 divide-y divide-border rounded-lg border border-border" data-testid="dagitim-liste">
            {liste.map((d) => (
              <li key={d.daireKod} data-testid="dagitim-satir" data-daire={d.daireKod} className="flex min-h-11 items-center justify-between gap-3 px-3 text-sm">
                <button type="button" onClick={() => kartAc(d.daireKod)} data-testid="dagitim-daire-baglanti" aria-label={`${d.daireKod} kartını aç`} className={BAGLANTI}>{d.daireKod}</button>
                <Tutar kurus={d.tutarKurus} tur="notr" />
              </li>
            ))}
          </ul>
        )}
      </Pencere>
    </>
  );
}
