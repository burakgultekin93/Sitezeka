// PIL-A betikleri için ortak yardımcılar: DB yolu, argüman okuma, yedek şifreleme (Node crypto, yeni paket yok).
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { dirname, isAbsolute, resolve } from "node:path";
import { renameSync } from "node:fs";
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
  const d = createDecipheriv("aes-256-gcm", scryptSync(parolaKontrol(parola), tuz, 32), iv, { authTagLength: 16 });
  d.setAuthTag(etiket);
  try {
    return gunzipSync(Buffer.concat([d.update(sifreli), d.final()]));
  } catch {
    throw new Error("Yedek açılamadı: parola yanlış ya da dosya bozulmuş/değiştirilmiş.");
  }
}

export const SQLITE_BASLIK = Buffer.from("SQLite format 3\0");

// ---------------------------------------------------------------- yüklenen dosya klasörleri (yedeğin ikinci arşivi)
// Yönetim planı dosyaları <kök>/yonetim-planlari/<siteId>/... (kök: YONETIM_PLANI_KOK, yoksa DB klasörü). Sistemdeki `tar` kullanılır
// (node:bookworm-slim imajında hazır; yeni paket yok). Arşiv adı: sitezeka-<damga>.dosyalar.enc (aynı şifreleme biçimi).
export const DOSYA_KLASORLERI = ["yonetim-planlari"] as const;
export const DOSYA_SON_EK = ".dosyalar.enc";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Dosya kökü: YONETIM_PLANI_KOK, yoksa DB'nin klasörü. */
export const dosyaKoku = (dbYolu: string) => (process.env.YONETIM_PLANI_KOK ? resolve(process.env.YONETIM_PLANI_KOK) : dirname(dbYolu));

const bosMu = (yol: string) => { try { return readdirSync(yol).length === 0; } catch { return true; } };

/** Var olan (ve boş olmayan) dosya klasörlerini tar'a alır. Hiçbiri yoksa null (sorunsuz geçilir). */
export function dosyalariArsivle(kok: string): Buffer | null {
  const var_ = DOSYA_KLASORLERI.filter((k) => existsSync(join(kok, k)) && !bosMu(join(kok, k)));
  if (var_.length === 0) return null;
  const r = spawnSync("tar", ["-cf", "-", "-C", kok, ...var_], { maxBuffer: 2 ** 31 - 1 });
  if (r.status !== 0) throw new Error(`tar başarısız: ${r.error?.message ?? r.stderr?.toString() ?? r.status}`);
  return r.stdout;
}

/** Tar'ın içindeki girişleri döndürür; yalnız izinli klasörler ve güvenli yollar kabul edilir (yol kaçışı reddedilir). */
export function dosyaArsiviListele(tar: Buffer): string[] {
  const r = spawnSync("tar", ["-tf", "-"], { input: tar, maxBuffer: 2 ** 28 });
  if (r.status !== 0) throw new Error("Dosya arşivi okunamadı (tar).");
  const ler = r.stdout.toString("utf8").split("\n").filter(Boolean);
  for (const g of ler) {
    if (g.startsWith("/") || g.split("/").includes("..") || !DOSYA_KLASORLERI.some((k) => g === k || g === k + "/" || g.startsWith(k + "/"))) throw new Error(`Dosya arşivinde beklenmeyen yol: ${g}`);
  }
  return ler;
}

/** Şifreli dosya arşivini çözer ve hedef köke açar. Var olan klasörler silinmez: `.onceki-<damga>` adıyla kenara alınır. */
export function dosyaArsiviAc(sifreli: Buffer, parola: string, hedefKok: string, damga: string): { dosya: number; onceki: string[] } {
  const tar = yedekCoz(sifreli, parola);
  const girisler = dosyaArsiviListele(tar);
  const onceki: string[] = [];
  const gecici = mkdtempSync(join(tmpdir(), "dosya-geri-"));
  try {
    const t = join(gecici, "a.tar");
    writeFileSync(t, tar, { mode: 0o600 });
    for (const k of new Set(girisler.map((g) => g.split("/")[0]!))) {
      const y = join(hedefKok, k);
      if (existsSync(y)) { renameSync(y, `${y}.onceki-${damga}`); onceki.push(`${y}.onceki-${damga}`); }
    }
    const r = spawnSync("tar", ["-xf", t, "-C", hedefKok]);
    if (r.status !== 0) throw new Error("Dosya arşivi açılamadı (tar).");
    return { dosya: girisler.filter((g) => !g.endsWith("/")).length, onceki };
  } finally { rmSync(gecici, { recursive: true, force: true }); }
}
