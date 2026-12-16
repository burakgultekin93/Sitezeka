import Link from "next/link";
import { AlertTriangle, Clock, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AbonelikOzeti } from "@/lib/veri/abonelik";

/**
 * F2: yönetici kabuğunun üstünde ince abonelik bandı. Görünür: kalan ≤7 gün (7/3/1 kademeli ton), salt-okunur (SURESI_DOLDU/ASKIDA/IPTAL/ek site), AKTIF dönem sonrası ödeme bekleme.
 * Renkler mevcut token'lar (primary-soft / warning-soft). Tamamı sunucu bileşeni; bağlantı hedefi ozet.odemeYolu.
 */
export function AbonelikBandi({ ozet }: { ozet: AbonelikOzeti | null }) {
  if (!ozet) return null;
  const kilit = ozet.saltOkunur;
  const uyari = ozet.uyariSeviyesi;
  if (!kilit && !uyari) return null;
  const deneme = ozet.etkinDurum === "DENEME";
  const kalan = ozet.kalanGun ?? 0;
  const metin = kilit
    ? ozet.etkinDurum === "ASKIDA" || ozet.etkinDurum === "IPTAL"
      ? `Salt okunur mod — aboneliğiniz ${ozet.etkinDurum === "ASKIDA" ? "askıda" : "iptal edilmiş"}. Verileriniz korunuyor.`
      : "Salt okunur mod — verilerinizi görebilir ve dışa aktarabilirsiniz; yeni kayıt için ödeme gerekir."
    : ozet.odemeBekleniyor
      ? "Abonelik döneminiz bitti; ödeme bekleniyor. Kısa süre sonra hesap salt okunur olur."
      : `${deneme ? "Deneme süreniz" : "Abonelik döneminiz"} ${kalan === 0 ? "bugün bitiyor" : `${kalan} gün sonra bitiyor`}.`;
  const Ikon = kilit ? Lock : uyari === 7 ? Clock : AlertTriangle;
  const ton = kilit || uyari === 1 ? "border-warning/50 bg-warning-soft text-warning-text" : uyari === 3 ? "border-warning/30 bg-warning-soft text-warning-text" : "border-primary/20 bg-primary-soft text-primary";
  return (
    <div role="status" data-testid="abonelik-bandi" data-seviye={kilit ? "kilit" : uyari} className={cn("print:hidden flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b px-4 py-2 text-sm", ton)}>
      <span className="flex items-center gap-2"><Ikon className="size-4 shrink-0" aria-hidden /><span>{metin}</span></span>
      <Link href={ozet.odemeYolu} data-testid="abonelik-bandi-baglanti" className="inline-flex min-h-11 items-center rounded-lg px-2 font-semibold underline underline-offset-2 hover:bg-black/5">
        {kilit ? "Ödeme yap" : deneme ? "Plan seç" : "Ödemeyi bildir"}
      </Link>
    </div>
  );
}
