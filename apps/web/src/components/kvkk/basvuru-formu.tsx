"use client";
import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TALEP_TURLERI, YASAL_SURE_GUN } from "@/lib/kvkk-sabit";
import { kvkkBasvuruOlustur } from "@/lib/veri/kvkk-actions";

/** KV-6 başvuru formu (TCKN istenmez). Kayıt veritabanına düşer; süre bilgisi taslaktır (avukat teyidi bekliyor). */
export function BasvuruFormu() {
  const [ad, setAd] = useState(""); const [daire, setDaire] = useState(""); const [iletisim, setIletisim] = useState("");
  const [tur, setTur] = useState("BILGI"); const [aciklama, setAciklama] = useState("");
  const [hata, setHata] = useState<string | null>(null); const [tamam, setTamam] = useState<string | null>(null);
  const [bekliyor, basla] = useTransition();
  if (tamam) return <div role="status" data-testid="basvuru-tamam" className="flex items-start gap-3 rounded-lg bg-success-soft p-4 text-success-text"><CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden /><p className="font-medium">{tamam}</p></div>;
  return (
    <form data-testid="basvuru-formu" className="space-y-3 print:hidden" onSubmit={(e) => {
      e.preventDefault(); setHata(null);
      basla(async () => {
        const r = await kvkkBasvuruOlustur({ basvuran: ad, daireKod: daire, iletisim, talepTuru: tur, aciklama });
        if (!r.ok) { setHata(r.hata); return; }
        setTamam(`Başvurunuz alındı. Talebiniz kural olarak en geç ${YASAL_SURE_GUN} gün içinde yanıtlanır; tahmini tarih ${r.basvuru.sonTarih.split("-").reverse().join(".")} (taslak bilgi, avukat onayı bekliyor).`);
      });
    }}>
      <h2 className="text-base font-semibold">Başvuru formu</h2>
      <label className="block text-sm font-medium">Ad soyad<Input name="ad" value={ad} onChange={(e) => setAd(e.target.value)} required maxLength={120} className="mt-1" /></label>
      <label className="block text-sm font-medium">Bağımsız bölüm (örn. B-7, isteğe bağlı)<Input name="daire" value={daire} onChange={(e) => setDaire(e.target.value)} maxLength={12} className="mt-1" /></label>
      <label className="block text-sm font-medium">İletişim (yanıt için)<Input name="iletisim" value={iletisim} onChange={(e) => setIletisim(e.target.value)} maxLength={120} className="mt-1" /></label>
      <fieldset className="space-y-1" data-testid="talep-turu"><legend className="text-sm font-medium">Talep türü</legend>
        {TALEP_TURLERI.map((t) => (
          <label key={t.kod} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary-soft">
            <input type="radio" name="tur" value={t.kod} checked={tur === t.kod} onChange={() => setTur(t.kod)} className="mt-0.5 size-5 shrink-0" />
            <span className="min-w-0 break-words">{t.ad}</span>
          </label>
        ))}
      </fieldset>
      <label className="block text-sm font-medium">Açıklama<textarea name="aciklama" value={aciklama} onChange={(e) => setAciklama(e.target.value)} required minLength={5} maxLength={2000} rows={4} className="mt-1 w-full rounded-lg border border-border bg-card p-3 text-sm" /></label>
      <p className="text-xs text-muted-foreground">TCKN istenmez. Başvurunuzun değerlendirilmesi için bilgilerinizin işleneceğini bildirimle okudum (rıza değildir).</p>
      {hata && <p role="alert" className="text-sm font-medium text-warning-text">{hata}</p>}
      <Button type="submit" disabled={bekliyor} className="min-h-11">{bekliyor ? "Gönderiliyor…" : "Başvuruyu gönder"}</Button>
    </form>
  );
}
