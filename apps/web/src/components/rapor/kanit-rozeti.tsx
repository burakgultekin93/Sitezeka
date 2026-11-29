import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { RaporKaniti } from "@sitezeka/muhasebe";

export function KanitRozeti({ kanit }: { kanit: RaporKaniti }) {
  const tamam = kanit.mizanDengeli && kanit.defterMotorEsit;
  if (tamam) {
    return (
      <p data-testid="kanit-rozeti" data-durum="tamam" className="inline-flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-success-soft px-3 py-2 text-sm font-medium text-success-text">
        <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4" aria-hidden /> Mizan dengeli</span>
        <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4" aria-hidden /> Defter = hesap motoru</span>
      </p>
    );
  }
  return (
    <div role="alert" data-testid="kanit-rozeti" data-durum="hata" className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-sm font-medium text-danger">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        Bu rapordaki rakamlar kontrolden geçmedi: {!kanit.mizanDengeli && "mizan dengesiz. "}{!kanit.defterMotorEsit && "defter ile hesap motoru farklı. "}Raporu kullanmadan önce yöneticinize haber verin.
      </span>
    </div>
  );
}
