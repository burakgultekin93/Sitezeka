"use client";
// V3-D4: server action sonrası ekran yenileme (istemci).
// Üretim derlemesinde (next start) Next'in router güncellemesi (action yanıtı / router.refresh) bazen yeniden çizilmeden
// bekliyordu; ilgisiz bir sonraki güncellemeye kadar ekran bayat kalıyordu. Çözüm: yenileme kısa gecikmeyle istenir ve ardından
// `YenileTetik` (kök yerleşimde) aracılığıyla acil bir güncelleme tetiklenir; bekleyen geçiş çizilir.
import * as React from "react";

let sayac = 0;
const dinleyiciler = new Set<() => void>();
const abone = (f: () => void) => { dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; };
const tetikle = () => { sayac++; dinleyiciler.forEach((f) => f()); };

/** Kök yerleşimde bir kez bağlanır; render çıktısı yok. */
export function useYenileTetik(): number {
  return React.useSyncExternalStore(abone, () => sayac, () => 0);
}

export const YENILE_GECIKME_MS = 300;
export function sonraYenile(router: { refresh: () => void }): void {
  setTimeout(() => {
    router.refresh();
    for (const ms of [50, 250, 800]) setTimeout(tetikle, ms);
  }, YENILE_GECIKME_MS);
}

/** Adres değiştiren geçişlerden (router.replace/push) sonra: üretimde geçiş bazen çizilmeden bekler (art arda ikinci süzgeç tıklaması düşüyordu); acil güncelleme bekleyen geçişi çizdirir. */
export function gecisiTetikle(): void {
  for (const ms of [50, 250, 800]) setTimeout(tetikle, ms);
}
