"use client";
// DZ-1: gider düzenleme formu. Tutarı etkilemeyen alanlar doğrudan güncellenir; tutar/tarih/tedarikçi/grup değişirse eski gider iptal + ters fiş, yeni gider + fiş
// (tek işlem). Kurallar sunucuda (lib/veri/duzenle.ts); burada yalnız erken uyarı ve kilit gösterimi.
import * as React from "react";
import { useRouter } from "next/navigation";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Alan } from "@/components/borclandir/ortak";
import { bildir } from "@/components/ortak/bildirim";
import { useKatmanKirli } from "@/components/ortak/katman";
import { GrupSecici } from "@/components/gider/grup-secici";
import { paraBicim, tutarMetni, tutarMetniniCevir } from "@/lib/format";
import { sonraYenile } from "@/lib/istemci-yenile";
import { giderDuzenleBilgiEylem, giderDuzenleEylem } from "@/lib/veri/duzenle-actions";
import type { GiderDuzenleBilgi } from "@/lib/veri/duzenle";
import type { GiderGrubuOzet, TedarikciOzet } from "@/lib/veri/gider-yonetim";
import { DuzenleAlt, FormHata, NedenAlani, ParaEtkisiNotu } from "./duzenle-dugmesi";

const T = "gider-duzenle";

export function GiderDuzenleFormu({ giderId, tedarikciler, gruplar, kapat, bitti }: { giderId: string; tedarikciler: TedarikciOzet[]; gruplar: GiderGrubuOzet[]; kapat: () => void; bitti?: () => void }) {
  const [b, setB] = React.useState<GiderDuzenleBilgi | null>(null);
  const [yukHata, setYukHata] = React.useState<string | null>(null);
  React.useEffect(() => {
    let iptal = false;
    giderDuzenleBilgiEylem(giderId).then((r) => { if (iptal) return; if (r.ok) setB(r.bilgi); else setYukHata(r.hata); });
    return () => { iptal = true; };
  }, [giderId]);
  if (yukHata) return <p role="alert" data-testid={`${T}-hata`} className="mt-3 text-sm font-medium text-danger">{yukHata}</p>;
  if (!b) return <div role="status" aria-label="Yükleniyor" className="mt-3 h-24 animate-pulse rounded bg-muted" />;
  if (b.engel) return <p role="alert" data-testid={`${T}-engel`} className="mt-3 rounded-lg bg-warning-soft p-3 text-sm text-warning-text">{b.engel}</p>;
  return <Ic b={b} tedarikciler={tedarikciler} gruplar={gruplar} kapat={kapat} bitti={bitti} />;
}

function Ic({ b, tedarikciler, gruplar, kapat, bitti }: { b: GiderDuzenleBilgi; tedarikciler: TedarikciOzet[]; gruplar: GiderGrubuOzet[]; kapat: () => void; bitti?: () => void }) {
  const router = useRouter();
  const [ted, setTed] = React.useState(b.tedarikciId);
  const [grup, setGrup] = React.useState(b.giderGrubuId);
  const [tutar, setTutar] = React.useState(tutarMetni(b.tutarKurus));
  const [tarih, setTarih] = React.useState(b.tarih);
  const [vade, setVade] = React.useState(b.vade ?? "");
  const [belgeNo, setBelgeNo] = React.useState(b.belgeNo ?? "");
  const [aciklama, setAciklama] = React.useState(b.aciklama);
  const [neden, setNeden] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const tutarKurus = tutarMetniniCevir(tutar);
  const paraKilit = b.mahsupVar; // daire borcuna ödeme mahsup edilmiş: para alanları sunucuda da engellenir
  const paraDegisti = ted !== b.tedarikciId || grup !== b.giderGrubuId || tutarKurus !== b.tutarKurus || tarih !== b.tarih;
  const degisti = paraDegisti || (vade || null) !== b.vade || (belgeNo.trim() || null) !== (b.belgeNo ?? null) || aciklama.trim() !== b.aciklama.trim();
  useKatmanKirli(degisti);

  function gonder() {
    if (tutarKurus === null || tutarKurus <= 0) { setHata("Tutarı 1.250,00 gibi yazın."); return; }
    if (aciklama.trim().length < 3) { setHata("Açıklama yazılmadan gider kaydedilemez."); return; }
    if (paraDegisti && neden.trim().length < 3) { setHata("Tutar, tarih ya da hesap değişiyor: nedenini yazın (en az 3 harf)."); return; }
    if (tutarKurus < b.odenenKurus) { setHata(`Tutar, yapılmış ödemenin (${paraBicim(b.odenenKurus)}) altına düşürülemez. Önce gider ödemesini silin.`); return; }
    basla(async () => {
      const r = await giderDuzenleEylem({
        giderId: b.giderId, tutarKurus, aciklama: aciklama.trim(), belgeNo: belgeNo.trim() || null, neden: neden.trim() || undefined,
        ...(tarih !== b.tarih ? { tarih } : {}), ...(!b.dagitimli && vade && vade !== b.vade ? { vade } : {}),
        ...(ted !== b.tedarikciId ? { tedarikciId: ted } : {}), ...(grup !== b.giderGrubuId ? { giderGrubuId: grup } : {}),
      });
      if (!r.ok) { setHata(r.hata); return; }
      bildir({ baslik: "Gider güncellendi", nesne: `${b.tedarikci} · ${paraBicim(tutarKurus)}`, aciklama: [r.sonuc.mesaj, ...r.sonuc.uyarilar].join(" "), testid: "gider-duzenle-bildirim" });
      kapat(); bitti?.(); sonraYenile(router);
    });
  }

  return (
    <div className="mt-2 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 whitespace-normal text-left" data-testid={`${T}-form`}>
      {b.odenenKurus > 0 && <p role="status" data-testid={`${T}-odeme-notu`} className="rounded-lg bg-muted p-3 text-sm">Bu gidere <strong>{paraBicim(b.odenenKurus)}</strong> ödeme yapılmış: tutar bunun altına düşürülemez, tedarikçi değiştirilemez. Ödemeler yeni kayda taşınır.</p>}
      {b.dagitimli && <p role="status" className="rounded-lg bg-muted p-3 text-sm">Daireye dağıtılmış fatura: tutar değişirse dağıtım yeniden hesaplanır, daire borçları yeniden yazılır. Tarih ve vade değiştirilemez.</p>}
      {paraKilit && <p role="alert" data-testid={`${T}-mahsup-notu`} className="rounded-lg bg-warning-soft p-3 text-sm text-warning-text">Bu faturanın daire borçlarına ödeme mahsup edilmiş; tutar, hesap ve tedarikçi değiştirilemez. Önce ilgili tahsilatları silin. Açıklama ve belge no düzenlenebilir.</p>}
      <div className="grid min-w-0 gap-3 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
        <Alan etiket="Tedarikçi" htmlFor={`${T}-ted`}>
          <Select id={`${T}-ted`} data-testid={`${T}-tedarikci`} value={ted} disabled={paraKilit || b.odenenKurus > 0} onChange={(e) => { setTed(e.target.value); setHata(null); }}>
            {tedarikciler.filter((t) => t.id === b.tedarikciId || t.aktif !== false).map((t) => <option key={t.id} value={t.id}>{t.ad}</option>)}
          </Select>
        </Alan>
        <Alan etiket="Tutar (₺)" htmlFor={`${T}-tutar`}><Input id={`${T}-tutar`} data-testid={`${T}-tutar`} inputMode="decimal" value={tutar} disabled={paraKilit} onChange={(e) => { setTutar(e.target.value); setHata(null); }} /></Alan>
        <Alan etiket="Belge (fatura) tarihi" htmlFor={`${T}-tarih`}><TarihAlani id={`${T}-tarih`} data-testid={`${T}-tarih`} value={tarih} disabled={paraKilit || b.dagitimli} onChange={(e) => { setTarih(e.target.value); setHata(null); }} /></Alan>
        {!b.dagitimli && <Alan etiket="Son ödeme tarihi (vade)" htmlFor={`${T}-vade`}><TarihAlani id={`${T}-vade`} data-testid={`${T}-vade`} value={vade} onChange={(e) => { setVade(e.target.value); setHata(null); }} /></Alan>}
        <Alan etiket="Belge no" htmlFor={`${T}-belge`}><Input id={`${T}-belge`} data-testid={`${T}-belge`} maxLength={40} value={belgeNo} onChange={(e) => { setBelgeNo(e.target.value); setHata(null); }} /></Alan>
      </div>
      <div className={paraKilit ? "pointer-events-none opacity-60" : undefined}><GrupSecici gruplar={gruplar} deger={grup} onDegis={(id) => { setGrup(id); setHata(null); }} id={`${T}-grup`} /></div>
      <Alan etiket="Açıklama *" htmlFor={`${T}-acik`}><Input id={`${T}-acik`} data-testid={`${T}-aciklama`} maxLength={200} value={aciklama} onChange={(e) => { setAciklama(e.target.value); setHata(null); }} /></Alan>
      <ParaEtkisiNotu testid={T} goster={paraDegisti} metin="Tutar, tarih, hesap ya da tedarikçi değişiyor: eski kayıt silinmez; iptal edilip ters fişle düzeltilir, yeni kayıt ve fiş açılır. Geçmişte iki kayıt da görünür." />
      <NedenAlani testid={T} deger={neden} degis={(v) => { setNeden(v); setHata(null); }} zorunlu={paraDegisti} />
      <FormHata testid={T} m={hata} />
      <DuzenleAlt testid={T} kapat={kapat} bekliyor={bekliyor} kaydet={gonder} kaydetDevreDisi={!degisti} />
    </div>
  );
}
