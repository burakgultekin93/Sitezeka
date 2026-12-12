"use client";
// KY-F: /ayarlar/kullanicilar. Liste + ekle + rol + izin anahtarları + pasifleştir. Yetki kararı sunucuda (kullanici.yonet); burada yalnız gösterim.
import * as React from "react";
import { AlertCircle, CheckCircle2, ChevronLeft, Copy, Lock, MessageCircle, ShieldCheck, UserPlus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { BosDurum } from "@/components/bos-durum";
import { ROL_PAKETI, IZIN_ACIKLAMA } from "@/lib/yetki-paket";
import { kullaniciAktiflestir, kullaniciEkle, kullaniciIzinDegistir, kullaniciIzinleri, kullaniciListele, kullaniciPasiflestir, kullaniciRolAta, kullaniciSifreBelirle } from "@/lib/veri/kullanici-actions";
import type { IzinSatiri, KullaniciOzet } from "@/lib/veri/kullanici-yonetim";
import type { Rol } from "@/lib/oturum-imza";

const ROL_ADI: Record<string, string> = { YONETICI: "Yönetici", KULLANICI: "Kullanıcı (personel)", DENETCI: "Denetçi", KURUL_UYESI: "Kurul üyesi", SAKIN: "Sakin" };
const ROL_NOT: Record<string, string> = {
  YONETICI: "Tüm izinlere sahiptir; ayarları, kullanıcıları ve onayları yönetir. Yalnız bu sitede geçerlidir.",
  KULLANICI: "Kayıt girer, düzeltme talep eder; onay ve ayar işlemleri yöneticide kalır.",
  DENETCI: "Yalnız görüntüler; hiçbir kaydı değiştiremez.",
  KURUL_UYESI: "Raporları ve genel kurul ekranını görür.",
};
const ATANABILIR: Rol[] = ["YONETICI", "KULLANICI", "DENETCI", "KURUL_UYESI"];
const baslangic = (ad: string) => ad.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]!.toLocaleUpperCase("tr")).join("");

export function KullaniciPaneli({ ilk, smsAktif = false, uygulamaUrl = "", siteAd = "" }: { ilk: KullaniciOzet[]; smsAktif?: boolean; uygulamaUrl?: string; siteAd?: string }) {
  const [liste, setListe] = React.useState<KullaniciOzet[]>(ilk);
  const [seciliId, setSeciliId] = React.useState<string | null>(null);
  const [ekleAcik, setEkleAcik] = React.useState(false);
  const [bilgi, setBilgi] = React.useState<string | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);

  const yenile = React.useCallback(async () => { const r = await kullaniciListele(); if (r.ok) setListe(r.kullanicilar); else setHata(r.hata); }, []);
  const secili = liste.find((k) => k.id === seciliId) ?? null;

  return (
    <div className="space-y-4" data-testid="kullanici-paneli">
      <Card className="flex items-start gap-3 border-accent/30 bg-accent-soft p-4 text-sm" role="note">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
        <p>Her rolün hazır bir <strong>izin paketi</strong> vardır. Bir kişi için tek tek izin açıp kapatabilirsiniz; paketten ayrılan izinler <strong>“özel”</strong> etiketiyle işaretlenir. Her değişiklik denetim izine yazılır. {smsAktif ? "" : "Giriş bilgisini kişiye siz iletirsiniz (SMS henüz bağlı değil)."}</p>
      </Card>
      {bilgi && <p role="status" data-testid="kullanici-bilgi" className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm text-success-text"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />{bilgi}</p>}
      {hata && <p role="alert" data-testid="kullanici-hata" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}

      <div className={`flex flex-wrap items-center justify-between gap-2 ${secili ? "hidden lg:flex" : ""}`}>
        <p className="text-sm text-muted-foreground" data-testid="kullanici-sayi">{liste.length} kullanıcı · {liste.filter((k) => k.aktif).length} aktif</p>
        <Button data-testid="kullanici-ekle" onClick={() => { setEkleAcik(true); setBilgi(null); setHata(null); }}><UserPlus aria-hidden /> Kullanıcı ekle</Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className={secili ? "hidden lg:block" : ""}>
          {liste.length === 0 ? (
            <BosDurum ikon={Users} baslik="Henüz kullanıcı yok" aciklama="Muhasebe yardımcınızı ya da denetçinizi ekleyin; kim neyi yapabilir siz belirlersiniz." />
          ) : (
            <ul className="space-y-2" aria-label="Kullanıcılar" data-testid="kullanici-listesi">
              {liste.map((k) => (
                <li key={k.id}>
                  <button type="button" onClick={() => { setSeciliId(k.id); setBilgi(null); setHata(null); }} aria-pressed={k.id === seciliId} data-testid="kullanici-satir" data-ad={k.ad} data-aktif={k.aktif}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-[var(--radius-card)] border bg-card p-3 text-left transition-colors hover:bg-muted ${k.id === seciliId ? "border-primary ring-1 ring-primary" : "border-border"} ${k.aktif ? "" : "opacity-70"}`}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary" aria-hidden>{baslangic(k.ad)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="truncate font-medium">{k.ad}</span>{k.kendisi && <Badge tone="neutral">Siz</Badge>}</span>
                      <span className="block text-sm text-muted-foreground tabular-nums">{k.telefonMaskeli}</span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        {k.roller.map((r) => <Badge key={r} tone={r === "YONETICI" ? "primary" : "neutral"}>{ROL_ADI[r] ?? r}</Badge>)}
                        {k.ozelIzinler.length > 0 && <Badge tone="accent">{k.ozelIzinler.length} özel izin</Badge>}
                        <Badge tone={k.aktif ? "success" : "warning"}>{k.aktif ? "Aktif" : "Pasif"}</Badge>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={secili ? "" : "hidden lg:block"}>
          {secili ? (
            <Detay key={secili.id} k={secili} girisUrl={girisAdresi(uygulamaUrl)} geri={() => setSeciliId(null)} yenile={yenile} bildir={(b, h) => { setBilgi(b); setHata(h); }} />
          ) : (
            <div className="hidden rounded-[var(--radius-card)] border border-dashed border-border p-10 text-center text-sm text-muted-foreground lg:block">İzinleri görmek için bir kullanıcı seçin.</div>
          )}
        </div>
      </div>

      <Pencere acik={ekleAcik} kapat={() => setEkleAcik(false)} baslik="Kullanıcı ekle" testid="kullanici-ekle-pencere">
        {ekleAcik && <EkleFormu siteAd={siteAd} smsAktif={smsAktif} girisUrl={girisAdresi(uygulamaUrl)} kapat={() => setEkleAcik(false)} bitti={async (id) => { await yenile(); setSeciliId(id); }} />}
      </Pencere>
    </div>
  );
}

/** Şifre ile giriş sekmesine götüren adres. UYGULAMA_URL boşsa tarayıcının adresi kullanılır. */
function girisAdresi(uygulamaUrl: string): string {
  const kok = uygulamaUrl || (typeof window !== "undefined" ? window.location.origin : "");
  return `${kok}/giris?yol=sifre`;
}

type Paylas = { ad: string; kimlik: string; sifre: string };

/** Giriş bilgisini paylaşma kartı: şifre yalnız burada, bir kez gösterilir; kapatılınca bir daha görünmez. */
function PaylasKarti({ p, girisUrl, kapat }: { p: Paylas; girisUrl: string; kapat: () => void }) {
  const [kopyalandi, setKopyalandi] = React.useState(false);
  const metin = `Merhaba ${p.ad}, site yönetim sistemine giriş bilgileriniz:\nGiriş adresi: ${girisUrl}\nKullanıcı: ${p.kimlik}\nGeçici şifre: ${p.sifre}\nİlk girişte kendi şifrenizi belirleyeceksiniz.`;
  const kopyala = async () => { try { await navigator.clipboard.writeText(metin); setKopyalandi(true); } catch { setKopyalandi(false); } };
  return (
    <div className="space-y-3" data-testid="paylas-karti">
      <p role="status" className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm text-success-text"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /><span><strong>{p.ad}</strong> için giriş bilgisi hazır. Aşağıdaki bilgiyi kişiye iletin.</span></p>
      <h3 className="text-sm font-semibold">Giriş bilgilerini paylaş</h3>
      <pre className="whitespace-pre-wrap break-words rounded-lg bg-muted p-3 text-sm" data-testid="paylas-metin">{metin}</pre>
      <p className="text-xs text-muted-foreground">Geçici şifre yalnız bu kartta görünür. Kartı kapatınca bir daha gösterilmez.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" data-testid="paylas-kopyala" onClick={kopyala}><Copy aria-hidden /> {kopyalandi ? "Kopyalandı" : "Kopyala"}</Button>
        <a data-testid="paylas-whatsapp" href={`https://wa.me/?text=${encodeURIComponent(metin)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted"><MessageCircle className="size-4" aria-hidden /> WhatsApp ile gönder</a>
      </div>
      <div className="flex justify-end"><Button type="button" data-testid="paylas-kapat" onClick={kapat}>Kapat</Button></div>
    </div>
  );
}

function EkleFormu({ siteAd, smsAktif, girisUrl, kapat, bitti }: { siteAd: string; smsAktif: boolean; girisUrl: string; kapat: () => void; bitti: (id: string) => Promise<void> }) {
  const [ad, setAd] = React.useState("");
  const [telefon, setTelefon] = React.useState("");
  const [eposta, setEposta] = React.useState("");
  const [rol, setRol] = React.useState<Rol>("KULLANICI");
  const [girisEposta, setGirisEposta] = React.useState("");
  const [geciciSifre, setGeciciSifre] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [mevcut, setMevcut] = React.useState(false);
  const [kod, setKod] = React.useState<{ kod: string; ad: string } | null>(null);
  const [paylas, setPaylas] = React.useState<Paylas | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const paket = ROL_PAKETI[rol];

  function gonder(e: React.FormEvent) {
    e.preventDefault();
    if (!ad.trim()) return setHata("Ad soyad yazın.");
    if (!telefon.trim()) return setHata(smsAktif ? "Telefon numarasını yazın; giriş kodu bu numaraya gelir." : "Telefon numarasını yazın; kişi bu numarayla girer.");
    if (!smsAktif && geciciSifre) { // boşsa sunucu karar verir: telefon başka sitede kayıtlıysa şifre gerekmez
      if (geciciSifre.length < 8) return setHata("Geçici şifre en az 8 karakter olmalı.");
      if (!/\p{L}/u.test(geciciSifre) || !/\d/.test(geciciSifre)) return setHata("Geçici şifre en az bir harf ve bir rakam içermeli.");
    }
    setHata(null);
    basla(async () => {
      const r = await kullaniciEkle({ ad: ad.trim(), telefon: telefon.trim(), eposta: eposta.trim() || undefined, rol, girisEposta: girisEposta.trim() || undefined, geciciSifre: geciciSifre || undefined });
      if (!r.ok) return setHata(r.hata);
      if (r.mevcutHesap) setMevcut(true);
      else if (smsAktif) setKod({ kod: r.davetKodu, ad: r.kullanici.ad });
      else setPaylas({ ad: r.kullanici.ad, kimlik: girisEposta.trim() || telefon.trim(), sifre: geciciSifre });
      await bitti(r.kullanici.id);
    });
  }
  if (mevcut) {
    return (
      <div className="mt-3 space-y-4" data-testid="mevcut-hesap-sonuc">
        <p role="status" className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm text-success-text"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />Mevcut hesaba bu site için yetki verildi; şifresi değişmedi.</p>
        <div className="flex justify-end"><Button onClick={kapat}>Tamam</Button></div>
      </div>
    );
  }
  if (paylas) return <div className="mt-3"><PaylasKarti p={paylas} girisUrl={girisUrl} kapat={() => { setPaylas(null); kapat(); }} /></div>;
  if (kod) {
    return (
      <div className="mt-3 space-y-4" data-testid="davet-sonuc">
        <p role="status" className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm text-success-text"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /><span><strong>{kod.ad}</strong> eklendi. Giriş ekranında telefon numarasıyla kod isteyerek girer.</span></p>
        <p className="rounded-lg bg-muted p-3 text-sm" data-testid="davet-kodu">{kod.kod}<br /><span className="text-muted-foreground">Gerçek SMS gönderilmedi.</span></p>
        <div className="flex justify-end"><Button onClick={kapat}>Tamam</Button></div>
      </div>
    );
  }
  return (
    <form onSubmit={gonder} className="mt-3 max-h-[72vh] space-y-3 overflow-y-auto pr-1" noValidate>
      {siteAd && <p className="rounded-lg bg-muted px-3 py-2 text-sm" data-testid="ku-site">Eklenecek site: <strong>{siteAd}</strong></p>}
      {!smsAktif && <p className="rounded-lg bg-accent-soft p-3 text-sm" data-testid="sms-yok-not">SMS henüz bağlı değil: kişi telefon (ya da e-posta) + geçici şifreyle girer, ilk girişte kendi şifresini belirler.</p>}
      <div className="space-y-1"><label htmlFor="ku-ad" className="text-sm font-medium">Ad soyad</label><Input id="ku-ad" data-testid="ku-ad" value={ad} onChange={(e) => setAd(e.target.value)} autoComplete="off" /></div>
      <div className="space-y-1"><label htmlFor="ku-tel" className="text-sm font-medium">Telefon</label><Input id="ku-tel" data-testid="ku-telefon" inputMode="tel" placeholder="0555 000 00 00" value={telefon} onChange={(e) => setTelefon(e.target.value)} autoComplete="off" /></div>
      <div className="space-y-1"><label htmlFor="ku-eposta" className="text-sm font-medium">E-posta <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></label><Input id="ku-eposta" data-testid="ku-eposta" type="email" value={eposta} onChange={(e) => setEposta(e.target.value)} autoComplete="off" /></div>
      <div className="space-y-1"><label htmlFor="ku-giris-eposta" className="text-sm font-medium">Giriş e-postası <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></label><Input id="ku-giris-eposta" data-testid="ku-giris-eposta" type="email" value={girisEposta} onChange={(e) => setGirisEposta(e.target.value)} autoComplete="off" /></div>
      <div className="space-y-1"><label htmlFor="ku-gecici" className="text-sm font-medium">Geçici şifre <span className="font-normal text-muted-foreground">{smsAktif ? "(isteğe bağlı, en az 8 karakter)" : "(zorunlu, en az 8 karakter; harf ve rakam)"}</span></label><Input id="ku-gecici" data-testid="ku-gecici-sifre" type="text" value={geciciSifre} onChange={(e) => setGeciciSifre(e.target.value)} autoComplete="off" /><p className="text-xs text-muted-foreground">Kişi ilk girişte kendi şifresini belirler. Kayıttan sonra açılan kartta paylaşabilirsiniz; sistem şifreyi bir daha göstermez.</p></div>
      <div className="space-y-1">
        <label htmlFor="ku-rol" className="text-sm font-medium">Rol</label>
        <select id="ku-rol" data-testid="ku-rol" value={rol} onChange={(e) => setRol(e.target.value as Rol)} className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm">
          {ATANABILIR.map((r) => <option key={r} value={r}>{ROL_ADI[r]}</option>)}
        </select>
        <p className="text-xs text-muted-foreground">{ROL_NOT[rol]}</p>
      </div>
      <div className="rounded-lg bg-muted p-3 text-sm" data-testid="paket-onizleme">
        <p className="mb-1 text-xs font-medium text-muted-foreground">Bu rol şunları yapabilir</p>
        {paket.length === 0 ? <p>Hiçbir izin yok.</p> : <ul className="list-disc pl-5">{paket.map((i) => <li key={i}>{IZIN_ACIKLAMA[i]}</li>)}</ul>}
      </div>
      {hata && <p role="alert" data-testid="ku-hata" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" onClick={kapat}>Vazgeç</Button><Button type="submit" data-testid="ku-kaydet" disabled={bekliyor}>{bekliyor ? "Ekleniyor…" : "Ekle"}</Button></div>
    </form>
  );
}

function Detay({ k, girisUrl, geri, yenile, bildir }: { k: KullaniciOzet; girisUrl: string; geri: () => void; yenile: () => Promise<void>; bildir: (bilgi: string | null, hata: string | null) => void }) {
  const [izinler, setIzinler] = React.useState<IzinSatiri[] | null>(null);
  const [yukHata, setYukHata] = React.useState<string | null>(null);
  const [mesgul, basla] = React.useTransition();
  const yonetici = k.roller.includes("YONETICI");

  const yukle = React.useCallback(async () => { const r = await kullaniciIzinleri(k.id); if (r.ok) { setIzinler(r.izinler); setYukHata(null); } else setYukHata(r.hata); }, [k.id]);
  React.useEffect(() => { void yukle(); }, [yukle, k.etkinIzinler.join("|")]);

  const calistir = (f: () => Promise<{ ok: boolean } & { hata?: string }>, basari: string) => basla(async () => {
    const r = await f();
    if (!r.ok) { bildir(null, r.hata ?? "İşlem yapılamadı."); return; }
    bildir(basari, null);
    await Promise.all([yenile(), yukle()]);
  });
  const anahtar = (s: IzinSatiri) => calistir(() => kullaniciIzinDegistir(k.id, s.izin, s.etkin ? "KALDIR" : "VER"), `${k.ad}: “${IZIN_ACIKLAMA[s.izin]}” ${s.etkin ? "kapatıldı" : "açıldı"}.`);

  return (
    <Card className="space-y-5 p-4 sm:p-5" data-testid="kullanici-detay" data-ad={k.ad}>
      <div>
        <button type="button" onClick={geri} className="mb-2 inline-flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground lg:hidden"><ChevronLeft className="size-4" aria-hidden /> Listeye dön</button>
        <h2 className="text-lg font-semibold">{k.ad}</h2>
        <p className="text-sm text-muted-foreground tabular-nums">{k.telefonMaskeli}{k.eposta ? ` · ${k.eposta}` : ""}</p>
      </div>

      <div className="space-y-1">
        <label htmlFor="rol-sec" className="text-sm font-medium">Rol</label>
        <select id="rol-sec" data-testid="rol-sec" value={k.roller[0] ?? "KULLANICI"} disabled={mesgul || k.kendisi}
          onChange={(e) => {
            const yeniRol = e.target.value as Rol;
            if (yonetici && yeniRol !== "YONETICI" && !window.confirm(`${k.ad} yöneticilikten alınsın mı? Yönetici izinlerini kaybeder.`)) return;
            if (!yonetici && yeniRol === "YONETICI" && !window.confirm(`${k.ad} bu sitenin yöneticisi yapılsın mı? Tüm izinleri alır (yalnız bu sitede).`)) return;
            calistir(() => kullaniciRolAta(k.id, yeniRol), `${k.ad} artık ${ROL_ADI[yeniRol]}.`);
          }} className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm disabled:opacity-60">
          {ATANABILIR.map((r) => <option key={r} value={r}>{ROL_ADI[r]}</option>)}
        </select>
        <p className="text-xs text-muted-foreground">{k.kendisi && yonetici ? "Kendi yöneticiliğinizi kaldıramazsınız; bunu başka bir yönetici yapabilir." : ROL_NOT[k.roller[0] ?? ""] ?? ""}</p>
      </div>

      {yonetici ? (
        <p className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm" data-testid="yonetici-not"><Lock className="mt-0.5 size-4 shrink-0" aria-hidden />Yönetici tüm izinlere sahiptir; kapatılamaz.</p>
      ) : (
        <>
          <div>
            <h3 className="mb-2 text-sm font-semibold">İzinler</h3>
            {yukHata && <p role="alert" className="rounded-lg bg-warning-soft p-3 text-sm text-warning-text">{yukHata}</p>}
            {!izinler && !yukHata && <div role="status" aria-label="İzinler yükleniyor" className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded bg-muted" />)}</div>}
            {izinler && (
              <ul className="divide-y divide-border rounded-lg border border-border" data-testid="izin-listesi">
                {izinler.map((s) => (
                  <li key={s.izin} className="flex items-center gap-3 p-3" data-testid="izin-satir" data-izin={s.izin} data-etkin={s.etkin}>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium" id={`iz-${s.izin}`}>{s.aciklama}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                        <span className="font-mono">{s.izin}</span>
                        {s.ozel && <Badge tone="accent" data-testid="ozel-rozet">Özel: {s.ozel === "VER" ? "eklendi" : "kaldırıldı"}</Badge>}
                        {!s.degistirilebilir && <span className="inline-flex items-center gap-1"><Lock className="size-3" aria-hidden />Yalnız yönetici</span>}
                      </p>
                    </div>
                    <button type="button" role="switch" aria-checked={s.etkin} aria-labelledby={`iz-${s.izin}`} disabled={!s.degistirilebilir || mesgul} onClick={() => anahtar(s)} data-testid="izin-anahtar"
                      className={`relative inline-flex h-11 w-14 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${s.etkin ? "bg-primary" : "bg-border"}`}>
                      <span className={`inline-block size-6 rounded-full bg-white shadow transition-transform ${s.etkin ? "translate-x-[1.75rem]" : "translate-x-1"}`} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">{k.aktif ? "Pasifleştirirseniz giriş yapamaz; kayıtları ve geçmişi silinmez." : "Bu kullanıcı pasif; giriş yapamıyor."}</p>
            {k.aktif
              ? <Button variant="outline" data-testid="pasiflestir" disabled={mesgul || k.kendisi} onClick={() => calistir(() => kullaniciPasiflestir(k.id), `${k.ad} pasifleştirildi.`)}>Pasifleştir</Button>
              : <Button data-testid="aktiflestir" disabled={mesgul} onClick={() => calistir(() => kullaniciAktiflestir(k.id), `${k.ad} yeniden aktif.`)}>Aktifleştir</Button>}
          </div>
        </>
      )}
      {!k.kendisi && <SifreBolumu k={k} girisUrl={girisUrl} yenile={yenile} bildir={bildir} />}
    </Card>
  );
}

function SifreBolumu({ k, girisUrl, yenile, bildir }: { k: KullaniciOzet; girisUrl: string; yenile: () => Promise<void>; bildir: (bilgi: string | null, hata: string | null) => void }) {
  const [girisEposta, setGirisEposta] = React.useState("");
  const [gecici, setGecici] = React.useState("");
  const [mesgul, basla] = React.useTransition();
  const [paylas, setPaylas] = React.useState<Paylas | null>(null);
  function kaydet(e: React.FormEvent) {
    e.preventDefault();
    basla(async () => {
      const r = await kullaniciSifreBelirle(k.id, { girisEposta: girisEposta.trim() || undefined, geciciSifre: gecici || undefined });
      if (!r.ok) { bildir(null, r.hata); return; }
      if (gecici) setPaylas({ ad: k.ad, kimlik: girisEposta.trim() || "kayıtlı telefon numaranız", sifre: gecici });
      setGecici(""); setGirisEposta("");
      bildir(`${k.ad}: giriş bilgisi kaydedildi${gecici ? "; ilk girişte şifresini değiştirecek" : ""}.`, null);
      await yenile();
    });
  }
  return (
    <form onSubmit={kaydet} className="space-y-3 border-t border-border pt-4" data-testid="sifre-bolumu" noValidate>
      <h3 className="text-sm font-semibold">Şifre ile giriş</h3>
      {paylas && <div className="rounded-lg border border-border p-3"><PaylasKarti p={paylas} girisUrl={girisUrl} kapat={() => setPaylas(null)} /></div>}
      <p className="text-xs text-muted-foreground" data-testid="sifre-durum">{k.sifreVar ? `Şifresi var${k.girisEpostaMaskeli ? ` · giriş e-postası ${k.girisEpostaMaskeli}` : ""}${k.sifreDegistirmeli ? " · ilk girişte değiştirecek" : ""}.` : "Şifresi yok; yalnız telefon + kodla girer; kod için SMS gerekir. Geçici şifre vererek şifreyle girmesini sağlayın."}</p>
      <div className="space-y-1"><label htmlFor="sb-eposta" className="text-sm font-medium">Giriş e-postası</label><Input id="sb-eposta" data-testid="sb-eposta" type="email" value={girisEposta} onChange={(e) => setGirisEposta(e.target.value)} autoComplete="off" /></div>
      <div className="space-y-1"><label htmlFor="sb-gecici" className="text-sm font-medium">Yeni geçici şifre</label><Input id="sb-gecici" data-testid="sb-gecici" type="text" value={gecici} onChange={(e) => setGecici(e.target.value)} autoComplete="off" /></div>
      <div className="flex justify-end"><Button type="submit" variant="outline" data-testid="sb-kaydet" disabled={mesgul || (!gecici && !girisEposta.trim())}>{mesgul ? "Kaydediliyor…" : "Kaydet"}</Button></div>
    </form>
  );
}
