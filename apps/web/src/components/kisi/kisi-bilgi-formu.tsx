"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PanelAltCubuk } from "@/components/ortak/yan-panel";
import { AdimBasligi, HataKutusu } from "@/components/kisi/kisi-ortak";
import { kisiBilgiGuncelle } from "@/lib/veri/kisi-karti-actions";
import type { KisiKartiKisi } from "@/lib/veri/kisi-karti-actions";

/** Kişi bilgisi düzeltme (panel içi adım). Telefon/e-posta/adres sunucuda doğrulanır; hata aynen gösterilir. */
export function KisiBilgiFormu({ kisi, geri, kaydedildi }: { kisi: KisiKartiKisi; geri: () => void; kaydedildi: (mesaj: string) => void }) {
  const [ad, setAd] = React.useState(kisi.ad);
  const [soyad, setSoyad] = React.useState(kisi.soyad);
  const [tel, setTel] = React.useState(kisi.telefon ?? "");
  const [eposta, setEposta] = React.useState(kisi.eposta ?? "");
  const [adres, setAdres] = React.useState(kisi.adres ?? "");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, setBekliyor] = React.useState(false);
  const FORM = "kisi-bilgi-formu";
  async function gonder(e: React.FormEvent) {
    e.preventDefault();
    if (bekliyor) return;
    setBekliyor(true); setHata(null);
    try {
      const r = await kisiBilgiGuncelle({ kisiId: kisi.id, ad: ad.trim(), soyad: soyad.trim(), telefon: tel.trim(), eposta: eposta.trim(), adres: adres.trim() });
      if (!r.ok) { setHata(r.hata); return; }
      kaydedildi(`Kişi bilgisi kaydedildi (${r.degisenAlanlar.map((a) => ({ ad: "ad", telefon: "telefon", eposta: "e-posta", adres: "adres" } as Record<string, string>)[a] ?? a).join(", ")}).`);
    } catch { setHata("Kaydedilemedi: bağlantı sorunu. Tekrar deneyin."); } finally { setBekliyor(false); }
  }
  return (
    <div>
      <AdimBasligi baslik="Kişi bilgisini düzenle" geri={geri} />
      <form id={FORM} onSubmit={gonder} className="grid gap-4" data-testid="kisi-duzenle-form">
        <p className="rounded-lg bg-primary-soft px-3 py-2 text-sm">Geçmiş kayıtlar (borç, tahsilat, eski malik/kiracı) değişmez; yalnız bu kişinin bilgileri düzelir. Değişiklik geçmişte görünür.</p>
        {hata && <HataKutusu testid="kisi-duzenle-hata">{hata}</HataKutusu>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">Ad<Input value={ad} onChange={(e) => setAd(e.target.value)} required maxLength={60} data-testid="kisi-ad-giris" autoComplete="off" /></label>
          <label className="grid gap-1 text-sm font-medium">Soyad<Input value={soyad} onChange={(e) => setSoyad(e.target.value)} required maxLength={60} data-testid="kisi-soyad-giris" autoComplete="off" /></label>
        </div>
        <label className="grid gap-1 text-sm font-medium">Telefon<Input value={tel} onChange={(e) => setTel(e.target.value)} inputMode="tel" placeholder="0555 000 00 01" data-testid="kisi-tel-giris" autoComplete="off" /><span className="text-xs font-normal text-muted-foreground">Türkiye cep numarası. Boş bırakırsanız telefon silinir.</span></label>
        <label className="grid gap-1 text-sm font-medium">E-posta<Input type="text" inputMode="email" value={eposta} onChange={(e) => setEposta(e.target.value)} data-testid="kisi-eposta-giris" autoComplete="off" /></label>
        <label className="grid gap-1 text-sm font-medium">Adres (isteğe bağlı)<textarea value={adres} onChange={(e) => setAdres(e.target.value)} maxLength={300} rows={3} data-testid="kisi-adres-giris" className="rounded-lg border border-border bg-card px-3 py-2 text-sm" /></label>
      </form>
      <PanelAltCubuk>
        <Button type="button" variant="outline" onClick={geri} disabled={bekliyor} className="max-sm:w-full">Vazgeç</Button>
        <Button type="submit" form={FORM} disabled={bekliyor || !ad.trim() || !soyad.trim()} data-testid="kisi-duzenle-kaydet" className="max-sm:w-full">{bekliyor ? "Kaydediliyor…" : "Kaydet"}</Button>
      </PanelAltCubuk>
    </div>
  );
}
