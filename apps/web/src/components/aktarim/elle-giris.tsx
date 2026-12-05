"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertCircle, CheckCircle2, PencilLine } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { aktarimOnizle, aktarimUygula } from "@/lib/veri/aktarim-actions";
import type { HedefTur, OnizleSonuc } from "@/lib/veri/aktarim";

type ElleTur = HedefTur;
const BASLIKLAR: Record<ElleTur, string[]> = {
  DAIRE_MALIK: ["Blok", "Daire No", "Malik Adı", "Kiracı Adı", "Arsa Payı", "m²", "Kişi Sayısı", "Telefon"],
  DEVIR: ["Blok", "Daire No", "Devir Bakiyesi", "Yön", "Tarih"],
  BANKA: ["Tarih", "Açıklama", "Tutar"],
};
const ALAN_ADI: Record<ElleTur, { k: string; ad: string; ipucu?: string; tip?: string; demoAd?: string; demoIpucu?: string }[]> = {
  DAIRE_MALIK: [
    { k: "Blok", ad: "Blok", ipucu: "A" }, { k: "Daire No", ad: "Daire no", ipucu: "7" }, { k: "Malik Adı", ad: "Malik adı", ipucu: "Ad Soyad", demoIpucu: "Sahte Ad Soyad" },
    { k: "Kiracı Adı", ad: "Kiracı adı (varsa)" }, { k: "Arsa Payı", ad: "Arsa payı", ipucu: "ör. 450/12000" }, { k: "m²", ad: "Brüt m²", ipucu: "110" },
    { k: "Kişi Sayısı", ad: "Kişi sayısı", ipucu: "3" }, { k: "Telefon", ad: "Telefon", ipucu: "05xx xxx xx xx", demoAd: "Telefon (sahte)", demoIpucu: "0555 000 00 00" },
  ],
  DEVIR: [
    { k: "Blok", ad: "Blok", ipucu: "A" }, { k: "Daire No", ad: "Daire no", ipucu: "7" }, { k: "Devir Bakiyesi", ad: "Devir bakiyesi (₺)", ipucu: "1.250,00" },
    { k: "Yön", ad: "Yön (B = borç, A = alacak)", ipucu: "B" }, { k: "Tarih", ad: "Devir tarihi", tip: "date" },
  ],
  BANKA: [{ k: "Tarih", ad: "Tarih", tip: "date" }, { k: "Açıklama", ad: "Açıklama" }, { k: "Tutar", ad: "Tutar (₺, çıkış için eksi)", ipucu: "1.250,00" }],
};
const SEKME: Record<ElleTur, string> = { DAIRE_MALIK: "Daire ve kişi", DEVIR: "Devir bakiyesi", BANKA: "Banka hareketi" };

const csvAlan = (s: string) => s.replace(/[;\r\n]+/g, " ").trim();

/**
 * Elle giriş: tek kayıt, Excel aktarımıyla AYNI doğrulama + önizleme + uygulama yolu (aktarimOnizle/aktarimUygula).
 * Aynı kurallar, aynı denetim izi, aynı geri alma (aktarım geçmişinden).
 */
export function ElleGiris({ hedefDemo }: { hedefDemo: boolean }) {
  const router = useRouter();
  const [tur, setTur] = React.useState<ElleTur>(hedefDemo ? "BANKA" : "DAIRE_MALIK");
  const [deger, setDeger] = React.useState<Record<string, string>>({});
  const [yanit, setYanit] = React.useState<OnizleSonuc | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [tamam, setTamam] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();

  const kapali = hedefDemo && tur !== "BANKA";
  function dosya(): File {
    const b = BASLIKLAR[tur];
    const csv = `${b.join(";")}\n${b.map((h) => csvAlan(deger[h] ?? "")).join(";")}\n`;
    return new File(["﻿" + csv], "elle-giris.csv", { type: "text/csv" });
  }
  function form(esleme?: Record<string, number>) {
    const fd = new FormData();
    fd.set("dosya", dosya()); fd.set("tur", tur); fd.set("bicim", "SITEZEKA_SABLONU");
    fd.set("secenek", JSON.stringify({ hataliAtla: false, mod: "GUNCELLE", kesirOku: true }));
    if (esleme) fd.set("esleme", JSON.stringify(esleme));
    return fd;
  }
  const sifirla = () => { setYanit(null); setHata(null); };
  function kontrol() {
    setHata(null); setTamam(null);
    basla(async () => {
      const r = await aktarimOnizle(form());
      if (!r.ok) { setYanit(null); setHata(r.hata); return; }
      setYanit(r.sonuc);
    });
  }
  function kaydet() {
    if (!yanit) return;
    basla(async () => {
      const r = await aktarimUygula(form(yanit.esleme));
      if (!r.ok) { setHata(r.hata); return; }
      setTamam(r.sonuc.ozet); setYanit(null); setDeger({}); sonraYenile(router);
    });
  }
  const o = yanit?.onizleme;

  return (
    <Card className="mb-6" data-testid="elle-giris">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><PencilLine className="size-5 text-primary" aria-hidden /> Elle giriş (tek kayıt)</CardTitle>
        <CardDescription>Excel olmadan bir daire, devir bakiyesi ya da banka hareketi girin. Excel aktarımıyla aynı kontrollerden geçer; önce önizlersiniz, sonra kaydedersiniz; aktarım geçmişinden geri alınır.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs label="Elle giriş türü" value={tur} onChange={(v) => { setTur(v as ElleTur); setDeger({}); sifirla(); setTamam(null); }}
          items={(Object.keys(SEKME) as ElleTur[]).map((k) => ({ value: k, label: SEKME[k] }))} />
        {kapali ? (
          <p role="alert" className="mt-4 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">Demo sitesinde daire ve devir girişi kapalı: demo verisi korunur. Önce &quot;Yeni site kur&quot; ile kendi sitenizi oluşturun.</p>
        ) : (
          <form className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => { e.preventDefault(); kontrol(); }}>
            {ALAN_ADI[tur].map((a) => (
              <label key={a.k} className="text-sm font-medium">{hedefDemo ? a.demoAd ?? a.ad : a.ad}
                <Input type={a.tip ?? "text"} value={deger[a.k] ?? ""} placeholder={hedefDemo ? a.demoIpucu ?? a.ipucu : a.ipucu} onChange={(e) => { setDeger({ ...deger, [a.k]: e.target.value }); sifirla(); }} />
              </label>
            ))}
            <div className="flex items-end"><Button type="submit" disabled={bekliyor} data-testid="elle-kontrol">Kontrol et</Button></div>
          </form>
        )}
        {hata && <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
        {o && (
          <div className="mt-4 rounded-lg border border-border bg-muted/40 p-4 text-sm" data-testid="elle-onizleme">
            <p className="font-semibold">{o.ozet}</p>
            {[...o.hatalar, ...o.uyarilar].map((h, i) => <p key={i} className={o.hatalar.includes(h) ? "mt-1 text-danger" : "mt-1 text-warning-text"}>{h.mesaj}</p>)}
            {o.genelUyarilar.map((u, i) => <p key={`g${i}`} className="mt-1 text-warning-text" data-testid="elle-genel-uyari">{u}</p>)}
            {o.engel && <p className="mt-1 text-danger">{o.engel}</p>}
            <div className="mt-3 flex gap-2">
              <Button disabled={bekliyor || !o.uygulanabilir} onClick={kaydet} data-testid="elle-kaydet">Kaydet</Button>
              <Button variant="ghost" onClick={sifirla}>Vazgeç</Button>
            </div>
          </div>
        )}
        {tamam && <p role="status" className="mt-3 flex items-start gap-2 rounded-lg border border-success/30 bg-success-soft p-3 text-sm text-success-text"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />{tamam}</p>}
      </CardContent>
    </Card>
  );
}
