// BR-3 duman testi: geçen ayın aynısı + aylık otomatik taslak. Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/br3-duman.ts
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
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-br3-")), "br3.db");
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
  const daireler = (await db.daire.findMany({ where: { siteId }, orderBy: [{ blokId: "asc" }, { no: "asc" }] })).slice(0, 12);
  for (let i = 0; i < 12; i++) await db.daire.update({ where: { id: daireler[i]!.id }, data: { m2: M2[i]! } });
  const ORAN = 2763;
  const ILK_YIL = "2028-12", SONRAKI = "2029-01";

  adim("0) Kaynak yok: düğme verisi null (önce seed'de uygulanmış aidat var mı)");
  const seedAidat = await db.borclandirmaIslem.count({ where: { siteId, kalem: "AIDAT", durum: "UYGULANDI" } });
  if (seedAidat === 0) assert.equal(await C.gecenAyinAynisi(siteId), null);
  else console.log(`  (seed'de ${seedAidat} uygulanmış aidat var; null testi atlandı)`);

  adim("1) Kaynak: Aralık 2028 aidatı uygulanır (M2_BIRIM, 5 TL yakın, 12 daire)");
  const girdi = {
    tur: "AIDAT" as const, donem: ILK_YIL, vade: "2028-12-15", yontem: "M2_BIRIM" as const, tutarKurus: ORAN, hedef: "DAIRELER" as const,
    dairelerIds: daireler.map((d) => d.id), aciklama: "Aralık 2028 aidatı", sorumlu: "MALIK" as const, kararNo: "2028/9",
    yuvarlama: { adim: "BES" as const, yontem: "YAKIN" as const },
  };
  const kaynakOn = ok(await B.borclandirmaOnizle(girdi), "kaynak önizle").onizleme;
  ok(await B.borclandirmaUygula(kaynakOn), "kaynak uygula");

  adim("2) Geçen ayın aynısı: Aralık -> Ocak yıl geçişi, yuvarlama/kapsam/vade korunur");
  const tahSayiOnce = await db.tahakkuk.count({ where: { siteId } });
  const fisOnce = await db.yevmiyeFis.count({ where: { siteId } });
  const g = ok(await B.gecenAyinAynisiAl(), "gecenAyinAynisiAl").sonuc!;
  assert.ok(g);
  assert.equal(g.kaynakDonem, ILK_YIL);
  assert.equal(g.girdi.donem, SONRAKI);
  assert.equal(g.girdi.vade, "2029-01-15");
  assert.equal(g.girdi.aciklama, "Ocak 2029 aidatı");
  assert.deepEqual(g.girdi.yuvarlama, { adim: "BES", yontem: "YAKIN" });
  assert.equal(g.girdi.yontem, "M2_BIRIM"); assert.equal(g.girdi.tutarKurus, ORAN);
  assert.equal(g.girdi.hedef, "DAIRELER"); assert.deepEqual(g.girdi.dairelerIds, girdi.dairelerIds);
  assert.equal(g.girdi.kararNo, "2028/9"); assert.equal(g.girdi.sorumlu, "MALIK");
  assert.equal(g.girdi.uygulamaTarihi, undefined);
  assert.deepEqual(g.uyarilar, []);
  assert.equal(await db.tahakkuk.count({ where: { siteId } }), tahSayiOnce, "okuma tahakkuk yazmaz");
  assert.equal(await db.yevmiyeFis.count({ where: { siteId } }), fisOnce);
  const gOn = ok(await B.borclandirmaOnizle(g.girdi), "gecen önizle").onizleme;
  assert.ok(gOn.uygulanabilir, gOn.engeller.join(";")); assert.equal(gOn.daireSayisi, 12);
  for (const s of gOn.satirlar) assert.equal(s.tutarKurus % 500, 0, "yuvarlama korundu");
  assert.deepEqual(gOn.satirlar.map((s) => s.tutarKurus), kaynakOn.satirlar.map((s) => s.tutarKurus));

  adim("2b) Aynı dönem uyarısı + ay sonu vade kırpma");
  const ayniAy = await C.gecenAyinAynisi(siteId, ILK_YIL);
  assert.ok(ayniAy!.uyarilar.some((u) => /zaten borçlandırılmış/.test(u)), "uygulanmış dönem uyarısı");
  assert.equal(ayniAy!.girdi.vade, "2028-12-15"); assert.equal(ayniAy!.girdi.aciklama, "Aralık 2028 aidatı");
  const uzak = await C.gecenAyinAynisi(siteId, "2029-02");
  assert.equal(uzak!.girdi.vade, "2029-02-15"); assert.equal(uzak!.girdi.aciklama, "Şubat 2029 aidatı");
  const kayit = await db.borclandirmaIslem.findFirstOrThrow({ where: { siteId, donem: ILK_YIL, kalem: "AIDAT" } });
  const kapsam = JSON.parse(kayit.kapsam) as { girdi: { vade: string } };
  const orijinalKapsam = kayit.kapsam;
  await db.borclandirmaIslem.update({ where: { id: kayit.id }, data: { kapsam: JSON.stringify({ ...kapsam, girdi: { ...kapsam.girdi, vade: "2028-12-31" } }) } });
  const kirp = await C.gecenAyinAynisi(siteId, "2029-02");
  assert.equal(kirp!.girdi.vade, "2029-02-28", "31 Aralık + 2 ay = 28 Şubat");
  await db.borclandirmaIslem.update({ where: { id: kayit.id }, data: { kapsam: orijinalKapsam } });
  red(await B.borclandirmaOnizle({ ...g.girdi, donem: "2029-13" }), /Dönem/, "geçersiz dönem");

  adim("3) Otomatik taslak: ayar kapalıyken üretmez");
  assert.equal((await C.otomatikTaslakHazirla("2029-01-03")).durum, "KAPALI");
  assert.equal(await db.borclandirmaIslem.count({ where: { siteId, donem: SONRAKI } }), 0);

  adim("4) Ayar açılır; taslak üretilir, tahakkuk/fiş YAZILMAZ; ikinci tetik tek taslak");
  assert.equal(ok(await B.otomatikTaslakAyarla(true), "ayar aç").acik, true);
  const r1 = await C.otomatikTaslakHazirla("2029-01-03");
  assert.equal(r1.durum, "TASLAK_URETILDI"); assert.ok(r1.islemId);
  const r2 = await C.otomatikTaslakHazirla("2029-01-04");
  assert.equal(r2.durum, "ZATEN_VAR"); assert.equal(r2.islemId, r1.islemId);
  const liste = await db.borclandirmaIslem.findMany({ where: { siteId, donem: SONRAKI, kalem: "AIDAT" } });
  assert.equal(liste.length, 1); assert.equal(liste[0]!.durum, "TASLAK");
  assert.equal(await db.tahakkuk.count({ where: { siteId, donem: SONRAKI } }), 0, "taslak tahakkuk yazmaz");
  assert.equal(await db.tahakkuk.count({ where: { siteId } }), tahSayiOnce);
  assert.equal(await db.yevmiyeFis.count({ where: { siteId } }), fisOnce, "taslak fiş yazmaz");
  assert.ok(await db.denetimIzi.findFirst({ where: { siteId, kayitId: r1.islemId!, kullanici: "otomatik-taslak" } }), "denetim izi");
  const kart = await C.bekleyenOtomatikTaslak("2029-01-10");
  assert.equal(kart?.islemId, r1.islemId);
  const g2 = await C.gecenAyinAynisi(siteId, SONRAKI);
  assert.ok(g2!.uyarilar.some((u) => /bekleyen/.test(u)), "bekleyen taslak uyarısı");

  adim("5) Onay: mevcut taslak onayı; tahakkuklar önizlemeyle eşit");
  const tOn = await C.islemOnizle(r1.islemId!, "2029-01-05");
  assert.equal(tOn.girdi.donem, SONRAKI); assert.equal(tOn.girdi.aciklama, "Ocak 2029 aidatı");
  const uy = await C.taslakOnayla(r1.islemId!, "2029-01-05");
  assert.equal(uy.durum, "UYGULANDI"); assert.equal(uy.tahakkukSayisi, 12); assert.equal(uy.toplamKurus, tOn.toplamKurus);
  const tah = await db.tahakkuk.findMany({ where: { siteId, donem: SONRAKI, islemId: uy.islemId } });
  assert.equal(tah.length, 12);
  for (const s of tOn.satirlar) {
    const t = tah.find((x) => x.daireId === s.daireId)!;
    assert.equal(t.tutarKurus, s.tutarKurus); assert.equal(t.tutarKurus, gOn.satirlar.find((x) => x.daireId === s.daireId)!.tutarKurus);
  }
  assert.equal(await C.bekleyenOtomatikTaslak("2029-01-10"), null, "onaylanınca kart kalkar");
  assert.equal((await C.otomatikTaslakHazirla("2029-01-20")).durum, "ZATEN_VAR", "uygulanmış dönem için yeniden taslak yok");
  assert.equal(await db.borclandirmaIslem.count({ where: { siteId, donem: SONRAKI, kalem: "AIDAT" } }), 1);

  adim("6) Sonraki ay yeni taslak; ayar kapanınca üretmez");
  const r3 = await C.otomatikTaslakHazirla("2029-02-02");
  assert.equal(r3.durum, "TASLAK_URETILDI");
  assert.equal((await C.otomatikTaslakHazirla("2029-02-03")).durum, "ZATEN_VAR");
  assert.equal(ok(await B.otomatikTaslakAyarla(false), "ayar kapat").acik, false);
  assert.equal((await C.otomatikTaslakHazirla("2029-03-02")).durum, "KAPALI");
  console.log("\nBR-3 duman: TAMAM");
}
main().catch((e) => { console.error(e); process.exit(1); });
