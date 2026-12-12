"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { daireBilgiGuncelle, daireKisiDegistir, daireKiraciCikar, daireMalikCikar, daireMalikEkle } from "@/lib/veri/daire-actions";

export interface DaireDuzenleVeri {
  /** Eylemlere giden daire kimliği. */
  daireId: string;
  /** Ekranda görünen kod (B-3). */
  kod: string;
  m2: number;
  arsaPayi: number | null;
  arsaPayiPayda: number | null;
  malikler: string[];
  kiraci: string | null;
  /** Aktif kayıtların başlangıcı; yeni başlangıç bunun SONRASI olmalı (sunucu kuralı). */
  kiraciBaslangic?: string | null;
  malikBaslangic?: string | null;
  /** Aktif malikler (kimlikli); hissedar işlemleri bunu kullanır. */
  malikListesi?: { kisiId: string; ad: string }[];
  bugun: string; // yyyy-aa-gg
}

const ertesi = (iso: string) => new Date(new Date(`${iso}T00:00:00.000Z`).getTime() + 86_400_000).toISOString().slice(0, 10);
/** Varsayılan başlangıç: bugün; mevcut kayıt bugün (ya da sonra) başlıyorsa ertesi gün. */
export function varsayilanBaslangic(bugun: string, mevcut?: string | null) {
  if (mevcut && mevcut >= bugun) return { tarih: ertesi(mevcut), ipucu: `Mevcut kayıt ${mevcut.split("-").reverse().join(".")} tarihinde başladığı için yeni kayıt en erken ertesi gün başlayabilir.` };
  return { tarih: bugun, ipucu: mevcut ? "Eski kayıt, yeni başlangıçtan bir gün önce kapanır; yeni başlangıç eski kaydın başlangıcından sonra olmalı." : undefined };
}

type Sonuc = { ok: true; uyari?: string } | { ok: false; hata: string };
const sayi = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));

function KisiFormu({ rol, baslik, bugun, ipucu, onKaydet, mesgul }: { rol: "MALIK" | "KIRACI"; baslik: string; bugun: string; ipucu?: string; mesgul: boolean; onKaydet: (v: { ad: string; soyad: string; telefon?: string; baslangic: string }) => void }) {
  const [ad, setAd] = React.useState("");
  const [soyad, setSoyad] = React.useState("");
  const [tel, setTel] = React.useState("");
  const [bas, setBas] = React.useState(bugun);
  const k = rol.toLowerCase();
  return (
    <form className="mt-2 grid gap-3 rounded-lg border border-border p-3" onSubmit={(e) => { e.preventDefault(); onKaydet({ ad: ad.trim(), soyad: soyad.trim(), telefon: tel.trim() || undefined, baslangic: bas }); }}>
      <p className="text-sm font-medium">{baslik}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Ad<Input value={ad} onChange={(e) => setAd(e.target.value)} required data-testid={`${k}-ad`} /></label>
        <label className="text-sm">Soyad<Input value={soyad} onChange={(e) => setSoyad(e.target.value)} required data-testid={`${k}-soyad`} /></label>
      </div>
      <label className="text-sm">Telefon (isteğe bağlı)<Input value={tel} onChange={(e) => setTel(e.target.value)} inputMode="tel" autoComplete="off" data-testid={`${k}-tel`} /></label>
      <label className="text-sm">Başlangıç tarihi<TarihAlani value={bas} onChange={(e) => setBas(e.target.value)} name={`${k}-baslangic`} />{ipucu && <span className="mt-1 block text-xs text-muted-foreground" data-testid={`${k}-ipucu`}>{ipucu}</span>}</label>
      <Button type="submit" disabled={mesgul || !ad.trim() || !soyad.trim() || !bas} data-testid={`${k}-kaydet`}>Kaydet</Button>
    </form>
  );
}

export function DaireDuzenle({ d }: { d: DaireDuzenleVeri }) {
  const router = useRouter();
  const [acik, setAcik] = React.useState(false);
  const [mesgul, setMesgul] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  const [uyari, setUyari] = React.useState<string | null>(null);
  const [bilgi, setBilgi] = React.useState<string | null>(null);
  const [m2, setM2] = React.useState(String(d.m2));
  const [pay, setPay] = React.useState(d.arsaPayi == null ? "" : String(d.arsaPayi));
  const [payda, setPayda] = React.useState(d.arsaPayiPayda == null ? "" : String(d.arsaPayiPayda));
  const [bolum, setBolum] = React.useState<null | "MALIK" | "KIRACI" | "CIKAR">(null);
  const [bitis, setBitis] = React.useState(d.bugun);
  const [malikIslem, setMalikIslem] = React.useState<null | { tur: "DEGISTIR" | "CIKAR"; kisiId: string; ad: string } | { tur: "EKLE" }>(null);
  const liste = d.malikListesi ?? [];

  const sifirla = () => { setHata(null); setUyari(null); setBilgi(null); setBolum(null); setMalikIslem(null); };
  const ac = () => { setM2(String(d.m2)); setPay(d.arsaPayi == null ? "" : String(d.arsaPayi)); setPayda(d.arsaPayiPayda == null ? "" : String(d.arsaPayiPayda)); sifirla(); setAcik(true); };

  async function calistir(is: () => Promise<Sonuc | { ok: boolean; hata?: string; uyari?: string }>, tamam: string, kapat = false) {
    setMesgul(true); setHata(null); setUyari(null); setBilgi(null);
    try {
      const s = (await is()) as { ok: boolean; hata?: string; uyari?: string };
      if (!s.ok) { setHata(s.hata ?? "İşlem yapılamadı."); return; }
      if (s.uyari) setUyari(s.uyari);
      setBilgi(tamam); setBolum(null); setMalikIslem(null);
      router.refresh();
      if (kapat && !s.uyari) setAcik(false);
    } catch { setHata("İşlem sırasında bir sorun oluştu. Tekrar deneyin."); } finally { setMesgul(false); }
  }

  const kaydetBilgi = (e: React.FormEvent) => {
    e.preventDefault();
    const m = Number(m2);
    if (!Number.isFinite(m) || m <= 0) { setHata("m² sıfırdan büyük bir sayı olmalı."); return; }
    const p = sayi(pay), q = sayi(payda);
    if ((p == null) !== (q == null)) { setHata("Hisse için pay ve payda birlikte girilmeli (ya da ikisi de boş)."); return; }
    void calistir(() => daireBilgiGuncelle({ daireId: d.daireId, m2: m, arsaPayi: p, arsaPayiPayda: q }), "Bilgiler kaydedildi.");
  };

  return (
    <>
      <Button type="button" variant="ghost" onClick={ac} aria-label={`${d.kod} bilgilerini düzenle`} title="Düzenle" data-testid="daire-duzenle" className="size-10 p-0 text-primary">
        <Pencil className="size-4" aria-hidden />
      </Button>
      <Pencere acik={acik} kapat={() => setAcik(false)} baslik={`${d.kod} bilgilerini düzenle`} testid="daire-duzenle-pencere">
        <div className="mt-3 max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          <p className="rounded-lg bg-primary-soft px-3 py-2 text-sm">Değişiklik yalnız bundan sonraki borçlandırmaları etkiler; geçmiş borçlar değişmez.</p>
          {hata && <p role="alert" data-testid="duzenle-hata" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{hata}</p>}
          {uyari && <p role="status" data-testid="duzenle-uyari" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{uyari}</p>}
          {bilgi && <p role="status" data-testid="duzenle-basari" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">{bilgi}</p>}

          <form onSubmit={kaydetBilgi} className="grid gap-3">
            <h3 className="text-sm font-semibold">Alan ve hisse</h3>
            <label className="text-sm">Alan (m²)<Input type="number" min={1} step={1} inputMode="numeric" value={m2} onChange={(e) => setM2(e.target.value)} data-testid="duzenle-m2" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">Hisse (pay)<Input type="number" min={0} step={1} inputMode="numeric" value={pay} onChange={(e) => setPay(e.target.value)} data-testid="duzenle-pay" /></label>
              <label className="text-sm">Payda<Input type="number" min={1} step={1} inputMode="numeric" value={payda} onChange={(e) => setPayda(e.target.value)} data-testid="duzenle-payda" /></label>
            </div>
            <p className="text-xs text-muted-foreground">Hisse tapudaki arsa payıdır (örn. 24/1000). Bilmiyorsanız boş bırakın.</p>
            <Button type="submit" disabled={mesgul} data-testid="duzenle-bilgi-kaydet">Alan ve hisseyi kaydet</Button>
          </form>

          <section className="grid gap-2 border-t border-border pt-4" aria-label="Malik">
            <h3 className="text-sm font-semibold">{liste.length > 1 ? "Malikler (hissedarlar)" : "Malik"}</h3>
            {liste.length === 0 && <p className="text-sm text-muted-foreground">{d.malikler.length ? d.malikler.join(", ") : "Malik kaydı yok"}</p>}
            <ul className="grid gap-1.5" data-testid="malik-listesi">
              {liste.map((m) => (
                <li key={m.kisiId} className="flex flex-wrap items-center gap-2 rounded-lg border border-border px-3 py-1.5" data-testid="malik-satir">
                  <span className="min-w-0 flex-1 break-words text-sm font-medium">{m.ad}</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => { setMalikIslem({ tur: "DEGISTIR", kisiId: m.kisiId, ad: m.ad }); setHata(null); }} data-testid="malik-degistir" aria-label={`${m.ad} kaydını değiştir`}>Değiştir</Button>
                  <Button type="button" variant="ghost" size="sm" disabled={liste.length < 2} title={liste.length < 2 ? "En az bir malik kalmalı" : undefined} onClick={() => { setMalikIslem({ tur: "CIKAR", kisiId: m.kisiId, ad: m.ad }); setBitis(d.bugun); setHata(null); }} data-testid="malik-cikar" aria-label={`${m.ad} kaydını çıkar`}>Çıkar</Button>
                </li>
              ))}
            </ul>
            {liste.length === 1 && <p className="text-xs text-muted-foreground">Tek malik olduğu için çıkarılamaz; en az bir malik kalmalı.</p>}
            {malikIslem?.tur === "DEGISTIR" && (
              <>
                <KisiFormu rol="MALIK" bugun={varsayilanBaslangic(d.bugun, d.malikBaslangic).tarih} ipucu={varsayilanBaslangic(d.bugun, d.malikBaslangic).ipucu} baslik={`Yeni malik (${malikIslem.ad} yerine)`} mesgul={mesgul}
                  onKaydet={(v) => void calistir(() => daireKisiDegistir({ daireId: d.daireId, rol: "MALIK", yeniKisi: { ad: v.ad, soyad: v.soyad, telefon: v.telefon }, baslangic: v.baslangic, degisenKisiId: malikIslem.kisiId }), "Malik güncellendi. Eski kayıt geçmişte kalır.")} />
                <Button type="button" variant="ghost" size="sm" onClick={() => setMalikIslem(null)}>Vazgeç</Button>
              </>
            )}
            {malikIslem?.tur === "EKLE" && (
              <>
                <KisiFormu rol="MALIK" bugun={d.bugun} baslik="Yeni hissedar (mevcut malikler kalır)" mesgul={mesgul}
                  onKaydet={(v) => void calistir(() => daireMalikEkle({ daireId: d.daireId, yeniKisi: { ad: v.ad, soyad: v.soyad, telefon: v.telefon }, baslangic: v.baslangic }), "Hissedar eklendi.")} />
                <Button type="button" variant="ghost" size="sm" onClick={() => setMalikIslem(null)}>Vazgeç</Button>
              </>
            )}
            {malikIslem?.tur === "CIKAR" && (
              <div className="grid gap-3 rounded-lg border border-border p-3" data-testid="malik-cikar-form">
                <p className="text-sm font-medium">{malikIslem.ad} maliklikten çıkarılsın mı?</p>
                <label className="text-sm">Çıkış tarihi<TarihAlani value={bitis} onChange={(e) => setBitis(e.target.value)} name="malik-bitis" /></label>
                <p className="text-xs text-muted-foreground">Kayıt silinmez, geçmişte kalır.</p>
                <Button type="button" disabled={mesgul || !bitis} onClick={() => void calistir(() => daireMalikCikar({ daireId: d.daireId, kisiId: malikIslem.kisiId, bitis }), "Malik çıkarıldı. Kayıt geçmişte kalır.")} data-testid="malik-cikar-onay">Çıkışı kaydet</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setMalikIslem(null)}>Vazgeç</Button>
              </div>
            )}
            {!malikIslem && liste.length > 0 && <Button type="button" variant="outline" onClick={() => { setMalikIslem({ tur: "EKLE" }); setHata(null); }} data-testid="hissedar-ekle">+ Hissedar ekle</Button>}
            {liste.length === 0 && bolum !== "MALIK" && <Button type="button" variant="outline" onClick={() => { setBolum("MALIK"); setHata(null); }} data-testid="malik-degistir">Malik ekle</Button>}
            {liste.length === 0 && bolum === "MALIK" && (
              <>
                <KisiFormu rol="MALIK" bugun={varsayilanBaslangic(d.bugun, d.malikBaslangic).tarih} ipucu={varsayilanBaslangic(d.bugun, d.malikBaslangic).ipucu} baslik="Yeni malik" mesgul={mesgul}
                  onKaydet={(v) => void calistir(() => daireKisiDegistir({ daireId: d.daireId, rol: "MALIK", yeniKisi: { ad: v.ad, soyad: v.soyad, telefon: v.telefon }, baslangic: v.baslangic }), "Malik güncellendi. Eski kayıt geçmişte kalır.")} />
                <Button type="button" variant="ghost" size="sm" onClick={() => setBolum(null)}>Vazgeç</Button>
              </>
            )}
          </section>

          <section className="grid gap-2 border-t border-border pt-4" aria-label="Kiracı">
            <h3 className="text-sm font-semibold">Kiracı</h3>
            <p className="text-sm text-muted-foreground">{d.kiraci ?? "Kiracı yok"}</p>
            {bolum !== "KIRACI" && <Button type="button" variant="outline" onClick={() => { setBolum("KIRACI"); setHata(null); }} data-testid="kiraci-degistir">{d.kiraci ? "Kiracıyı değiştir" : "Kiracı ekle"}</Button>}
            {bolum === "KIRACI" && (
              <>
                <KisiFormu rol="KIRACI" bugun={varsayilanBaslangic(d.bugun, d.kiraciBaslangic).tarih} ipucu={varsayilanBaslangic(d.bugun, d.kiraciBaslangic).ipucu} baslik={d.kiraci ? "Yeni kiracı (eski kiracı geçmişte kalır)" : "Yeni kiracı"} mesgul={mesgul}
                  onKaydet={(v) => void calistir(() => daireKisiDegistir({ daireId: d.daireId, rol: "KIRACI", yeniKisi: { ad: v.ad, soyad: v.soyad, telefon: v.telefon }, baslangic: v.baslangic }), "Kiracı kaydedildi.")} />
                <Button type="button" variant="ghost" size="sm" onClick={() => setBolum(null)}>Vazgeç</Button>
              </>
            )}
            {d.kiraci && bolum !== "CIKAR" && <Button type="button" variant="outline" onClick={() => { setBolum("CIKAR"); setHata(null); }} data-testid="kiraci-cikar">Kiracı çıktı</Button>}
            {d.kiraci && bolum === "CIKAR" && (
              <div className="grid gap-3 rounded-lg border border-border p-3">
                <label className="text-sm">Çıkış tarihi<TarihAlani value={bitis} onChange={(e) => setBitis(e.target.value)} name="kiraci-bitis" /></label>
                <p className="text-xs text-muted-foreground">Kiracı kaydı silinmez; geçmişte kalır.</p>
                <Button type="button" disabled={mesgul || !bitis} onClick={() => void calistir(() => daireKiraciCikar({ daireId: d.daireId, bitis }), "Kiracı çıkışı kaydedildi.")} data-testid="kiraci-cikar-onay">Çıkışı kaydet</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setBolum(null)}>Vazgeç</Button>
              </div>
            )}
          </section>
        </div>
        <div className="mt-5 flex justify-end"><Button type="button" variant="outline" onClick={() => setAcik(false)} data-testid="duzenle-kapat">Kapat</Button></div>
      </Pencere>
    </>
  );
}
