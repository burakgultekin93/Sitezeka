"use client";
// Fiyat bölümü: aylık/yıllık geçişi + daire sayısı kaydırıcısı/girdisi + canlı hesap. Hesap = packages/hesap fiyatHesapla (UI'da hesap mantığı yok).
// Fiyatlar sunucuda PlanFiyat'tan okunup prop olarak gelir.
import * as React from "react";
import { Check } from "lucide-react";
import { fiyatHesapla } from "@sitezeka/hesap";
import type { PlanFiyatlari } from "@/lib/veri/fiyat-oku";
import { cn } from "@/lib/utils";

const TL = (kurus: number, kuruslu = false) => `${(kurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: kuruslu ? 2 : 0, maximumFractionDigits: kuruslu ? 2 : 0 })} ₺`;

const OZELLIKLER = [
  "Aidat, tahsilat ve borçlandırma (sabit, arsa payı, m²)",
  "Banka eşleştirme (yapay zekâ önerili)",
  "Gider, fatura okuma, muhasebe ve 13 rapor",
  "Gecikme tazminatı hesabı",
  "Sakin portalı ve ödeme bildirimi onayı",
  "Genel kurul, hukuk takibi, ihtar taslakları, KVKK araçları",
  "Yapay zekâ asistan ve ay sonu paketi (adil kullanım)",
  "Rol/yetki ve düzeltme talebi akışı",
  "Excel içe/dışa aktarım, ücretsiz veri taşıma",
  "E-posta destek",
];

export function FiyatBolumu({ fiyat, uygulama }: { fiyat: PlanFiyatlari | null; uygulama: string }) {
  const [donem, setDonem] = React.useState<"aylik" | "yillik">("aylik");
  const [daire, setDaire] = React.useState(100);
  const yillikMi = donem === "yillik";

  if (!fiyat) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-white/15 bg-white/5 p-8 text-center text-white" data-testid="fiyat-yok">
        <p className="text-lg font-semibold">Fiyat bilgisi için bizimle görüşün.</p>
        <p className="mt-2 text-sm text-white/80">Güncel fiyatlar yakında yayında. Deneme hesabınızı yine de hemen açabilirsiniz.</p>
        <a href={`${uygulama}/kayit?plan=PROFESYONEL`} className="mt-5 inline-flex h-12 items-center rounded-xl bg-[#14B8C4] px-6 font-semibold text-[#0B2149]">30 gün ücretsiz başla</a>
      </div>
    );
  }
  const satir = yillikMi ? fiyat.yillik : fiyat.aylik;
  const sonuc = fiyatHesapla(daire, satir, yillikMi ? "YILLIK" : "AYLIK");
  const listeDaire = yillikMi ? Math.round(fiyat.yillik.daireBasiKurus / 12) : fiyat.aylik.daireBasiKurus;
  const tabanAylik = yillikMi ? Math.round(fiyat.yillik.tabanKurus / 12) : fiyat.aylik.tabanKurus;
  let alt = 1;
  const parcalar: string[] = [];
  for (const k of [...fiyat.aylik.kademe].sort((x, y) => (x.ustDaire ?? Infinity) - (y.ustDaire ?? Infinity))) {
    if (k.indirimYuzde > 0) parcalar.push(k.ustDaire ? `${alt}-${k.ustDaire} daire arası %${k.indirimYuzde}` : `${alt} ve üzeri %${k.indirimYuzde}`);
    alt = (k.ustDaire ?? alt) + 1;
  }
  const kademeNotu = parcalar.join(", ");
  const yillikTasarruf = yillikMi && fiyat.yillik.daireBasiKurus < fiyat.aylik.daireBasiKurus * 12;

  const ayarla = (v: number) => setDaire(Math.min(1000, Math.max(1, Math.round(v) || 1)));
  const katil = `${uygulama}/kayit?plan=${fiyat.planKodu}&donem=${donem}`;

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-5">
      <div className="rounded-3xl bg-white p-6 text-[#0B2149] shadow-2xl sm:p-8 lg:col-span-3" data-testid="fiyat-karti">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-bold">{fiyat.planAd}</h3>
          <div role="radiogroup" aria-label="Ödeme dönemi" className="inline-flex rounded-full bg-[#0B2149]/8 p-1" style={{ background: "#e8eef7" }}>
            {([["aylik", "Aylık"], ["yillik", "Yıllık (2 ay bedava)"]] as const).map(([k, e]) => (
              <button key={k} type="button" role="radio" aria-checked={donem === k} data-testid={`donem-${k}`} onClick={() => setDonem(k)}
                className={cn("min-h-11 rounded-full px-4 text-sm font-semibold transition-colors", donem === k ? "bg-[#0B2149] text-white" : "text-[#0B2149] hover:bg-white")}>{e}</button>
            ))}
          </div>
        </div>
        <p className="mt-5 flex items-baseline gap-2">
          <span className="text-5xl font-extrabold tracking-tight" data-testid="liste-fiyat">{TL(listeDaire, listeDaire % 100 !== 0)}</span>
          <span className="text-[#33496f]">/ daire / ay</span>
        </p>
        <p className="mt-1 text-sm text-[#33496f]">
          Aylık taban {TL(tabanAylik)}{yillikMi ? " (yıllık peşin ödenir)" : ""}. Tüm tutarlar KDV hariçtir.
        </p>
        {yillikTasarruf && <p className="mt-1 text-sm font-medium text-[#0b6b73]">Yıllık ödemede 12 yerine 10 aylık bedel ödersiniz.</p>}

        <div className="mt-6 rounded-2xl bg-[#eef6fb] p-4 sm:p-5">
          <label htmlFor="daire-sayisi" className="text-sm font-semibold">Kaç daireniz var?</label>
          <div className="mt-2 flex items-center gap-3">
            <input id="daire-sayisi-kaydirici" aria-label="Daire sayısı kaydırıcı" type="range" min={10} max={500} step={1} value={Math.min(500, Math.max(10, daire))} onChange={(e) => ayarla(Number(e.target.value))} className="h-11 min-w-0 flex-1 accent-[#0B2149]" data-testid="daire-kaydirici" />
            <input id="daire-sayisi" type="number" inputMode="numeric" min={1} max={1000} value={daire} onChange={(e) => ayarla(Number(e.target.value))} className="h-11 w-24 rounded-lg border border-[#b8c6dc] bg-white px-3 text-right text-base font-semibold" data-testid="daire-girdi" /> <span className="text-sm">daire</span>
          </div>
          <p className="mt-4 text-lg" aria-live="polite" data-testid="hesap-sonuc">
            <strong>{daire} daire</strong> için aylık <strong className="text-2xl">~{TL(sonuc.aylikEsdegerKurus)}</strong>
            <span className="text-sm text-[#33496f]"> (KDV hariç{yillikMi ? ", yıllık ödeme" : ""})</span>
          </p>
          {yillikMi && <p className="text-sm text-[#33496f]" data-testid="yillik-toplam">Yıllık toplam {TL(sonuc.toplamKurus)}.</p>}
          <p className="mt-1 text-sm text-[#33496f]" data-testid="hesap-not">
            {sonuc.tabanUygulandi ? `Bu daire sayısı için taban ücret uygulanır: ${TL(tabanAylik)}/ay.` : `Daire başı yaklaşık ${TL(sonuc.daireBasiAylikKurus, true)}/ay. Tutar kademe indirimini içerir.`}
          </p>
        </div>
        {kademeNotu && <p className="mt-3 text-xs text-[#33496f]">Kademe indirimi o kademeye düşen dairelere uygulanır: {kademeNotu}.</p>}
        <a href={katil} data-testid="fiyat-katil" className="mt-6 flex h-14 items-center justify-center rounded-xl bg-[#0B2149] px-6 text-base font-bold text-white transition-colors hover:bg-[#12306a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8C4]">30 gün ücretsiz başla</a>
        <p className="mt-2 text-center text-xs text-[#33496f]">Kart bilgisi gerekmez. Deneme bitince otomatik ücret çekilmez.</p>
      </div>

      <div className="rounded-3xl border border-white/15 bg-white/5 p-6 text-white backdrop-blur sm:p-8 lg:col-span-2">
        <h3 className="font-bold">Pakete dahil</h3>
        <ul className="mt-4 grid gap-3 text-sm">
          {OZELLIKLER.map((o) => <li key={o} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-[#7FE3E8]" aria-hidden />{o}</li>)}
        </ul>
        <div className="mt-6 rounded-xl border border-white/15 p-4 text-sm">
          <p className="font-semibold">Birden fazla siteyi mi yönetiyorsunuz?</p>
          <p className="mt-1 text-white/80">Yönetim firmaları için özel koşullarla destek veriyoruz.</p>
        </div>
      </div>
    </div>
  );
}
