// HATA-FT1 duman testi: arsa payı girilmemiş sitede ESIT ile fatura onaylanır, ARSA_PAYI anlaşılır hata verir;
// arsa payı dolu sitede ikisi de çalışır. Geçici DB kullanır, dev.db'ye dokunmaz.
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const kavanoz = new Map<string, string>();
const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") {
    return { cookies: async () => ({
      get: (ad: string) => (kavanoz.has(ad) ? { name: ad, value: kavanoz.get(ad)! } : undefined),
      set: (ad: string, v: string) => { kavanoz.set(ad, v); },
      delete: (ad: string) => { kavanoz.delete(ad); },
    }) };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "ft1-"));
  const dbDosya = join(dizin, "sitezeka.db");
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "ft1-gizli-anahtar-0123456789", ERISIM_SIFRE: "erisim-sifresi-1" });
  delete process.env.DEMO_BUGUN;
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    assert.equal(m.status, 0, m.stdout + m.stderr);
    const { PrismaClient } = await import("@prisma/client");
    const { pilotKur } = await import("./pilot-kur");
    const ham = new PrismaClient({ datasourceUrl: `file:${dbDosya}` });
    const k = await pilotKur(ham, { siteAdi: "FT1 Sitesi", il: "Ankara", ilce: "Çankaya", bloklar: [4], aidatTL: "1000,00", yoneticiAd: "Test Yönetici", yoneticiTel: "05550009933" });
    const O = await import("../apps/web/src/lib/oturum");
    assert.ok(await O.oturumAc(k.yoneticiId));
    const FA = await import("../apps/web/src/app/(yonetici)/faturalar/actions");
    const FV = await import("../apps/web/src/lib/veri/fatura");
    const form = (no: string) => ({ tedarikci: `FT1 Fatura ${no}`, faturaTuru: "ELEKTRIK", donemBaslangic: "2026-11-01", donemBitis: "2026-11-30", sonOdemeTarihi: "2026-12-28", tutar: "1.200,00", aboneNo: `AB-${no}` });

    adim("A. Arsa payı 0: ESIT çalışır, ARSA_PAYI devre dışı + anlaşılır hata");
    await ham.daire.updateMany({ where: { siteId: k.siteId }, data: { arsaPayi: 0 } });
    const set0 = await FV.onizlemeSeti(120000);
    assert.ok(set0 && set0.ESIT && set0.ARSA_PAYI === null && /arsa pay/i.test(set0.arsaPayiNeden ?? ""), JSON.stringify(set0?.arsaPayiNeden));
    assert.equal(set0.ESIT.satirlar.reduce((a, s) => a + s.payKurus, 0), 120000);
    const e = await FA.faturaOnayla(form("1"), "ESIT", "Elle girildi", {});
    assert.ok(e.tamam, JSON.stringify(e));
    assert.equal(await ham.tahakkuk.count({ where: { siteId: k.siteId, giderId: { not: null } } }), await ham.daire.count({ where: { siteId: k.siteId } }));
    const h = await FA.faturaOnayla(form("2"), "ARSA_PAYI", "Elle girildi", {});
    assert.ok(!h.tamam && /arsa pay/i.test(h.mesaj) && !/tamamlanamadı/.test(h.mesaj), JSON.stringify(h));
    assert.equal(await ham.gider.count({ where: { siteId: k.siteId, tedarikci: "FT1 Fatura 2" } }), 0, "hatada kayıt yok");

    adim("B. Arsa payı dolu: ikisi de çalışır");
    await ham.daire.updateMany({ where: { siteId: k.siteId }, data: { arsaPayi: 25, arsaPayiPayda: 100 } });
    const set1 = await FV.onizlemeSeti(120000);
    assert.ok(set1 && set1.ARSA_PAYI && set1.arsaPayiNeden === null);
    assert.equal(set1.ARSA_PAYI.satirlar.reduce((a, s) => a + s.payKurus, 0), 120000);
    const a1 = await FA.faturaOnayla(form("3"), "ARSA_PAYI", "Elle girildi", {}); assert.ok(a1.tamam, JSON.stringify(a1));
    const a2 = await FA.faturaOnayla(form("4"), "ESIT", "Elle girildi", {}); assert.ok(a2.tamam, JSON.stringify(a2));
    console.log("\nTAMAM: ft1-duman");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
