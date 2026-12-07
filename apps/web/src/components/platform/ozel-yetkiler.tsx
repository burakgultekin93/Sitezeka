"use client";
// B7: yalnız platform yöneticisinin "Özel yetkiler" bölümü. Her eylem: neden zorunlu + onay penceresi (yanlış tıklamaya karşı).
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Pencere } from "@/components/ui/pencere";
import { birimAdiDegistirAction, bolumTurleriTopluAction, faturaDaireAyarlaAction, fiyatEkleAction, fiyatKilidiKaldirAction, indirimKaldirAction, indirimTanimlaAction, siteAdiDegistirAction, type EylemSonuc } from "@/app/platform/actions";

const alan = "flex flex-col gap-1 text-sm font-medium";

function useOnayli() {
  const router = useRouter();
  const [sonuc, setSonuc] = useState<EylemSonuc | null>(null);
  const [bekleyen, setBekleyen] = useState<{ baslik: string; ozet: string; calis: () => Promise<EylemSonuc> } | null>(null);
  const [bekle, basla] = useTransition();
  const onayla = () => { const b = bekleyen; if (!b) return; basla(async () => { const r = await b.calis(); setSonuc(r); setBekleyen(null); if (r.ok) router.refresh(); }); };
  const pencere = (
    <Pencere acik={!!bekleyen} kapat={() => setBekleyen(null)} baslik={bekleyen?.baslik ?? ""} testid="ozel-onay-pencere">
      <p className="mt-2 text-sm" data-testid="ozel-onay-ozet">{bekleyen?.ozet}</p>
      <p className="mt-2 text-sm text-muted-foreground">Bu işlem kayda geçer (platform ve site denetim izi). Emin misiniz?</p>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={() => setBekleyen(null)} data-testid="ozel-onay-vazgec">Vazgeç</Button>
        <Button disabled={bekle} onClick={onayla} data-testid="ozel-onay-evet">Onayla</Button>
      </div>
    </Pencere>
  );
  const mesaj = sonuc && <p role={sonuc.ok ? "status" : "alert"} data-testid="ozel-sonuc" className={`rounded-lg px-3 py-2 text-sm ${sonuc.ok ? "bg-success-soft text-success-text" : "bg-danger-soft text-danger"}`}>{sonuc.ok ? sonuc.mesaj : sonuc.hata}</p>;
  return { sor: setBekleyen, pencere, mesaj };
}

interface Gecmis { id: string; tur: string; yuzdeBp: number | null; sabitKurus: number | null; bitis: string | null; aciklama: string; aktif: boolean; pasifNedeni: string | null }
export function indirimMetni(i: { tur: string; yuzdeBp: number | null; sabitKurus: number | null }): string {
  return i.tur === "YUZDE" ? `%${((i.yuzdeBp ?? 0) / 100).toLocaleString("tr-TR", { maximumFractionDigits: 2 })}` : `${((i.sabitKurus ?? 0) / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} TL`;
}

export function SiteOzelYetkiler({ siteId, ad, birimAdi, bolumTurleri, faturaDaire, gercekDaire, gecersizKilindi, aktifIndirim, indirimGecmisi, fiyatKilidiMetni }: {
  siteId: string; ad: string; birimAdi: string; bolumTurleri: Record<string, number>; faturaDaire: number; gercekDaire: number; gecersizKilindi: boolean; aktifIndirim: Gecmis | null; indirimGecmisi: Gecmis[]; fiyatKilidiMetni?: string | null;
}) {
  const { sor, pencere, mesaj } = useOnayli();
  const [yeniAd, setYeniAd] = useState(ad);
  const [yeniBirim, setYeniBirim] = useState(birimAdi);
  const [birimNeden, setBirimNeden] = useState("");
  const [yeniBolumTuru, setYeniBolumTuru] = useState("ISYERI");
  const [turNeden, setTurNeden] = useState("");
  const [adNeden, setAdNeden] = useState("");
  const [sayi, setSayi] = useState(gecersizKilindi ? String(faturaDaire) : "");
  const [sayiNeden, setSayiNeden] = useState("");
  const [tur, setTur] = useState("YUZDE");
  const [deger, setDeger] = useState("");
  const [bitis, setBitis] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [indNeden, setIndNeden] = useState("");
  const [kalkNeden, setKalkNeden] = useState("");
  const [kilitNeden, setKilitNeden] = useState("");
  return (
    <div className="flex flex-col gap-4" data-testid="ozel-yetkiler">
      <div className="grid gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-3 rounded-lg border border-border p-4">
          <h3 className="font-semibold">Site adını değiştir</h3>
          <label className={alan}>Yeni ad<Input value={yeniAd} maxLength={120} onChange={(e) => setYeniAd(e.target.value)} data-testid="ad-yeni" /></label>
          <label className={alan}>Neden (zorunlu)<Input value={adNeden} onChange={(e) => setAdNeden(e.target.value)} data-testid="ad-neden" /></label>
          <Button variant="outline" onClick={() => sor({ baslik: "Site adını değiştir", ozet: `"${ad}" -> "${yeniAd.trim()}"`, calis: () => siteAdiDegistirAction(siteId, yeniAd, adNeden) })} data-testid="ad-degistir">Adı değiştir</Button>
        </section>
        <section className="flex flex-col gap-3 rounded-lg border border-border p-4" data-testid="birim-adi-bolumu">
          <h3 className="font-semibold">Birim adı ve bölüm türü</h3>
          <p className="text-xs text-muted-foreground">Birim adı ekranlardaki etikettir (Daire / İşyeri / Bölüm). Bölüm türü toplu ayarı sitedeki tüm bölümleri değiştirir; para ve kayıtlara dokunmaz. Şimdiki dağılım: {Object.entries(bolumTurleri).map(([t, n]) => `${t} ${n}`).join(", ") || "—"}</p>
          <label className={alan}>Birim adı<Select value={yeniBirim} onChange={(e) => setYeniBirim(e.target.value)} data-testid="birim-adi-sec"><option>Daire</option><option>İşyeri</option><option>Bölüm</option></Select></label>
          <label className={alan}>Neden (zorunlu)<Input value={birimNeden} onChange={(e) => setBirimNeden(e.target.value)} data-testid="birim-neden" /></label>
          <Button variant="outline" onClick={() => sor({ baslik: "Birim adını değiştir", ozet: `"${birimAdi}" -> "${yeniBirim}"`, calis: () => birimAdiDegistirAction(siteId, yeniBirim, birimNeden) })} data-testid="birim-degistir">Birim adını değiştir</Button>
          <label className={alan}>Tüm bölümlerin türü<Select value={yeniBolumTuru} onChange={(e) => setYeniBolumTuru(e.target.value)} data-testid="bolum-turu-sec"><option value="KONUT">Konut</option><option value="ISYERI">İşyeri</option><option value="DEPO">Depo</option><option value="OTOPARK">Otopark</option><option value="DIGER">Diğer</option></Select></label>
          <label className={alan}>Neden (zorunlu)<Input value={turNeden} onChange={(e) => setTurNeden(e.target.value)} data-testid="bolum-turu-neden" /></label>
          <Button variant="outline" onClick={() => sor({ baslik: "Tüm bölümlerin türünü ayarla", ozet: `Sitedeki tüm bölümler -> ${yeniBolumTuru}`, calis: () => bolumTurleriTopluAction(siteId, yeniBolumTuru, turNeden) })} data-testid="bolum-turu-uygula">Toplu uygula</Button>
        </section>
        <section className="flex flex-col gap-3 rounded-lg border border-border p-4">
          <h3 className="font-semibold">Faturalanan daire sayısı</h3>
          <p className="text-sm" data-testid="daire-yanyana">Gerçek: <b>{gercekDaire}</b> · Faturalanan: <b>{faturaDaire}</b>{gecersizKilindi ? " (elle belirlendi)" : ""}</p>
          <p className="text-xs text-muted-foreground">Sitenin gerçek daire kayıtları değişmez; yalnız abonelik tutarı bu sayıdan hesaplanır. Boş bırakırsanız gerçek sayı kullanılır.</p>
          <label className={alan}>Faturalanan sayı (boş = gerçek)<Input type="number" min={1} value={sayi} onChange={(e) => setSayi(e.target.value)} data-testid="fatura-sayi" /></label>
          <label className={alan}>Neden (zorunlu)<Input value={sayiNeden} onChange={(e) => setSayiNeden(e.target.value)} data-testid="fatura-neden" /></label>
          <Button variant="outline" onClick={() => sor({ baslik: "Faturalanan daire sayısını ayarla", ozet: `${faturaDaire} -> ${sayi.trim() === "" ? `${gercekDaire} (gerçek sayı)` : sayi}`, calis: () => faturaDaireAyarlaAction(siteId, sayi, sayiNeden) })} data-testid="fatura-ayarla">Ayarla</Button>
        </section>
      </div>

      {fiyatKilidiMetni && (
        <section className="flex flex-col gap-3 rounded-lg border border-border p-4" data-testid="fiyat-kilidi-bolumu">
          <h3 className="font-semibold">Fiyat kilidi</h3>
          <p className="text-sm" data-testid="fiyat-kilidi-metin">Fiyat kilidi: <b>{fiyatKilidiMetni}</b></p>
          <p className="text-xs text-muted-foreground">Kilit kaldırılınca bir sonraki aktivasyon/yenilemede güncel fiyat uygulanır. Eski değer iz kaydında kalır.</p>
          <label className={alan}>Neden (zorunlu)<Input value={kilitNeden} onChange={(e) => setKilitNeden(e.target.value)} data-testid="fiyat-kilidi-neden" /></label>
          <div><Button variant="outline" onClick={() => sor({ baslik: "Fiyat kilidini kaldır", ozet: `${fiyatKilidiMetni} kilidi kaldırılacak; sonraki yenilemede güncel fiyat uygulanır.`, calis: () => fiyatKilidiKaldirAction(siteId, kilitNeden) })} data-testid="fiyat-kilidi-kaldir">Kaldır</Button></div>
        </section>
      )}

      <section className="flex flex-col gap-3 rounded-lg border border-border p-4" data-testid="indirim-bolumu">
        <h3 className="font-semibold">Siteye özel indirim</h3>
        {aktifIndirim ? (
          <>
            <p className="text-sm" data-testid="indirim-aktif">Aktif: <b>{indirimMetni(aktifIndirim)}</b> · {aktifIndirim.aciklama}{aktifIndirim.bitis ? ` · bitiş ${new Date(aktifIndirim.bitis).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" })}` : " · süresiz"}</p>
            <label className={alan}>Kaldırma nedeni (zorunlu)<Input value={kalkNeden} onChange={(e) => setKalkNeden(e.target.value)} data-testid="indirim-kaldir-neden" /></label>
            <div><Button variant="outline" onClick={() => sor({ baslik: "İndirimi kaldır", ozet: `${indirimMetni(aktifIndirim)} indirimi pasifleştirilecek (kayıt silinmez).`, calis: () => indirimKaldirAction(siteId, kalkNeden) })} data-testid="indirim-kaldir">İndirimi kaldır</Button></div>
          </>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            <label className={alan}>Tür<Select value={tur} onChange={(e) => setTur(e.target.value)} data-testid="indirim-tur"><option value="YUZDE">Yüzde (%)</option><option value="SABIT">Sabit tutar (kuruş)</option></Select></label>
            <label className={alan}>{tur === "YUZDE" ? "Yüzde (örn. 10 ya da 12,5)" : "Tutar (kuruş, dönem başına; örn. 5000 = 50 TL)"}<Input value={deger} onChange={(e) => setDeger(e.target.value)} inputMode="decimal" data-testid="indirim-deger" /></label>
            <label className={alan}>Bitiş tarihi (isteğe bağlı)<Input type="date" value={bitis} onChange={(e) => setBitis(e.target.value)} data-testid="indirim-bitis" /></label>
            <label className={alan}>Açıklama<Input value={aciklama} onChange={(e) => setAciklama(e.target.value)} data-testid="indirim-aciklama" /></label>
            <label className={`${alan} md:col-span-2`}>Neden (zorunlu)<Input value={indNeden} onChange={(e) => setIndNeden(e.target.value)} data-testid="indirim-neden" /></label>
            <div className="md:col-span-2"><Button onClick={() => sor({ baslik: "İndirim tanımla", ozet: `${tur === "YUZDE" ? `%${deger}` : `${deger} kuruş`} · ${aciklama}${bitis ? ` · bitiş ${bitis}` : " · süresiz"}`, calis: () => indirimTanimlaAction({ siteId, tur, deger, bitis, aciklama, neden: indNeden }) })} data-testid="indirim-tanimla">İndirim tanımla</Button></div>
          </div>
        )}
        {indirimGecmisi.length > 0 && (
          <ul className="text-xs text-muted-foreground" data-testid="indirim-gecmisi">
            {indirimGecmisi.map((i) => <li key={i.id}>{indirimMetni(i)} · {i.aciklama} · {i.aktif ? "aktif" : `pasif${i.pasifNedeni ? ` (${i.pasifNedeni})` : ""}`}</li>)}
          </ul>
        )}
      </section>
      {mesaj}
      {pencere}
    </div>
  );
}

export function FiyatEkle({ planlar }: { planlar: { kod: string; ad: string }[] }) {
  const { sor, pencere, mesaj } = useOnayli();
  const [planKodu, setPlanKodu] = useState(planlar[0]?.kod ?? "");
  const [donem, setDonem] = useState("AYLIK");
  const [daireBasi, setDaireBasi] = useState("");
  const [taban, setTaban] = useState("");
  const [kademe, setKademe] = useState('[{"ustDaire":50,"indirimYuzde":0},{"ustDaire":200,"indirimYuzde":15},{"ustDaire":null,"indirimYuzde":25}]');
  const [tarih, setTarih] = useState("");
  const [neden, setNeden] = useState("");
  return (
    <div className="flex flex-col gap-3" data-testid="fiyat-ekle">
      <p className="text-sm text-muted-foreground">Yeni satır eklenir; eski satırlar silinmez/değişmez. Mevcut abonelik kayıtları (kilitli fiyat) etkilenmez; yeni fiyat geçerlilik tarihinden sonraki hesaplarda kullanılır.</p>
      <div className="grid gap-3 md:grid-cols-3">
        <label className={alan}>Plan<Select value={planKodu} onChange={(e) => setPlanKodu(e.target.value)} data-testid="fiyat-plan">{planlar.map((p) => <option key={p.kod} value={p.kod}>{p.ad}</option>)}</Select></label>
        <label className={alan}>Dönem<Select value={donem} onChange={(e) => setDonem(e.target.value)} data-testid="fiyat-donem"><option value="AYLIK">Aylık</option><option value="YILLIK">Yıllık</option></Select></label>
        <label className={alan}>Geçerlilik tarihi<Input type="date" value={tarih} onChange={(e) => setTarih(e.target.value)} data-testid="fiyat-tarih" /></label>
        <label className={alan}>Daire başı (kuruş)<Input value={daireBasi} inputMode="numeric" onChange={(e) => setDaireBasi(e.target.value)} data-testid="fiyat-daire-basi" /></label>
        <label className={alan}>Taban (kuruş)<Input value={taban} inputMode="numeric" onChange={(e) => setTaban(e.target.value)} data-testid="fiyat-taban" /></label>
        <label className={`${alan} md:col-span-3`}>Kademe indirimleri (JSON: ustDaire, indirimYuzde)<Input value={kademe} onChange={(e) => setKademe(e.target.value)} data-testid="fiyat-kademe" /></label>
        <label className={`${alan} md:col-span-3`}>Neden (zorunlu)<Input value={neden} onChange={(e) => setNeden(e.target.value)} data-testid="fiyat-neden" /></label>
      </div>
      <div><Button onClick={() => sor({ baslik: "Yeni fiyat satırı ekle", ozet: `${planKodu} ${donem}: daire başı ${daireBasi} kuruş, taban ${taban} kuruş, geçerlilik ${tarih || "?"}`, calis: () => fiyatEkleAction({ planKodu, donem, daireBasiKurus: daireBasi, tabanKurus: taban, kademe, gecerlilikTarihi: tarih, neden }) })} data-testid="fiyat-ekle-btn">Fiyat satırı ekle</Button></div>
      {mesaj}
      {pencere}
    </div>
  );
}
