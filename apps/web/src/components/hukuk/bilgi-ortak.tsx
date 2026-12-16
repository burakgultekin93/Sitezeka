import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import { HukukTaslakSeridi } from "@/components/ortak/taslak-seridi";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { BILGI_UYARI, type BilgiDurumu, type DanismaSeviyesi } from "@/lib/veri/bilgi-bankasi";

export function TaslakSeridi() {
  return (
    <div className="mb-5">
      <HukukTaslakSeridi className="mb-2" />
      <p role="note" data-testid="bilgi-taslak" className="text-sm text-muted-foreground">{BILGI_UYARI}</p>
    </div>
  );
}

export function DurumRozeti({ durum }: { durum: BilgiDurumu }) {
  return durum === "AVUKAT_ONAYLI"
    ? <Badge tone="success" data-testid="bilgi-durum" data-durum={durum}>Kaynağı kontrol edildi</Badge>
    : <Badge tone="warning" data-testid="bilgi-durum" data-durum={durum}>Kaynağı kontrol edin</Badge>;
}

const SEVIYE_AD: Record<DanismaSeviyesi, string> = { BILGI: "Genel bilgi", DANIS: "Hukuki destek alın", AVUKAT_ZORUNLU: "Hukuki destek önerilir" };
export function SeviyeEtiketi({ seviye }: { seviye: DanismaSeviyesi }) {
  return <Badge tone={seviye === "AVUKAT_ZORUNLU" ? "warning" : seviye === "DANIS" ? "accent" : "neutral"} data-testid="bilgi-seviye" data-seviye={seviye}>{SEVIYE_AD[seviye]}</Badge>;
}

/** Danışma eşiği kutusu: BILGI alt not, DANIS sarı, AVUKAT_ZORUNLU kırmızı (ikon + metin; renk tek başına anlam taşımaz). */
export function DanismaKutusu({ seviye, esik }: { seviye: DanismaSeviyesi; esik: string }) {
  if (seviye === "BILGI") {
    return <p data-testid="danisma-kutusu" data-seviye={seviye} className="mt-5 flex items-start gap-2 text-sm text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /><span><strong>Not:</strong> {esik}</span></p>;
  }
  const zorunlu = seviye === "AVUKAT_ZORUNLU";
  const Ikon = zorunlu ? ShieldAlert : AlertTriangle;
  return (
    <div role="note" data-testid="danisma-kutusu" data-seviye={seviye}
      className={cn("mt-6 flex items-start gap-3 rounded-lg border-2 p-4 text-sm", zorunlu ? "border-red-700 bg-red-50 text-red-900" : "border-amber-500 bg-amber-50 text-amber-950")}>
      <Ikon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div>
        <p className="font-semibold">{zorunlu ? "Bu konuda avukat görüşü olmadan işlem yapmayın" : "Bu konuda işlem yapmadan önce avukata danışın"}</p>
        <p className="mt-1">{esik}</p>
        {zorunlu && <p className="mt-1">Yukarıdaki metin yalnızca çerçeve bilgisidir; kesin sonuç için avukata başvurun.</p>}
      </div>
    </div>
  );
}
