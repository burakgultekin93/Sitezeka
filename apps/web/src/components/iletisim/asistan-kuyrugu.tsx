"use client";
import { useBirim } from "@/components/birim-baglam";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { BosDurum } from "@/components/bos-durum";
import { iletisimAsistanTaslaklariniKuyruga, iletisimKuyrukOnayla } from "@/lib/veri/iletisim-actions";
import type { TaslakKayit } from "@/lib/veri/asistan-actions";
import type { GidenGonderim } from "@/lib/veri/iletisim";
import { DurumRozeti } from "./ortak";

export function AsistanKuyrugu({ taslaklar, bekleyenler }: { taslaklar: TaslakKayit[]; bekleyenler: GidenGonderim[] }) {
  const b = useBirim();
  const router = useRouter();
  const [secili, setSecili] = React.useState<string[]>([]);
  const [kanal, setKanal] = React.useState<"SMS" | "EPOSTA">("EPOSTA");
  const [mesaj, setMesaj] = React.useState<{ tur: "ok" | "hata"; metin: string } | null>(null);
  const [gerekce, setGerekce] = React.useState("");
  const [yuk, basla] = React.useTransition();

  function kuyrugaAl() {
    basla(async () => {
      const r = await iletisimAsistanTaslaklariniKuyruga(secili, kanal);
      if (!r.ok) { setMesaj({ tur: "hata", metin: r.hata }); return; }
      setSecili([]);
      setMesaj({ tur: "ok", metin: `${r.sonuc.aliciSayisi} alıcı onay bekliyor. ${r.sonuc.neden}` });
      sonraYenile(router);
    });
  }
  function onayla(id: string) {
    basla(async () => {
      const r = await iletisimKuyrukOnayla(id, gerekce.trim() || undefined);
      setMesaj(r.ok ? { tur: "ok", metin: `Simüle edildi: ${r.sonuc.aliciSayisi} alıcı. Gerçek mesaj gönderilmedi.` } : { tur: "hata", metin: r.hata });
      sonraYenile(router);
    });
  }

  if (taslaklar.length === 0 && bekleyenler.length === 0)
    return <BosDurum ikon={Sparkles} baslik="Asistan kuyruğu boş" aciklama="AI Asistan'a bir hatırlatma yazdırıp taslağı kaydederseniz burada onayınızı bekler. Asistan hiçbir mesajı kendi başına göndermez." eylem={{ href: "/asistan", etiket: "AI Asistan'a git" }} />;

  return (
    <div className="grid gap-6">
      {mesaj && <p role={mesaj.tur === "hata" ? "alert" : "status"} data-testid="kuyruk-mesaj" className={`rounded-lg border p-3 text-sm ${mesaj.tur === "hata" ? "border-warning/40 bg-warning-soft text-warning-text" : "border-success/40 bg-success-soft text-success-text"}`}>{mesaj.metin}</p>}
      {bekleyenler.length > 0 && (
        <section aria-labelledby="bekleyen-b" className="grid gap-3">
          <h2 id="bekleyen-b" className="text-base font-semibold">Onayınızı bekleyen gönderimler</h2>
          {mesaj?.tur === "hata" && /riskli/.test(mesaj.metin) && <label className="grid max-w-md gap-1 text-sm font-medium">Gerekçe<Input value={gerekce} onChange={(e) => setGerekce(e.target.value)} placeholder="Riskli ifadeye rağmen göndermek için gerekçe" /></label>}
          {bekleyenler.map((g) => (
            <Card key={g.id} className="p-4" data-testid="kuyruk-parti">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1"><p className="font-semibold">{g.ad}</p><p className="text-xs text-muted-foreground">{g.aliciSayisi} alıcı · {g.kanal === "SMS" ? "SMS" : "E-posta"}</p></div>
                <DurumRozeti durum={g.durum} />
                <Button disabled={yuk} onClick={() => onayla(g.id)} data-testid="kuyruk-onayla">Onayla ve simüle et</Button>
              </div>
              <ul className="mt-3 grid gap-1.5 text-sm">{g.alicilar.slice(0, 3).map((a) => <li key={a.id} className="rounded-lg bg-muted px-3 py-2"><span className="text-xs text-muted-foreground">{a.daire} · {a.ad}</span><br />{a.onizleme}</li>)}</ul>
            </Card>
          ))}
        </section>
      )}
      <section aria-labelledby="taslak-b" className="grid gap-3">
        <h2 id="taslak-b" className="text-base font-semibold">Asistanın kaydettiği taslaklar</h2>
        {taslaklar.length === 0 ? <p className="text-sm text-muted-foreground">Kuyruğa alınacak yeni taslak yok.</p> : (
          <>
            <ul className="grid gap-2">
              {taslaklar.map((t) => (
                <li key={t.id}>
                  <label className="flex min-h-11 items-start gap-3 rounded-lg border border-border bg-card p-3 text-sm">
                    <input type="checkbox" className="mt-1 size-4" checked={secili.includes(t.id)} onChange={() => setSecili(secili.includes(t.id) ? secili.filter((x) => x !== t.id) : [...secili, t.id])} />
                    <span><strong>{t.daire ?? `${b.tekil} yok`}</strong>{t.ton ? ` · ${t.ton === "NAZIK" ? "Nazik" : "Resmî"}` : ""} · {t.kaynak === "ASISTAN" ? "Asistan önerisi" : "Elle yazıldı"}<br /><span className="text-muted-foreground">{t.metin}</span></span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-end gap-2">
              <label className="grid gap-1 text-xs font-medium">Kanal<Select value={kanal} onChange={(e) => setKanal(e.target.value as "SMS" | "EPOSTA")} className="w-40"><option value="EPOSTA">E-posta</option><option value="SMS">SMS</option></Select></label>
              <Button disabled={secili.length === 0 || yuk} onClick={kuyrugaAl} data-testid="kuyruga-al">Onaya sun ({secili.length})</Button>
            </div>
            <p className="text-xs text-muted-foreground">Neden onay? Asistan yalnız taslak hazırlar; alıcılar taslaktaki {b.tamlayan} sahibidir. Onaylamadan hiçbir şey gitmez.</p>
          </>
        )}
      </section>
    </div>
  );
}
