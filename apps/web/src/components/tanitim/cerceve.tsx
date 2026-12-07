// Ekran görüntüsü çerçeveleri (sahte demo verisi; public/tanitim/*.jpg).
import { cn } from "@/lib/utils";
import s from "./tanitim.module.css";

/* eslint-disable @next/next/no-img-element */
export function TarayiciCercevesi({ src, alt, className, egik = false, oncelik = false }: { src: string; alt: string; className?: string; egik?: boolean; oncelik?: boolean }) {
  return (
    <figure className={cn(s.cerceve, egik && s.egim, className)}>
      <div className={s.cubuk} aria-hidden><i /><i /><i /></div>
      <img src={src} alt={alt} width={1280} height={800} loading={oncelik ? "eager" : "lazy"} decoding="async" className="block h-auto w-full" />
    </figure>
  );
}

export function TelefonCercevesi({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <figure className={cn(s.telefon, "mx-auto w-[220px] sm:w-[250px]", className)}>
      <img src={src} alt={alt} width={780} height={1560} loading="lazy" decoding="async" className="h-auto w-full" />
    </figure>
  );
}
