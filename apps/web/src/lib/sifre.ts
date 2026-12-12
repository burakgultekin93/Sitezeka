// Ticari sürüm B2: şifre kuralı + scrypt özeti (Node crypto; yeni paket YOK). Yalnız sunucu/script (edge'e girmez).
// scrypt N=2^15, r=8, p=1, 64 bayt; kullanıcıya özgü 16 bayt tuz; karşılaştırma timingSafeEqual (sabit zamanlı).
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 2 ** 15, R = 8, P = 1, ANAHTAR_BAYT = 64;
const MAXMEM = 128 * N * R * 2; // 64 MB (Node varsayılanı 32 MB: N=2^15,r=8 sınırda reddedilir)

function turet(sifre: string, tuz: Buffer): Promise<Buffer> {
  return new Promise((coz, red) => scrypt(sifre.normalize("NFKC"), tuz, ANAHTAR_BAYT, { N, r: R, p: P, maxmem: MAXMEM }, (e, k) => (e ? red(e) : coz(k))));
}

/** Sık kullanılan zayıf şifreler (küçük gömülü liste; karşılaştırma küçük harfle). */
const ZAYIF = new Set([
  "1234567890", "12345678910", "0123456789", "password12", "password123", "password1234", "parola1234", "parola12345", "sifre12345", "sifre123456",
  "qwerty12345", "qwerty123456", "qwertyuiop1", "abcdefgh12", "abcd123456", "abc1234567", "admin12345", "admin123456", "welcome123", "welcome1234",
  "iloveyou12", "letmein1234", "sitezeka123", "dokuyonetim1", "yonetim1234", "yonetim12345", "galatasaray1", "fenerbahce1", "besiktas123", "trabzonspor1",
  "istanbul123", "ankara12345", "turkiye1234", "turkiye12345", "123456789a", "a123456789", "1q2w3e4r5t", "q1w2e3r4t5", "asdfghjkl1", "zxcvbnm123",
]);

/** Kural: >= asgari (varsayılan 10; SG-1 şifre değiştirme/belirleme 8) karakter (en çok 128), en az bir harf ve bir rakam, sık kullanılan şifre değil, az çeşitli değil. Hata metni ya da null. */
export function sifreKuraliHatasi(s: string, asgari = 10): string | null {
  const v = String(s ?? "");
  if (v.length < asgari) return `Şifre en az ${asgari} karakter olmalı.`;
  if (v.length > 128) return "Şifre en fazla 128 karakter olabilir.";
  if (!/\p{L}/u.test(v) || !/\d/.test(v)) return "Şifre en az bir harf ve bir rakam içermeli.";
  if (new Set(v).size < 4) return "Şifre çok basit; farklı karakterler kullanın.";
  if (ZAYIF.has(v.toLowerCase())) return "Bu şifre çok yaygın; daha özgün bir şifre seçin.";
  return null;
}

export async function sifreOzetle(sifre: string): Promise<{ ozet: string; tuz: string }> {
  const tuz = randomBytes(16);
  return { ozet: (await turet(sifre, tuz)).toString("hex"), tuz: tuz.toString("hex") };
}

export async function sifreDogrula(sifre: string, ozetHex: string, tuzHex: string): Promise<boolean> {
  if (!/^[0-9a-f]+$/i.test(ozetHex) || !/^[0-9a-f]+$/i.test(tuzHex)) return false;
  const beklenen = Buffer.from(ozetHex, "hex");
  const bulunan = await turet(sifre, Buffer.from(tuzHex, "hex"));
  return beklenen.length === bulunan.length && timingSafeEqual(beklenen, bulunan);
}

/** Kullanıcı yokken de aynı maliyette bir scrypt çalıştırmak için (zamanlama farkıyla kullanıcı varlığı sızmasın). */
export async function sahteSifreDogrula(sifre: string): Promise<false> {
  await turet(sifre, Buffer.alloc(16, 7));
  return false;
}
