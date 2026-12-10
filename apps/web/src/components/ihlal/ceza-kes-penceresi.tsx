"use client";
import * as React from "react";
import { Copy } from "lucide-react";
import { DAYANAK_TURLERI, type DayanakTuru } from "@sitezeka/hesap";
import { bilgiMetni } from "@sitezeka/genel-kurul/src/ihlal-belge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Pencere } from "@/components/ui/pencere";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { paraBicim, tarihBicim, tutarMetniniCevir } from "@/lib/format";
import { cezaKes } from "@/lib/veri/ihlal-actions";
import type { CezaKesSonuc, IhlalAyari, IhlalDetay } from "@/lib/veri/ihlal";
import { BilgiMetniKutusu, DAYANAK_AD, Haber, alanKutu, alanMetin, alanSinifi } from "./ortak";

/** Ceza kes penceresi. Bilgi metni backend sabitinden (bilgiMetni) canlı üretilir; kullanıcı değiştiremez. Ek onay kutusu yoktur (karar). */
export function CezaKesPenceresi({ acik, kapat, ihlal, ayar, siteAdi, bugun, bitti }: {
  acik: boolean; kapat: () => void; ihlal: IhlalDetay; ayar: IhlalAyari; siteAdi: string; bugun: string; bitti: () => void;
}) {
  const [bekliyor, basla] = React.useTransition();
  const [dayanak, setDayanak] = React.useState<DayanakTuru>("YP_MADDESI");
  const [madde, setMadde] = React.useState("");
  const [kararTarihi, setKararTarihi] = React.useState(bugun);
  const [kararNo, setKararNo] = React.useState("");
  const [tutar, setTutar] = React.useState("");
  const [muhatap, setMuhatap] = React.useState<"MALIK" | "KIRACI">("MALIK");
  const [atla, setAtla] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [sonuc, setSonuc] = React.useState<CezaKesSonuc | null>(null);
  const [kopyalandi, setKopyalandi] = React.useState(false);

  const bitirildi = React.useRef(false);
  React.useEffect(() => {
    if (!acik) return;
    bitirildi.current = false;
    setDayanak("YP_MADDESI"); setMadde(""); setKararTarihi(bugun); setKararNo(""); setTutar(""); setMuhatap("MALIK"); setAtla(""); setHata(null); setSonuc(null); setKopyalandi(false);
  }, [acik, bugun]);

  const uyariAtlanacak = ayar.uyariZorunlu && ihlal.uyariSayisi < 1;
  const kurus = tutarMetniniCevir(tutar);
  const tutarGecerli = kurus !== null && kurus > 0;
  const onizleme = React.useMemo(() => {
    if (!tutarGecerli) return { hata: "Tutarı yazın; bilgi metni tutarla birlikte oluşur." };
    try {
      return { metin: bilgiMetni({ siteAdi, dayanakTuru: dayanak, ypMadde: madde, kararTarihi, ihlalTarihi: ihlal.tarih, ihlalYeri: ihlal.yer, ihlalAciklamasi: ihlal.aciklama, tutarKurus: kurus! }) };
    } catch (e) { return { hata: e instanceof Error ? e.message : "Bilgi metni oluşturulamadı." }; }
  }, [tutarGecerli, kurus, siteAdi, dayanak, madde, kararTarihi, ihlal.tarih, ihlal.yer, ihlal.aciklama]);

  const gonder = () => basla(async () => {
    setHata(null);
    if (!tutarGecerli) return setHata("Tutarı TL olarak yazın (örn. 750,00).");
    if (ayar.cezaUstSinirKurus && kurus! > ayar.cezaUstSinirKurus) return setHata(`Tutar, ayarlardaki üst sınırı (${paraBicim(ayar.cezaUstSinirKurus)}) aşıyor.`);
    const s = await cezaKes({
      ihlalId: ihlal.id, dayanakTuru: dayanak, ...(dayanak === "YP_MADDESI" ? { ypMadde: madde.trim() } : {}), kararTarihi, ...(kararNo.trim() ? { kararNo: kararNo.trim() } : {}),
      tutarKurus: kurus!, muhatap, ...(uyariAtlanacak ? { uyariAtlaGerekce: atla.trim() } : {}),
    });
    if (!s.ok) return setHata(s.hata);
    setSonuc(s.sonuc);
  });
  const kopyala = async () => {
    if (!sonuc) return;
    try { await navigator.clipboard.writeText(sonuc.bildirimMetni); setKopyalandi(true); } catch { setHata("Kopyalanamadı; metni elle seçip kopyalayın."); }
  };
  const kapatVeBitir = () => { kapat(); if (sonuc && !bitirildi.current) { bitirildi.current = true; bitti(); } };

  return (
    <Pencere acik={acik} kapat={kapatVeBitir} baslik={sonuc ? "Ceza kaydedildi" : "Ceza kes"} testid="ceza-pencere">
      <div className="mt-3 max-h-[68vh] overflow-y-auto pr-1">
        {sonuc ? (
          <div data-testid="ceza-sonuc" className="space-y-3 text-sm">
            <Haber tur="ok">Ceza borca işlendi. Fiş no <strong data-testid="sonuc-fis-no">{sonuc.fisNo}</strong>.</Haber>
            <dl className="grid grid-cols-2 gap-2">
              <div><dt className="text-muted-foreground">İtiraz son tarihi</dt><dd className="font-medium" data-testid="sonuc-itiraz-tarih">{tarihBicim(sonuc.itirazSonTarih)}</dd></div>
              <div><dt className="text-muted-foreground">Bildirim</dt><dd className="font-medium">{sonuc.bildirimAlicilari.map((a) => (a === "MALIK" ? "Malik" : "Kiracı")).join(" ve ")}</dd></div>
            </dl>
            <BilgiMetniKutusu metin={sonuc.bilgiMetni} dayanakVar={dayanak === "YP_MADDESI"} testid="sonuc-bilgi-metni" />
            <div>
              <p className="mb-1 font-medium">Bildirim metni</p>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted p-3 text-xs" data-testid="sonuc-bildirim">{sonuc.bildirimMetni}</pre>
              <Button variant="outline" size="sm" className="mt-2 h-11" onClick={kopyala} data-testid="sonuc-kopyala"><Copy /> {kopyalandi ? "Kopyalandı" : "Metni kopyala"}</Button>
            </div>
            <p className="text-xs text-muted-foreground">Bildirim dışarı kendiliğinden gönderilmez; metni siz ileteceksiniz. Sakin yalnız "portalda yeni bilgi var" haberi alır.</p>
            <div className="flex justify-end"><Button className="h-11" onClick={kapatVeBitir} data-testid="sonuc-tamam">Tamam</Button></div>
          </div>
        ) : (
          <div className="grid gap-3 text-sm">
            <p className="text-muted-foreground">Karar kayda geçer ve tutar {ihlal.daireKod} borcuna ayrı kalem olarak işlenir. Gecikme tazminatı işlemez.</p>
            <label className={alanSinifi}>Dayanak
              <Select value={dayanak} onChange={(e) => setDayanak(e.target.value as DayanakTuru)} data-testid="ceza-dayanak">
                {DAYANAK_TURLERI.map((d) => <option key={d} value={d}>{DAYANAK_AD[d]}</option>)}
              </Select>
            </label>
            {dayanak === "YP_MADDESI" && <label className={alanSinifi}>Yönetim planı madde no<Input value={madde} onChange={(e) => setMadde(e.target.value)} placeholder="Örn. 14" data-testid="ceza-madde" /></label>}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={alanSinifi}>Karar tarihi<TarihAlani value={kararTarihi} onChange={(e) => setKararTarihi(e.target.value)} required data-testid="ceza-karar-tarih" /></label>
              <label className={alanSinifi}>Karar no (isteğe bağlı)<Input value={kararNo} onChange={(e) => setKararNo(e.target.value)} data-testid="ceza-karar-no" /></label>
              <label className={alanSinifi}>Tutar (TL)<Input inputMode="decimal" value={tutar} onChange={(e) => setTutar(e.target.value)} placeholder="Örn. 750,00" data-testid="ceza-tutar" /></label>
              <label className={alanSinifi}>Muhatap
                <Select value={muhatap} onChange={(e) => setMuhatap(e.target.value as "MALIK" | "KIRACI")} data-testid="ceza-muhatap"><option value="MALIK">Malik</option><option value="KIRACI">Kiracı</option></Select>
              </label>
            </div>
            {uyariAtlanacak && (
              <label className={alanSinifi}>Uyarı verilmeden ceza kesiliyor: gerekçe (zorunlu)
                <textarea value={atla} onChange={(e) => setAtla(e.target.value)} rows={2} className={alanMetin} data-testid="ceza-atla" placeholder="Örn. ihlal ciddi, uyarı beklenemez." />
              </label>
            )}
            <div aria-live="polite" data-testid="ceza-onizleme">
              <p className="mb-1 font-medium">Sakine gösterilecek bilgi metni (değiştirilemez)</p>
              {onizleme.metin ? <BilgiMetniKutusu metin={onizleme.metin} dayanakVar={dayanak === "YP_MADDESI"} testid="ceza-bilgi-metni" /> : <p className="rounded-lg border border-dashed border-border p-3 text-muted-foreground" data-testid="ceza-onizleme-bos">{onizleme.hata}</p>}
            </div>
            {hata && <Haber tur="hata">{hata}</Haber>}
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Button variant="ghost" className="h-11" onClick={kapat}>Vazgeç</Button>
              <Button className="h-11" onClick={gonder} disabled={bekliyor || (uyariAtlanacak && atla.trim().length < 3)} data-testid="ceza-kaydet">{bekliyor ? "Kaydediliyor…" : "Cezayı kes"}</Button>
            </div>
          </div>
        )}
      </div>
    </Pencere>
  );
}
