"use client";
// PL-K2: "Giriş bilgilerini paylaş" kartı (platform). Şifre yalnız burada, kapatılınca bir daha görünmez. WhatsApp numarasız (wa.me/?text=).
import * as React from "react";
import { CheckCircle2, Copy, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export type PaylasBilgi = { ad: string; kimlik: string; sifre: string };

export function PaylasKarti({ p, kapat }: { p: PaylasBilgi; kapat: () => void }) {
  const [kopyalandi, setKopyalandi] = React.useState(false);
  const girisUrl = typeof window === "undefined" ? "/giris" : `${window.location.origin}/giris`;
  const metin = `Merhaba ${p.ad}, site yönetim sistemine giriş bilgileriniz:\nGiriş adresi: ${girisUrl}\nKullanıcı: ${p.kimlik}\nGeçici şifre: ${p.sifre}\nİlk girişte kendi şifrenizi belirleyeceksiniz.`;
  const kopyala = async () => { try { await navigator.clipboard.writeText(metin); setKopyalandi(true); } catch { setKopyalandi(false); } };
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4" data-testid="paylas-karti">
      <p role="status" className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm text-success-text"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /><span><strong>{p.ad}</strong> için giriş bilgisi hazır. Aşağıdaki bilgiyi kişiye iletin.</span></p>
      <h3 className="text-sm font-semibold">Giriş bilgilerini paylaş</h3>
      <pre className="whitespace-pre-wrap break-words rounded-lg bg-muted p-3 text-sm" data-testid="paylas-metin">{metin}</pre>
      <p className="text-xs text-muted-foreground">Geçici şifre yalnız bu kartta görünür. Kartı kapatınca bir daha gösterilmez.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" data-testid="paylas-kopyala" onClick={kopyala}><Copy aria-hidden /> {kopyalandi ? "Kopyalandı" : "Kopyala"}</Button>
        <a data-testid="paylas-whatsapp" href={`https://wa.me/?text=${encodeURIComponent(metin)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted"><MessageCircle className="size-4" aria-hidden /> WhatsApp ile gönder</a>
        <Button type="button" className="ml-auto" data-testid="paylas-kapat" onClick={kapat}>Kapat</Button>
      </div>
    </div>
  );
}
