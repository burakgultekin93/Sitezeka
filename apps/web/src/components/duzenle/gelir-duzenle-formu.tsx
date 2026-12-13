"use client";
// DZ-1: harici gelir düzenleme formu. Açıklama doğrudan; tutar/tarih/hesap/tür değişirse iptal + ters fiş + yeni kayıt (tek işlem).
import * as React from "react";
import { useRouter } from "next/navigation";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Alan } from "@/components/borclandir/ortak";
import { bildir } from "@/components/ortak/bildirim";
import { useKatmanKirli } from "@/components/ortak/katman";
import { paraBicim, tutarMetni, tutarMetniniCevir } from "@/lib/format";
import { sonraYenile } from "@/lib/istemci-yenile";
import { hariciGelirDuzenleEylem } from "@/lib/veri/duzenle-actions";
import type { HariciGelirKaydi, HariciGelirTuru, KasaOzet } from "@/lib/veri/kasa";
import { DuzenleAlt, FormHata, NedenAlani, ParaEtkisiNotu } from "./duzenle-dugmesi";

const T = "gelir-duzenle";
const GELIR_ADI: Record<HariciGelirTuru, string> = { KIRA: "Kira (ortak alan, dükkân)", REKLAM: "Reklam", FAIZ: "Banka faizi", DIGER: "Diğer" };

export function GelirDuzenleFormu({ g, kasalar, bugun, kapat, bitti }: { g: HariciGelirKaydi; kasalar: KasaOzet[]; bugun: string; kapat: () => void; bitti?: (m: string) => void }) {
  const router = useRouter();
  const [tur, setTur] = React.useState<HariciGelirTuru>(g.turKod);
  const [kasa, setKasa] = React.useState(g.kasaId);
  const [tutar, setTutar] = React.useState(tutarMetni(g.tutarKurus));
  const [tarih, setTarih] = React.useState(g.tarih);
  const [aciklama, setAciklama] = React.useState(g.aciklama ?? "");
  const [neden, setNeden] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const tutarKurus = tutarMetniniCevir(tutar);
  const paraDegisti = tur !== g.turKod || kasa !== g.kasaId || tutarKurus !== g.tutarKurus || tarih !== g.tarih;
  const degisti = paraDegisti || aciklama.trim() !== (g.aciklama ?? "");
  useKatmanKirli(degisti);

  function gonder() {
    if (tutarKurus === null || tutarKurus <= 0) { setHata("Tutarı 2.500,00 gibi yazın."); return; }
    if (paraDegisti && neden.trim().length < 3) { setHata("Tutar, tarih ya da hesap değişiyor: nedenini yazın (en az 3 harf)."); return; }
    basla(async () => {
      const r = await hariciGelirDuzenleEylem({
        id: g.id, aciklama: aciklama.trim() || null, neden: neden.trim() || undefined,
        ...(tutarKurus !== g.tutarKurus ? { tutarKurus } : {}), ...(tarih !== g.tarih ? { tarih } : {}), ...(kasa !== g.kasaId ? { kasaId: kasa } : {}), ...(tur !== g.turKod ? { tur } : {}),
      });
      if (!r.ok) { setHata(r.hata); return; }
      bildir({ baslik: "Gelir güncellendi", nesne: `${GELIR_ADI[tur].split(" (")[0]} · ${paraBicim(tutarKurus)}`, aciklama: [r.sonuc.mesaj, ...r.sonuc.uyarilar].join(" "), testid: "gelir-duzenle-bildirim" });
      kapat(); bitti?.(r.sonuc.mesaj); sonraYenile(router);
    });
  }

  return (
    <div className="mt-2 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 whitespace-normal text-left" data-testid={`${T}-form`}>
      <div className="grid min-w-0 gap-3 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
        <Alan etiket="Gelir türü" htmlFor={`${T}-tur`}><Select id={`${T}-tur`} data-testid={`${T}-tur`} value={tur} onChange={(e) => { setTur(e.target.value as HariciGelirTuru); setHata(null); }}>{(Object.keys(GELIR_ADI) as HariciGelirTuru[]).map((k) => <option key={k} value={k}>{GELIR_ADI[k]}</option>)}</Select></Alan>
        <Alan etiket="Para nereye girdi?" htmlFor={`${T}-kasa`}><Select id={`${T}-kasa`} data-testid={`${T}-kasa`} value={kasa} onChange={(e) => { setKasa(e.target.value); setHata(null); }}>{kasalar.map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}</Select></Alan>
        <Alan etiket="Tutar (₺)" htmlFor={`${T}-tutar`}><Input id={`${T}-tutar`} data-testid={`${T}-tutar`} inputMode="decimal" value={tutar} onChange={(e) => { setTutar(e.target.value); setHata(null); }} /></Alan>
        <Alan etiket="Tarih" htmlFor={`${T}-tarih`}><TarihAlani id={`${T}-tarih`} data-testid={`${T}-tarih`} max={bugun} value={tarih} onChange={(e) => { setTarih(e.target.value); setHata(null); }} /></Alan>
      </div>
      <Alan etiket="Açıklama (isteğe bağlı)" htmlFor={`${T}-acik`}><Input id={`${T}-acik`} data-testid={`${T}-aciklama`} maxLength={200} value={aciklama} onChange={(e) => { setAciklama(e.target.value); setHata(null); }} /></Alan>
      <ParaEtkisiNotu testid={T} goster={paraDegisti} metin="Tutar, tarih, hesap ya da tür değişiyor: eski kayıt silinmez; iptal edilip ters fişle düzeltilir, yeni kayıt ve fiş açılır." />
      <NedenAlani testid={T} deger={neden} degis={(v) => { setNeden(v); setHata(null); }} zorunlu={paraDegisti} />
      <FormHata testid={T} m={hata} />
      <DuzenleAlt testid={T} kapat={kapat} bekliyor={bekliyor} kaydet={gonder} kaydetDevreDisi={!degisti} />
    </div>
  );
}
