"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertCircle, CheckCircle2, Plus, ShieldQuestion } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { sablonEkle } from "@/app/(yonetici)/takvim/actions";
import type { SablonSatiri, YukumlulukSatiri } from "@/lib/veri/takvim-tipler";
import { KATEGORI_ADI, periyotMetni, vadeMetni } from "./durum";

export function DogrulanmadiRozeti() {
  return (
    <Badge tone="warning" title="Bu periyot mevzuata göre henüz doğrulanmadı; kendi sözleşmenize ve mevzuata bakın.">
      <ShieldQuestion className="size-3.5" aria-hidden /> mevzuat doğrulanmadı
    </Badge>
  );
}

export function YukumlulukListesi({ yukumlulukler, sablonlar }: { yukumlulukler: YukumlulukSatiri[]; sablonlar: SablonSatiri[] }) {
  const router = useRouter();
  const [acik, setAcik] = React.useState(false);
  const [secili, setSecili] = React.useState<string[]>([]);
  const [bildirim, setBildirim] = React.useState<{ ok: boolean; mesaj: string } | null>(null);
  const [bekliyor, basla] = React.useTransition();

  function ekle() {
    basla(async () => {
      try {
        const s = await sablonEkle(secili);
        setBildirim({ ok: s.tamam, mesaj: s.mesaj });
        if (s.tamam) { setSecili([]); setAcik(false); }
        sonraYenile(router);
      } catch {
        setBildirim({ ok: false, mesaj: "Eklenemedi. Tekrar deneyin." });
      }
    });
  }
  const yeni = (s: SablonSatiri) => !s.ekli;

  return (
    <div className="grid gap-4">
      {bildirim && (
        <div role={bildirim.ok ? "status" : "alert"} className={`flex items-center gap-2 rounded-lg border p-4 text-sm font-medium ${bildirim.ok ? "border-success/30 bg-success-soft text-success-text" : "border-warning/40 bg-warning-soft text-warning-text"}`}>
          {bildirim.ok ? <CheckCircle2 className="size-5 shrink-0" aria-hidden /> : <AlertCircle className="size-5 shrink-0" aria-hidden />}
          {bildirim.mesaj}
        </div>
      )}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Takip edilen yükümlülükler</CardTitle>
            <CardDescription>{yukumlulukler.length} madde. Sakin ve yönetim için tekrar eden işler burada tanımlanır.</CardDescription>
          </div>
          <Button variant="outline" onClick={() => setAcik((a) => !a)} aria-expanded={acik} data-testid="sablon-ac"><Plus /> Şablondan ekle</Button>
        </CardHeader>
        <CardContent>
          {yukumlulukler.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Henüz yükümlülük yok. “Şablondan ekle” ile hazır listeyi başlatın.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm" data-testid="yukumluluk-tablosu">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Ad</th><th className="py-2 pr-3 font-medium">Tür</th>
                    <th className="py-2 pr-3 font-medium">Ne sıklıkla</th><th className="py-2 font-medium">Son gün</th>
                  </tr>
                </thead>
                <tbody>
                  {yukumlulukler.map((y) => (
                    <tr key={y.id} className="border-b border-border last:border-0">
                      <td className="py-3 pr-3 font-medium">
                        {y.ad}
                        {y.dogrulanmadi && <span className="ml-2 align-middle"><DogrulanmadiRozeti /></span>}
                      </td>
                      <td className="py-3 pr-3">{KATEGORI_ADI[y.kategori]}</td>
                      <td className="py-3 pr-3">{periyotMetni(y.periyot, y.aylar)}</td>
                      <td className="py-3">{vadeMetni(y.vadeGunu)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {acik && (
        <Card data-testid="sablon-paneli">
          <CardHeader>
            <CardTitle>Hazır şablonlar</CardTitle>
            <CardDescription>Seçtikleriniz gelecek aydan itibaren takip edilir; geçmiş aylar için eksik üretilmez.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {sablonlar.map((s) => (
              <label key={s.anahtar} className={`flex min-h-12 items-start gap-3 rounded-lg border border-border p-3 ${s.ekli ? "opacity-60" : "cursor-pointer hover:bg-muted"}`}>
                <input type="checkbox" className="mt-1 size-5 accent-[var(--color-primary)]" disabled={s.ekli} checked={secili.includes(s.anahtar)}
                  onChange={(e) => setSecili((x) => (e.target.checked ? [...x, s.anahtar] : x.filter((a) => a !== s.anahtar)))} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{s.ad} {s.ekli && <Badge tone="success">Ekli</Badge>} {!s.dogrulandi && <DogrulanmadiRozeti />}</span>
                  <span className="block text-xs text-muted-foreground">{KATEGORI_ADI[s.kategori]} · {periyotMetni(s.periyot, s.aylar)} · {vadeMetni(s.vadeGunu)}</span>
                </span>
              </label>
            ))}
            <div className="mt-2 flex flex-wrap gap-2">
              <Button disabled={bekliyor || secili.length === 0 || !sablonlar.some(yeni)} onClick={ekle} data-testid="sablon-ekle">
                {bekliyor ? "Ekleniyor…" : `Seçilenleri ekle (${secili.length})`}
              </Button>
              <Button variant="ghost" onClick={() => setAcik(false)}>Kapat</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
