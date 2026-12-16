// SK-1 duman testi: bölüm kodu (noktalı blok adı), eski bağlantı uyumu, yönetici sakin önizlemesi (salt okunur, site sınırı, denetim izi).
// Geçici DB; dev.db'ye DOKUNMAZ. Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/sk1-duman.ts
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
const baslik = new Map<string, string>();
const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") {
    return {
      cookies: async () => ({ get: (ad: string) => (kavanoz.has(ad) ? { name: ad, value: kavanoz.get(ad)! } : undefined), set: (ad: string, v: string) => { kavanoz.set(ad, v); }, delete: (ad: string) => { kavanoz.delete(ad); } }),
      headers: async () => ({ get: (ad: string) => baslik.get(ad.toLowerCase()) ?? null }),
    };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const yasak = () => { throw new Error("DIŞ İSTEK YASAK (demo)"); };
(globalThis as { fetch: unknown }).fetch = yasak;
(http as unknown as { request: unknown }).request = yasak; (https as unknown as { request: unknown }).request = yasak;
net.Socket.prototype.connect = yasak as never;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-sk1-")), "sk1.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  process.env.OTURUM_GIZLI = "sk1-duman-sahte-gizli-anahtar-0123456789";
  const { db } = await import("../apps/web/src/lib/db");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const K = await import("../apps/web/src/lib/daire-kod");
  const D = await import("../apps/web/src/lib/veri/daireler");
  const SK = await import("../apps/web/src/lib/veri/sakin");
  const SA = await import("../apps/web/src/lib/veri/sakin-actions");
  const SO = await import("../apps/web/src/lib/veri/sakin-onizleme-actions");
  const KV = await import("../apps/web/src/lib/veri/kvkk-actions");
  const SE = await import("../apps/web/src/lib/veri/sakin-erisim");

  adim("1) Kod üretimi: noktalı/boşluklu blok adı güvenli kod verir; demo kodları değişmez");
  assert.equal(K.daireKodu("A Blok", "1"), "A-1");
  assert.equal(K.daireKodu("B Blok", "16"), "B-16");
  assert.equal(K.daireKodu("1. Blok", "4"), "1-4");
  assert.equal(K.daireKodu("1.", "4"), "1-4");
  assert.equal(K.daireKodu("Ana Bina Blok", "7"), "ANABINA-7");
  assert.equal(K.daireKodu("", "3"), "X-3");
  assert.equal(K.daireKodu("A Blok", "4/A"), "A-4_A");
  for (const k of ["A-1", "1-4", "ANABINA-7", "A-4_A"]) { assert.ok(K.kodBicimiGecerli(k), k); assert.ok(!/[.\s/]/.test(k)); }
  assert.ok(!K.kodBicimiGecerli("1.-4") && !K.kodBicimiGecerli("A B-1") && !K.kodBicimiGecerli("../x-1"));
  assert.equal(K.kodNorm("1.-4"), "1-4", "eski bağlantı");
  assert.equal(K.kodNorm("a-1"), "A-1");
  assert.equal(K.kodNorm(" 1. -04"), "1-04");

  adim("2) Kurulum: S1 = tek bloklu işyeri sitesi (sayısal blok adı), S2 = başka site");
  const s1 = await db.site.create({ data: { ad: "SK1 Sahte İşyeri Sitesi", birimAdi: "İşyeri" } });
  await db.siteAyar.create({ data: { siteId: s1.id } });
  const s2 = await db.site.create({ data: { ad: "SK1 Başka Site (sahte)" } });
  await db.siteAyar.create({ data: { siteId: s2.id } });
  const b1 = await db.blok.create({ data: { siteId: s1.id, ad: "1. Blok" } });
  const bA = await db.blok.create({ data: { siteId: s2.id, ad: "A Blok" } });
  const bZ = await db.blok.create({ data: { siteId: s2.id, ad: "Z Blok" } });
  const mk = (siteId: string, blokId: string, no: string) => db.daire.create({ data: { siteId, blokId, no, m2: 50, arsaPayi: 1, arsaPayiPayda: 4, tur: "ISYERI" } });
  const d1 = [await mk(s1.id, b1.id, "1"), await mk(s1.id, b1.id, "3"), await mk(s1.id, b1.id, "4")];
  const dB = await mk(s2.id, bA.id, "1");
  const dZ = await mk(s2.id, bZ.id, "9");
  const kalem = await db.kalem.create({ data: { siteId: s1.id, kod: "AIDAT", ad: "Aidat" } });
  const d4 = d1[2]!;
  await db.tahakkuk.create({ data: { siteId: s1.id, daireId: d4.id, kalemId: kalem.id, donem: "2026-10", tutarKurus: 100_000, vade: new Date("2026-10-01T00:00:00Z") } });
  await db.odeme.create({ data: { siteId: s1.id, daireId: d4.id, tutarKurus: 30_000, tarih: new Date("2026-10-15T00:00:00Z") } });
  const yon = await db.kullanici.create({ data: { telefon: "05550002001", ad: "Sahte Yönetici" } });
  await db.kullaniciRol.create({ data: { kullaniciId: yon.id, siteId: s1.id, rol: "YONETICI" } });
  const sakin = await db.kullanici.create({ data: { telefon: "05550002002", ad: "Sahte Sakin" } });
  await db.kullaniciRol.create({ data: { kullaniciId: sakin.id, siteId: s1.id, rol: "SAKIN", daireId: d4.id } });
  const sakin3 = await db.kullanici.create({ data: { telefon: "05550002003", ad: "Sahte Sakin 3" } });
  await db.kullaniciRol.create({ data: { kullaniciId: sakin3.id, siteId: s1.id, rol: "SAKIN", daireId: d1[1]!.id } });
  const gir = async (k: { id: string; ad: string }, roller: { r: string; d?: string | null }[]) => {
    kavanoz.clear(); baslik.clear();
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k.id, a: k.ad, e: Date.now() + 3_600_000, r: roller.map((x) => ({ s: s1.id, r: x.r as never, d: x.d ?? null })) }));
    kavanoz.set(IM.SITE_COOKIE, s1.id);
  };
  process.env.DEMO_MODE = "false"; // pilot gibi
  await gir(yon, [{ r: "YONETICI" }]);

  adim("3) Bölüm kodları yeni biçimde; eski '1.-4' bağlantısı aynı bölümü bulur");
  const liste = await D.daireleriGetir();
  assert.deepEqual(liste.map((d) => d.id).sort(), ["1-1", "1-3", "1-4"]);
  assert.equal((await D.daireBul("1.-4"))?.id, "1-4", "eski bağlantı");
  assert.equal((await D.daireBul("1-4"))?.id, "1-4");
  const oz = await SK.sakinOzeti("1.-4");
  assert.ok(oz && oz.daire === "1-4", "sakin özeti");
  assert.ok(oz!.borcKurus >= 70_000, `borç görünür: ${oz!.borcKurus}`);
  assert.equal(oz!.sonOdemeler.length, 1, "tahsilat görünür");
  assert.equal(await SK.sakinOzeti("Z-9"), null, "başka sitenin kodu bu sitede yok");
  assert.equal(await SK.sakinOzeti("../etc-1"), null);

  adim("4) Önizleme: yönetici açar, denetim izi yazılır, başka sitenin bölümü reddedilir");
  const a = await SO.sakinOnizlemeAc(d4.id);
  assert.ok(a.ok && a.yol === "/sakin/1-4?onizleme=1", JSON.stringify(a));
  const iz = await db.denetimIzi.findMany({ where: { siteId: s1.id, islem: "ONIZLEME" } });
  assert.equal(iz.length, 1);
  assert.equal(iz[0]!.kayitId, d4.id);
  assert.ok(!/Sahte Sakin|0555|TCKN/.test(JSON.stringify(iz[0])), "izde sakin kişisel verisi yok (yalnız işlemi yapan yönetici adı, tüm izlerde olduğu gibi)");
  const a2 = await SO.sakinOnizlemeAc("1-4"); assert.ok(a2.ok, "koddan da açılır");
  const x1 = await SO.sakinOnizlemeAc(dB.id); assert.ok(!x1.ok, "başka site bölümü id");
  const x2 = await SO.sakinOnizlemeAc(dZ.id); assert.ok(!x2.ok);
  const x3 = await SO.sakinOnizlemeAc("Z-9"); assert.ok(!x3.ok, "başka site bölümü kodu");
  assert.equal(await db.denetimIzi.count({ where: { siteId: s2.id, islem: "ONIZLEME" } }), 0, "S2'ye iz yazılmadı");
  const sk = await SE.onizlemeModu(true); assert.equal(sk, true, "yönetici için önizleme modu");
  assert.equal(await SE.onizlemeModu(false), false);

  adim("5) Yazma reddi (sunucu): yönetici sakin adına bildirim/rıza/okudum yapamaz");
  const r1 = await SA.odemeBildir("1-4", "100,00", "2026-11-01");
  assert.ok(!r1.ok && /salt okunur/i.test(r1.hata ?? ""), `pilot: yönetici adına yazma: ${JSON.stringify(r1)}`);
  assert.ok(!(await KV.rizaVer("1-4", "R-1")).ok);
  assert.ok(!(await KV.aydinlatmaOkunduKaydet("1-4")).ok);
  assert.equal(await db.odemeBildirimi.count({ where: { siteId: s1.id } }), 0);
  // demo modunda bile ?onizleme=1 sayfasından gelen istek (Referer) reddedilir
  process.env.DEMO_MODE = "true";
  baslik.set("referer", "http://localhost:3000/sakin/1-4?onizleme=1");
  const r2 = await SA.odemeBildir("1-4", "100,00", "2026-11-01");
  assert.ok(!r2.ok && /salt okunur/i.test(r2.hata ?? ""), "referer önizleme");
  assert.equal(await db.odemeBildirimi.count({ where: { siteId: s1.id } }), 0);
  baslik.clear();
  process.env.DEMO_MODE = "false";

  adim("6) Gerçek sakin: yalnız kendi bölümü; eski (noktalı) jetonlu kod da çalışır");
  await gir(sakin, [{ r: "SAKIN", d: "1.-4" }]); // eski jeton biçimi
  const r3 = await SA.odemeBildir("1-4", "100,00", "2026-11-01");
  assert.ok(r3.ok, JSON.stringify(r3));
  assert.equal(await db.odemeBildirimi.count({ where: { siteId: s1.id, daireId: d4.id } }), 1);
  assert.ok(!(await SA.odemeBildir("1-3", "100,00", "2026-11-01")).ok, "başka bölüm");
  assert.equal(await SE.onizlemeModu(true), false, "sakinde önizleme modu yok");
  await gir(sakin3, [{ r: "SAKIN", d: "1-3" }]);
  assert.ok(!(await SA.odemeBildir("1-4", "100,00", "2026-11-01")).ok, "komşu bölüme yazamaz");
  assert.equal(IM.yolIzni(["SAKIN"], "1.-4", "/sakin/1-4").izin, true);
  assert.equal(IM.yolIzni(["SAKIN"], "1.-4", "/sakin/1.-4/ekstre").izin, true);
  assert.equal(IM.yolIzni(["SAKIN"], "1-4", "/sakin/1-3").izin, false);

  adim("7) Oturumsuz: temiz hata (OturumHatasi), 500 kaynağı yok");
  kavanoz.clear(); baslik.clear();
  const { aktifBaglam, OturumHatasi } = await import("../apps/web/src/lib/oturum");
  await assert.rejects(() => aktifBaglam(), (e) => e instanceof OturumHatasi);
  assert.ok(!(await SO.sakinOnizlemeAc("1-4")).ok, "oturumsuz önizleme");

  console.log("\nSK-1 duman: TÜMÜ GEÇTİ");
  await db.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
