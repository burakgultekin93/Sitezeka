const HARITA: Record<string, string> = {
  ç: "C", Ç: "C", ğ: "G", Ğ: "G", ı: "I", İ: "I", ö: "O", Ö: "O", ş: "S", Ş: "S", ü: "U", Ü: "U",
};

/** Türkçe karakterleri sadeleştirir, büyük harfe çevirir; harf/rakam/tire dışını boşluk yapar. */
export function normalize(s: string): string {
  let o = "";
  for (const ch of s.normalize("NFC")) o += HARITA[ch] ?? ch;
  return o.toUpperCase().replace(/[^A-Z0-9-]+/g, " ").replace(/\s+/g, " ").trim();
}

export function tokenlar(s: string): string[] {
  return normalize(s)
    .split(" ")
    .map((t) => t.replace(/^-+|-+$/g, ""))
    .filter(Boolean);
}

/** Optimal string alignment (yer değiştirmeyi de 1 sayar: AIDTA ~ AIDAT). */
export function mesafe(a: string, b: string): number {
  const d: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    d[i] = [];
    for (let j = 0; j <= b.length; j++) d[i]![j] = i === 0 ? j : j === 0 ? i : 0;
  }
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, d[i - 2]![j - 2]! + 1);
      }
      d[i]![j] = v;
    }
  }
  return d[a.length]![b.length]!;
}

/** Kelime eşleşmesi: tam ya da (uzunluk >= 5 ise) 1 harf hata toleranslı. */
export function benzer(token: string, hedef: string): boolean {
  if (token === hedef) return true;
  if (hedef.length < 5 || token.length < 4) return false;
  return mesafe(token, hedef) <= 1;
}
