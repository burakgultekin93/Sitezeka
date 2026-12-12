// BR-1 duman testi: borçlandırma yuvarlama + önizlemede m²/arsa payı. Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/br1-duman.ts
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

const M2 = [62, 75, 88, 54, 120, 95, 70, 66, 83, 101, 58, 77, 92, 110, 64, 71, 85, 97, 60, 79, 68, 90, 105, 73, 81, 59, 87, 69, 115, 76, 93];
const ORAN = 2763; // 27,63 TL/m² (kuruşlu sonuç üretir)

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-br1-")), "br1.db");
  const env = temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` });
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const B = await import("../apps/web/src/lib/veri/borclandirma-actions");
  const H = await import("../packages/hesap/src");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  kavanoz.clear();
  const tum = await db.daire.findMany({ where: { siteId }, orderBy: [{ blokId: "asc" }, { no: "asc" }] });
  const secili = tum.slice(0, 31);
  assert.equal(secili.length, 31);
  for (let i = 0; i < 31; i++) await db.daire.update({ where: { id: secili[i]!.id }, data: { m2: M2[i]! } });
  const m2Top = M2.reduce((s, x) => s + x, 0);
  const girdi = {
    tur: "AIDAT" as const, donem: "2027-03", vade: "2027-03-15", yontem: "M2_BIRIM" as const, tutarKurus: ORAN, hedef: "DAIRELER" as const,
    dairelerIds: secili.map((d) => d.id), aciklama: "Mart 2027 aidatı (m²)", sorumlu: "MALIK" as const, kararNo: "2026/1",
  };

  adim("1) YOK modu: eski sonuç (m2 x birim), m²/arsa payı dolu, fark 0");
  const yok = ok(await B.borclandirmaOnizle(girdi), "YOK").onizleme;
  const yok2 = ok(await B.borclandirmaOnizle({ ...girdi, yuvarlama: { adim: "YOK", yontem: "YUKARI" } }), "YOK2").onizleme;
  assert.equal(yok.daireSayisi, 31);
  assert.equal(yok.m2Toplam, m2Top);
  assert.equal(yok.fark, 0); assert.equal(yok.toplam, yok.toplamHam); assert.equal(yok.toplamKurus, ORAN * m2Top);
  for (const s of yok.satirlar) {
    const i = secili.findIndex((d) => d.id === s.daireId);
    assert.equal(s.tutarKurus, ORAN * M2[i]!); assert.equal(s.hamKurus, s.tutarKurus); assert.equal(s.kurus, s.tutarKurus);
    assert.equal(s.m2, M2[i]); assert.equal(s.arsaPayi, secili[i]!.arsaPayi); assert.ok(s.m2! > 0);
  }
  assert.deepEqual(yok2.satirlar.map((s) => s.tutarKurus), yok.satirlar.map((s) => s.tutarKurus), "YOK adımı yönteme bakmaz");

  adim("2) Yuvarlama modları");
  for (const [adim_, yontem, a] of [["KURUS_YOK", "YAKIN", 100], ["BES", "YAKIN", 500], ["ON", "YUKARI", 1000]] as const) {
    const o = ok(await B.borclandirmaOnizle({ ...girdi, yuvarlama: { adim: adim_, yontem } }), adim_).onizleme;
    assert.ok(o.uygulanabilir, o.engeller.join(";"));
    assert.equal(o.toplamHam, yok.toplamKurus);
    let t = 0;
    for (const s of o.satirlar) {
      assert.equal(s.tutarKurus % a, 0, `${s.daireKod} ${adim_} katı`);
      assert.equal(s.hamKurus, yok.satirlar.find((x) => x.daireId === s.daireId)!.tutarKurus);
      assert.equal(s.tutarKurus, H.tutarYuvarla(s.hamKurus, adim_, yontem));
      assert.equal(s.kurus, s.tutarKurus); assert.ok(s.m2 && s.m2 > 0);
      t += s.tutarKurus;
    }
    assert.equal(o.toplam, t); assert.equal(o.toplamKurus, t); assert.equal(o.fark, t - o.toplamHam);
    console.log(`  ${adim_}/${yontem}: toplam ${o.toplam} ham ${o.toplamHam} fark ${o.fark}; ilk 3: ${o.satirlar.slice(0, 3).map((s) => `${s.hamKurus}->${s.kurus}`).join(", ")}`);
  }
  for (const y of ["YAKIN", "YUKARI"] as const) for (const a of ["KURUS_YOK", "BES", "ON"] as const) assert.equal(H.tutarYuvarla(320, a, y) > 0, true, "küçük bölüm 0'a düşmez");
  assert.equal(H.tutarYuvarla(0, "ON", "YAKIN"), 0);
  console.log("  küçük bölüm 0'a düşmez: OK");
  red(await B.borclandirmaOnizle({ ...girdi, yuvarlama: { adim: "YUZ" as never, yontem: "YAKIN" } }), /Yuvarlama/, "geçersiz adım");

  adim("3) Uygula (BES/YAKIN): tahakkuklar önizlemeyle eşit, izde yuvarlama notu");
  const on = ok(await B.borclandirmaOnizle({ ...girdi, yuvarlama: { adim: "BES", yontem: "YAKIN" } }), "önizle").onizleme;
  const uy = ok(await B.borclandirmaUygula(on), "uygula").sonuc;
  assert.equal(uy.tahakkukSayisi, 31); assert.equal(uy.toplamKurus, on.toplam);
  const tah = await db.tahakkuk.findMany({ where: { siteId, donem: "2027-03", islemId: uy.islemId } });
  assert.equal(tah.length, 31);
  for (const s of on.satirlar) assert.equal(tah.find((x) => x.daireId === s.daireId)!.tutarKurus, s.tutarKurus);
  const islem = await db.borclandirmaIslem.findUniqueOrThrow({ where: { id: uy.islemId } });
  assert.match(islem.ad, /Yuvarlama: 5 TL, yakın/);
  const iz = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "BorclandirmaIslem", kayitId: uy.islemId } });
  assert.match(iz.neden ?? "", /Yuvarlama: 5 TL, yakın/);
  console.log("\nBR-1 duman: TAMAM");
}
main().catch((e) => { console.error(e); process.exit(1); });
