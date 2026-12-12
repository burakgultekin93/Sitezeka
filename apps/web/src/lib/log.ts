// Pilot hata kaydı (paketsiz): JSON satırı -> stdout + <log klasörü>/sitezeka-YYYY-MM-DD.jsonl (günlük dosya, 30 gün tutulur).
// Log klasörü: LOG_DIZIN, yoksa DATABASE_URL'in klasörü + /log  (pilotta /data/log). Yazma hatası uygulamayı ASLA düşürmez.
// Yalnız Node çalışma zamanında import edin (instrumentation.ts bunu NEXT_RUNTIME kontrolüyle yapar).
import { appendFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { kimlikKisalt, maskele, yolMaskele } from "./log-maske";

export const LOG_SAKLA_GUN = 30;
export type LogSeviye = "bilgi" | "uyari" | "hata";
export interface LogKaydi {
  zaman: string; seviye: LogSeviye; yol: string; kullanici: string; mesaj: string; iz: string;
  tur?: string; ad?: string; konum?: string;
}

export function logDizini(env: Record<string, string | undefined> = process.env): string {
  if (env.LOG_DIZIN) return resolve(env.LOG_DIZIN);
  const u = env.DATABASE_URL;
  if (u?.startsWith("file:")) {
    const y = u.slice(5).split("?")[0]!;
    return join(dirname(isAbsolute(y) ? y : resolve(process.cwd(), "prisma", y)), "log");
  }
  return resolve(process.cwd(), "log");
}

const dosyaAdi = (t: Date) => `sitezeka-${t.toISOString().slice(0, 10)}.jsonl`;

/** Saklama süresinden eski günlük dosyalarını siler (ad içindeki tarihe göre). */
export function eskiLoglariSil(dizin: string, simdi = new Date(), gun = LOG_SAKLA_GUN): string[] {
  const silinen: string[] = [];
  for (const a of readdirSync(dizin)) {
    const m = a.match(/^sitezeka-(\d{4}-\d{2}-\d{2})\.jsonl$/);
    if (m && simdi.getTime() - Date.parse(`${m[1]}T00:00:00Z`) > gun * 86_400_000) { rmSync(join(dizin, a)); silinen.push(a); }
  }
  return silinen;
}

let sonTemizlik = "";
export function logYaz(k: { seviye?: LogSeviye; yol?: string | null; kullanici?: string; mesaj: unknown; iz?: string; tur?: string; ad?: string; konum?: string }, simdi = new Date(), dizin = logDizini()): LogKaydi {
  const kayit: LogKaydi = {
    zaman: simdi.toISOString(), seviye: k.seviye ?? "hata", yol: yolMaskele(k.yol), kullanici: k.kullanici ?? "",
    mesaj: maskele(k.mesaj), iz: k.iz ?? Math.random().toString(36).slice(2, 10),
    ...(k.tur ? { tur: k.tur } : {}), ...(k.ad ? { ad: maskele(k.ad, 80) } : {}), ...(k.konum ? { konum: maskele(k.konum, 200) } : {}),
  };
  const satir = JSON.stringify(kayit);
  console.error(satir);
  try {
    mkdirSync(dizin, { recursive: true, mode: 0o700 });
    appendFileSync(join(dizin, dosyaAdi(simdi)), satir + "\n", { mode: 0o600 });
    const gun = simdi.toISOString().slice(0, 10);
    if (sonTemizlik !== gun) { sonTemizlik = gun; eskiLoglariSil(dizin, simdi); }
  } catch (e) {
    console.error(`[log] dosyaya yazılamadı: ${e instanceof Error ? e.message : "?"}`);
  }
  return kayit;
}

/** İlk 3 uygulama kare konumu (dosya:satır). Mesaj değil, yalnız yol: kişisel veri taşımaz. */
function konumCikar(yigin: string | undefined): string {
  return (yigin ?? "").split("\n").filter((s) => /^\s*at /.test(s)).filter((s) => !s.includes("node_modules") && !s.includes("node:")).slice(0, 3).map((s) => s.trim().replace(/^at\s+/, "").replace(/^.*\((.*)\)$/, "$1")).join(" < ");
}

/** instrumentation.ts onRequestError için: Next istek bilgisi + hata -> kayıt. */
export async function istekHatasiKaydet(
  err: unknown,
  istek: { path: string; method: string; headers: Record<string, string | string[] | undefined> },
  baglam: { routeType?: string; routePath?: string },
): Promise<LogKaydi> {
  const e = err as { message?: string; name?: string; digest?: string; stack?: string };
  let kullanici = "";
  try {
    const ck = String(istek.headers.cookie ?? "").split(/;\s*/).find((c) => c.startsWith("sz_oturum="))?.slice(10);
    if (ck) {
      const { jetonDogrula } = await import("./oturum-imza");
      const j = await jetonDogrula(decodeURIComponent(ck));
      if (j) kullanici = `${[...new Set(j.r.map((x) => x.r))].join("+")}:${kimlikKisalt(j.k)}`;
    }
  } catch { /* kimlik çözülemedi: boş bırak */ }
  const kopma = /^(aborted|socket hang up|read ECONNRESET)$/i.test(e?.message ?? ""); // istemci sekmeyi kapattı/gezindi: hata değil, uyarı
  return logYaz({ seviye: kopma ? "uyari" : "hata", yol: istek.path, kullanici, mesaj: e?.message ?? String(err), iz: e?.digest, tur: `${istek.method} ${baglam.routeType ?? ""}`.trim(), ad: e?.name, konum: konumCikar(e?.stack) });
}
