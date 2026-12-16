"use client";
import * as React from "react";
import { DaireSecici, type DaireSecimi } from "@/components/ortak/daire-secici";
import { useRouter } from "next/navigation";
import { ImagePlus, X } from "lucide-react";
import { IHLAL_TURLERI, IHLAL_TUR_AD } from "@sitezeka/hesap";
import { Button, LinkButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { Card } from "@/components/ui/card";
import { useBirim } from "@/components/birim-baglam";
import { ilkBuyuk } from "@/lib/birim";
import { ihlalFotoEkle, ihlalKaydet } from "@/lib/veri/ihlal-actions";
import { Haber, alanKutu, alanMetin, alanSinifi } from "./ortak";

const MAKS_BOYUT = 5 * 1024 * 1024;
const MAKS_ADET = 10;
const UZANTI = /\.(jpe?g|png)$/i;

export function YeniIhlalFormu({ daireKodlari, bugun, onDaire }: { daireKodlari: DaireSecimi[]; bugun: string; onDaire?: string }) {
  const b = useBirim();
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const [daire, setDaire] = React.useState(onDaire && daireKodlari.some((d) => d.kod === onDaire) ? onDaire : "");
  const [tur, setTur] = React.useState("");
  const [tarih, setTarih] = React.useState(bugun);
  const [saat, setSaat] = React.useState("");
  const [yer, setYer] = React.useState("");
  const [aciklama, setAciklama] = React.useState("");
  const [taniklar, setTaniklar] = React.useState("");
  const [ihlalEden, setIhlalEden] = React.useState<"MALIK" | "KIRACI" | "MISAFIR">("MALIK");
  const [tutanak, setTutanak] = React.useState(true);
  const [fotolar, setFotolar] = React.useState<File[]>([]);
  const [hata, setHata] = React.useState<string | null>(null);
  const [adim, setAdim] = React.useState<string | null>(null);

  const fotoSec = (l: FileList | null) => {
    if (!l) return;
    const yeni = [...fotolar];
    const sorun: string[] = [];
    for (const f of Array.from(l)) {
      if (!UZANTI.test(f.name)) sorun.push(`${f.name}: yalnız JPG veya PNG yüklenir.`);
      else if (f.size > MAKS_BOYUT) sorun.push(`${f.name}: en fazla 5 MB olabilir.`);
      else if (yeni.length >= MAKS_ADET) sorun.push(`En fazla ${MAKS_ADET} fotoğraf eklenebilir.`);
      else yeni.push(f);
    }
    setFotolar(yeni);
    setHata(sorun.length ? [...new Set(sorun)].join(" ") : null);
  };

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    setHata(null);
    if (!daire) return setHata(`${ilkBuyuk(b.tekil)} seçin.`);
    if (!tur) return setHata("İhlal türünü seçin.");
    basla(async () => {
      setAdim("Kayıt oluşturuluyor…");
      const s = await ihlalKaydet({
        daireKod: daire, tur, tarih, ...(saat ? { saat } : {}), yer: yer.trim(), aciklama: aciklama.trim(), ihlalEden,
        taniklar: taniklar.split("\n").map((x) => x.trim()).filter(Boolean), tutanakOlustur: tutanak,
      });
      if (!s.ok) { setAdim(null); return setHata(s.hata); }
      const eksik: string[] = [];
      for (let i = 0; i < fotolar.length; i++) {
        setAdim(`Fotoğraf yükleniyor (${i + 1}/${fotolar.length})…`);
        const fd = new FormData();
        fd.set("dosya", fotolar[i]!);
        const f = await ihlalFotoEkle(s.ihlalId, fd);
        if (!f.ok) eksik.push(`${fotolar[i]!.name}: ${f.hata}`);
      }
      // Kayıt oluştu; yüklenemeyen foto olsa bile detay ekranından yeniden eklenir.
      router.push(`/ihlaller/${s.ihlalId}${eksik.length ? "?fotoHata=" + encodeURIComponent(eksik.join(" | ")) : ""}`);
    });
  };

  return (
    <form onSubmit={kaydet} className="max-w-3xl" data-testid="ihlal-formu" noValidate>
      <Card className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <label className={alanSinifi}>{ilkBuyuk(b.tekil)}
          <DaireSecici daireler={daireKodlari} value={daire} onChange={(k) => setDaire(k)} required data-testid="form-daire" ariaLabel={ilkBuyuk(b.tekil)} placeholder={`${ilkBuyuk(b.tekil)} ara…`} />
        </label>
        <label className={alanSinifi}>İhlal türü
          <Select value={tur} onChange={(e) => setTur(e.target.value)} required data-testid="form-tur"><option value="">Seçin</option>{IHLAL_TURLERI.map((t) => <option key={t} value={t}>{IHLAL_TUR_AD[t]}</option>)}</Select>
        </label>
        <label className={alanSinifi}>Tarih<TarihAlani value={tarih} max={bugun} onChange={(e) => setTarih(e.target.value)} required data-testid="form-tarih" /></label>
        <label className={alanSinifi}>Saat (isteğe bağlı)<Input type="time" value={saat} onChange={(e) => setSaat(e.target.value)} data-testid="form-saat" /></label>
        <label className={`${alanSinifi} sm:col-span-2`}>Yer
          <Input value={yer} onChange={(e) => setYer(e.target.value)} placeholder="Örn. B Blok otoparkı" required data-testid="form-yer" />
        </label>
        <label className={`${alanSinifi} sm:col-span-2`}>Ne oldu?
          <textarea value={aciklama} onChange={(e) => setAciklama(e.target.value)} rows={4} required placeholder="Gördüğünüz durumu sade ve olgusal yazın." data-testid="form-aciklama" className={alanMetin} />
        </label>
        <label className={alanSinifi}>İhlali yapan
          <Select value={ihlalEden} onChange={(e) => setIhlalEden(e.target.value as typeof ihlalEden)} data-testid="form-ihlal-eden"><option value="MALIK">Malik</option><option value="KIRACI">Kiracı</option><option value="MISAFIR">Misafir</option></Select>
        </label>
        <label className={alanSinifi}>Tanıklar (isteğe bağlı, her satıra bir kişi)
          <textarea value={taniklar} onChange={(e) => setTaniklar(e.target.value)} rows={2} data-testid="form-taniklar" className={alanMetin} />
        </label>

        <div className="sm:col-span-2">
          <p className="text-sm font-medium">Fotoğraflar (isteğe bağlı)</p>
          <p className="text-xs text-muted-foreground">JPG veya PNG, her biri en fazla 5 MB, en fazla 10 adet. Yüz ve plaka görünüyorsa dosyayı göndermeden önce kapatmanız önerilir. Fotoğraflar sakine gösterilmez.</p>
          <label className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted focus-within:outline-2">
            <ImagePlus className="size-4" aria-hidden /> Fotoğraf ekle
            <input type="file" accept="image/jpeg,image/png" multiple className="sr-only" onChange={(e) => { fotoSec(e.target.files); e.target.value = ""; }} data-testid="form-foto" />
          </label>
          {fotolar.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2" aria-label="Seçilen fotoğraflar" data-testid="form-foto-liste">
              {fotolar.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-1.5 text-sm">
                  <span className="max-w-40 truncate">{f.name}</span><span className="text-xs text-muted-foreground">{(f.size / 1024 / 1024).toFixed(1).replace(".", ",")} MB</span>
                  <button type="button" onClick={() => setFotolar(fotolar.filter((_, j) => j !== i))} aria-label={`${f.name} dosyasını çıkar`} className="grid size-8 place-items-center rounded-md hover:bg-card"><X className="size-4" aria-hidden /></button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label className="flex items-start gap-3 text-sm sm:col-span-2"><input type="checkbox" checked={tutanak} onChange={(e) => setTutanak(e.target.checked)} className="mt-0.5 size-5" data-testid="form-tutanak" />
          <span><span className="font-medium">Tutanak oluştur</span><span className="block text-muted-foreground">Tutanak numarası hemen verilir. Tutanaksız ceza kararı verilemez; işaretlemezseniz numarayı sonra da alabilirsiniz.</span></span></label>
      </Card>
      <div className="mt-4" aria-live="polite">{hata && <Haber tur="hata">{hata}</Haber>}{adim && <p className="mb-3 text-sm text-muted-foreground" data-testid="form-adim">{adim}</p>}</div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={bekliyor} data-testid="form-kaydet">{bekliyor ? "Kaydediliyor…" : "İhlali kaydet"}</Button>
        <LinkButton href="/ihlaller" variant="ghost" className="h-11">Vazgeç</LinkButton>
      </div>
    </form>
  );
}
