"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { TALEP_TURLERI, YANIT_SABLONLARI } from "@/lib/kvkk-sabit";
import type { BasvuruOzet, RizaIstatistik } from "@/lib/veri/kvkk";
import { kvkkBasvuruYanitla } from "@/lib/veri/kvkk-actions";

const tr = (s: string) => s.split("-").reverse().join(".");
const turAd = (k: string) => TALEP_TURLERI.find((t) => t.kod === k)?.ad ?? k;

/** Yönetici: rıza istatistiği (adet) + başvuru listesi, 30 günlük sayaç, yanıtlama (şablon kodu Y-1…Y-6; yanıt metni yönetici onayıyla). */
export function BasvurularPaneli({ basvurular, istatistik }: { basvurular: BasvuruOzet[]; istatistik: RizaIstatistik[] }) {
  const router = useRouter();
  const [acik, setAcik] = useState<string | null>(null);
  const [sablon, setSablon] = useState("Y-1"); const [metin, setMetin] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, basla] = useTransition();
  return (
    <div className="mt-6 space-y-5" data-testid="kvkk-kayitlar">
      <Card className="p-4" data-testid="riza-istatistik">
        <h2 className="text-base font-semibold">Rıza istatistiği (adet)</h2>
        <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-3">
          {istatistik.map((i) => <li key={i.rizaKodu}><span className="font-medium">{i.rizaKodu}</span>: {i.aktif} aktif, {i.geriAlinan} geri alınmış</li>)}
        </ul>
      </Card>
      <Card className="p-4" data-testid="basvuru-listesi">
        <h2 className="text-base font-semibold">KVKK başvuruları</h2>
        {basvurular.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Başvuru yok.</p>}
        <ul className="mt-2 divide-y divide-border">
          {basvurular.map((b) => (
            <li key={b.id} className="py-3 text-sm" data-testid="basvuru-satir">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{b.basvuran}{b.daireKod ? ` (${b.daireKod})` : ""}</span>
                <span className="text-muted-foreground">{turAd(b.talepTuru)}</span>
                {b.durum === "YANITLANDI" ? <Badge tone="success">Yanıtlandı {b.yanitSablonu}</Badge>
                  : <Badge tone={b.kalanGun <= 7 ? "warning" : "neutral"} data-testid="sayac">{b.kalanGun < 0 ? `${-b.kalanGun} gün gecikti` : `${b.kalanGun} gün kaldı`}</Badge>}
              </div>
              <p className="mt-1 text-muted-foreground">{b.aciklama}</p>
              <p className="mt-1 text-xs text-muted-foreground">Alınma {tr(b.alinmaTarihi)} · Son tarih {tr(b.sonTarih)}</p>
              {b.durum === "ACIK" && acik !== b.id && <Button variant="outline" size="sm" className="mt-2" onClick={() => { setAcik(b.id); setHata(null); }}>Yanıtla</Button>}
              {acik === b.id && (
                <div className="mt-2 space-y-2">
                  <Select aria-label="Yanıt şablonu" value={sablon} onChange={(e) => setSablon(e.target.value)}>{YANIT_SABLONLARI.map((y) => <option key={y} value={y}>{y}</option>)}</Select>
                  <textarea aria-label="Yanıt metni" value={metin} onChange={(e) => setMetin(e.target.value)} rows={3} className="w-full rounded-lg border border-border bg-card p-3 text-sm" placeholder="Şablondan uyarlanmış yanıt (avukat onaylı metin kullanın)" />
                  {hata && <p role="alert" className="text-sm text-warning-text">{hata}</p>}
                  <Button size="sm" disabled={bekliyor} onClick={() => basla(async () => { const r = await kvkkBasvuruYanitla(b.id, sablon, metin); if (!r.ok) { setHata(r.hata); return; } setAcik(null); setMetin(""); router.refresh(); })}>Yanıtı kaydet</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
