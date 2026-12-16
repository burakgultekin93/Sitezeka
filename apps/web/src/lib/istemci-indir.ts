"use client";
// DA-2: /api/rapor/* uçlarından dosya indirme (POST JSON, xlsx) ve yazdırma sayfası adresi üretimi. Hesap mantığı yok.

/** POST ile xlsx indirir; hata olursa mesaj döner (null = başarılı). */
export async function xlsxIndir(yol: string, govde: Record<string, unknown>, varsayilanAd: string): Promise<string | null> {
  try {
    const r = await fetch(yol, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...govde, bicim: "xlsx" }) });
    if (!r.ok) {
      const j = (await r.json().catch(() => null)) as { hata?: string } | null;
      return j?.hata ?? "Excel hazırlanamadı. Lütfen tekrar deneyin.";
    }
    const ad = /filename="([^"]+)"/.exec(r.headers.get("Content-Disposition") ?? "")?.[1] ?? varsayilanAd;
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement("a");
    a.href = url; a.download = ad; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return null;
  } catch { return "Bağlantı kurulamadı. Lütfen tekrar deneyin."; }
}

export type YazdirBicimi = "yazdir" | "pdf";

export interface ListeYazdirGirdi { ekran: "daireler" | "cari"; ids?: string[]; durum?: string; bakiye?: string; arama?: string }
export function listeYazdirAdresi(g: ListeYazdirGirdi, oto: YazdirBicimi): string {
  const p = new URLSearchParams({ ekran: g.ekran, oto });
  if (g.ids?.length) p.set("ids", g.ids.join(","));
  if (g.durum) p.set("durum", g.durum);
  if (g.bakiye) p.set("bakiye", g.bakiye);
  if (g.arama) p.set("arama", g.arama);
  return `/yazdir/liste?${p.toString()}`;
}
export interface HesapOzetiYazdirGirdi { tur: "daire" | "cari"; ids: string[] | "TUMU"; bas: string; bit: string }
export function hesapOzetiYazdirAdresi(g: HesapOzetiYazdirGirdi, oto: YazdirBicimi): string {
  const p = new URLSearchParams({ tur: g.tur, ids: g.ids === "TUMU" ? "TUMU" : g.ids.join(","), bas: g.bas, bit: g.bit, oto });
  return `/yazdir/hesap-ozeti?${p.toString()}`;
}
/** Yeni sekmede açar (liste durumu korunur). */
export function yazdirSayfasiAc(adres: string) { window.open(adres, "_blank", "noopener"); }
