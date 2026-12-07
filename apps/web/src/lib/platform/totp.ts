// B6: TOTP (RFC 6238; HOTP RFC 4226) — node:crypto, yeni paket YOK. SHA1, 30 sn adım, varsayılan 6 hane.
// Saf fonksiyonlar (DB/çerez yok); CLI (scripts/platform-yonetici.ts) ve giriş buradan yararlanır.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const ALFABE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const TOTP_ADIM_SN = 30;
export const TOTP_HANE = 6;

export function base32Kodla(b: Uint8Array): string {
  let bit = 0, deger = 0, s = "";
  for (const x of b) {
    deger = (deger << 8) | x; bit += 8;
    while (bit >= 5) { s += ALFABE[(deger >>> (bit - 5)) & 31]; bit -= 5; }
    deger &= (1 << bit) - 1;
  }
  if (bit > 0) s += ALFABE[(deger << (5 - bit)) & 31];
  return s;
}

/** Boşluk/tire ve küçük harf hoşgörülü; geçersiz karakterde null. */
export function base32Coz(metin: string): Buffer | null {
  const t = metin.toUpperCase().replace(/[\s-]/g, "").replace(/=+$/, "");
  if (!t) return null;
  let bit = 0, deger = 0;
  const cikti: number[] = [];
  for (const c of t) {
    const i = ALFABE.indexOf(c);
    if (i < 0) return null;
    deger = (deger << 5) | i; bit += 5;
    if (bit >= 8) { cikti.push((deger >>> (bit - 8)) & 255); bit -= 8; deger &= (1 << bit) - 1; }
  }
  return Buffer.from(cikti);
}

/** 160 bit rastgele gizli anahtar, base32 (32 karakter). */
export const totpSirUret = (): string => base32Kodla(randomBytes(20));

export function hotp(anahtar: Buffer, sayac: number, hane = TOTP_HANE): string {
  const c = Buffer.alloc(8);
  c.writeBigUInt64BE(BigInt(sayac));
  const h = createHmac("sha1", anahtar).update(c).digest();
  const o = h[h.length - 1]! & 0x0f;
  const kod = ((h[o]! & 0x7f) << 24) | (h[o + 1]! << 16) | (h[o + 2]! << 8) | h[o + 3]!;
  return String(kod % 10 ** hane).padStart(hane, "0");
}

/** `zamanMs` anındaki TOTP kodu (base32 gizli anahtar). */
export function totpUret(sirBase32: string, zamanMs = Date.now(), hane = TOTP_HANE, adimSn = TOTP_ADIM_SN): string {
  const k = base32Coz(sirBase32);
  if (!k) throw new Error("Geçersiz TOTP anahtarı.");
  return hotp(k, Math.floor(zamanMs / 1000 / adimSn), hane);
}

/** ±pencere adım (varsayılan ±1 = 30 sn) toleransla doğrular; sabit zamanlı karşılaştırma. Yalnız tam 6 rakam kabul edilir. */
export function totpDogrula(sirBase32: string, kod: string, zamanMs = Date.now(), pencere = 1, hane = TOTP_HANE): boolean {
  const k = base32Coz(sirBase32);
  const temiz = String(kod ?? "").replace(/\s/g, "");
  if (!k || temiz.length !== hane || !/^\d+$/.test(temiz)) return false;
  const adim = Math.floor(zamanMs / 1000 / TOTP_ADIM_SN);
  let eslesti = false;
  for (let d = -pencere; d <= pencere; d++) {
    const aday = Buffer.from(hotp(k, adim + d, hane));
    if (timingSafeEqual(aday, Buffer.from(temiz))) eslesti = true; // erken çıkış yok
  }
  return eslesti;
}

/** Kurulumda gösterilecek otpauth adresi (QR yok; uygulamaya elle anahtar girilir, istenirse bu adres yapıştırılır). */
export const otpauthUrl = (sir: string, hesap: string, yayinci = "Platform"): string =>
  `otpauth://totp/${encodeURIComponent(`${yayinci}:${hesap}`)}?secret=${sir}&issuer=${encodeURIComponent(yayinci)}&algorithm=SHA1&digits=${TOTP_HANE}&period=${TOTP_ADIM_SN}`;
