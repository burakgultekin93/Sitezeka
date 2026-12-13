"use client";
// SIL-1 (ONAY-77): "Yöneticiye devret" — TEK YÖNLÜ. Devirden sonra platform sahibi kayıt düzeyinde kalıcı silemez (yalnız izli silme).
import * as React from "react";
import { useRouter } from "next/navigation";
import { siteyiDevretAction } from "@/app/platform/site-sil-actions";

export function DevirBolumu({ siteId, devirTarihi }: { siteId: string; devirTarihi: string | null }) {
  const router = useRouter();
  const [neden, setNeden] = React.useState("");
  const [onay, setOnay] = React.useState(false);
  const [sonuc, setSonuc] = React.useState<{ ok: boolean; metin: string } | null>(null);
  const [bekliyor, basla] = React.useTransition();
  if (devirTarihi) {
    return <p className="text-sm" data-testid="devir-yapildi">Site <strong>{new Date(devirTarihi).toLocaleDateString("tr-TR")}</strong> tarihinde yöneticiye devredildi. Kayıt düzeyinde kalıcı silme kapalıdır (yalnız izli, geri alınabilir silme).</p>;
  }
  return (
    <form data-testid="devir-formu" className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      basla(async () => { const r = await siteyiDevretAction(siteId, neden); setSonuc({ ok: r.ok, metin: r.ok ? r.mesaj : r.hata }); if (r.ok) router.refresh(); });
    }}>
      <p className="text-sm text-muted-foreground">Site şu an <strong>kurulum aşamasında</strong>: destek modunda yanlış girilen kayıtlar iz bırakmadan kalıcı silinebilir. Yöneticiye devredince bu yetki kapanır ve <strong>geri açılamaz</strong>.</p>
      <label htmlFor="devir-neden" className="block text-sm font-medium">Neden (zorunlu)</label>
      <input id="devir-neden" data-testid="devir-neden" value={neden} onChange={(e) => setNeden(e.target.value)} autoComplete="off" placeholder="Örn. Kurulum tamamlandı, yönetici teslim aldı" className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" data-testid="devir-onay" checked={onay} onChange={(e) => setOnay(e.target.checked)} /> Bunun tek yönlü olduğunu anladım</label>
      <button type="submit" data-testid="devir-dugme" disabled={bekliyor || !onay || neden.trim().length < 3} className="h-11 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">{bekliyor ? "Devrediliyor…" : "Yöneticiye devret"}</button>
      {sonuc && <p role={sonuc.ok ? "status" : "alert"} data-testid="devir-sonuc" className={`text-sm ${sonuc.ok ? "text-success-text" : "text-danger"}`}>{sonuc.metin}</p>}
    </form>
  );
}
