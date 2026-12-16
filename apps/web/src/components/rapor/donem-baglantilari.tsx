"use client";
// Dönem düğmeleri (mizan/rapor "ay seçimi" düzeltmesi, 2026-12-01).
// 1) Hızlı art arda tıklamada sunucuya yalnız SON seçim gider (kısa bekleme). Önceden her tık ayrı sunucu isteğiydi;
//    düşük kaynaklı yayında (Render ücretsiz plan, 0,1 CPU) istekler birikip sunucu yanıt veremez hâle geliyordu.
// 2) Gezinme tam sayfa yüklemesiyle yapılır (istemci yönlendiricisi değil): yayın derlemesinde rapor sayfalarında
//    istemci geçişi bazen yanıt geldiği hâlde ekrana yansımıyordu (istek gidiyor, ekran değişmiyor, kullanıcı tekrar tıklıyor).
//    Sunucu önbelleği (surum-onbellek) sayesinde tam sayfa yüklemesi ucuzdur.
import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const BEKLEME_MS = 250;

export function DonemBaglantilari({ secenekler, aktif }: { secenekler: { v: string; ad: string; href: string }[]; aktif: string }) {
  const [secili, setSecili] = React.useState(aktif);
  const [bekleyen, setBekleyen] = React.useState(false);
  const zamanlayici = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => { setSecili(aktif); setBekleyen(false); }, [aktif]);
  React.useEffect(() => {
    // Geri tuşuyla önbellekten (bfcache) dönüldüğünde dönen simge kalmasın.
    const goster = (e: PageTransitionEvent) => { if (e.persisted) { setSecili(aktif); setBekleyen(false); } };
    window.addEventListener("pageshow", goster);
    return () => { window.removeEventListener("pageshow", goster); if (zamanlayici.current) clearTimeout(zamanlayici.current); };
  }, [aktif]);

  function tikla(e: React.MouseEvent<HTMLAnchorElement>, v: string, href: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // yeni sekme vb. tarayıcıya kalsın
    e.preventDefault();
    setSecili(v);
    if (zamanlayici.current) clearTimeout(zamanlayici.current);
    if (v === aktif) { setBekleyen(false); return; } // zaten bu dönemdeyiz: istek yok
    setBekleyen(true);
    zamanlayici.current = setTimeout(() => window.location.assign(href), BEKLEME_MS);
  }

  return (
    <nav aria-label="Dönem" aria-busy={bekleyen || undefined} className="inline-flex flex-wrap items-center gap-1 self-start rounded-lg bg-muted p-1">
      {secenekler.map((d) => (
        <a key={d.v} href={d.href} onClick={(e) => tikla(e, d.v, d.href)} aria-current={d.v === secili ? "page" : undefined} data-testid={`donem-${d.v}`}
          className={cn("flex h-10 items-center rounded-md px-4 text-sm font-medium", d.v === secili ? "bg-card shadow-card" : "text-muted-foreground hover:text-foreground")}>{d.ad}</a>
      ))}
      {bekleyen && <Loader2 className="mx-2 size-4 animate-spin text-muted-foreground" aria-label="Rapor yükleniyor" data-testid="donem-yukleniyor" />}
    </nav>
  );
}
