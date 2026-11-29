// {param} söz dizimi. Bilinmeyen parametre = hata; verisi olmayan parametre = ParametreHatasi (eksik).
import { ParametreHatasi } from "./hata";

export const BILINEN_PARAMETRELER = [
  "ad", "malik_ad", "kiraci_ad", "daire", "borc", "anapara", "tazminat", "son_odeme", "tarih", "donem",
  "site", "site_ad", "iletisim", "portal_linki", "odeme_yolu", "aydinlatma_linki",
  "toplanti_tarihi", "saat", "yer", "gundem_ozet", "cagri_linki", "davet_kodu",
] as const;
export type Parametre = (typeof BILINEN_PARAMETRELER)[number];
const BILINEN = new Set<string>(BILINEN_PARAMETRELER);
const DESEN = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

export type ParametreVeri = Partial<Record<string, string | number | null | undefined>>;

/** Şablondaki parametre adları (tekrarsız, görünüş sırasıyla). */
export function parametreler(sablon: string): string[] {
  return [...new Set([...sablon.matchAll(DESEN)].map((m) => m[1]!))];
}

/** Yalnız bilinmeyen parametreleri döner (boşsa şablon sözdizimi geçerli). */
export function bilinmeyenParametreler(sablon: string): string[] {
  return parametreler(sablon).filter((p) => !BILINEN.has(p));
}

/**
 * Şablonu doldurur. Bilinmeyen parametre ya da değeri olmayan (undefined/null/boş) parametre → ParametreHatasi.
 * Yönetimcell `<param>` biçimi içe aktarma için ayrıca dönüştürülür (yonetimcellDonustur).
 */
export function parametreDoldur(sablon: string, veri: ParametreVeri): string {
  const ad = parametreler(sablon);
  const bilinmeyen = ad.filter((p) => !BILINEN.has(p));
  if (bilinmeyen.length) throw new ParametreHatasi(`Bilinmeyen parametre: ${bilinmeyen.map((p) => `{${p}}`).join(", ")}`, [], bilinmeyen);
  const eksik = ad.filter((p) => {
    const v = veri[p];
    return v === undefined || v === null || String(v).trim() === "";
  });
  if (eksik.length) throw new ParametreHatasi(`Eksik veri: ${eksik.map((p) => `{${p}}`).join(", ")}`, eksik, []);
  return sablon.replace(DESEN, (_m, p: string) => String(veri[p]));
}

const YONETIMCELL: Record<string, string> = { adsoyad: "ad", daire: "daire", borc: "borc", site: "site" };
/** Yönetimcell `<adsoyad>` biçimini `{ad}`'a çevirir; bilinmeyen `<x>` olduğu gibi kalır. */
export function yonetimcellDonustur(metin: string): string {
  return metin.replace(/<([a-z_]+)>/g, (m, p: string) => (YONETIMCELL[p] ? `{${YONETIMCELL[p]}}` : m));
}
