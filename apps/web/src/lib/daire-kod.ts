// SK-1: bağımsız bölüm KODU tek yerden üretilir (sakin bağlantısı /sakin/<kod>, oturum jetonu, eşleştirme).
// Kod URL ve çerez için güvenli olmalı: yalnız harf/rakam ve tek "-" (nokta, boşluk, eğik çizgi YOK).
// "A Blok"+"4" -> "A-4" (demo kodları değişmez). "1."+"4" -> "1-4". Edge-uyumlu (Node API yok).

const TEMIZ = /[^\p{L}\p{N}]+/gu;

/** Blok adından kısa ad: sondaki "Blok" atılır, harf/rakam dışı her şey silinir ("A Blok"->"A", "1."->"1", "Ana Bina"->"AnaBina"). Boş kalırsa "X". */
export function blokKisa(blokAd: string): string {
  const s = String(blokAd ?? "").trim().replace(/\s+blok$/iu, "").replace(TEMIZ, "");
  return (s || "X").toUpperCase();
}

/** Ekranda GÖRÜNEN blok adı: sondaki "Blok" ve nokta atılır, harf büyüklüğü/Türkçe karakter korunur ("Gül Blok"->"Gül", "Ana Bina"->"Ana Bina"). Kod üretmek için KULLANMA (blokKisa). */
export function blokGorunen(blokAd: string): string {
  const o = String(blokAd ?? "");
  const s = o.trim().replace(/\s+blok$/iu, "").replace(/\.+$/u, "").trim();
  return s || o;
}

/** Bölüm no'sundan güvenli parça ("4"->"4", "4/A"->"4_A"). */
function noParca(no: string): string {
  return String(no ?? "").trim().replace(TEMIZ, "_").replace(/^_+|_+$/g, "") || "0";
}

export function daireKodu(blokAd: string, no: string): string {
  return `${blokKisa(blokAd)}-${noParca(no)}`.toUpperCase();
}

/** Karşılaştırma için kod: büyük harf (tr), eski biçimleri ("1.-4", "A -4") yeni biçime çevirir. */
export function kodNorm(kod: string): string {
  const s = String(kod ?? "").trim();
  const i = s.lastIndexOf("-");
  if (i <= 0) return s.toUpperCase();
  const sol = s.slice(0, i).replace(TEMIZ, "") || "X";
  const sag = s.slice(i + 1).trim().replace(TEMIZ, "_").replace(/^_+|_+$/g, "") || "0";
  return `${sol}-${sag}`.toUpperCase();
}

/** Biçim denetimi (yeni kodlar + eski "A-1"): harf/rakam, "-", harf/rakam/_ . */
export const kodBicimiGecerli = (k: string): boolean => /^[\p{L}\p{N}]{1,16}-[\p{L}\p{N}_]{1,12}$/u.test(String(k ?? ""));
