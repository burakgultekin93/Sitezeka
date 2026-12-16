"use client";
// SIL-1 (ONAY-77): ortak "Sil" çöp kutusu düğmesi.
//  - Yalnız `kayit.iptal` izni olanda çizilir (asıl yetki sunucuda). Tıklayınca onay penceresi: kayıt özeti + etki + NEDEN (zorunlu) + "Sil".
//    Sonuç: kayıt İPTAL/silindi + ters fiş + DenetimIzi; toast "Silindi. Geri al".
//  - Platform destek modunda VE site devir öncesinde ayrıca kırmızı "Kalıcı sil — geri alınamaz" düğmesi: kayıt adını yazarak onay + TOTP; sunucu yedek alır, iz bırakmaz.
import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pencere } from "@/components/ui/pencere";
import { PanelAltCubuk } from "@/components/ortak/katman";
import { bildir } from "@/components/ortak/bildirim";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { sonraYenile } from "@/lib/istemci-yenile";
import { KALICI_SIL_ACIK, type SilTuruIstemci } from "@/lib/silme-baglam";
import { izliGeriAlEylem, izliSilEylem, kaliciSilEylem, kaliciSilOnizleEylem } from "@/lib/veri/silme-actions";
import type { KaliciOnizleme } from "@/lib/platform/kalici-sil";

interface Props {
  tur: SilTuruIstemci;
  id: string;
  /** Pencerede gösterilen kayıt özeti: "B-3 tahsilatı · 5.000,00 ₺". */
  ozet: string;
  /** Etki cümlesi: "Borç yeniden yazılır; ters fiş kesilir." */
  etki?: string;
  testid?: string;
  /** Yalnız izli silme (geri alınamaz kalıcı düğme gösterilmez). */
  kaliciYok?: boolean;
  bitti?: () => void;
}

export function SilDugmesi({ tur, id, ozet, etki, testid = "sil", kaliciYok, bitti }: Props) {
  const { izinVar } = useYetki();
  const [izliAcik, setIzliAcik] = React.useState(false);
  const [kaliciAcik, setKaliciAcik] = React.useState(false);
  if (!izinVar("kayit.iptal")) return null;
  const kalici = !kaliciYok && izinVar(KALICI_SIL_ACIK);
  return (
    <span className="inline-flex gap-1">
      <button type="button" aria-label={`Sil: ${ozet}`} title="Sil (iz kalır, geri alınabilir)" data-testid={`${testid}-dugme`} onClick={() => setIzliAcik(true)}
        className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><Trash2 className="size-4" aria-hidden /></button>
      {kalici && (
        <button type="button" aria-label={`Kalıcı sil: ${ozet}`} title="Kalıcı sil — geri alınamaz (platform, kurulum aşaması)" data-testid={`${testid}-kalici-dugme`} onClick={() => setKaliciAcik(true)}
          className="inline-flex size-11 items-center justify-center rounded-lg text-danger hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><ShieldAlert className="size-4" aria-hidden /></button>
      )}
      <IzliSilPenceresi acik={izliAcik} kapat={() => setIzliAcik(false)} tur={tur} id={id} ozet={ozet} etki={etki} testid={testid} bitti={() => { setIzliAcik(false); bitti?.(); }} />
      {kalici && <KaliciSilPenceresi acik={kaliciAcik} kapat={() => setKaliciAcik(false)} tur={tur} id={id} ozet={ozet} testid={testid} bitti={() => { setKaliciAcik(false); bitti?.(); }} />}
    </span>
  );
}

function IzliSilPenceresi({ acik, kapat, tur, id, ozet, etki, testid, bitti }: { acik: boolean; kapat: () => void; tur: SilTuruIstemci; id: string; ozet: string; etki?: string; testid: string; bitti: () => void }) {
  const router = useRouter();
  const [neden, setNeden] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  React.useEffect(() => { if (!acik) { setNeden(""); setHata(null); } }, [acik]);
  const gonder = () => {
    if (neden.trim().length < 3) { setHata("Silme nedenini yazın (en az 3 harf)."); return; }
    basla(async () => {
      const r = await izliSilEylem(tur, id, neden.trim());
      if (!r.ok) { setHata(r.hata); return; }
      bildir({
        baslik: "Silindi", nesne: ozet, aciklama: r.sonuc.mesaj, testid: `${testid}-bildirim`,
        geriAl: { etiket: "Geri al", calistir: async () => { const g = await izliGeriAlEylem(tur, id, "Silme hemen geri alındı"); if (g.ok) sonraYenile(router); return g.ok ? { ok: true as const } : { ok: false as const, hata: g.hata }; } },
      });
      bitti();
      sonraYenile(router);
    });
  };
  return (
    <Pencere acik={acik} kapat={kapat} baslik="Sil" testid={`${testid}-pencere`} kirli={neden.trim() !== ""}>
      <div className="mt-2 rounded-[var(--radius-card)] border border-border bg-muted/50 p-4"><p className="text-sm font-medium" data-testid={`${testid}-ozet`}>{ozet}</p></div>
      <p className="mt-3 text-sm text-muted-foreground">{etki ?? "Kayıt listeden ve raporlardan kalkar; bakiye anında düzelir. Gerekirse ters fiş kesilir."} Kayıt gerçekte silinmez: iz kalır, “Silinenleri göster” ile görülür ve <strong>geri alınabilir</strong>.</p>
      <label htmlFor={`${testid}-neden`} className="mt-4 block text-sm font-medium">Neden (zorunlu)</label>
      <textarea id={`${testid}-neden`} data-testid={`${testid}-neden`} value={neden} onChange={(e) => { setNeden(e.target.value); setHata(null); }} rows={3} placeholder="Örn. Mükerrer girildi" className="mt-1.5 w-full rounded-lg border border-border bg-card p-3 text-sm" />
      {hata && <p role="alert" data-testid={`${testid}-hata`} className="mt-2 text-sm font-medium text-danger">{hata}</p>}
      <PanelAltCubuk>
        <Button variant="outline" onClick={kapat} disabled={bekliyor} className="sm:mr-auto" data-testid={`${testid}-vazgec`}>Vazgeç</Button>
        <Button variant="outline" onClick={gonder} disabled={bekliyor} data-testid={`${testid}-onayla`} className="border-danger/60 text-danger hover:bg-danger-soft">{bekliyor ? "Siliniyor…" : "Sil"}</Button>
      </PanelAltCubuk>
    </Pencere>
  );
}

function KaliciSilPenceresi({ acik, kapat, tur, id, ozet, testid, bitti }: { acik: boolean; kapat: () => void; tur: SilTuruIstemci; id: string; ozet: string; testid: string; bitti: () => void }) {
  const router = useRouter();
  const [onizleme, setOnizleme] = React.useState<KaliciOnizleme | null>(null);
  const [metin, setMetin] = React.useState("");
  const [kod, setKod] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = React.useState(false);
  const [bekliyor, basla] = React.useTransition();
  React.useEffect(() => {
    if (!acik) { setOnizleme(null); setMetin(""); setKod(""); setHata(null); return; }
    let iptal = false;
    setYukleniyor(true);
    kaliciSilOnizleEylem(tur, id).then((r) => { if (iptal) return; setYukleniyor(false); if (r.ok) setOnizleme(r.onizleme); else setHata(r.hata); });
    return () => { iptal = true; };
  }, [acik, tur, id]);
  const gonder = () => basla(async () => {
    const r = await kaliciSilEylem(tur, id, metin, kod);
    if (!r.ok) { setHata(r.hata); return; }
    bildir({ baslik: "Kalıcı silindi", nesne: ozet, aciklama: "Geri alınamaz; sitede ve platformda iz bırakılmadı. Silme öncesi yedek alındı.", testid: `${testid}-kalici-bildirim` });
    bitti();
    sonraYenile(router);
  });
  const hazir = !!onizleme && !onizleme.engel && metin === onizleme.ad && /^\d{6}$/.test(kod.replace(/\s/g, ""));
  return (
    <Pencere acik={acik} kapat={kapat} baslik="Kalıcı sil — geri alınamaz" testid={`${testid}-kalici-pencere`} kirli={metin !== "" || kod !== ""}>
      <div className="mt-2 rounded-xl border-2 border-red-300 bg-danger-soft p-4" data-testid={`${testid}-kalici-uyari`}>
        <p className="flex items-center gap-2 text-sm font-semibold text-danger"><ShieldAlert className="size-4" aria-hidden />Platform sahibi işlemi: kurulum aşamasındaki kayıt iz bırakmadan silinir</p>
        <p className="mt-1 text-sm">{ozet}</p>
      </div>
      {yukleniyor && <p className="mt-3 text-sm text-muted-foreground">Bağlı kayıtlar hesaplanıyor…</p>}
      {onizleme && (
        <>
          <p className="mt-3 text-sm font-medium">Birlikte silinecek kayıtlar</p>
          <ul className="mt-1 list-disc pl-5 text-sm" data-testid={`${testid}-kalici-sayim`}>{onizleme.sayimlar.map((s) => <li key={s.etiket}>{s.sayi} × {s.etiket}</li>)}</ul>
          {onizleme.engel
            ? <p role="alert" data-testid={`${testid}-kalici-engel`} className="mt-3 text-sm font-medium text-danger">{onizleme.engel}</p>
            : (
              <>
                <label htmlFor={`${testid}-kalici-ad`} className="mt-4 block text-sm font-medium">Onay için şunu birebir yazın: <strong>{onizleme.ad}</strong></label>
                <input id={`${testid}-kalici-ad`} data-testid={`${testid}-kalici-ad`} value={metin} onChange={(e) => { setMetin(e.target.value); setHata(null); }} autoComplete="off" className="mt-1.5 h-11 w-full rounded-lg border border-border bg-card px-3 text-sm" />
                <label htmlFor={`${testid}-kalici-totp`} className="mt-3 block text-sm font-medium">Doğrulama kodu (TOTP, 6 hane)</label>
                <input id={`${testid}-kalici-totp`} data-testid={`${testid}-kalici-totp`} inputMode="numeric" value={kod} onChange={(e) => { setKod(e.target.value); setHata(null); }} autoComplete="one-time-code" maxLength={7} className="mt-1.5 h-11 w-40 rounded-lg border border-border bg-card px-3 text-sm tabular-nums" />
              </>
            )}
        </>
      )}
      {hata && <p role="alert" data-testid={`${testid}-kalici-hata`} className="mt-2 text-sm font-medium text-danger">{hata}</p>}
      <PanelAltCubuk>
        <Button variant="outline" onClick={kapat} disabled={bekliyor} className="sm:mr-auto">Vazgeç</Button>
        <button type="button" onClick={gonder} disabled={bekliyor || !hazir} data-testid={`${testid}-kalici-onayla`} className="inline-flex h-11 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-medium text-white disabled:opacity-50">{bekliyor ? "Siliniyor…" : "Kalıcı sil — geri alınamaz"}</button>
      </PanelAltCubuk>
    </Pencere>
  );
}

/** Silinenler listesinde yalnız kalıcı silme düğmesi (platform, devir öncesi). */
export function KaliciSilYalnizDugme({ tur, id, ozet, testid, bitti }: { tur: SilTuruIstemci; id: string; ozet: string; testid: string; bitti: () => void }) {
  const [acik, setAcik] = React.useState(false);
  return (
    <>
      <button type="button" aria-label={`Kalıcı sil: ${ozet}`} title="Kalıcı sil — geri alınamaz" data-testid={`${testid}-dugme`} onClick={() => setAcik(true)}
        className="inline-flex size-11 items-center justify-center rounded-lg text-danger hover:bg-danger-soft"><ShieldAlert className="size-4" aria-hidden /></button>
      <KaliciSilPenceresi acik={acik} kapat={() => setAcik(false)} tur={tur} id={id} ozet={ozet} testid={testid} bitti={() => { setAcik(false); bitti(); }} />
    </>
  );
}
