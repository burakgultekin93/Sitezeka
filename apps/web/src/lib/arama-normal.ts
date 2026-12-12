// Türkçe ve harf duyarsız arama: istemci + sunucu güvenli, saf fonksiyonlar.
// "AYŞE" = "ayşe" = "ayse"; "ığüşöç" -> "igusoc". Tüm liste arama kutuları bunu kullanır.
export function aramaNormal(s: string | null | undefined): string {
  return (s ?? "")
    .toLocaleLowerCase("tr")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ö/g, "o").replace(/ü/g, "u")
    .replace(/\s+/g, " ").trim();
}

/** Sorgudaki her sözcük metinde geçiyorsa eşleşir ("ayşe yıl" ~ "Ayşe Yılmaz"). Boş sorgu her şeyle eşleşir. */
export function aramaEslesir(metin: string | null | undefined | (string | null | undefined)[], sorgu: string): boolean {
  const k = aramaNormal(sorgu);
  if (!k) return true;
  const havuz = aramaNormal(Array.isArray(metin) ? metin.join(" ") : metin);
  return k.split(" ").every((w) => havuz.includes(w));
}
