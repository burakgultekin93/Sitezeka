"use client";
import * as React from "react";
import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ListeExcelIstegi } from "@/lib/liste-excel";

/**
 * Excel verisini tıklanınca sunucudan alan düğme (filtreye göre değişen listeler için).
 * `getir` ListeExcelIstegi döner ya da Türkçe hata metni (string) döner; gövde /api/liste/excel'e POST edilir.
 */
export function ExcelGetirDugmesi({ getir, etiket = "Excel", testid = "liste-excel", disabled }: { getir: () => Promise<ListeExcelIstegi | string>; etiket?: string; testid?: string; disabled?: boolean }) {
  const [yuk, setYuk] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  async function indir() {
    setYuk(true); setHata(null);
    try {
      const istek = await getir();
      if (typeof istek === "string") { setHata(istek); return; }
      const r = await fetch("/api/liste/excel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(istek) });
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url; a.download = `${istek.dosya}.xlsx`; document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch { setHata("Excel hazırlanamadı. Lütfen tekrar deneyin."); }
    finally { setYuk(false); }
  }
  return (
    <>
      <Button type="button" variant="outline" size="sm" className="print:hidden max-sm:h-11" onClick={indir} disabled={yuk || disabled} data-testid={testid}><FileSpreadsheet aria-hidden />{yuk ? "Hazırlanıyor…" : etiket}</Button>
      {hata && <span role="alert" className="text-xs text-warning-text print:hidden">{hata}</span>}
    </>
  );
}
