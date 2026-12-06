// Ticari sürüm B1: saf doğrulayıcılar (edge/script güvenli; veritabanı yok).

/** E-posta: kırp + küçük harf. Biçim geçersizse null. (Basit ama yeterli; gerçek doğrulama F2'de e-posta ile.) */
export function epostaNormallestir(e: string): string | null {
  const s = String(e ?? "").trim().toLowerCase();
  if (s.length < 5 || s.length > 254) return null;
  return /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(s) ? s : null;
}

/**
 * Vergi Kimlik No (VKN, 10 hane) kontrol algoritması (GİB):
 * her i=0..8 için t=(d[i]+(9-i))%10; v=(t*2^(9-i))%9; t!=0 && v==0 ise v=9; toplam S. Kontrol hanesi = (10 - S%10)%10.
 * (11 haneli TCKN burada KABUL EDİLMEZ: site/tüzel kişi VKN'si istenir.)
 */
export function vknDogrula(v: string): boolean {
  const s = String(v ?? "").replace(/\s/g, "");
  if (!/^\d{10}$/.test(s)) return false;
  let toplam = 0;
  for (let i = 0; i < 9; i++) {
    const t = (Number(s[i]) + (9 - i)) % 10;
    let x = (t * 2 ** (9 - i)) % 9;
    if (t !== 0 && x === 0) x = 9;
    toplam += x;
  }
  return (10 - (toplam % 10)) % 10 === Number(s[9]);
}

/** Boşluk/tire temizler, büyük harf yapar. */
export function ibanTemizle(i: string): string {
  return String(i ?? "").replace(/[\s-]/g, "").toUpperCase();
}

/** TR IBAN: "TR" + 24 hane (toplam 26), ISO 7064 mod-97 = 1. BigInt kullanılır (float yok). */
export function ibanDogrula(i: string): boolean {
  const s = ibanTemizle(i);
  if (!/^TR\d{24}$/.test(s)) return false;
  const yeniden = s.slice(4) + s.slice(0, 4);
  const sayisal = yeniden.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  return BigInt(sayisal) % 97n === 1n;
}

/** Yalnız ilk 4 + son 4 (loglarda/ekranda tam IBAN yerine). */
export const ibanMaske = (i: string): string => { const s = ibanTemizle(i); return s.length >= 8 ? `${s.slice(0, 4)}…${s.slice(-4)}` : "…"; };

/** E-posta log/ekran maskesi: "a***@alanadi.com". */
export const epostaMaske = (e: string): string => { const [a, d] = String(e ?? "").split("@"); return d ? `${(a ?? "").slice(0, 1)}***@${d}` : "***"; };
/** Telefon log maskesi: "0555***0001". */
export const telefonMaske = (t: string): string => { const d = String(t ?? "").replace(/\D/g, ""); return d.length >= 8 ? `${d.slice(0, 4)}***${d.slice(-4)}` : "***"; };
