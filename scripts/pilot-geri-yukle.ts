// pnpm pilot:geri-yukle <yedek-dosyası> [--hedef <db yolu>] [--onayla]
// Yedeği çözer (AES-256-GCM + gzip), SQLite bütünlüğünü doğrular, hedef DB'yi değiştirir.
// ÖNCE UYGULAMAYI DURDURUN (docker compose stop web). Mevcut DB silinmez: <hedef>.onceki-<damga> adıyla saklanır.
// Ortam: YEDEK_PAROLA (zorunlu), DATABASE_URL (--hedef verilmezse hedef bu).
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DOSYA_SON_EK, SQLITE_BASLIK, argumanlar, dbYoluOku, dosyaArsiviAc, dosyaKoku, yedekCoz } from "./pilot-ortak";
import { sqliteButunluk } from "./pilot-yedek";

export async function geriYukle(opts: { dosya: string; hedef: string; parola: string; onayla: boolean; dosyaKok?: string }): Promise<{ hedef: string; onceki: string | null; site: number; dosyaGeri: number | null; dosyaOnceki: string[] }> {
  const { dosya, hedef, parola, onayla } = opts;
  if (!existsSync(dosya)) throw new Error(`Yedek dosyası yok: ${dosya}`);
  const ham = yedekCoz(readFileSync(dosya), parola);
  if (!ham.subarray(0, 16).equals(SQLITE_BASLIK)) throw new Error("Çözülen içerik SQLite değil.");
  const hedefDizin = dirname(hedef);
  mkdirSync(hedefDizin, { recursive: true });
  const gecici = `${hedef}.geriyukle-${process.pid}`;
  writeFileSync(gecici, ham, { mode: 0o600 });
  try {
    const b = await sqliteButunluk(gecici);
    if (!b.tamam) throw new Error("Geri yüklenecek yedek bütünlük denetiminden geçmedi; hedef değiştirilmedi.");
    let onceki: string | null = null;
    if (existsSync(hedef)) {
      if (!onayla) throw new Error(`Hedef DB zaten var (${hedef}). Üzerine yazmak için --onayla verin (mevcut dosya .onceki-... olarak saklanır).`);
      onceki = `${hedef}.onceki-${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z")}`;
      copyFileSync(hedef, onceki);
    }
    for (const ek of ["-wal", "-shm", "-journal"]) rmSync(hedef + ek, { force: true }); // eski WAL yeni dosyaya karışmasın
    // Eşlik eden dosya arşivi (aynı damga) varsa DB ile birlikte açılır; yoksa atlanır.
    const arsiv = dosya.endsWith(".db.gz.enc") ? dosya.slice(0, -".db.gz.enc".length) + DOSYA_SON_EK : null;
    let dosyaGeri: number | null = null; let dosyaOnceki: string[] = [];
    const kok = opts.dosyaKok ?? dosyaKoku(hedef);
    if (arsiv && existsSync(arsiv)) {
      mkdirSync(kok, { recursive: true });
      const d = dosyaArsiviAc(readFileSync(arsiv), parola, kok, new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z")); // hata -> DB değişmeden iptal
      dosyaGeri = d.dosya; dosyaOnceki = d.onceki;
    }
    renameSync(gecici, hedef);
    return { hedef, onceki, site: b.site, dosyaGeri, dosyaOnceki };
  } catch (e) {
    rmSync(gecici, { force: true });
    throw e;
  }
}

async function main() {
  const { konum, secenek } = argumanlar();
  if (!konum[0]) throw new Error("Kullanım: pnpm pilot:geri-yukle <yedek-dosyası> [--hedef <db yolu>] [--onayla]");
  const hedef = typeof secenek.hedef === "string" ? resolve(secenek.hedef) : dbYoluOku();
  const r = await geriYukle({ dosya: resolve(konum[0]), hedef, parola: process.env.YEDEK_PAROLA ?? "", onayla: secenek.onayla === true });
  console.log(`[geri-yukle] tamam: ${r.hedef} (${r.site} site)${r.onceki ? ` · eski DB: ${r.onceki}` : ""}`);
  console.log(r.dosyaGeri === null ? "[geri-yukle] dosya arşivi yok (yönetim planı dosyaları geri yüklenmedi)." : `[geri-yukle] ${r.dosyaGeri} dosya geri yüklendi${r.dosyaOnceki.length ? ` · eski klasörler: ${r.dosyaOnceki.join(", ")}` : ""}`);
  console.log("[geri-yukle] Uygulamayı yeniden başlatın ve giriş + daire listesini kontrol edin.");
}
if (require.main === module) main().catch((e) => { console.error("[geri-yukle] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
