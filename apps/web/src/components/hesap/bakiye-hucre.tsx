import { Tutar } from "@/components/tutar";

/** + = borçlu (koyu turuncu), − = alacaklı (yeşil, "alacak" etiketli). Yalnız biçim. */
export function BakiyeHucre({ kurus, alacakEtiketi = true }: { kurus: number; alacakEtiketi?: boolean }) {
  if (kurus < 0) return <span className="whitespace-nowrap"><Tutar kurus={-kurus} tur="alacak" />{alacakEtiketi && <span className="ml-1 text-xs text-success-text">alacak</span>}</span>;
  return <Tutar kurus={kurus} tur="borc" />;
}
