import { CheckCircle2, Circle, Clock, AlertTriangle } from "lucide-react";
import type { Kategori, OlayDurum, Periyot } from "@sitezeka/takvim";
import { cn } from "@/lib/utils";

/** Renk tek başına anlam taşımaz: her durumda ikon + yazı da vardır. */
export const DURUM: Record<OlayDurum, { ad: string; sinif: string; ikon: typeof Circle }> = {
  YAPILDI: { ad: "Yapıldı", sinif: "bg-success-soft text-success-text border-success/30", ikon: CheckCircle2 },
  GECIKTI: { ad: "Gecikti", sinif: "bg-danger-soft text-[#b91c1c] border-danger/30", ikon: AlertTriangle },
  YAKLASIYOR: { ad: "Yaklaşıyor", sinif: "bg-[#fef9c3] text-[#854d0e] border-[#eab308]/40", ikon: Clock },
  BEKLIYOR: { ad: "Bekliyor", sinif: "bg-muted text-muted-foreground border-border", ikon: Circle },
};

export function DurumRozet({ durum, className }: { durum: OlayDurum; className?: string }) {
  const d = DURUM[durum];
  const Ikon = d.ikon;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", d.sinif, className)}>
      <Ikon className="size-3.5" aria-hidden />
      {d.ad}
    </span>
  );
}

export const KATEGORI_ADI: Record<Kategori, string> = { BAKIM: "Bakım", FATURA: "Fatura", MAAS: "Maaş", YASAL: "Yasal kontrol", HIZMET: "Hizmet" };

const PERIYOT_ADI: Record<Periyot, string> = {
  AYLIK: "Her ay", IKI_AYLIK: "2 ayda bir", UC_AYLIK: "3 ayda bir", ALTI_AYLIK: "6 ayda bir", YILLIK: "Yılda bir", IKI_YILLIK: "2 yılda bir", MEVSIMLIK: "Mevsimlik",
};
const AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export function periyotMetni(p: Periyot, aylar: number[]): string {
  if (p === "MEVSIMLIK" && aylar.length > 0) return `Mevsimlik (${aylar.map((a) => AY[a - 1]).join(", ")})`;
  return PERIYOT_ADI[p];
}

export function vadeMetni(v: number | "SON_GUN"): string {
  return v === "SON_GUN" ? "Ayın son günü" : `Ayın ${v}. günü`;
}
