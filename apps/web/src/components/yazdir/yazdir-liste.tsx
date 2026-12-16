"use client";
import * as React from "react";
import { kurusToplam } from "@sitezeka/hesap";
import { paraBicim, tarihBicim } from "@/lib/format";
import type { ListeTablosu } from "@/lib/veri/liste-filtre";
import { YazdirKagidi, type SiteBasligi } from "./yazdir-kagidi";

export interface ListeYazdirIstegi { ekran: string; ids?: string[]; durum?: string; bakiye?: string; arama?: string }

/** Liste yazdırma sayfası: /api/rapor/liste (json) ile Excel ile AYNI tabloyu kullanır. */
export function YazdirListe({ site, istek, oto, bugun }: { site: SiteBasligi; istek: ListeYazdirIstegi; oto: "yazdir" | "pdf" | null; bugun: string }) {
  const [t, setT] = React.useState<ListeTablosu | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  React.useEffect(() => {
    fetch("/api/rapor/liste", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...istek, bicim: "json" }) })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.hata ?? "Liste okunamadı."); setT(j as ListeTablosu); })
      .catch((e: Error) => setHata(e.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const yatay = (t?.sutunlar.length ?? 0) > 7;
  return (
    <YazdirKagidi site={site} baslik={t?.baslik ?? "Liste"} altBaslik={t ? `${t.satirlar.length} kayıt` : undefined} tarih={bugun} oto={oto} hazir={!!t} yatay={yatay}>
      {hata && <p role="alert" className="text-sm text-red-700" data-testid="yazdir-hata">{hata}</p>}
      {!t && !hata && <p className="py-8 text-center text-sm text-zinc-600" aria-busy="true">Liste hazırlanıyor…</p>}
      {t && (t.satirlar.length === 0 ? <p className="py-6 text-center text-sm text-zinc-600">Listelenecek kayıt yok.</p> : (
        <table className="w-full border-collapse text-[12px]" data-testid="yazdir-tablo">
          <thead>
            <tr className="border-b-2 border-zinc-400">{t.sutunlar.map((s) => <th key={s.ad} scope="col" className={`px-2 py-1.5 text-xs font-semibold ${s.tur === "TUTAR" || s.tur === "SAYI" ? "text-right" : "text-left"}`}>{s.ad}</th>)}</tr>
          </thead>
          <tbody>
            {t.satirlar.map((r, i) => (
              <tr key={i} className="border-b border-zinc-200 [break-inside:avoid]" data-testid="yazdir-satir">
                {r.map((h, j) => {
                  const s = t.sutunlar[j]!;
                  const sag = s.tur === "TUTAR" || s.tur === "SAYI";
                  return <td key={j} className={`px-2 py-1 ${sag ? "text-right tabular-nums" : ""}`}>{h === null || h === "" ? "—" : s.tur === "TUTAR" ? paraBicim(Number(h)) : s.tur === "TARIH" ? tarihBicim(String(h)) : s.tur === "SAYI" ? Number(h).toLocaleString("tr-TR") : String(h)}</td>;
                })}
              </tr>
            ))}
          </tbody>
          {t.sutunlar.some((s) => s.topla) && (
            <tfoot><tr className="border-t-2 border-zinc-400 font-semibold">{t.sutunlar.map((s, j) => <td key={s.ad} className={`px-2 py-1.5 ${s.tur === "TUTAR" ? "text-right tabular-nums" : ""}`}>{j === 0 ? "Toplam" : s.topla ? paraBicim(kurusToplam(t.satirlar.map((r) => Number(r[j] ?? 0)))) : ""}</td>)}</tr></tfoot>
          )}
        </table>
      ))}
      {t && t.notlar.length > 0 && <ul className="mt-3 space-y-0.5 text-[11px] text-zinc-600">{t.notlar.map((n) => <li key={n}>{n}</li>)}</ul>}
    </YazdirKagidi>
  );
}
