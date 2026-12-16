"use client";
import * as React from "react";
import { ChevronLeft, Copy, MessageCircle, Phone } from "lucide-react";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { Badge } from "@/components/ui/badge";
import { iletisimTiklamaIzi } from "@/lib/veri/kisi-karti-actions";

export const ROL_AD = { MALIK: "Malik", KIRACI: "Kiracı" } as const;

export function RolRozeti({ rol }: { rol: "MALIK" | "KIRACI" }) {
  return <Badge tone={rol === "MALIK" ? "primary" : "accent"}>{ROL_AD[rol]}</Badge>;
}

/** Panel içi adım başlığı: ‹ Geri + başlık (+ "2/2"). Pencere üstüne pencere açılmaz; gövde bu adımla değişir. */
export function AdimBasligi({ baslik, geri, adim }: { baslik: string; geri: () => void; adim?: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <button type="button" onClick={geri} data-testid="adim-geri" className="-ml-2 inline-flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary hover:bg-primary-soft"><ChevronLeft className="size-4" aria-hidden /> Geri</button>
      <h3 className="min-w-0 flex-1 truncate text-base font-semibold">{baslik}</h3>
      {adim && <span className="text-xs text-muted-foreground">{adim}</span>}
    </div>
  );
}

export function Yukleniyor({ etiket }: { etiket: string }) {
  return <div className="grid gap-2" aria-busy="true" aria-label={etiket}>{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />)}</div>;
}

export function HataKutusu({ children, testid }: { children: React.ReactNode; testid?: string }) {
  return <p role="alert" data-testid={testid} className="rounded-lg bg-warning-soft px-3 py-2.5 text-sm text-warning-text">{children}</p>;
}

/** Telefondan yalnız rakam/+ bırakır; yıldızlı (maskeli) ya da çok kısa değer geçersizdir (null). */
export function telefonTemizle(telefon: string | null | undefined): string | null {
  if (!telefon || telefon.includes("*")) return null;
  const r = telefon.replace(/[^\d+]/g, "");
  return r.replace(/\D/g, "").length >= 10 ? r : null;
}
/** wa.me için ülke kodlu rakamlar: 05xx.. -> 905xx.., +90.. -> 90.., 5xx.. -> 905xx... Tanınmazsa null (WhatsApp düğmesi çıkmaz). */
export function whatsappNo(telefon: string | null | undefined): string | null {
  const r = telefonTemizle(telefon);
  if (!r) return null;
  const d = r.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("90")) return d;
  if (d.length === 11 && d.startsWith("0")) return `9${d}`;
  if (d.length === 10 && d.startsWith("5")) return `90${d}`;
  return null;
}

/** tel: bağlantısı (pilot). Demoda bağlantı yerine düz metin: dış bağlantı açılmaz. Boşsa "—". Maskeli değer bağlantı olmaz. */
export function TelBaglantisi({ telefon, className }: { telefon: string | null; className?: string }) {
  const { demo } = useYetki();
  if (!telefon) return <span className="text-muted-foreground">—</span>;
  const rakam = telefonTemizle(telefon);
  if (!rakam) return <span className={className}>{telefon}</span>;
  if (demo) return <span className={`inline-flex min-h-11 items-center ${className ?? ""}`} data-testid="kisi-tel">{telefon}</span>;
  return <a href={`tel:${rakam}`} className={`inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline ${className ?? ""}`} data-testid="kisi-tel">{telefon}</a>;
}

/** ONAY-75: WhatsApp düğmesi yanındaki kısa uyarı (hukuk önerisi). */
const WA_UYARI = "WhatsApp yazışması sistem dışındadır; borç tutarı, T.C. kimlik no, IBAN gibi kişisel bilgileri yazarken dikkat edin ve gruplara değil yalnızca ilgili kişiye yazın.";

/**
 * KART-2 (ONAY-73): Ara / WhatsApp / Kopyala. Pilotta (DEMO_MODE=false) `tel:` ve https://wa.me/<no> gerçek açılır;
 * WhatsApp'a mesaj metni ÖNCEDEN YAZILMAZ (yalnız sohbet açılır). Demoda hiçbir dış bağlantı açılmaz: "simüle edildi" gösterilir.
 * Maskeli/yetkisiz kişide ya da geçersiz numarada düğmeler HİÇ çıkmaz.
 */
export function IletisimEylemleri({ telefon, maskeli, ad, kisiId, className }: { telefon: string | null; maskeli?: boolean; ad: string; kisiId?: string; className?: string }) {
  const { demo, izinVar } = useYetki();
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [waUyari, setWaUyari] = React.useState(false);
  /** ONAY-76: fire-and-forget; hata olursa sessiz, bağlantıyı geciktirmez. */
  const izYaz = (eylem: "WHATSAPP_ACILDI" | "ARAMA_ACILDI") => { if (kisiId) void iletisimTiklamaIzi(kisiId, eylem).catch(() => undefined); };
  React.useEffect(() => { if (!mesaj) return; const t = setTimeout(() => setMesaj(null), 4000); return () => clearTimeout(t); }, [mesaj]);
  const rakam = telefonTemizle(telefon);
  if (maskeli || !rakam || !izinVar("okuma.kisi")) return null;
  const wa = whatsappNo(telefon);
  const dugme = "inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-5";
  const kopyala = async () => {
    try { await navigator.clipboard.writeText(telefon!); setMesaj("Telefon numarası panoya kopyalandı."); } catch { setMesaj("Kopyalanamadı. Numarayı elle seçip kopyalayın."); }
  };
  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 ${className ?? ""}`} data-testid="iletisim-eylemleri">
      {demo ? (
        <>
          <button type="button" className={dugme} title="Ara (demo: simüle edilir)" aria-label={`${ad} kişisini ara (demo)`} data-testid="iletisim-ara" onClick={() => { izYaz("ARAMA_ACILDI"); setMesaj("Demo: arama simüle edildi. Dış bağlantı açılmadı."); }}><Phone aria-hidden /></button>
          {wa && <button type="button" className={dugme} title={`WhatsApp (demo: simüle edilir). ${WA_UYARI}`} aria-label={`${ad} kişisine WhatsApp (demo)`} data-testid="iletisim-whatsapp" onClick={() => { izYaz("WHATSAPP_ACILDI"); setWaUyari(true); setMesaj("Demo: WhatsApp sohbeti simüle edildi. Dış bağlantı açılmadı."); }}><MessageCircle aria-hidden /></button>}
        </>
      ) : (
        <>
          <a href={`tel:${rakam}`} onClick={() => izYaz("ARAMA_ACILDI")} className={dugme} title="Ara" aria-label={`${ad} kişisini ara`} data-testid="iletisim-ara"><Phone aria-hidden /></a>
          {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" onClick={() => { izYaz("WHATSAPP_ACILDI"); setWaUyari(true); }} className={dugme} title={`WhatsApp sohbeti aç (mesaj yazılmaz). ${WA_UYARI}`} aria-label={`${ad} kişisiyle WhatsApp sohbeti aç (yeni sekme)`} data-testid="iletisim-whatsapp"><MessageCircle aria-hidden /></a>}
        </>
      )}
      <button type="button" className={dugme} title="Numarayı kopyala" aria-label={`${ad} telefon numarasını kopyala`} data-testid="iletisim-kopyala" onClick={() => void kopyala()}><Copy aria-hidden /></button>
      {waUyari && <span role="note" data-testid="iletisim-wa-uyari" className="w-full rounded-lg bg-muted px-2.5 py-1.5 text-xs text-muted-foreground">{WA_UYARI}</span>}
      {mesaj && <span role="status" data-testid="iletisim-bilgi" className="w-full rounded-lg bg-muted px-2.5 py-1.5 text-xs text-muted-foreground">{mesaj}</span>}
    </span>
  );
}
export function EpostaBaglantisi({ eposta, className }: { eposta: string | null; className?: string }) {
  if (!eposta) return <span className="text-muted-foreground">—</span>;
  if (eposta.includes("*")) return <span className={className}>{eposta}</span>;
  return <a href={`mailto:${eposta}`} className={`inline-flex min-h-11 items-center break-all text-primary underline-offset-2 hover:underline ${className ?? ""}`} data-testid="kisi-eposta">{eposta}</a>;
}

/** Ad düğmesi: tıklanınca kişi kartı açılır. */
export function KisiAdiDugmesi({ ad, onClick, testid = "kisi-ad", className }: { ad: string; onClick: () => void; testid?: string; className?: string }) {
  return <button type="button" onClick={onClick} data-testid={testid} title="Kişi kartını aç" className={`-my-2 inline-flex min-h-11 max-w-full items-center text-left font-medium text-primary underline-offset-2 hover:underline ${className ?? ""}`}><span className="truncate">{ad}</span></button>;
}
