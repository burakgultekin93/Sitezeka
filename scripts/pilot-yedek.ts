// pnpm pilot:yedek — SQLite çevrimiçi yedek (VACUUM INTO: sunucu çalışırken tutarlı anlık görüntü), gzip + AES-256-GCM.
// Ortam: DATABASE_URL (zorunlu), YEDEK_PAROLA (zorunlu, >=16), YEDEK_DIZIN (varsayılan: <db klasörü>/yedek),
//        YEDEK_SAKLA_GUN (varsayılan 30), YEDEK_UZAK_KOMUT (isteğe bağlı kanca; yedek dosyası $YEDEK_DOSYA ortam değişkeniyle verilir).
// Çıkış kodu: 0 tamam · 1 hata (yedek alınamadı) · 2 yedek alındı ama uzak kopya başarısız.
import { PrismaClient } from "@prisma/client";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { DOSYA_SON_EK, SQLITE_BASLIK, dbUrl, dbYoluOku, dosyaKoku, dosyalariArsivle, parolaKontrol, yedekSifrele } from "./pilot-ortak";

const ON_EK = "sitezeka-";
const SON_EK = ".db.gz.enc";
const damga = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z"); // 20261207T030000Z
const damgadanTarih = (ad: string): Date | null => {
  const m = ad.slice(ON_EK.length, ad.length - SON_EK.length).match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  return m ? new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!, +m[6]!)) : null;
};

/** Yedek klasöründe eskileri siler: saklama süresinden eski VE en yeni `enAz` yedeğin dışında kalanlar. */
export function eskileriSil(dizin: string, gun: number, simdi = new Date(), enAz = 7): string[] {
  const dosyalar = readdirSync(dizin).filter((a) => a.startsWith(ON_EK) && a.endsWith(SON_EK)).map((a) => ({ ad: a, t: damgadanTarih(a) })).filter((x): x is { ad: string; t: Date } => !!x.t).sort((a, b) => b.t.getTime() - a.t.getTime());
  const silinen: string[] = [];
  dosyalar.forEach((d, i) => {
    if (i >= enAz && simdi.getTime() - d.t.getTime() > gun * 86_400_000) { rmSync(join(dizin, d.ad)); silinen.push(d.ad); const es = d.ad.slice(0, -SON_EK.length) + DOSYA_SON_EK; if (existsSync(join(dizin, es))) { rmSync(join(dizin, es)); silinen.push(es); } }
  });
  return silinen;
}

export async function sqliteButunluk(yol: string): Promise<{ tamam: boolean; site: number }> {
  const p = new PrismaClient({ datasourceUrl: dbUrl(yol) });
  try {
    const r = await p.$queryRawUnsafe<{ integrity_check: string }[]>("PRAGMA integrity_check");
    const site = await p.site.count();
    return { tamam: r.length === 1 && r[0]!.integrity_check === "ok", site };
  } finally { await p.$disconnect(); }
}

export async function yedekAl(opts: { dbYolu: string; dizin: string; parola: string; saklaGun: number; simdi?: Date; dosyaKok?: string }): Promise<{ dosya: string; dosyaArsivi: string | null; boyut: number; site: number; silinen: string[] }> {
  const { dbYolu, dizin, parola, saklaGun } = opts;
  parolaKontrol(parola);
  if (!existsSync(dbYolu)) throw new Error(`Veritabanı bulunamadı: ${dbYolu}`);
  mkdirSync(dizin, { recursive: true, mode: 0o700 });
  const simdi = opts.simdi ?? new Date();
  const gecici = join(dizin, `.gecici-${process.pid}-${Date.now()}.db`);
  const kaynak = new PrismaClient({ datasourceUrl: dbUrl(dbYolu) });
  try {
    await kaynak.$executeRawUnsafe(`VACUUM INTO '${gecici.replace(/'/g, "''")}'`);
  } finally { await kaynak.$disconnect(); }
  try {
    const b = await sqliteButunluk(gecici);
    if (!b.tamam) throw new Error("Yedek bütünlük denetiminden geçmedi (PRAGMA integrity_check); yedek yazılmadı.");
    const ham = readFileSync(gecici);
    if (!ham.subarray(0, 16).equals(SQLITE_BASLIK)) throw new Error("Yedek geçerli bir SQLite dosyası değil.");
    const hedef = join(dizin, `${ON_EK}${damga(simdi)}${SON_EK}`);
    const sifreli = yedekSifrele(ham, parola);
    writeFileSync(hedef + ".kismi", sifreli, { mode: 0o600 });
    renameSync(hedef + ".kismi", hedef); // yarım yazılmış yedek asla geçerli dosya adıyla durmaz
    chmodSync(hedef, 0o600);
    // Yüklenen dosyalar (yönetim planı vb.): aynı damga, ayrı şifreli arşiv. Klasör yok/boşsa atlanır.
    let dosyaArsivi: string | null = null;
    const tar = dosyalariArsivle(opts.dosyaKok ?? dosyaKoku(dbYolu));
    if (tar) {
      dosyaArsivi = hedef.slice(0, -SON_EK.length) + DOSYA_SON_EK;
      writeFileSync(dosyaArsivi + ".kismi", yedekSifrele(tar, parola), { mode: 0o600 });
      renameSync(dosyaArsivi + ".kismi", dosyaArsivi);
      chmodSync(dosyaArsivi, 0o600);
    }
    return { dosya: hedef, dosyaArsivi, boyut: sifreli.length, site: b.site, silinen: eskileriSil(dizin, saklaGun, simdi) };
  } finally {
    for (const ek of ["", "-journal", "-wal", "-shm"]) rmSync(gecici + ek, { force: true });
  }
}

async function main() {
  const dbYolu = dbYoluOku();
  const dizin = resolve(process.env.YEDEK_DIZIN ?? join(dirname(dbYolu), "yedek"));
  const r = await yedekAl({ dbYolu, dizin, parola: process.env.YEDEK_PAROLA ?? "", saklaGun: Number(process.env.YEDEK_SAKLA_GUN ?? 30) });
  console.log(`[yedek] tamam: ${r.dosya} (${(r.boyut / 1024).toFixed(1)} KB, ${r.site} site)${r.dosyaArsivi ? ` + dosya arşivi ${basename(r.dosyaArsivi)}` : " · dosya klasörü yok/boş"}${r.silinen.length ? ` · ${r.silinen.length} eski yedek silindi` : ""}`);
  const kanca = process.env.YEDEK_UZAK_KOMUT;
  if (kanca) {
    // Uzak kopya kancası: ör. YEDEK_UZAK_KOMUT='rclone copy "$YEDEK_DOSYA" uzak:sitezeka-yedek/'  (hedef sonra belirlenecek)
    // Kanca her dosya için ayrı çalışır (DB yedeği, varsa dosya arşivi).
    let tamam = true;
    for (const d of [r.dosya, r.dosyaArsivi].filter((x): x is string => !!x)) {
      const k = spawnSync("sh", ["-c", kanca], { stdio: "inherit", env: { ...process.env, YEDEK_DOSYA: d, YEDEK_ADI: basename(d) } });
      if (k.status !== 0) tamam = false;
    }
    if (!tamam) { console.error("[yedek] UYARI: uzak kopya başarısız (yerel yedek duruyor)."); process.exit(2); }
    console.log("[yedek] uzak kopya tamam.");
  } else console.log("[yedek] UYARI: YEDEK_UZAK_KOMUT tanımsız; yedek yalnız bu sunucuda. Disk kaybı = veri kaybı.");
}

if (require.main === module) main().catch((e) => { console.error("[yedek] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
