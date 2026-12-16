// Ekran görüntüsü çerçeveleri (sahte demo verisi; public/tanitim/*.jpg).
import { cn } from "@/lib/utils";
import s from "./tanitim.module.css";

/* eslint-disable @next/next/no-img-element */
export function TarayiciCercevesi({ src, alt, className, egik = false, oncelik = false }: { src: string; alt: string; className?: string; egik?: boolean; oncelik?: boolean }) {
  return (
    <figure className={cn(s.cerceve, egik && s.egim, className)}>
      <div className={s.cubuk} aria-hidden><i /><i /><i /></div>
      <div className="relative">
        <img src={src} alt={alt} width={1280} height={800} loading={oncelik ? "eager" : "lazy"} decoding="async" className="block h-auto w-full" />
        <span aria-hidden className="pointer-events-none absolute left-[72%] top-[2%] flex h-[4.6%] w-[11.2%] items-center justify-center rounded-full border border-[#0b2149]/15 bg-white text-[clamp(6px,0.9vw,11px)] font-semibold text-[#33496f]">Örnek veri</span>
      </div>
    </figure>
  );
}

export function TelefonCercevesi({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <figure className={cn(s.telefon, "mx-auto w-[220px] sm:w-[250px]", className)}>
      <div className="relative">
        <img src={src} alt={alt} width={780} height={1560} loading="lazy" decoding="async" className="h-auto w-full" />
        <span aria-hidden className="pointer-events-none absolute left-[63.5%] top-[2.4%] flex h-[3.2%] w-[33%] items-center justify-center rounded-full border border-[#0b2149]/15 bg-white text-[9px] font-semibold text-[#33496f]">Örnek veri</span>
      </div>
    </figure>
  );
}
