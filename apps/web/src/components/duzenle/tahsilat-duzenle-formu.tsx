"use client";
// DZ-1: tahsilat düzenleme formu. Ödeme yöntemi / ödeyen sıfatı doğrudan; tutar, tarih ya da daire değişirse mevcut iptal + yeni tahsilat akışı tek işlemde (yeni makbuz no).
import * as React from "react";
import { useRouter } from "next/navigation";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Alan } from "@/components/borclandir/ortak";
import { bildir } from "@/components/ortak/bildirim";
import { useKatmanKirli } from "@/components/ortak/katman";
import { DaireSecici } from "@/components/ortak/daire-secici";
import { paraBicim, tarihBicim, tutarMetni, tutarMetniniCevir } from "@/lib/format";
import { sonraYenile } from "@/lib/istemci-yenile";
import { tahsilatDuzenleEylem } from "@/lib/veri/duzenle-actions";
import type { MakbuzOzet, OdemeYontemi, OdeyenSifat } from "@/lib/veri/tahsilat";
import { DuzenleAlt, FormHata, NedenAlani, ParaEtkisiNotu } from "./duzenle-dugmesi";

const T = "tahsilat-duzenle";
const YONTEM_ADI: Record<OdemeYontemi, string> = { NAKIT: "Nakit", HAVALE_EFT: "Havale / EFT", KART: "Kart", CEK: "Çek" };

export interface DuzenleDaire { kod: string; sakin?: string; malik?: string; kiraci?: string | null }

export function TahsilatDuzenleFormu({ m, daireler, bugun, kapat, bitti }: { m: MakbuzOzet; daireler: DuzenleDaire[]; bugun: string; kapat: () => void; bitti?: () => void }) {
  const router = useRouter();
  const [daire, setDaire] = React.useState(m.daireKod);
  const [tutar, setTutar] = React.useState(tutarMetni(m.tutarKurus));
  const [tarih, setTarih] = React.useState(m.tarih);
  const [yontem, setYontem] = React.useState<OdemeYontemi>(m.yontem ?? "NAKIT");
  const [sifat, setSifat] = React.useState<OdeyenSifat>(m.odeyenSifat ?? "MALIK");
  const [neden, setNeden] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const tutarKurus = tutarMetniniCevir(tutar);
  const nakitKasa = m.kasaTur === "KASA";
  const paraDegisti = daire !== m.daireKod || tutarKurus !== m.tutarKurus || tarih !== m.tarih;
  const degisti = paraDegisti || yontem !== (m.yontem ?? "NAKIT") || sifat !== (m.odeyenSifat ?? "MALIK");
  useKatmanKirli(degisti);
  const tekDaireler = React.useMemo(() => { const x = new Map<string, DuzenleDaire>(); for (const d of daireler) if (!x.has(d.kod)) x.set(d.kod, d); return [...x.values()]; }, [daireler]);

  if (m.bankaKaynakli) return <p role="alert" data-testid={`${T}-engel`} className="mt-3 rounded-lg bg-warning-soft p-3 text-sm text-warning-text">Bu tahsilat banka hareketinden geldi; buradan düzenlenemez. Banka eşleştirme ekranından düzeltin.</p>;

  function gonder() {
    if (tutarKurus === null || tutarKurus <= 0) { setHata("Tutarı 1.250,00 gibi yazın."); return; }
    if (tarih > bugun) { setHata(`İleri tarihli tahsilat girilemez (en geç ${tarihBicim(bugun)}).`); return; }
    if (paraDegisti && neden.trim().length < 3) { setHata("Tutar, tarih ya da daire değişiyor: nedenini yazın (en az 3 harf)."); return; }
    basla(async () => {
      const r = await tahsilatDuzenleEylem({
        odemeId: m.odemeId, neden: neden.trim() || undefined,
        ...(tutarKurus !== m.tutarKurus ? { tutarKurus } : {}), ...(tarih !== m.tarih ? { tarih } : {}), ...(daire !== m.daireKod ? { daireKod: daire } : {}),
        ...(yontem !== (m.yontem ?? "NAKIT") ? { yontem } : {}), ...(sifat !== (m.odeyenSifat ?? "MALIK") ? { odeyenSifat: sifat } : {}),
      });
      if (!r.ok) { setHata(r.hata); return; }
      bildir({ baslik: "Tahsilat güncellendi", nesne: `${daire} · ${m.makbuzNo}${r.sonuc.yeniMakbuzNo ? ` → ${r.sonuc.yeniMakbuzNo}` : ""}`, aciklama: [r.sonuc.mesaj, ...r.sonuc.uyarilar].join(" "), testid: "tahsilat-duzenle-bildirim" });
      kapat(); bitti?.(); sonraYenile(router);
    });
  }

  return (
    <div className="mt-2 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 whitespace-normal text-left" data-testid={`${T}-form`}>
      <p className="text-sm text-muted-foreground">Makbuz <strong>{m.makbuzNo}</strong> · {tarihBicim(m.tarih)} · {paraBicim(m.tutarKurus)}</p>
      <div className="grid min-w-0 gap-3 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
        <Alan etiket="Daire" htmlFor={`${T}-daire`}>
          <DaireSecici id={`${T}-daire`} data-testid={`${T}-daire`} ariaLabel="Daire" daireler={tekDaireler} value={daire} onChange={(k) => { if (k) { setDaire(k); setHata(null); } }} />
        </Alan>
        <Alan etiket="Tutar (₺)" htmlFor={`${T}-tutar`}><Input id={`${T}-tutar`} data-testid={`${T}-tutar`} inputMode="decimal" value={tutar} onChange={(e) => { setTutar(e.target.value); setHata(null); }} /></Alan>
        <Alan etiket="Tahsilat tarihi" htmlFor={`${T}-tarih`}><TarihAlani id={`${T}-tarih`} data-testid={`${T}-tarih`} max={bugun} value={tarih} onChange={(e) => { setTarih(e.target.value); setHata(null); }} /></Alan>
        <Alan etiket="Ödeme yöntemi" htmlFor={`${T}-yontem`} ipucu={nakitKasa ? "Nakit kasaya yalnız nakit tahsilat girilir." : undefined}>
          <Select id={`${T}-yontem`} data-testid={`${T}-yontem`} value={yontem} disabled={nakitKasa} onChange={(e) => { setYontem(e.target.value as OdemeYontemi); setHata(null); }}>
            {(Object.keys(YONTEM_ADI) as OdemeYontemi[]).map((k) => <option key={k} value={k}>{YONTEM_ADI[k]}</option>)}
          </Select>
        </Alan>
        <Alan etiket="Ödeyen" htmlFor={`${T}-sifat`}>
          <Select id={`${T}-sifat`} data-testid={`${T}-sifat`} value={sifat} onChange={(e) => { setSifat(e.target.value as OdeyenSifat); setHata(null); }}>
            <option value="MALIK">Malik</option><option value="KIRACI">Kiracı</option><option value="DIGER">Başka biri</option>
          </Select>
        </Alan>
      </div>
      <ParaEtkisiNotu testid={T} goster={paraDegisti} metin="Tutar, tarih ya da daire değişiyor: eski makbuz silinmez; İPTAL damgasıyla kalır, ters fiş kesilir ve yeni makbuz no ile yeni tahsilat yazılır. Borç dağılımı yeniden hesaplanır." />
      <NedenAlani testid={T} deger={neden} degis={(v) => { setNeden(v); setHata(null); }} zorunlu={paraDegisti} />
      <FormHata testid={T} m={hata} />
      <DuzenleAlt testid={T} kapat={kapat} bekliyor={bekliyor} kaydet={gonder} kaydetDevreDisi={!degisti} />
    </div>
  );
}
