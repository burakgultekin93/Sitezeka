// pnpm pilot:yedek-dogrula [--dosya <yol>] — en son (ya da verilen) yedeği GEÇİCİ klasöre açar, SQLite bütünlüğünü ve tablo sayısını denetler,
// geçici dosyayı siler. Canlı DB'ye dokunmaz. Haftalık cron önerilir. Çıkış kodu: 0 tamam · 1 doğrulama başarısız.
// Ortam: YEDEK_PAROLA (zorunlu), YEDEK_DIZIN, DATABASE_URL (canlı DB ile tablo sayısı karşılaştırması için; yoksa yalnız yedek denetlenir).
import { PrismaClient } from "@prisma/client";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DOSYA_SON_EK, SQLITE_BASLIK, argumanlar, dbUrl, dbYoluOku, dosyaArsiviListele, yedekCoz } from "./pilot-ortak";
import { enYeniYedek, yedekYasi, yedekDizini } from "./pilot-yedek-yas";

async function tablolar(yol: string): Promise<{ bütünlük: boolean; tablolar: string[]; kayit: number }> {
  const p = new PrismaClient({ datasourceUrl: dbUrl(yol) });
  try {
    const r = await p.$queryRawUnsafe<{ integrity_check: string }[]>("PRAGMA integrity_check");
    const t = (await p.$queryRawUnsafe<{ name: string }[]>("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")).map((x) => x.name);
    let kayit = 0;
    if (t.includes("Site")) kayit = Number((await p.$queryRawUnsafe<{ n: bigint | number }[]>('SELECT COUNT(*) AS n FROM "Site"'))[0]!.n);
    return { bütünlük: r.length === 1 && r[0]!.integrity_check === "ok", tablolar: t, kayit };
  } finally { await p.$disconnect(); }
}

export interface DogrulamaSonucu { tamam: boolean; dosya: string; yasSaat: number; tablo: number; canliTablo: number | null; site: number; dosyaSayisi: number | null; sorunlar: string[] }

export async function yedekDogrula(opts: { dizin: string; parola: string; dosya?: string; canliDb?: string; simdi?: Date }): Promise<DogrulamaSonucu> {
  const sorunlar: string[] = [];
  const en = opts.dosya ? { ad: opts.dosya, yol: resolve(opts.dosya), zaman: new Date(NaN) } : enYeniYedek(opts.dizin);
  if (!en) throw new Error(`Doğrulanacak yedek yok: ${opts.dizin}`);
  const yas = opts.dosya ? { yasSaat: NaN } : yedekYasi(opts.dizin, opts.simdi);
  const gecici = mkdtempSync(join(tmpdir(), "yedek-dogrula-"));
  try {
    const ham = yedekCoz(readFileSync(en.yol), opts.parola); // parola yanlış/bozuk -> hata
    if (!ham.subarray(0, 16).equals(SQLITE_BASLIK)) throw new Error("Çözülen içerik SQLite değil.");
    const dosya = join(gecici, "dogrula.db");
    writeFileSync(dosya, ham, { mode: 0o600 });
    const y = await tablolar(dosya);
    if (!y.bütünlük) sorunlar.push("PRAGMA integrity_check 'ok' dönmedi.");
    if (y.tablolar.length === 0) sorunlar.push("Yedekte hiç tablo yok.");
    let canliTablo: number | null = null;
    if (opts.canliDb && existsSync(opts.canliDb)) {
      canliTablo = (await tablolar(opts.canliDb)).tablolar.length;
      if (y.tablolar.length < canliTablo) sorunlar.push(`Yedekte ${y.tablolar.length} tablo var, canlı veritabanında ${canliTablo} (yedek eski şema olabilir ya da eksik).`);
    }
    if (!y.tablolar.includes("Site")) sorunlar.push("'Site' tablosu yok.");
    // Eşlik eden dosya arşivi varsa o da çözülüp listelenir (parola/bozulma/yol denetimi).
    const arsiv = en.yol.slice(0, -".db.gz.enc".length) + DOSYA_SON_EK;
    let dosyaSayisi: number | null = null;
    if (existsSync(arsiv)) dosyaSayisi = dosyaArsiviListele(yedekCoz(readFileSync(arsiv), opts.parola)).filter((g) => !g.endsWith("/")).length;
    return { tamam: sorunlar.length === 0, dosyaSayisi, dosya: en.ad, yasSaat: yas.yasSaat ?? NaN, tablo: y.tablolar.length, canliTablo, site: y.kayit, sorunlar };
  } finally { rmSync(gecici, { recursive: true, force: true }); }
}

if (require.main === module) {
  (async () => {
    const { secenek } = argumanlar();
    let canli: string | undefined;
    try { canli = dbYoluOku(); } catch { /* canlı DB yok: yalnız yedek */ }
    const r = await yedekDogrula({ dizin: yedekDizini(), parola: process.env.YEDEK_PAROLA ?? "", dosya: typeof secenek.dosya === "string" ? secenek.dosya : undefined, canliDb: canli });
    console.log(`[yedek-dogrula] ${r.tamam ? "TAMAM" : "BAŞARISIZ"}: ${r.dosya} · ${r.tablo} tablo${r.canliTablo !== null ? ` (canlı: ${r.canliTablo})` : ""} · ${r.site} site${r.dosyaSayisi !== null ? ` · ${r.dosyaSayisi} dosya arşivde` : ""}${Number.isFinite(r.yasSaat) ? ` · ${r.yasSaat} saat önce alınmış` : ""}`);
    for (const s of r.sorunlar) console.error(`[yedek-dogrula] SORUN: ${s}`);
    process.exit(r.tamam ? 0 : 1);
  })().catch((e) => { console.error("[yedek-dogrula] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
}
