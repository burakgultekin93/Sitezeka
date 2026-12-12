// Pilot hata kaydı: kişisel veri maskeleme (SAF, edge-güvenli). Loglara telefon / TCKN / IBAN / e-posta / jeton DÜŞMEZ.
const KURALLAR: [RegExp, string][] = [
  [/[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/g, "[JETON]"], // oturum jetonu (yük.imza), JWT benzeri
  [/\bTR\d{2}(?:[ -]?\d){22}\b/gi, "[IBAN]"],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[EPOSTA]"],
  [/(?<![\d])(?:\+?90[\s.-]?|0[\s.-]?)?\(?5\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}(?![\d])/g, "[TEL]"],
  [/(?<![\d])[1-9]\d{10}(?![\d])/g, "[TCKN]"],
  [/\b[0-9a-f]{32,}\b/gi, "[GIZLI]"], // uzun onaltılı özet/anahtar
  [/\b(?:[Bb]earer|[Bb]asic)\s+\S+/g, "[YETKI]"],
];

export function maskele(metin: unknown, azami = 500): string {
  let s = typeof metin === "string" ? metin : metin instanceof Error ? metin.message : String(metin ?? "");
  s = s.replace(/\s+/g, " ").trim();
  for (const [re, yerine] of KURALLAR) s = s.replace(re, yerine);
  return s.length > azami ? s.slice(0, azami) + "…" : s;
}

/** Sorgu/parça atılır; davet jetonu ve uzun sayı içeren parçalar gizlenir. */
export function yolMaskele(yol: string | undefined | null): string {
  if (!yol) return "";
  let p = yol.split("?")[0]!.split("#")[0]!;
  try { p = decodeURIComponent(p); } catch { /* bozuk kodlama: olduğu gibi */ }
  const parcalar = p.split("/");
  const bi = parcalar.findIndex((x, i) => i > 0 && x === "d"); // /d/<davet jetonu>
  if (bi === 1 && parcalar.length > 2) for (let i = 2; i < parcalar.length; i++) parcalar[i] = "*";
  return parcalar.map((x) => (/\d{6,}/.test(x) || x.length > 40 ? "*" : maskele(x, 80))).join("/");
}

/** Kullanıcı kimliği kısaltılır (ad/telefon asla). */
export const kimlikKisalt = (id: string | undefined | null): string => (id ? `${id.slice(0, 6)}…` : "");
