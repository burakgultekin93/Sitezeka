import { Eye } from "lucide-react";

/** SK-1: yönetici önizlemesi şeridi. Yazma işlemleri bu modda kapalıdır (sunucu da reddeder). */
export function OnizlemeSeridi() {
  return (
    <div role="status" data-testid="onizleme-seridi" className="flex items-start gap-2 rounded-lg border border-warning-text/30 bg-warning-soft p-3 text-sm font-medium text-warning-text">
      <Eye className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>Önizleme — sakin bu ekranı görür. Salt okunurdur: ödeme bildirimi, onay ve form gönderimi kapalıdır.</p>
    </div>
  );
}
