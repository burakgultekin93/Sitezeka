"use client";
// Panel: plan henüz yüklenmemişse yöneticiye tek seferlik, kapatılabilir hatırlatma. Kapatma tarayıcıda site bazında saklanır.
import * as React from "react";
import Link from "next/link";
import { ScrollText, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PlanPanelKarti({ siteId }: { siteId: string }) {
  const anahtar = `yp-kart-kapali:${siteId}`;
  const [gorunur, setGorunur] = React.useState(false);
  React.useEffect(() => { try { setGorunur(localStorage.getItem(anahtar) !== "1"); } catch { setGorunur(true); } }, [anahtar]);
  if (!gorunur) return null;
  return (
    <Card className="mb-3 flex items-start gap-3 border-primary/30 bg-primary-soft/40 p-4" data-testid="plan-yukle-karti">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><ScrollText className="size-5" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Yönetim planınızı yükleyin</p>
        <p className="mt-0.5 text-sm text-muted-foreground">Planda yazan gecikme oranı, çağrı süresi gibi hükümleri işaretleyin; ayarlarınızla uyuşmayanları birlikte görelim. Yaklaşık 10 dakika.</p>
        <Link href="/ayarlar/yonetim-plani" className={cn(buttonVariants({ variant: "default" }), "mt-3")} data-testid="plan-yukle-git">Planı yükle</Link>
      </div>
      <button type="button" aria-label="Bu hatırlatmayı kapat" onClick={() => { try { localStorage.setItem(anahtar, "1"); } catch { /* tarayıcı kapalı */ } setGorunur(false); }}
        className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary" data-testid="plan-yukle-kapat"><X className="size-5" aria-hidden /></button>
    </Card>
  );
}
