"use client";
import * as React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/button";
import { paraBicim, tarihBicim } from "@/lib/format";
import type { KurulumDogrulamaSonucu, KurulumDurumu, KurulumV2Ozet } from "@/lib/veri/kurulum-v2-tipler";
import { AIDAT_ADI, sayiBicim } from "./yardimcilar";

function Satir({ k, children, testid }: { k: string; children: React.ReactNode; testid?: string }) {
  return <div className="flex flex-col gap-0.5 p-3 sm:flex-row sm:gap-4" data-testid={testid}><dt className="w-40 shrink-0 text-muted-foreground">{k}</dt><dd className="min-w-0 font-medium">{children}</dd></div>;
}

export function AdimOzet({ durum, dog, tabloyaDon, adimaGit }: {
  durum: KurulumDurumu; dog: KurulumDogrulamaSonucu; tabloyaDon: () => void; adimaGit: (n: number) => void;
}) {
  const t = dog.tablo;
  const kisiler = new Set<string>();
  for (const s of t.satirlar) { if (s.malik) kisiler.add(`${s.malik.ad}|${s.malik.telefon ?? ""}`); if (s.kiraci) kisiler.add(`${s.kiraci.ad}|${s.kiraci.telefon ?? ""}`); }
  const a = durum.aidat;
  const sabitToplam = a.kural === "SABIT" && a.tutarKurus ? t.satirlar.reduce((x, s) => x + (s.aidatIstisnaKurus ?? a.tutarKurus!), 0) : null;
  const aylik = a.kural === "SABIT" ? sabitToplam : a.kural === "SONRA" ? null : (a.tutarKurus ?? null);
  const p = t.paySaglik;
  const sorunSayisi = dog.siteHatalari.length + t.hatalar.length;
  return (
    <div className="space-y-4" data-testid="adim-4">
      <dl className="divide-y divide-border rounded-lg border border-border text-sm" data-testid="ozet">
        <Satir k="Site">{durum.site.ad.trim()} · {[durum.site.ilce?.trim(), durum.site.il.trim()].filter(Boolean).join(", ")} · açılış {durum.site.acilisTarihi ? tarihBicim(durum.site.acilisTarihi) : "—"}</Satir>
        <Satir k="Daireler" testid="ozet-daire">{sayiBicim(t.satirlar.length)} bağımsız bölüm, {t.blokSayisi} blok</Satir>
        <Satir k="Kişiler">{sayiBicim(kisiler.size)} kişi kaydı oluşacak</Satir>
        <Satir k="Malik bilgisi girilmeyen" testid="ozet-malik-yok">
          {t.malikBilgisizDaireler.length === 0 ? "Yok, tüm dairelerde malik var." : (
            <details>
              <summary className="cursor-pointer">{t.malikBilgisizDaireler.length} daire <span className="font-normal text-muted-foreground">(engel değil, sonra girebilirsiniz)</span></summary>
              <p className="mt-1 font-normal text-muted-foreground">{t.malikBilgisizDaireler.slice(0, 60).join(", ")}{t.malikBilgisizDaireler.length > 60 ? " …" : ""}</p>
            </details>
          )}
        </Satir>
        <Satir k="Arsa payı" testid="ozet-pay">{p.durum === "YOK" ? "Girilmedi" : `${sayiBicim(p.toplam)}${p.payda ? ` / ${sayiBicim(p.payda)}` : ""}${p.durum === "EKSIK" ? ` · eksik ${sayiBicim(p.fark)}` : p.durum === "FAZLA" ? ` · fazla ${sayiBicim(-p.fark)}` : ""}`}</Satir>
        <Satir k="Aidat" testid="ozet-aidat">
          {AIDAT_ADI[a.kural]}{a.kural !== "SONRA" && aylik !== null ? <> · aylık toplam <span className="tabular-nums">{paraBicim(aylik)}</span></> : null}{a.kural !== "SONRA" ? ` · vade her ayın ${a.vadeGunu ?? 15}. günü` : ""}
        </Satir>
        <Satir k="Devir (açılış) bakiyeleri" testid="ozet-devir">
          <span className="block"><span className="text-warning-text">Borç devri <span className="tabular-nums">{paraBicim(t.devir.borcKurus)}</span></span> ({t.devir.borcSatir} kayıt) · <span className="text-success-text">Alacak devri <span className="tabular-nums">{paraBicim(t.devir.alacakKurus)}</span></span> ({t.devir.alacakSatir} kayıt)</span>
          <span className="block font-normal text-muted-foreground">{t.devir.borcSatir + t.devir.alacakSatir > 0 ? `Tek açılış fişi, tarih ${durum.site.acilisTarihi ? tarihBicim(durum.site.acilisTarihi) : "—"}.` : "Açılış bakiyesi girilmedi; fiş oluşmaz."}</span>
        </Satir>
        <Satir k="Kasa">Nakit Kasa otomatik açılır</Satir>
      </dl>

      {t.uyarilar.length > 0 && (
        <details className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text" data-testid="ozet-uyarilar">
          <summary className="cursor-pointer font-semibold">{t.uyarilar.length} uyarı (kurulumu engellemez)</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">{t.uyarilar.slice(0, 30).map((u, i) => <li key={i}>{u.satir >= 0 ? `${u.satir + 1}. satır: ` : ""}{u.mesaj}</li>)}</ul>
        </details>
      )}
      {t.ayniKisiler.length > 0 && <p className="text-sm text-muted-foreground">{t.ayniKisiler.length} kişi birden çok dairede görünüyor; tek kişi kaydı olarak birleştirilir.</p>}
      {p.durum !== "ESIT" && p.durum !== "YOK" && p.payda && <p className="text-sm text-warning-text" role="status">Arsa payı toplamı paydaya eşit değil. Kurulumu engellemez; Daireler ekranından düzeltebilirsiniz.</p>}

      <div className="space-y-1 rounded-lg border border-border p-3 text-xs text-muted-foreground">
        <p className="font-semibold">TASLAK — AVUKAT ONAYI BEKLİYOR</p>
        <p>Açılış bakiyeleri eski yönetimden devir tutanağına/dökümüne dayanmalıdır; devir tutanağınızı saklayın. Girdiğiniz kişi bilgileri (ad, telefon) yalnızca site yönetimi işleri için kullanılır. Kişilerin aydınlatılması yönetici olarak sizin de sorumluluğunuzdadır.</p>
      </div>

      {sorunSayisi > 0 && (
        <div role="alert" data-testid="ozet-sorun" className="space-y-2 rounded-lg bg-danger-soft p-4 text-sm">
          <p className="flex items-start gap-2 font-semibold text-danger"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> Kurulmadan önce {sorunSayisi} sorun düzeltilmeli. İlki: {dog.ilkHata}</p>
          <div className="flex flex-wrap gap-2">
            {dog.tablo.hatalar.length > 0 && <Button variant="outline" onClick={tabloyaDon}>Tabloya dön ve hataları göster</Button>}
            {dog.siteHatalari.some((x) => ["ad", "il", "ilce", "adres", "acilisTarihi", "bloklar"].includes(x.alan)) && <Button variant="outline" onClick={() => adimaGit(1)}>Site bilgisine dön</Button>}
            {dog.siteHatalari.some((x) => ["aidatKurali", "aidatTutar", "vadeGunu"].includes(x.alan)) && <Button variant="outline" onClick={() => adimaGit(3)}>Aidat adımına dön</Button>}
          </div>
        </div>
      )}
    </div>
  );
}

export function SitenizHazir({ s, sonSite }: { s: KurulumV2Ozet; sonSite?: boolean }) {
  void sonSite;
  const sayilar: [string, string][] = [
    ["Bağımsız bölüm", sayiBicim(s.daireSayisi)],
    ["Kişi kaydı", sayiBicim(s.kisiSayisi)],
    ["Malik bilgisi girilmeyen", sayiBicim(s.malikBilgisizDaire)],
    ["Aylık aidat toplamı", s.aidatKurali === "SONRA" ? "Sonra" : paraBicim(s.aylikAidatToplamKurus)],
    ["Borç devri", paraBicim(s.devirBorcKurus)],
    ["Alacak devri", paraBicim(s.devirAlacakKurus)],
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-5" data-testid="hazir">
      <div role="status" className="rounded-[var(--radius-card)] border border-success/40 bg-success-soft p-6">
        <p className="flex items-center gap-2 text-xl font-semibold text-success-text"><CheckCircle2 className="size-6" aria-hidden /> Siteniz hazır</p>
        <p className="mt-1 text-sm">Site, daireler ve kişiler kuruldu{s.acilisFisNo !== null ? `; açılış bakiyeleri ${s.acilisFisNo} numaralı tek fişle yazıldı` : ""}. Şimdi ilk aidatı borçlandırabilirsiniz.</p>
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="hazir-sayilar">
        {sayilar.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-border bg-card p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-3">
        {s.aidatKurali !== "SONRA" && <LinkButton href="/borclandir?kurulum=1" prefetch={false} data-testid="ilk-aidat" className="h-12 px-5 text-base">İlk aidatı borçlandır</LinkButton>}
        <LinkButton href="/daireler" prefetch={false} variant={s.aidatKurali === "SONRA" ? "default" : "outline"} data-testid="daireleri-gor" className="h-12 px-5 text-base">Daireleri gör</LinkButton>
        <LinkButton href="/aktarim" prefetch={false} variant="ghost" className="h-12 px-5 text-base">Excel ile eksikleri tamamla</LinkButton>
      </div>
    </div>
  );
}
