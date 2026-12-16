"use client";
import * as React from "react";
import { AlertTriangle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { paraBicim, tutarMetni } from "@/lib/format";
import { aidatTLKurus, type AidatKurali, type KurulumDurumu, type KurulumSiteHatasi, type TabloSonuc } from "@/lib/veri/kurulum-v2-tipler";
import { Alan } from "./adim-site";
import { AIDAT_ADI } from "./yardimcilar";

const ACIKLAMA: Record<AidatKurali, string> = {
  SABIT: "Her daire aynı aidatı öder. Farklı olan daireler için tabloda “Aidat istisnası” yazabilirsiniz.",
  ARSA_PAYI: "Aylık toplam bütçeyi yazarsınız; daireler arsa paylarına göre bölüştürür.",
  M2: "Aylık toplam bütçeyi yazarsınız; daireler m²'ye göre bölüştürür.",
  SONRA: "Şimdilik aidat tanımlamadan kurun; Borçlandır ekranından sonra yazarsınız.",
};

export function AdimAidat({ durum, tablo, hatalar, aidatDegistir, tabloyaDon, sabiteGec, esitDagit }: {
  durum: KurulumDurumu; tablo: TabloSonuc; hatalar: KurulumSiteHatasi[];
  aidatDegistir: (p: Partial<KurulumDurumu["aidat"]>) => void;
  tabloyaDon: (tur: "PAY" | "M2") => void; sabiteGec: () => void; esitDagit: () => void;
}) {
  const a = durum.aidat;
  const [metin, setMetin] = React.useState(a.tutarKurus ? tutarMetni(a.tutarKurus) : "");
  const [metinHata, setMetinHata] = React.useState("");
  const h = (k: KurulumSiteHatasi["alan"]) => hatalar.find((x) => x.alan === k)?.mesaj;
  const sabit = a.kural === "SABIT";
  const toplamEtiket = sabit ? "Aylık aidat (daire başına, ₺)" : "Aylık toplam aidat bütçesi (tüm site, ₺)";
  const eksik = a.kural === "ARSA_PAYI" ? tablo.eksikPayDaireler : a.kural === "M2" ? tablo.eksikM2Daireler : [];
  const eksikAd = a.kural === "ARSA_PAYI" ? "arsa payı" : "m²";

  function tutarYaz(v: string) {
    setMetin(v);
    if (v.trim() === "") { setMetinHata(""); return aidatDegistir({ tutarKurus: null }); }
    if (v.trim().startsWith("-")) { setMetinHata("Tutar negatif olamaz."); return aidatDegistir({ tutarKurus: null }); }
    const k = aidatTLKurus(v);
    if (k === null) { setMetinHata("Tutarı rakamla yazın. Örnek: 1.250,00"); return aidatDegistir({ tutarKurus: null }); }
    setMetinHata("");
    aidatDegistir({ tutarKurus: k });
  }

  // Sabit aidatın basit toplamı (tam sayı toplama; dağıtım hesabı sunucuda/motorda)
  const sabitToplam = sabit && a.tutarKurus ? tablo.satirlar.reduce((t, s) => t + (s.aidatIstisnaKurus ?? a.tutarKurus!), 0) : null;
  const istisnaSayisi = tablo.satirlar.filter((s) => s.aidatIstisnaKurus !== null).length;

  return (
    <div className="space-y-6" data-testid="adim-3">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Aidat nasıl hesaplansın?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(["SABIT", "ARSA_PAYI", "M2", "SONRA"] as AidatKurali[]).map((k) => (
            <label key={k} className={cn("flex min-h-14 cursor-pointer items-start gap-3 rounded-lg border bg-card p-3 text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring", a.kural === k ? "border-primary bg-primary-soft" : "border-border hover:bg-muted")}>
              <input type="radio" name="aidatKurali" value={k} data-testid={`kural-${k}`} checked={a.kural === k} onChange={() => aidatDegistir({ kural: k })} className="mt-1 size-4 accent-[var(--color-primary)]" />
              <span><span className="block font-medium">{AIDAT_ADI[k]}</span><span className="block text-muted-foreground">{ACIKLAMA[k]}</span></span>
            </label>
          ))}
        </div>
        {h("aidatKurali") && <p role="alert" className="text-sm font-medium text-danger">{h("aidatKurali")}</p>}
      </fieldset>

      {a.kural !== "SONRA" && (
        <Alan etiket={toplamEtiket} htmlFor="aidatTutar" hata={metinHata || h("aidatTutar")} yardim={sabit ? "Boş bırakırsanız her daireye tabloda aidat istisnası yazmanız gerekir." : "Örnek: 25.000,00"}>
          <Input id="aidatTutar" data-testid="aidat-tutar" inputMode="decimal" value={metin} onChange={(e) => tutarYaz(e.target.value)} placeholder="Örnek: 1.250,00" className="max-w-60 text-right tabular-nums" aria-invalid={!!(metinHata || h("aidatTutar"))} />
        </Alan>
      )}

      {eksik.length > 0 && (
        <div role="alert" data-testid="aidat-eksik-panel" className="space-y-3 rounded-lg border border-warning/50 bg-warning-soft p-4 text-sm text-warning-text">
          <p className="flex items-start gap-2 font-semibold"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {eksik.length} dairede {eksikAd} eksik: {eksik.slice(0, 12).join(", ")}{eksik.length > 12 ? ` ve ${eksik.length - 12} daire daha` : ""}</p>
          <p>{eksikAd === "arsa payı" ? "Arsa payına göre bölüştürmek için her dairenin payı gerekir." : "m²'ye göre bölüştürmek için her dairenin m²'si gerekir."} Seçenekleriniz:</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => tabloyaDon(a.kural === "ARSA_PAYI" ? "PAY" : "M2")} data-testid="tabloya-don">Tabloya dön ve eksikleri göster</Button>
            <Button variant="outline" onClick={sabiteGec} data-testid="sabite-gec">Sabit tutara geç</Button>
            {a.kural === "ARSA_PAYI" && <Button variant="outline" onClick={esitDagit} data-testid="esit-dagit">Eşit dağıt</Button>}
          </div>
        </div>
      )}

      <div className="rounded-lg bg-primary-soft p-4 text-sm" data-testid="aidat-onizleme" aria-live="polite">
        <p className="font-semibold text-primary">Önizleme</p>
        {a.kural === "SONRA" && <p className="mt-1 text-muted-foreground">Aidat şimdilik tanımlanmayacak.</p>}
        {sabit && sabitToplam !== null && (
          <p className="mt-1">{tablo.satirlar.length} daire · daire başı <strong className="tabular-nums">{paraBicim(a.tutarKurus!)}</strong>{istisnaSayisi > 0 ? ` (${istisnaSayisi} istisna)` : ""} · aylık toplam <strong className="tabular-nums">{paraBicim(sabitToplam)}</strong></p>
        )}
        {sabit && sabitToplam === null && <p className="mt-1 text-muted-foreground">Tutarı yazınca burada aylık toplam görünür.</p>}
        {!sabit && a.kural !== "SONRA" && (
          <p className="mt-1">Aylık toplam <strong className="tabular-nums">{a.tutarKurus ? paraBicim(a.tutarKurus) : "—"}</strong>; daire daire dağılımını “İlk aidatı borçlandır” önizlemesinde görürsünüz.</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-[11rem_1fr]">
        <Alan etiket="Aidat vade günü" htmlFor="vadeGunu" hata={h("vadeGunu")} yardim="Her ayın kaçında ödenmeli? (1-28)">
          <Input id="vadeGunu" data-testid="vade-gunu" type="number" inputMode="numeric" min={1} max={28} value={a.vadeGunu ?? ""} onChange={(e) => aidatDegistir({ vadeGunu: e.target.value === "" ? undefined : Number(e.target.value) })} aria-invalid={!!h("vadeGunu")} />
        </Alan>
        <p className="flex items-start gap-2 self-center text-sm text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /> Gecikme tazminatı varsayılan olarak aylık %5 (gün bazlı) uygulanır. Ayarlar ekranından değiştirebilirsiniz.</p>
      </div>
    </div>
  );
}
