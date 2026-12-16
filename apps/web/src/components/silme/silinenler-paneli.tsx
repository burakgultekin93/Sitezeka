"use client";
// SIL-1: "Silinenleri göster" anahtarı + silinen kayıtların listesi (soluk, üstü çizili) + "Geri al" (neden sorulur). Yalnız `kayit.iptal` olanda çizilir.
import * as React from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pencere } from "@/components/ui/pencere";
import { PanelAltCubuk } from "@/components/ortak/katman";
import { bildir } from "@/components/ortak/bildirim";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { paraBicim } from "@/lib/format";
import { sonraYenile } from "@/lib/istemci-yenile";
import { KALICI_SIL_ACIK, type SilTuruIstemci } from "@/lib/silme-baglam";
import { izliGeriAlEylem, silinenleriGetirEylem } from "@/lib/veri/silme-actions";
import type { SilinenSatir } from "@/lib/veri/silme";
import { KaliciSilYalnizDugme } from "./sil-dugmesi";

const tarihTR = (iso: string | null) => (iso ? iso.split("-").reverse().join(".") : "");

export function SilinenlerPaneli({ tur, etiket, testid = "silinenler" }: { tur: SilTuruIstemci; /** "tahsilat", "gider"… (anahtar metni) */ etiket?: string; testid?: string }) {
  const { izinVar } = useYetki();
  const router = useRouter();
  const [acik, setAcik] = React.useState(false);
  const [satirlar, setSatirlar] = React.useState<SilinenSatir[] | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [hedef, setHedef] = React.useState<SilinenSatir | null>(null);
  const yukle = React.useCallback(() => { silinenleriGetirEylem(tur).then((r) => { if (r.ok) { setSatirlar(r.satirlar); setHata(null); } else setHata(r.hata); }); }, [tur]);
  React.useEffect(() => { if (acik) yukle(); }, [acik, yukle]);
  if (!izinVar("kayit.iptal")) return null;
  return (
    <div className="mt-3" data-testid={testid}>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
        <button type="button" role="switch" aria-checked={acik} aria-label={`Silinenleri göster${etiket ? ` (${etiket})` : ""}`} data-testid={`${testid}-anahtar`} onClick={() => setAcik((o) => !o)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${acik ? "bg-primary" : "bg-border"}`}>
          <span className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${acik ? "translate-x-6" : "translate-x-1"}`} />
        </button>
        <span aria-hidden>Silinenleri göster</span>
      </label>
      {acik && (
        <div className="mt-2 rounded-[var(--radius-card)] border border-dashed border-border bg-muted/30 p-3" data-testid={`${testid}-liste`}>
          {hata && <p role="alert" className="text-sm text-danger">{hata}</p>}
          {!hata && satirlar === null && <p className="text-sm text-muted-foreground">Yükleniyor…</p>}
          {satirlar && satirlar.length === 0 && <p className="text-sm text-muted-foreground" data-testid={`${testid}-bos`}>Silinmiş kayıt yok.</p>}
          {satirlar && satirlar.length > 0 && (
            <ul className="divide-y divide-border">
              {satirlar.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2" data-testid={`${testid}-satir`}>
                  <div className="min-w-0 text-sm opacity-70">
                    <span className="line-through">{s.ozet}{s.tutarKurus !== null ? ` · ${paraBicim(Math.abs(s.tutarKurus))}` : ""}{s.tarih ? ` · ${tarihTR(s.tarih)}` : ""}</span>
                    {s.silen && <span className="block text-xs text-muted-foreground no-underline">Silindi: {s.silen.kim ?? "—"}{s.silen.neden ? ` — “${s.silen.neden}”` : ""}</span>}
                  </div>
                  <span className="inline-flex gap-1">
                    <Button size="sm" variant="outline" className="h-11" data-testid={`${testid}-geri-al`} onClick={() => setHedef(s)}><RotateCcw aria-hidden /> Geri al</Button>
                    {izinVar(KALICI_SIL_ACIK) && <KaliciSilYalnizDugme tur={tur} id={s.id} ozet={s.ozet} testid={`${testid}-kalici`} bitti={yukle} />}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <GeriAlPenceresi hedef={hedef} tur={tur} kapat={() => setHedef(null)} testid={testid} bitti={() => { setHedef(null); yukle(); sonraYenile(router); }} />
    </div>
  );
}

function GeriAlPenceresi({ hedef, tur, kapat, bitti, testid }: { hedef: SilinenSatir | null; tur: SilTuruIstemci; kapat: () => void; bitti: () => void; testid: string }) {
  const [neden, setNeden] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  React.useEffect(() => { if (!hedef) { setNeden(""); setHata(null); } }, [hedef]);
  const gonder = () => {
    if (!hedef) return;
    if (neden.trim().length < 3) { setHata("Geri alma nedenini yazın (en az 3 harf)."); return; }
    basla(async () => {
      const r = await izliGeriAlEylem(tur, hedef.id, neden.trim());
      if (!r.ok) { setHata(r.hata); return; }
      bildir({ baslik: "Geri alındı", nesne: hedef.ozet, aciklama: r.sonuc.mesaj, testid: `${testid}-geri-bildirim` });
      bitti();
    });
  };
  return (
    <Pencere acik={!!hedef} kapat={kapat} baslik="Silineni geri al" testid={`${testid}-geri-pencere`} kirli={neden.trim() !== ""}>
      {hedef && (
        <>
          <div className="mt-2 rounded-[var(--radius-card)] border border-border bg-muted/50 p-4"><p className="text-sm font-medium">{hedef.ozet}{hedef.tutarKurus !== null ? ` · ${paraBicim(Math.abs(hedef.tutarKurus))}` : ""}</p></div>
          <p className="mt-3 text-sm text-muted-foreground">Kayıt, özgün bilgileriyle <strong>yeni kayıt</strong> olarak yeniden yazılır (gerekirse yeni fiş/makbuz no). Silinen kayıt İPTAL damgasıyla kalır; iz zinciri bağlıdır. Durum değiştiyse (örn. dönem kilitli, daire yok) açıklamalı engel çıkar.</p>
          <label htmlFor={`${testid}-geri-neden`} className="mt-4 block text-sm font-medium">Neden (zorunlu)</label>
          <textarea id={`${testid}-geri-neden`} data-testid={`${testid}-geri-neden`} value={neden} onChange={(e) => { setNeden(e.target.value); setHata(null); }} rows={3} className="mt-1.5 w-full rounded-lg border border-border bg-card p-3 text-sm" />
          {hata && <p role="alert" data-testid={`${testid}-geri-hata`} className="mt-2 text-sm font-medium text-danger">{hata}</p>}
          <PanelAltCubuk>
            <Button variant="outline" onClick={kapat} disabled={bekliyor} className="sm:mr-auto">Vazgeç</Button>
            <Button onClick={gonder} disabled={bekliyor} data-testid={`${testid}-geri-onayla`}>{bekliyor ? "Geri alınıyor…" : "Geri al"}</Button>
          </PanelAltCubuk>
        </>
      )}
    </Pencere>
  );
}

