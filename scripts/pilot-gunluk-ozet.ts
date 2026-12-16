// pnpm pilot:gunluk-ozet — son 24 saatin hata özeti: hata sayısı, en sık 5 hata, yedek yaşı, disk doluluğu. Düz metin (e-posta/WhatsApp gönderimi sonra).
// Çıkış kodu: 0 · 1 kritik (yedek 26 saatten eski/yok ya da disk >%85). Hata sayısı yalnız metne yansır (çıkış kodunu etkilemez).
// Ortam: LOG_DIZIN (varsayılan <db klasörü>/log), YEDEK_DIZIN, DATABASE_URL.
import { readdirSync, readFileSync, statfsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { logDizini } from "../apps/web/src/lib/log";
import { yedekDizini, yedekYasi } from "./pilot-yedek-yas";
import { dbYoluOku } from "./pilot-ortak";

export interface HataGrubu { mesaj: string; sayi: number; yol: string; sonZaman: string }
export function logOzetle(dizin: string, simdi = new Date(), saat = 24): { hata: number; uyari: number; satir: number; bozuk: number; enSik: HataGrubu[] } {
  const bas = simdi.getTime() - saat * 3_600_000;
  const gunler = new Set([new Date(bas).toISOString().slice(0, 10), simdi.toISOString().slice(0, 10)]);
  let adlar: string[] = [];
  try { adlar = readdirSync(dizin); } catch { /* log klasörü henüz yok: hata yok */ }
  const gruplar = new Map<string, HataGrubu>();
  let hata = 0, uyari = 0, satir = 0, bozuk = 0;
  for (const ad of adlar) {
    const m = ad.match(/^sitezeka-(\d{4}-\d{2}-\d{2})\.jsonl$/);
    if (!m || !gunler.has(m[1]!)) continue;
    for (const s of readFileSync(join(dizin, ad), "utf8").split("\n")) {
      if (!s.trim()) continue;
      let k: { zaman?: string; seviye?: string; mesaj?: string; yol?: string };
      try { k = JSON.parse(s); } catch { bozuk++; continue; }
      const t = Date.parse(k.zaman ?? "");
      if (!Number.isFinite(t) || t < bas || t > simdi.getTime()) continue;
      satir++;
      if (k.seviye === "uyari") uyari++;
      if (k.seviye !== "hata") continue;
      hata++;
      const anahtar = (k.mesaj ?? "?").replace(/\d+/g, "#");
      const g = gruplar.get(anahtar);
      if (g) { g.sayi++; if ((k.zaman ?? "") > g.sonZaman) { g.sonZaman = k.zaman ?? ""; g.yol = k.yol ?? g.yol; } }
      else gruplar.set(anahtar, { mesaj: k.mesaj ?? "?", sayi: 1, yol: k.yol ?? "", sonZaman: k.zaman ?? "" });
    }
  }
  return { hata, uyari, satir, bozuk, enSik: [...gruplar.values()].sort((a, b) => b.sayi - a.sayi).slice(0, 5) };
}

export function diskDurumu(yol: string): { doluYuzde: number; bosGB: number } | null {
  try { const s = statfsSync(yol); return { doluYuzde: Math.round((1 - s.bavail / s.blocks) * 100), bosGB: Math.round((s.bavail * s.bsize) / 1e8) / 10 }; } catch { return null; }
}

export function ozetMetni(o: { logDizin: string; yedekDizin: string; diskYolu: string; simdi?: Date }): { metin: string; dikkat: boolean; kritik: boolean } {
  const simdi = o.simdi ?? new Date();
  const l = logOzetle(o.logDizin, simdi);
  const y = yedekYasi(o.yedekDizin, simdi);
  const d = diskDurumu(o.diskYolu);
  const kritik = y.eski || (d !== null && d.doluYuzde > 85);
  const dikkat = kritik || l.hata > 0;
  const s: string[] = [
    `SiteZeka günlük özet — ${simdi.toISOString().slice(0, 16).replace("T", " ")} UTC (son 24 saat)`,
    `Durum: ${dikkat ? "DİKKAT" : "NORMAL"}`,
    "",
    `Hata sayısı: ${l.hata}${l.uyari ? ` (+${l.uyari} uyarı)` : ""}`,
  ];
  if (l.enSik.length) { s.push("En sık hatalar:"); l.enSik.forEach((g, i) => s.push(`  ${i + 1}. [${g.sayi}x] ${g.mesaj}  (${g.yol || "-"}, son: ${g.sonZaman.slice(11, 16)} UTC)`)); }
  if (l.bozuk) s.push(`Okunamayan log satırı: ${l.bozuk}`);
  s.push("", `Yedek: ${y.mesaj}`);
  s.push(d ? `Disk: %${d.doluYuzde} dolu, ${d.bosGB} GB boş${d.doluYuzde > 85 ? "  <- UYARI: %85 üstü" : ""}` : "Disk: okunamadı");
  return { metin: s.join("\n"), dikkat, kritik };
}

if (require.main === module) {
  const dbYolu = (() => { try { return dbYoluOku(); } catch { return resolve("."); } })();
  const r = ozetMetni({ logDizin: logDizini(), yedekDizin: yedekDizini(), diskYolu: dirname(dbYolu) });
  console.log(r.metin);
  process.exit(r.kritik ? 1 : 0);
}
