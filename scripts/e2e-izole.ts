// Tam izole e2e: ayrı SQLite + next dev (ısıtılmış) + her spec dosyası öncesi taze seed.
// Kök neden (V3-D3): next dev soğuk derlemesi (zaman aşımı/ECONNRESET) + veri değiştiren testlerin DB'yi bir sonraki
// dosyaya kirli bırakması. // Ek bulgu: next start (üretim) ile router.refresh() sonrası bazı ekranlar bayat veri gösteriyor (v210 hukuk dosyaları belge sayısı);
// bu yüzden sunucu next dev kalır. Çözüm: ısıtma + dosya başına sunucu yeniden başlatma + taze DB kopyası + uzun zaman aşımları.
// Kullanım: pnpm test:e2e:izole [--uretim] [spec-dosyası-filtresi...]
//   --uretim: next dev yerine `next build` + `next start` (yayın derlemesi, Render ile aynı davranış) ile koşar. Varsayılan next dev.
// V3-D4 kök nedeni: eski router.refresh() action yanıtıyla çakışıyordu; düzeltme lib/db.ts (yazma -> revalidatePath) + istemci refresh'lerinin kaldırılması.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { copyFileSync, readdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const WEB = resolve(KOK, "apps/web");
const DB = resolve(KOK, "prisma", process.env.E2E_DB ?? "e2e.db"); // E2E_DB: paralel koşular (başka ajan) aynı DB dosyasını ezmesin
const PORT = process.env.PORT ?? "3101";
const DIST = process.env.NEXT_DIST_DIR ?? ".next-e2e";
const URETIM = process.argv.includes("--uretim");
const env = { ...process.env, DATABASE_URL: `file:${DB}`, PORT, NEXT_DIST_DIR: DIST };

function senkron(cmd: string, args: string[], cwd = KOK, ek: Record<string, string> = {}) {
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit", env: { ...env, ...ek } });
  if (r.status !== 0) throw new Error(`Başarısız: ${cmd} ${args.join(" ")}`);
}
// SQLite dosyası çalışan sunucu açıkken değiştirilemez (silinen dosyaya yazar / kilit hatası verir). Bu yüzden her spec
// dosyası öncesi: sunucu durdur -> hazır şablon DB'yi kopyala -> sunucu başlat -> ısıt.
const SABLON = DB.replace(/\.db$/, "-sablon.db");
const sablonKur = () => senkron("pnpm", ["exec", "tsx", "scripts/test-db.ts", SABLON], KOK, { DATABASE_URL: `file:${SABLON}` });
let sunucu: ChildProcess | null = null;
const durdur = async () => {
  if (!sunucu) return;
  const s = sunucu; sunucu = null;
  await new Promise<void>((ok) => { const grup = (sig: NodeJS.Signals) => { try { process.kill(-s.pid!, sig); } catch { /* bitmiş */ } };
    s.once("exit", () => setTimeout(ok, 500)); grup("SIGTERM"); setTimeout(() => { grup("SIGKILL"); ok(); }, 5000); });
};
// Isıtma listesi: src/app altındaki dinamik olmayan sayfa rotaları (dev derlemesi ilk istekte yapılır; testler soğuk derleme beklemesin).
function rotalar(dizin = resolve(WEB, "src/app"), on = ""): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dizin, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (e.name.startsWith("[") || e.name === "api" || e.name.startsWith("_")) continue;
      out.push(...rotalar(resolve(dizin, e.name), e.name.startsWith("(") ? on : `${on}/${e.name}`));
    } else if (e.name === "page.tsx") out.push(on || "/");
  }
  return out;
}
// Dinamik rotalar için örnek adresler (ilk ziyarette derleme 10 sn'yi aşabiliyor).
const ROTALAR = [...rotalar(), "/hukuk/bilgi-bankasi/gecikme-tazminati", "/sakin/B-7", "/bakiye/B-7", "/cari/yok", "/raporlar/mizan", "/makbuz/yok", "/giris/kvkk/yok"];
let ilkIsitma = true;
async function baslat() {
  for (const ek of ["", "-journal", "-wal", "-shm"]) rmSync(DB + ek, { force: true });
  copyFileSync(SABLON, DB);
  sunucu = spawn("pnpm", ["exec", "next", URETIM ? "start" : "dev", "-p", PORT], { cwd: WEB, stdio: "ignore", env, detached: true });
  await bekle(`http://localhost:${PORT}/panel`, 180000);
  // Isıtma: sık kullanılan rotalar (Prisma bağlantısı + ilk render) testlerden önce hazır olsun.
  if (ilkIsitma) { // derleme önbelleği (.next-e2e/cache) sonraki yeniden başlatmalarda korunur
    ilkIsitma = false;
    for (const y of ROTALAR) { try { await fetch(`http://localhost:${PORT}${y}`); } catch { /* yoksa geç */ } }
  }
}

async function bekle(url: string, ms: number) {
  const bitis = Date.now() + ms;
  while (Date.now() < bitis) {
    try { if ((await fetch(url)).status < 500) return; } catch { /* henüz açık değil */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Sunucu açılmadı: ${url}`);
}

async function main() {
  const t0 = Date.now();
  const filtre = process.argv.slice(2).filter((a) => a !== "--uretim");
  sablonKur();
  rmSync(resolve(WEB, DIST), { recursive: true, force: true });
  if (URETIM) senkron("pnpm", ["exec", "next", "build"], WEB);
  process.on("exit", () => { try { if (sunucu?.pid) process.kill(-sunucu.pid, "SIGKILL"); } catch { /* */ } });
  try {
    const dosyalar = readdirSync(resolve(WEB, "e2e")).filter((d) => d.endsWith(".spec.ts")).sort()
      .filter((d) => filtre.length === 0 || filtre.some((f) => d.includes(f)));
    const dusen: string[] = [];
    for (const d of dosyalar) {
      await durdur();
      await baslat();
      const r = spawnSync("pnpm", ["exec", "playwright", "test", `e2e/${d}`], { cwd: WEB, stdio: "inherit", env });
      if (r.status !== 0) dusen.push(d);
    }
    const sn = Math.round((Date.now() - t0) / 1000);
    console.log(`\n=== e2e izole: ${dosyalar.length - dusen.length}/${dosyalar.length} dosya yeşil, süre ${sn} sn ===`);
    if (dusen.length) console.log("Düşen: " + dusen.join(", "));
    process.exitCode = dusen.length ? 1 : 0;
  } finally { await durdur(); }
}
main().catch((e) => { console.error(e); process.exit(1); });
