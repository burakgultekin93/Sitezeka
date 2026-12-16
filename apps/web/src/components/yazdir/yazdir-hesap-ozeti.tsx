"use client";
import * as React from "react";
import { paraBicim, tarihBicim } from "@/lib/format";
import type { CariOzetiSonuc, HesapOzetiSonuc } from "@/lib/veri/hesap-ozeti";
import { YazdirKagidi, type SiteBasligi } from "./yazdir-kagidi";

type Birim = { ad: string; alt?: string; devir: number; satirlar: { tarih: string; aciklama: string; borc: number; alacak: number; bakiye: number }[]; kapanis: number; toplamBorc: number; toplamAlacak: number };
const bak = (k: number) => (k < 0 ? `${paraBicim(-k)} alacak` : paraBicim(k));

/** Hesap özeti yazdırma sayfası: her daire/cari ayrı sayfa (yeni sayfada başlar). Veri /api/rapor/hesap-ozeti (json). */
export function YazdirHesapOzeti({ site, istek, oto, bugun }: { site: SiteBasligi; istek: { tur: string; ids: string[] | "TUMU"; bas: string; bit: string }; oto: "yazdir" | "pdf" | null; bugun: string }) {
  const [v, setV] = React.useState<Birim[] | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  React.useEffect(() => {
    fetch("/api/rapor/hesap-ozeti", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...istek, bicim: "json" }) })
      .then(async (r) => {
        const j = await r.json(); if (!r.ok) throw new Error(j.hata ?? "Hesap özeti okunamadı.");
        if (istek.tur === "daire") setV((j as HesapOzetiSonuc).daireler.map((d) => ({ ad: `${d.daireKodu} · ${d.malik || "Malik girilmedi"}`, alt: d.kiraci ? `Kiracı: ${d.kiraci}` : undefined, devir: d.devir, satirlar: d.satirlar, kapanis: d.kapanis, toplamBorc: d.toplamBorc, toplamAlacak: d.toplamAlacak })));
        else setV((j as CariOzetiSonuc).cariler.map((c) => ({ ad: c.ad, alt: c.daireKodu ? `Bağımsız bölüm: ${c.daireKodu}` : undefined, devir: c.devir, satirlar: c.satirlar, kapanis: c.kapanis, toplamBorc: c.toplamBorc, toplamAlacak: c.toplamAlacak })));
      })
      .catch((e: Error) => setHata(e.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <YazdirKagidi site={site} baslik="Hesap özeti" altBaslik={`${tarihBicim(istek.bas)} – ${tarihBicim(istek.bit)}${v ? ` · ${v.length} hesap` : ""}`} tarih={bugun} oto={oto} hazir={!!v}>
      {hata && <p role="alert" className="text-sm text-red-700" data-testid="yazdir-hata">{hata}</p>}
      {!v && !hata && <p className="py-8 text-center text-sm text-zinc-600" aria-busy="true">Hesap özeti hazırlanıyor…</p>}
      {v?.map((b, i) => (
        <section key={i} className={`${i > 0 ? "mt-8 [break-before:page]" : ""}`} data-testid="yazdir-hesap">
          <h2 className="text-sm font-semibold">{b.ad}</h2>
          {b.alt && <p className="text-xs text-zinc-600">{b.alt}</p>}
          <table className="mt-2 w-full border-collapse text-[12px]">
            <thead><tr className="border-b-2 border-zinc-400"><th scope="col" className="px-2 py-1.5 text-left text-xs font-semibold">Tarih</th><th scope="col" className="px-2 py-1.5 text-left text-xs font-semibold">Açıklama</th><th scope="col" className="px-2 py-1.5 text-right text-xs font-semibold">Borç</th><th scope="col" className="px-2 py-1.5 text-right text-xs font-semibold">Alacak</th><th scope="col" className="px-2 py-1.5 text-right text-xs font-semibold">Bakiye</th></tr></thead>
            <tbody>
              <tr className="border-b border-zinc-200 text-zinc-700"><td className="px-2 py-1" /><td className="px-2 py-1 italic">Devir</td><td /><td /><td className="px-2 py-1 text-right tabular-nums">{bak(b.devir)}</td></tr>
              {b.satirlar.map((s, j) => (
                <tr key={j} className="border-b border-zinc-200 [break-inside:avoid]"><td className="whitespace-nowrap px-2 py-1 tabular-nums">{tarihBicim(s.tarih)}</td><td className="px-2 py-1">{s.aciklama}</td><td className="px-2 py-1 text-right tabular-nums">{s.borc ? paraBicim(s.borc) : ""}</td><td className="px-2 py-1 text-right tabular-nums">{s.alacak ? paraBicim(s.alacak) : ""}</td><td className="px-2 py-1 text-right tabular-nums">{bak(s.bakiye)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr className="border-t-2 border-zinc-400 font-semibold"><td className="px-2 py-1.5" colSpan={2}>Dönem toplamı · kapanış</td><td className="px-2 py-1.5 text-right tabular-nums">{paraBicim(b.toplamBorc)}</td><td className="px-2 py-1.5 text-right tabular-nums">{paraBicim(b.toplamAlacak)}</td><td className="px-2 py-1.5 text-right tabular-nums">{bak(b.kapanis)}</td></tr></tfoot>
          </table>
        </section>
      ))}
    </YazdirKagidi>
  );
}
