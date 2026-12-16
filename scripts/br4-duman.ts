// BR-4 duman testi: otomatik planda m² başına birim fiyat (M2_BIRIM). Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/br4-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { mkdtempSync } from "node:fs";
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
  return orijinal.apply(this, a);
} as typeof M._load;

const yasak = () => { throw new Error("DIŞ İSTEK YASAK (demo)"); };
(globalThis as { fetch: unknown }).fetch = yasak;
(http as unknown as { request: unknown }).request = yasak; (https as unknown as { request: unknown }).request = yasak;
(http as unknown as { get: unknown }).get = yasak; (https as unknown as { get: unknown }).get = yasak;
net.Socket.prototype.connect = yasak as never;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
type R = { ok: boolean; hata?: string };
function ok<T extends R>(r: T, ad = ""): Extract<T, { ok: true }> { assert.ok(r.ok, `${ad}: beklenen başarı, hata: ${(r as { hata?: string }).hata}`); return r as Extract<T, { ok: true }>; }
function red(r: R, desen: RegExp, ad = "") { assert.ok(!r.ok, `${ad}: reddedilmeliydi`); assert.match(r.hata ?? "", desen, `${ad}: hata metni: ${r.hata}`); }

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-br4-")), "br4.db");
  const env = temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` });
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const B = await import("../apps/web/src/lib/veri/borclandirma-actions");
  const C = await import("../apps/web/src/lib/veri/borclandirma");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  kavanoz.clear();
  const [d1, d2, d3] = (await db.daire.findMany({ where: { siteId }, orderBy: [{ blokId: "asc" }, { no: "asc" }] })).slice(0, 3);
  await db.daire.update({ where: { id: d1!.id }, data: { m2: 138 } });
  await db.daire.update({ where: { id: d2!.id }, data: { m2: 60 } });
  await db.daire.update({ where: { id: d3!.id }, data: { m2: 0 } });

  adim("1) Plan kaydı: 27,50 TL/m² (M2_BIRIM) ve kurulumun toplam-bölen M2 planı birbirinden ayrı okunur");
  const p = ok(await B.planKaydet({ ad: "m² aidat", tur: "DEMIRBAS", yontem: "M2_BIRIM", tutarKurus: 2750, gun: 1, vadeGunu: 15, hedef: "DAIRELER", dairelerIds: [d1!.id, d2!.id], sorumlu: "MALIK", aktif: true }), "plan kaydet").plan;
  assert.equal(p.yontem, "M2_BIRIM"); assert.equal(p.tutarKurus, 2750);
  const ham = await db.borclandirmaPlan.findFirstOrThrow({ where: { id: p.id } });
  assert.equal(ham.yontem, "M2_BIRIM");
  const toplamPlan = ok(await B.planKaydet({ ad: "m² toplam", tur: "YAKIT", yontem: "M2", tutarKurus: 100000, gun: 1, vadeGunu: 15, hedef: "TUMU", sorumlu: "MALIK", aktif: false }), "M2 plan").plan;
  const liste = ok(await B.planlariListele(), "liste").planlar;
  assert.equal(liste.find((x) => x.id === toplamPlan.id)!.yontem, "M2");
  assert.equal(liste.find((x) => x.id === p.id)!.yontem, "M2_BIRIM");

  adim("2) Plandan taslak: 138 m2 x 27,50 = 3.795,00; 60 m2 = 1.650,00 (kuruş)");
  const sonuc = ok(await B.planCalistir("2026-12-03"), "plan çalıştır").sonuclar.find((s) => s.planId === p.id)!;
  assert.equal(sonuc.sonuc, "TASLAK_URETILDI", sonuc.neden);
  const on = await C.islemOnizle(sonuc.islemId!, "2026-12-03");
  assert.equal(on.satirlar.find((s) => s.daireId === d1!.id)!.tutarKurus, 379500);
  assert.equal(on.satirlar.find((s) => s.daireId === d2!.id)!.tutarKurus, 165000);
  assert.equal(on.toplamKurus, 544500);
  assert.equal(await db.tahakkuk.count({ where: { siteId, donem: "2026-12", islemId: sonuc.islemId! } }), 0, "taslak tahakkuk yazmaz");

  adim("3) m2 girilmemiş bölüm: taslak hazırlanmaz, neden m2 eksik bölümü listeler");
  const p2 = ok(await B.planKaydet({ ad: "m² eksikli", tur: "DIGER", yontem: "M2_BIRIM", tutarKurus: 2750, gun: 1, vadeGunu: 15, hedef: "DAIRELER", dairelerIds: [d1!.id, d3!.id], sorumlu: "MALIK", aktif: true }), "p2").plan;
  const s2 = ok(await B.planCalistir("2026-12-03"), "p2 çalıştır").sonuclar.find((s) => s.planId === p2.id)!;
  assert.equal(s2.sonuc, "ATLANDI"); assert.match(s2.neden ?? "", /m² girilmemiş/);
  assert.equal(await db.borclandirmaIslem.count({ where: { siteId, planId: p2.id } }), 0);
  console.log("\nBR-4 duman: TAMAM");
}
main().catch((e) => { console.error(e); process.exit(1); });
