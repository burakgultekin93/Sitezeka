// PIL-A betikleri için ortak yardımcılar: DB yolu, argüman okuma, yedek şifreleme (Node crypto, yeni paket yok).
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { dirname, isAbsolute, resolve } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

export const KOK = resolve(__dirname, "..");

/** DATABASE_URL (file:...) -> mutlak yol. Göreli yol prisma/ klasörüne göredir (Prisma ile aynı kural). Yoksa hata. */
export function dbYoluOku(url = process.env.DATABASE_URL): string {
  if (!url || !url.startsWith("file:")) throw new Error("DATABASE_URL tanımlı değil. Örn: DATABASE_URL=file:/data/sitezeka.db");
  const y = url.slice(5).split("?")[0]!;
  return isAbsolute(y) ? y : resolve(KOK, "prisma", y);
}
export const dbUrl = (yol: string) => `file:${yol}`;
export { dirname };

/** --anahtar deger | --bayrak  ve konumsal argümanlar. */
export function argumanlar(argv = process.argv.slice(2)): { konum: string[]; secenek: Record<string, string | true> } {
  const konum: string[] = [];
  const secenek: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("--")) {
      const ad = a.slice(2);
      const eq = ad.indexOf("=");
      if (eq >= 0) secenek[ad.slice(0, eq)] = ad.slice(eq + 1);
      else if (argv[i + 1] !== undefined && !argv[i + 1]!.startsWith("--")) secenek[ad] = argv[++i]!;
      else secenek[ad] = true;
    } else konum.push(a);
  }
  return { konum, secenek };
}

// ---------------------------------------------------------------- yedek şifreleme
// Biçim: "SZYEDEK1"(8) | tuz(16) | iv(12) | AES-256-GCM(gzip(db)) | etiket(16). Anahtar = scrypt(parola, tuz).
const SIHIR = Buffer.from("SZYEDEK1");

export function parolaKontrol(parola: string | undefined): string {
  if (!parola || parola.length < 16) throw new Error("YEDEK_PAROLA tanımlı değil ya da 16 karakterden kısa. Güçlü bir parola belirleyin ve güvenli bir yerde (sunucu dışında) saklayın; kaybolursa yedekler AÇILMAZ.");
  return parola;
}

export function yedekSifrele(veri: Buffer, parola: string): Buffer {
  const tuz = randomBytes(16);
  const iv = randomBytes(12);
  const anahtar = scryptSync(parolaKontrol(parola), tuz, 32);
  const c = createCipheriv("aes-256-gcm", anahtar, iv);
  const sifreli = Buffer.concat([c.update(gzipSync(veri, { level: 9 })), c.final()]);
  return Buffer.concat([SIHIR, tuz, iv, sifreli, c.getAuthTag()]);
}

/** Parola yanlışsa ya da dosya bozuksa/değiştirilmişse hata fırlatır (GCM kimlik doğrulaması). */
export function yedekCoz(dosya: Buffer, parola: string): Buffer {
  if (dosya.length < 8 + 16 + 12 + 16 || !dosya.subarray(0, 8).equals(SIHIR)) throw new Error("Bu dosya SiteZeka yedeği değil (başlık yok).");
  const tuz = dosya.subarray(8, 24);
  const iv = dosya.subarray(24, 36);
  const etiket = dosya.subarray(dosya.length - 16);
  const sifreli = dosya.subarray(36, dosya.length - 16);
  const d = createDecipheriv("aes-256-gcm", scryptSync(parolaKontrol(parola), tuz, 32), iv);
  d.setAuthTag(etiket);
  try {
    return gunzipSync(Buffer.concat([d.update(sifreli), d.final()]));
  } catch {
    throw new Error("Yedek açılamadı: parola yanlış ya da dosya bozulmuş/değiştirilmiş.");
  }
}

export const SQLITE_BASLIK = Buffer.from("SQLite format 3\0");
