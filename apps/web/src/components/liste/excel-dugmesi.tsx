"use client";
import * as React from "react";
import { FileSpreadsheet, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ListeExcelIstegi } from "@/lib/liste-excel";

/** "Excel" düğmesi: listeyi /api/liste/excel'e gönderir, .xlsx indirir. */
export function ExcelDugmesi({ istek }: { istek: ListeExcelIstegi }) {
  const [yuk, setYuk] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  async function indir() {
    setYuk(true); setHata(null);
    try {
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
      <Button type="button" variant="outline" size="sm" className="print:hidden max-sm:h-11" onClick={indir} disabled={yuk} data-testid="liste-excel"><FileSpreadsheet aria-hidden /><span className="max-sm:sr-only">{yuk ? "Hazırlanıyor…" : "Excel"}</span></Button>
      {hata && <span role="alert" className="text-xs text-warning-text">{hata}</span>}
    </>
  );
}

/** Sağ üstte her listede aynı yerde: Excel · Yazdır. */
export function ExcelYazdir({ istek }: { istek?: ListeExcelIstegi }) {
  return (
    <div className="flex items-center gap-2 sm:ml-auto print:hidden" data-testid="liste-eylemler">
      {istek && <ExcelDugmesi istek={istek} />}
      <Button type="button" variant="outline" size="sm" className="max-sm:h-11" onClick={() => window.print()} data-testid="liste-yazdir"><Printer aria-hidden /><span className="max-sm:sr-only">Yazdır</span></Button>
    </div>
  );
}
