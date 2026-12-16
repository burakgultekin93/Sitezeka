"use client";
import * as React from "react";
import { aramaEslesir } from "@/lib/arama-normal";
import { cn } from "@/lib/utils";
import type { BorcHedef, BorcTuru, BorcYontemi, SorumluSecim } from "@/lib/veri/borclandirma";

export const TUR_ADI: Record<BorcTuru, string> = { AIDAT: "Aidat", YAKIT: "Yakıt", DEMIRBAS: "Demirbaş", EK_BUTCE: "Ek bütçe", DIGER: "Diğer", ISLETME_AVANSI: "İşletme avansı" };
export const TUR_ACIKLAMA: Record<BorcTuru, string> = {
  AIDAT: "Aylık olağan gider payı", YAKIT: "Isınma gideri payı", DEMIRBAS: "Ortak alan yatırımı", EK_BUTCE: "Kararla istenen ek ödeme", DIGER: "Diğer borçlar", ISLETME_AVANSI: "Tek seferlik, N aylık aidat kadar",
};
export const YONTEM_ADI: Record<BorcYontemi, string> = {
  SABIT: "Sabit tutar (daire başı)", M2: "Metrekareye göre (toplamı böl)", M2_BIRIM: "m² başına tutar (₺/m²)", ARSA_PAYI: "Arsa payına göre", KISI_BASI: "Kişi sayısına göre", ESIT: "Eşit bölüş", AIDAT_GRUBU: "Aidat grubuna göre",
};
export const YONTEM_ACIKLAMA: Record<BorcYontemi, string> = {
  SABIT: "Her daireye aynı tutar yazılır.",
  M2: "Girdiğiniz toplam tutar, dairelerin metrekaresine oranla bölünür.",
  M2_BIRIM: "Her bölümün borcu = m² başına tutar × bölümün m²'si (ör. 27,50 ₺/m²). Toplam tutar girmezsiniz; m²'si girilmemiş bölüm varsa borçlandırılamaz.",
  ARSA_PAYI: "Girdiğiniz toplam tutar, dairelerin arsa payına oranla bölünür.",
  KISI_BASI: "Girdiğiniz toplam tutar, dairelerdeki kişi sayısına oranla bölünür.",
  ESIT: "Girdiğiniz toplam tutar, tüm dairelere eşit bölünür; kuruş artığı ilk dairelere verilir.",
  AIDAT_GRUBU: "Her dairenin kendi aidat grubundaki tutar yazılır (ör. 2+1 ve 3+1 farklı).",
};
export const SORUMLU_ADI: Record<SorumluSecim, string> = { MALIK: "Daire sahibi (malik)", KIRACI: "Kiracı", KIRACI_YOKSA_MALIK: "Kiracı varsa kiracı, yoksa malik" };
export const SORUMLU_KISA: Record<string, string> = { MALIK: "Malik", KIRACI: "Kiracı", KIRACI_YOKSA_MALIK: "Kiracı/malik" };
export const DURUM_ADI: Record<string, string> = { UYGULANDI: "Uygulandı", GERI_ALINDI: "Geri alındı", ZAMANLANDI: "Zamanlandı", TASLAK: "Taslak" };

/** Tutar kutusunun anlamı seçilen yönteme göre değişir. */
export function tutarEtiketi(y: BorcYontemi, tur?: BorcTuru): { etiket: string; ipucu: string } | null {
  if (y === "AIDAT_GRUBU") return null;
  if (tur === "ISLETME_AVANSI") return y === "M2_BIRIM"
    ? { etiket: "Aylık aidat, m² başına (₺/m²)", ipucu: "Avans = bu tutar × m² × ay sayısı." }
    : { etiket: "Aylık aidat tutarı (₺)", ipucu: "Avans = bu tutar × ay sayısı; her bölüme aynı." };
  if (y === "M2_BIRIM") return { etiket: "m² başına tutar (₺/m²)", ipucu: "Her bölüm: bu tutar × m². Örn. 27,50." };
  if (y === "SABIT") return { etiket: "Daire başı tutar (₺)", ipucu: "Her daire bu tutarı öder." };
  return { etiket: "Toplam tutar (₺)", ipucu: "Tüm sitenin (seçilen dairelerin) ödeyeceği toplam; daireler arasında bölünür." };
}

export function Alan({ etiket, ipucu, children, htmlFor }: { etiket: string; ipucu?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">{etiket}</label>
      {children}
      {ipucu && <p className="text-xs text-muted-foreground">{ipucu}</p>}
    </div>
  );
}

export interface DaireKisa { id: string; blok: string; m2?: number }

/** Hedef: tüm site / blok / seçili daireler. */
export function HedefSecici({ daireler, hedef, blokIds, dairelerIds, onChange }: {
  daireler: DaireKisa[]; hedef: BorcHedef; blokIds: string[]; dairelerIds: string[];
  onChange: (p: { hedef?: BorcHedef; blokIds?: string[]; dairelerIds?: string[] }) => void;
}) {
  const [ara, setAra] = React.useState("");
  const bloklar = [...new Set(daireler.map((d) => d.blok))];
  const sec = (liste: string[], x: string) => (liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x]);
  const secenekler: { v: BorcHedef; ad: string }[] = [{ v: "TUMU", ad: `Tüm site (${daireler.length} daire)` }, { v: "BLOK", ad: "Seçili bloklar" }, { v: "DAIRELER", ad: "Seçili daireler" }];
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-sm font-medium">Kimler borçlandırılacak?</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Hedef">
        {secenekler.map((s) => (
          <label key={s.v} className={cn("flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-[:focus-visible]:outline-2", hedef === s.v ? "border-primary bg-primary-soft font-medium" : "border-border bg-card hover:bg-muted")}>
            <input type="radio" name="hedef" value={s.v} checked={hedef === s.v} onChange={() => onChange({ hedef: s.v })} className="accent-[var(--color-primary)]" />
            {s.ad}
          </label>
        ))}
      </div>
      {hedef === "BLOK" && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Bloklar">
          {bloklar.map((b) => (
            <label key={b} className={cn("flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm", blokIds.includes(b) ? "border-primary bg-primary-soft font-medium" : "border-border bg-card")}>
              <input type="checkbox" checked={blokIds.includes(b)} onChange={() => onChange({ blokIds: sec(blokIds, b) })} className="accent-[var(--color-primary)]" />
              {b} Blok
            </label>
          ))}
        </div>
      )}
      {hedef === "DAIRELER" && (
        <div className="grid gap-2">
        <input type="search" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Daire ara… (ör. B-7)" aria-label="Daire ara" data-testid="hedef-daire-ara" className="h-11 w-full max-w-xs rounded-lg border border-border bg-card px-3 text-sm" />
        <div role="group" aria-label="Daireler" className="grid max-h-48 grid-cols-4 gap-1.5 overflow-y-auto rounded-lg border border-border p-2 sm:grid-cols-6 md:grid-cols-8">
          {daireler.filter((d) => aramaEslesir(d.id, ara)).map((d) => (
            <label key={d.id} className={cn("flex min-h-10 cursor-pointer items-center justify-center rounded-md border text-sm", dairelerIds.includes(d.id) ? "border-primary bg-primary-soft font-medium" : "border-border bg-card hover:bg-muted")}>
              <input type="checkbox" className="sr-only" checked={dairelerIds.includes(d.id)} onChange={() => onChange({ dairelerIds: sec(dairelerIds, d.id) })} />
              {d.id}
            </label>
          ))}
        </div>
        </div>
      )}
    </fieldset>
  );
}
