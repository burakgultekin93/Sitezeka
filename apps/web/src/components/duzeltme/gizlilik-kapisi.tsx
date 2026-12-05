"use client";
// KY-F / ONAY-27 A: KULLANICI (personel) ilk girişte tam ekran gizlilik taahhüdü. Metin docs/hukuk/duzeltme-talebi-dogrulama.md §5 şablonu.
// TASLAK — AVUKAT ONAYI BEKLİYOR. Kayıt: backend'de taahhüt action'ı henüz yok; geçici olarak tarayıcıda (kim/ne zaman/sürüm) tutulur.
// TODO(backend): gizlilikTaahhutuKaydet(surum) -> DenetimIzi (kim, ne zaman, sürüm; 10 yıl). Eklenince buradaki kaydet() onu çağırmalı.
import * as React from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cikisAction } from "@/lib/oturum-actions";

export const TAAHHUT_SURUMU = "v1-taslak";
const ANAHTAR = (k: string) => `sz-gizlilik:${TAAHHUT_SURUMU}:${k}`;

export function GizlilikKapisi({ anahtar }: { anahtar: string }) {
  const router = useRouter();
  const [durum, setDurum] = React.useState<"bekle" | "goster" | "tamam">("bekle");
  const [onay, setOnay] = React.useState(false);
  const [mesgul, basla] = React.useTransition();
  React.useEffect(() => { setDurum(window.localStorage.getItem(ANAHTAR(anahtar)) ? "tamam" : "goster"); }, [anahtar]);
  React.useEffect(() => {
    if (durum !== "goster") return;
    const onceki = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = onceki; };
  }, [durum]);
  if (durum !== "goster") return null;
  const kaydet = () => { window.localStorage.setItem(ANAHTAR(anahtar), JSON.stringify({ surum: TAAHHUT_SURUMU, zaman: new Date().toISOString() })); setDurum("tamam"); };
  const cik = () => basla(async () => { await cikisAction(); router.push("/giris"); router.refresh(); });
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="gizlilik-baslik" data-testid="gizlilik-kapisi" className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-background p-4">
      <div className="w-full max-w-lg space-y-5 rounded-[var(--radius-card)] border border-border bg-card p-6 shadow-xl">
        <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary" aria-hidden><LockKeyhole className="size-6" /></span>
        <div>
          <h2 id="gizlilik-baslik" className="text-xl font-semibold tracking-tight">Gizlilik taahhüdü</h2>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-warning-text">TASLAK — AVUKAT ONAYI BEKLİYOR</p>
        </div>
        <p className="text-sm leading-relaxed" data-testid="gizlilik-metin">
          Site yönetimi adına eriştiğim malik/kiracı verilerini yalnız görevim için kullanacağımı, üçüncü kişilerle paylaşmayacağımı, görevim sona erse de gizliliği sürdüreceğimi ve işlemlerimin denetim izinde kaydedildiğini kabul ederim.
        </p>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg bg-muted p-3 text-sm">
          <input type="checkbox" data-testid="gizlilik-onay" checked={onay} onChange={(e) => setOnay(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" />
          <span>Metni okudum, kabul ediyorum. Onay kaydım (kim, ne zaman, metin sürümü) saklanır.</span>
        </label>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={cik} disabled={mesgul}>Kabul etmiyorum, çıkış yap</Button>
          <Button data-testid="gizlilik-kabul" disabled={!onay} onClick={kaydet}>Kabul ediyorum ve devam et</Button>
        </div>
      </div>
    </div>
  );
}
