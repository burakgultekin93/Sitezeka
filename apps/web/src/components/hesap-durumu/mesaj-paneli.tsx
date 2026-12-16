"use client";
import { useState, useTransition } from "react";
import { Check, Copy, RotateCcw, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { hesapDurumuMesajKaydet, hesapDurumuMesajSifirla } from "@/lib/veri/hesap-durumu-actions";
import { MESAJ_ENCOK_UZUNLUK, TONLAR, TON_ADI, VARSAYILAN_MESAJLAR, type Ton } from "@/lib/hesap-durumu";
import { panoyaKopyala } from "./kopyala";

const TON_ACIKLAMA: Record<Ton, string> = {
  BILGI: "Borcu olmayan ya da çok az olan sakinler",
  NAZIK: "1-2 ay gecikmiş aidatı olanlar",
  CIDDI: "3 ay ve üzeri gecikmiş aidatı olanlar",
};

/** Eşlik mesajı metinleri: ekranda düzenlenir, düzenlenmiş hali kopyalanır, site başına saklanır. */
export function MesajPaneli({ mesajlar, onDegis }: { mesajlar: Record<Ton, string>; onDegis: (m: Record<Ton, string>) => void }) {
  const [taslak, setTaslak] = useState<Record<Ton, string>>(mesajlar);
  const [durum, setDurum] = useState<Partial<Record<Ton, string>>>({});
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, basla] = useTransition();
  const not = (t: Ton, m: string) => { setDurum((d) => ({ ...d, [t]: m })); setTimeout(() => setDurum((d) => ({ ...d, [t]: undefined })), 3000); };

  const kopyala = async (t: Ton) => { not(t, (await panoyaKopyala(taslak[t])) ? "Kopyalandı" : "Kopyalanamadı; metni elle seçin"); };
  const kaydet = (t: Ton) => basla(async () => {
    const s = await hesapDurumuMesajKaydet(t, taslak[t]);
    if (!s.ok) { setHata(s.hata); return; }
    setHata(null); setTaslak(s.mesajlar); onDegis(s.mesajlar); not(t, "Kaydedildi");
  });
  const sifirla = (t: Ton) => basla(async () => {
    const s = await hesapDurumuMesajSifirla(t);
    if (!s.ok) { setHata(s.hata); return; }
    setHata(null); setTaslak((x) => ({ ...x, [t]: VARSAYILAN_MESAJLAR[t] })); onDegis(s.mesajlar); not(t, "Varsayılana döndü");
  });

  return (
    <Card data-testid="mesaj-paneli">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Sakine eşlik mesajı</CardTitle>
          <Badge tone="warning">TASLAK — AVUKAT ONAYI BEKLİYOR</Badge>
        </div>
        <CardDescription>PDF&apos;i gönderirken yanına yazacağınız kısa mesaj. Tutar yazılmaz. <code className="rounded bg-muted px-1">{"{ad}"}</code> <code className="rounded bg-muted px-1">{"{daire}"}</code> <code className="rounded bg-muted px-1">{"{site}"}</code> yerine her sakinin bilgisi konur. Metni burada değiştirebilirsiniz; değişiklik bu site için saklanır.</CardDescription>
      </CardHeader>
      <CardContent>
        {hata && <p role="alert" data-testid="mesaj-hata" className="mb-3 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-text">{hata}</p>}
        <div className="grid gap-4 lg:grid-cols-3">
          {TONLAR.map((t) => {
            const degisti = taslak[t] !== mesajlar[t];
            return (
              <div key={t} className="flex flex-col gap-2 rounded-lg border border-border p-3" data-testid={`mesaj-${t}`}>
                <div>
                  <label htmlFor={`mesaj-metin-${t}`} className="text-sm font-semibold">{TON_ADI[t]}</label>
                  <p className="text-xs text-muted-foreground">{TON_ACIKLAMA[t]}</p>
                </div>
                <textarea id={`mesaj-metin-${t}`} data-testid={`mesaj-metin-${t}`} value={taslak[t]} maxLength={MESAJ_ENCOK_UZUNLUK} rows={6}
                  onChange={(e) => setTaslak((x) => ({ ...x, [t]: e.target.value }))}
                  className="w-full resize-y rounded-lg border border-border bg-card p-3 text-sm leading-relaxed" />
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" onClick={() => kopyala(t)} data-testid={`mesaj-kopyala-${t}`}><Copy /> Kopyala</Button>
                  <Button size="sm" variant="outline" disabled={bekliyor || !degisti} onClick={() => kaydet(t)} data-testid={`mesaj-kaydet-${t}`}><Save /> Kaydet</Button>
                  <Button size="sm" variant="ghost" disabled={bekliyor || taslak[t] === VARSAYILAN_MESAJLAR[t]} onClick={() => sifirla(t)} data-testid={`mesaj-sifirla-${t}`}><RotateCcw /> Varsayılana dön</Button>
                </div>
                <p className="min-h-5 text-xs text-success-text" role="status" aria-live="polite" data-testid={`mesaj-durum-${t}`}>{durum[t] ? <span className="inline-flex items-center gap-1"><Check className="size-3" aria-hidden />{durum[t]}</span> : degisti ? <span className="text-muted-foreground">Kaydedilmemiş değişiklik var</span> : null}</p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
