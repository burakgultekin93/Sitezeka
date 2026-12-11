"use client";
import { useBirim } from "@/components/birim-baglam";
import * as React from "react";
import { DaireSecici, type DaireSecimi } from "@/components/ortak/daire-secici";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertTriangle, Pencil, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Pencere } from "@/components/ui/pencere";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { tlKurus } from "@/lib/veri/kurulum-tipler";
import { icraDosyasiDuzenle, icraDosyasiEkle, avukatEkleDuzenle } from "@/lib/veri/icra-actions";
import type { AvukatKaydi, IcraDosyaSatiri } from "@/lib/veri/icra";

const kurusMetin = (k: number) => { const s = String(k).padStart(3, "0"); return `${s.slice(0, -2)},${s.slice(-2)}`; };

function Hata({ metin }: { metin: string | null }) {
  return metin ? <p role="alert" data-testid="icra-form-hata" className="mt-3 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{metin}</p> : null;
}

/** Yeni dosya (satir yok) ya da düzenleme (satir var). Yalnız yönetici görür; sunucu yine de yetkiyi doğrular. */
export function IcraDosyaFormu({ satir, avukatlar, daireler, bugun }: { satir?: IcraDosyaSatiri; avukatlar: AvukatKaydi[]; daireler: DaireSecimi[]; bugun: string }) {
  const b = useBirim();
  const router = useRouter();
  const [acik, setAcik] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const [daire, setDaire] = React.useState(satir?.daireKod ?? "");
  const [dosyaNo, setDosyaNo] = React.useState(satir?.dosyaNo ?? "");
  const [acilis, setAcilis] = React.useState(satir?.acilis ?? bugun);
  const [takip, setTakip] = React.useState(satir ? kurusMetin(satir.takipKurus) : "");
  const [avukatId, setAvukatId] = React.useState(satir?.avukatId ?? "");
  const [not, setNot] = React.useState(satir?.not ?? "");
  const [durum, setDurum] = React.useState<"ACIK" | "KAPANDI" | "IPTAL">("ACIK");
  const [neden, setNeden] = React.useState("");
  const duzenle = !!satir;

  const ac = () => { setHata(null); setAcik(true); };
  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!duzenle && !daire) return setHata(`${b.tekil} seçin. Adını ya da kodunu yazarak arayabilirsiniz.`);
    const kurus = tlKurus(takip);
    if (kurus === null || kurus <= 0) return setHata("Takip tutarını sayı olarak yazın (örn. 12.500,00).");
    basla(async () => {
      setHata(null);
      const s = duzenle
        ? await icraDosyasiDuzenle(satir!.id, { dosyaNo, takipKurus: kurus, avukatId: avukatId || null, not: not.trim() || null, ...(durum !== "ACIK" ? { durum } : {}) }, neden.trim() || undefined)
        : await icraDosyasiEkle({ daireKod: daire, dosyaNo, acilis, takipKurus: kurus, avukatId: avukatId || null, not: not.trim() || null });
      if (!s.ok) return setHata(s.hata);
      setAcik(false);
      sonraYenile(router);
    });
  };
  const aktifAvukat = avukatlar.filter((a) => a.aktif || a.id === satir?.avukatId);
  return (
    <>
      {duzenle
        ? <Button variant="ghost" size="sm" onClick={ac} aria-label={`${satir!.daireKod} dosyasını düzenle`} data-testid="icra-duzenle"><Pencil /> Düzenle</Button>
        : <Button onClick={ac} data-testid="icra-ekle"><Plus /> Yeni icra dosyası</Button>}
      <Pencere acik={acik} kapat={() => setAcik(false)} baslik={duzenle ? `${satir!.daireKod} icra dosyasını düzenle` : "Yeni icra dosyası"} testid="icra-form-pencere">
        <form onSubmit={kaydet} className="mt-3 grid gap-3">
          <p className="text-sm text-muted-foreground">Bu yalnızca takip kaydıdır; icra takibini avukatınız başlatır. Kalan borç otomatik hesaplanır, buraya yazılmaz.</p>
          {!duzenle && (
            <>
              <label className="grid gap-1 text-sm font-medium">{b.tekil}<DaireSecici daireler={daireler} value={daire} onChange={(k) => setDaire(k)} data-testid="icra-daire" ariaLabel={b.tekil} placeholder={`${b.tekil} ara…`} /></label>
              <label className="grid gap-1 text-sm font-medium">Açılış tarihi<TarihAlani value={acilis} onChange={(e) => setAcilis(e.target.value)} /></label>
            </>
          )}
          <label className="grid gap-1 text-sm font-medium">Dosya no<Input value={dosyaNo} onChange={(e) => setDosyaNo(e.target.value)} placeholder="örn. 2026/1234" required data-testid="icra-dosya-no" /></label>
          <label className="grid gap-1 text-sm font-medium">Takip tutarı (₺)<Input inputMode="decimal" value={takip} onChange={(e) => setTakip(e.target.value)} placeholder="12.500,00" required data-testid="icra-takip" /></label>
          <label className="grid gap-1 text-sm font-medium">Avukat
            <Select value={avukatId} onChange={(e) => setAvukatId(e.target.value)} data-testid="icra-avukat"><option value="">Atanmadı</option>{aktifAvukat.map((a) => <option key={a.id} value={a.id}>{a.ad}</option>)}</Select>
          </label>
          <label className="grid gap-1 text-sm font-medium">Not (isteğe bağlı)<Input value={not} onChange={(e) => setNot(e.target.value)} /></label>
          {duzenle && (
            <fieldset className="grid gap-2 rounded-lg border border-border p-3">
              <legend className="px-1 text-sm font-medium">Dosya durumu</legend>
              <Select value={durum} onChange={(e) => setDurum(e.target.value as typeof durum)} aria-label="Dosya durumu"><option value="ACIK">Açık (değişmesin)</option><option value="KAPANDI">Kapandı</option><option value="IPTAL">İptal edildi</option></Select>
              {durum !== "ACIK" && <label className="grid gap-1 text-sm font-medium">Neden (zorunlu, kayıt altına alınır)<Input value={neden} onChange={(e) => setNeden(e.target.value)} data-testid="icra-neden" /></label>}
              <p className="text-xs text-muted-foreground">Kapanan ya da iptal edilen dosya yeniden açılamaz; gerekirse yeni dosya açın.</p>
            </fieldset>
          )}
          <Hata metin={hata} />
          <div className="mt-2 flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setAcik(false)}>Vazgeç</Button><Button type="submit" disabled={bekliyor} data-testid="icra-kaydet">{bekliyor ? "Kaydediliyor…" : "Kaydet"}</Button></div>
        </form>
      </Pencere>
    </>
  );
}

export function AvukatYonetimi({ avukatlar }: { avukatlar: AvukatKaydi[] }) {
  const router = useRouter();
  const [acik, setAcik] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const [ad, setAd] = React.useState("");
  const [baro, setBaro] = React.useState("");
  const ekle = (e: React.FormEvent) => {
    e.preventDefault();
    basla(async () => {
      setHata(null);
      const s = await avukatEkleDuzenle({ ad, baroSicil: baro.trim() || null });
      if (!s.ok) return setHata(s.hata);
      setAd(""); setBaro(""); sonraYenile(router);
    });
  };
  const aktifDegistir = (a: AvukatKaydi) => basla(async () => {
    setHata(null);
    const s = await avukatEkleDuzenle({ id: a.id, ad: a.ad, baroSicil: a.baroSicil, aktif: !a.aktif });
    if (!s.ok) return setHata(s.hata);
    sonraYenile(router);
  });
  return (
    <>
      <Button variant="outline" onClick={() => { setHata(null); setAcik(true); }} data-testid="avukat-yonet"><Users /> Avukatlar</Button>
      <Pencere acik={acik} kapat={() => setAcik(false)} baslik="Avukatlar" testid="avukat-pencere">
        <ul className="mt-3 divide-y divide-border" data-testid="avukat-liste">
          {avukatlar.length === 0 && <li className="py-3 text-sm text-muted-foreground">Henüz avukat eklenmemiş.</li>}
          {avukatlar.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 py-2 text-sm">
              <span><strong>{a.ad}</strong>{a.baroSicil ? ` · ${a.baroSicil}` : ""} · {a.acikDosya} açık dosya{!a.aktif && " · pasif"}</span>
              <Button variant="ghost" size="sm" disabled={bekliyor} onClick={() => aktifDegistir(a)}>{a.aktif ? "Pasife al" : "Aktif yap"}</Button>
            </li>
          ))}
        </ul>
        <form onSubmit={ekle} className="mt-4 grid gap-3 border-t border-border pt-4">
          <label className="grid gap-1 text-sm font-medium">Avukat adı<Input value={ad} onChange={(e) => setAd(e.target.value)} required data-testid="avukat-ad" /></label>
          <label className="grid gap-1 text-sm font-medium">Baro sicil (isteğe bağlı)<Input value={baro} onChange={(e) => setBaro(e.target.value)} /></label>
          <Hata metin={hata} />
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setAcik(false)}>Kapat</Button><Button type="submit" disabled={bekliyor || !ad.trim()} data-testid="avukat-ekle">Avukat ekle</Button></div>
        </form>
      </Pencere>
    </>
  );
}
