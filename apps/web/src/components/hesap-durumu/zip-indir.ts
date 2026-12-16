// PDF-1 ZIP mantığı (ortak): /api/hesap-durumu/toplu uç noktasını parçalar halinde çağırır, ZIP'i tarayıcıda oluşturur (fflate) ve indirir.
// Hesaplama ve PDF üretimi sunucudadır; burada yalnız parçalama + indirme vardır. Dışarı hiçbir şey gönderilmez.
import { zipSync } from "fflate";
import { ZIP_ADI, type Rol } from "@/lib/hesap-durumu";

export const ZIP_PARCA = 20;
/** Bu sayıdan fazla PDF için ZIP öncesi onay istenir. */
export const ZIP_ONAY_ESIGI = 20;

export interface ZipOgesi { daire: string; rol: Rol }

export async function pdfZipIndir(ogeler: ZipOgesi[], bugun: string, donem: { bas?: string; bit?: string }, ilerle: (yapilan: number, toplam: number) => void): Promise<void> {
  const dosyalar: Record<string, Uint8Array> = {};
  for (let i = 0; i < ogeler.length; i += ZIP_PARCA) {
    const parca = ogeler.slice(i, i + ZIP_PARCA);
    const r = await fetch("/api/hesap-durumu/toplu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ogeler: parca, bas: donem.bas || undefined, bit: donem.bit || undefined }) });
    const j = (await r.json().catch(() => ({}))) as { dosyalar?: { ad: string; base64: string }[]; hata?: string };
    if (!r.ok || !j.dosyalar) throw new Error(j.hata ?? "PDF'ler hazırlanamadı.");
    for (const d of j.dosyalar) dosyalar[d.ad] = Uint8Array.from(atob(d.base64), (c) => c.charCodeAt(0));
    ilerle(Math.min(i + parca.length, ogeler.length), ogeler.length);
  }
  const zip = zipSync(dosyalar, { level: 0 }); // PDF zaten sıkıştırılmış
  const url = URL.createObjectURL(new Blob([zip.buffer as ArrayBuffer], { type: "application/zip" }));
  const a = document.createElement("a");
  a.href = url; a.download = ZIP_ADI(bugun); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
