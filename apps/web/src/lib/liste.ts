/** Liste ekranlarının ortak düzeni: arama (q), sayfa, adet. Adres parametreleriyle çalışır (sunucu tarafı). */
export const ADET_SECENEKLERI = [25, 50, 100] as const;
export interface ListeDurumu { q: string; sayfa: number; adet: number }

export function listeDurumu(p: { q?: string; sayfa?: string; adet?: string }, varsayilanAdet = 50): ListeDurumu {
  const adet = ADET_SECENEKLERI.find((a) => String(a) === p.adet) ?? varsayilanAdet;
  const sayfa = Math.max(1, Number.parseInt(p.sayfa ?? "1", 10) || 1);
  return { q: (p.q ?? "").trim(), sayfa, adet };
}

/** Türkçe büyük/küçük harf ve aksan duyarsız karşılaştırma anahtarı. */
export function aramaAnahtari(s: string): string {
  return s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");
}

export function ara<T>(liste: T[], q: string, metin: (x: T) => string): T[] {
  if (!q) return liste;
  const k = aramaAnahtari(q);
  return liste.filter((x) => aramaAnahtari(metin(x)).includes(k));
}

export interface SayfaSonucu<T> { satirlar: T[]; toplam: number; sayfa: number; sayfaSayisi: number; adet: number; ilk: number; son: number }
export function sayfala<T>(liste: T[], d: ListeDurumu): SayfaSonucu<T> {
  const toplam = liste.length;
  const sayfaSayisi = Math.max(1, Math.ceil(toplam / d.adet));
  const sayfa = Math.min(d.sayfa, sayfaSayisi);
  const bas = (sayfa - 1) * d.adet;
  const satirlar = liste.slice(bas, bas + d.adet);
  return { satirlar, toplam, sayfa, sayfaSayisi, adet: d.adet, ilk: toplam ? bas + 1 : 0, son: bas + satirlar.length };
}

/** Mevcut parametreleri koruyup bazılarını değiştirerek adres üretir. */
export function adresYap(yol: string, mevcut: Record<string, string | undefined>, degis: Record<string, string | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...mevcut, ...degis })) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `${yol}?${s}` : yol;
}
