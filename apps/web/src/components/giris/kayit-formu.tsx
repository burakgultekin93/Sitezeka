"use client";
// F1: kayıt formu -> POST /api/kayit. Doğrulama sunucuda (kimlik.ts); burada yalnız anlık yardım (şifre gücü) ve hata gösterimi.
import * as React from "react";
import Link from "next/link";
import { AlertCircle, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Alanlar = Record<string, string>;

/** Yalnız gösterge (sunucu kuralı: kimlik.ts / sifre.ts geçerlidir). 0-4. */
export function sifreGucu(s: string): { puan: number; etiket: string; kosullar: { ok: boolean; metin: string }[] } {
  const kosullar = [
    { ok: s.length >= 10, metin: "En az 10 karakter" },
    { ok: /\p{L}/u.test(s), metin: "En az bir harf" },
    { ok: /\d/.test(s), metin: "En az bir rakam" },
    { ok: new Set(s).size >= 6 && s.length >= 12, metin: "12+ karakter ve çeşitli (daha güçlü)" },
  ];
  const puan = s.length === 0 ? 0 : kosullar.filter((k) => k.ok).length;
  return { puan, etiket: ["", "Zayıf", "Zayıf", "İyi", "Güçlü"][puan]!, kosullar };
}
const RENK = ["bg-border", "bg-danger", "bg-warning", "bg-success", "bg-success"];

export function KayitFormu({ plan, donem }: { plan?: string; donem?: string }) {
  const [ad, setAd] = React.useState("");
  const [eposta, setEposta] = React.useState("");
  const [telefon, setTelefon] = React.useState("");
  const [sifre, setSifre] = React.useState("");
  const [goster, setGoster] = React.useState(false);
  const [kvkk, setKvkk] = React.useState(false);
  const [kosul, setKosul] = React.useState(false);
  const [alanlar, setAlanlar] = React.useState<Alanlar>({});
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, setBekliyor] = React.useState(false);
  const gucu = sifreGucu(sifre);

  const gonder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (bekliyor) return;
    setHata(null); setAlanlar({});
    const hal = new FormData(e.currentTarget);
    const yerel: Alanlar = {};
    if (ad.trim().length < 2) yerel.ad = "Adınızı ve soyadınızı yazın.";
    if (!/^\S+@\S+\.\S+$/.test(eposta.trim())) yerel.eposta = "Geçerli bir e-posta adresi yazın.";
    if (sifre.length < 10) yerel.sifre = "Şifre en az 10 karakter olmalı.";
    if (!kvkk) yerel.kvkkOnay = "KVKK aydınlatma metnini okuyup onaylamanız gerekir.";
    if (!kosul) yerel.kosulOnay = "Kullanım koşullarını onaylamanız gerekir.";
    if (Object.keys(yerel).length) { setAlanlar(yerel); setHata("Lütfen işaretli alanları düzeltin."); return; }
    setBekliyor(true);
    try {
      const r = await fetch("/api/kayit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ad, eposta, telefon, sifre, kvkkOnay: kvkk, kosulOnay: kosul, web_sitesi: String(hal.get("web_sitesi") ?? "") }),
      });
      const j = (await r.json().catch(() => null)) as { ok?: boolean; hata?: string; alanlar?: Alanlar; yonlendir?: string } | null;
      if (r.ok && j?.ok) { window.location.assign(j.yonlendir ?? "/kurulum"); return; }
      setAlanlar(j?.alanlar ?? {});
      setHata(j?.hata ?? "Kayıt tamamlanamadı. Lütfen tekrar deneyin.");
    } catch { setHata("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin."); }
    setBekliyor(false);
  };

  const Hata = ({ k }: { k: string }) => alanlar[k] ? <p id={`${k}-hata`} className="text-sm font-medium text-warning-text" data-testid={`hata-${k}`}>{alanlar[k]}</p> : null;
  const gecersiz = (k: string) => (alanlar[k] ? { "aria-invalid": true, "aria-describedby": `${k}-hata` } : {});

  return (
    <form onSubmit={gonder} noValidate className="grid gap-4" data-testid="kayit-formu" data-plan={plan} data-donem={donem}>
      <div className="grid gap-1.5">
        <label htmlFor="ad" className="text-sm font-medium">Ad soyad</label>
        <Input id="ad" name="ad" autoComplete="name" value={ad} onChange={(e) => setAd(e.target.value)} className="h-12 text-base" {...gecersiz("ad")} />
        <Hata k="ad" />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="eposta" className="text-sm font-medium">E-posta</label>
        <Input id="eposta" name="eposta" type="email" inputMode="email" autoComplete="email" value={eposta} onChange={(e) => setEposta(e.target.value)} className="h-12 text-base" {...gecersiz("eposta")} />
        <Hata k="eposta" />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="telefon" className="text-sm font-medium">Telefon <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></label>
        <Input id="telefon" name="telefon" type="tel" inputMode="tel" autoComplete="tel" placeholder="0555 000 00 00" value={telefon} onChange={(e) => setTelefon(e.target.value)} className="h-12 text-base" {...gecersiz("telefon")} />
        <Hata k="telefon" />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="sifre" className="text-sm font-medium">Şifre</label>
        <div className="relative">
          <Input id="sifre" name="sifre" type={goster ? "text" : "password"} autoComplete="new-password" value={sifre} onChange={(e) => setSifre(e.target.value)} className="h-12 pr-12 text-base" aria-describedby="sifre-guc" {...gecersiz("sifre")} />
          <button type="button" onClick={() => setGoster((g) => !g)} aria-label={goster ? "Şifreyi gizle" : "Şifreyi göster"} aria-pressed={goster} className="absolute right-0 top-0 flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted">
            {goster ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </div>
        <Hata k="sifre" />
        <div id="sifre-guc" data-testid="sifre-guc" data-puan={gucu.puan}>
          <div className="flex gap-1" aria-hidden>{[1, 2, 3, 4].map((i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", gucu.puan >= i ? RENK[gucu.puan] : "bg-border")} />)}</div>
          <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">{gucu.puan ? `Şifre gücü: ${gucu.etiket}` : "En az 10 karakter; harf ve rakam içermeli."}</p>
          {sifre && <ul className="mt-1 grid gap-0.5 text-xs">{gucu.kosullar.map((k) => <li key={k.metin} className={cn("flex items-center gap-1.5", k.ok ? "text-success-text" : "text-muted-foreground")}><Check className={cn("size-3", !k.ok && "opacity-30")} aria-hidden />{k.metin}</li>)}</ul>}
        </div>
      </div>

      {/* Honeypot: insan görmez, ekran okuyucu atlar. Botlar doldurursa kayıt sessizce reddedilir. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="web_sitesi">Web siteniz (boş bırakın)</label>
        <input id="web_sitesi" name="web_sitesi" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className="grid gap-3 rounded-xl border border-border bg-muted/50 p-3">
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={kvkk} onChange={(e) => setKvkk(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]" data-testid="kvkk-onay" {...gecersiz("kvkkOnay")} />
          <span><Link href="/yasal/kvkk" target="_blank" className="font-medium text-primary underline">KVKK aydınlatma metnini</Link> okudum.</span>
        </label>
        <Hata k="kvkkOnay" />
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={kosul} onChange={(e) => setKosul(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]" data-testid="kosul-onay" {...gecersiz("kosulOnay")} />
          <span><Link href="/yasal/kullanim-kosullari" target="_blank" className="font-medium text-primary underline">Kullanım koşullarını</Link> ve <Link href="/yasal/mesafeli-satis" target="_blank" className="font-medium text-primary underline">mesafeli satış ve ön bilgilendirme metnini</Link> okudum, kabul ediyorum.</span>
        </label>
        <Hata k="kosulOnay" />
      </div>

      {hata && <p role="alert" data-testid="kayit-hata" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      <Button type="submit" className="h-12 w-full text-base" disabled={bekliyor}>{bekliyor ? <><Loader2 className="animate-spin" aria-hidden /> Hesabınız açılıyor</> : "Hesap oluştur ve başla"}</Button>
    </form>
  );
}
