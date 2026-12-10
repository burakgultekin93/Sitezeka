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

// GK-5 duman testi: çağrı tebliğ kanıtı, gündem dışı engel, ibra oy yasağı, iptal hatırlatması, bilgi amaçlı mod. Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/gk5-duman.ts
async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-gk5-")), "gk5.db");
  const env = temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` });
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const A = await import("../apps/web/src/lib/veri/genel-kurul-ayar");
  const GA = await import("../apps/web/src/lib/veri/genel-kurul-actions");
  const G5 = await import("../apps/web/src/lib/veri/genel-kurul-gk5-actions");
  const G5R = await import("../apps/web/src/lib/veri/genel-kurul-gk5");
  const GK = await import("../apps/web/src/lib/veri/genel-kurul");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  kavanoz.clear(); // oturumsuz = demo yönetici

  adim("1) Ayar varsayılanları ve kaydı");
  const a0 = (await A.genelKurulAyariOku(siteId)).ayar;
  assert.equal(a0.katMulkiyetiDurumu, "KAT_MULKIYETI");
  assert.equal(a0.planElektronikCagri, false);
  const t = await GK.toplantiGetir();
  const m = await GK.malikListesi();
  const g0 = await G5R.gk5Durumu(t.id, t.kararlar, t.birinciTarih);
  assert.equal(g0.bilgiAmacliSerit, null, "varsayılanda şerit yok");
  assert.ok(g0.teblig.eksik.length > 0, "başlangıçta tebliği eksik malikler var");
  assert.equal(g0.teblig.toplam, g0.teblig.eksik.length + g0.teblig.tamam);

  adim("2) Tebliğ kanıtı: e-posta plan hükmü yokken reddedilir; sonra elden imzalı kaydedilir (uyarı engel değil)");
  const kisi = g0.teblig.eksik[0]!.kisiId;
  const r1 = await G5.tebligKaydet({ kisiId: kisi, yontem: "EPOSTA", tarih: "2028-01-01" });
  assert.ok(!r1.ok && /elektronik çağrı hükmü/.test(r1.hata ?? ""), "e-posta engellenmeli");
  const r2 = await G5.tebligKaydet({ kisiId: kisi, yontem: "ELDEN_IMZALI", tarih: "2028-01-02", ekler: ["imza-listesi.pdf"] });
  assert.ok(r2.ok, r2.hata);
  const g1 = await G5R.gk5Durumu(t.id, t.kararlar, t.birinciTarih);
  assert.equal(g1.teblig.tamam, 1);
  assert.equal(g1.teblig.kayitlar[0]!.ekler[0], "imza-listesi.pdf");
  await A.genelKurulAyariKaydet({ ...a0, planElektronikCagri: true });
  const kisi2 = g1.teblig.eksik[0]!.kisiId;
  assert.ok((await G5.tebligKaydet({ kisiId: kisi2, yontem: "EPOSTA", tarih: "2028-01-02" })).ok, "plan hükmü işaretliyken e-posta serbest");

  adim("3) Gündem dışı karar engeli + dilek-temenni");
  const kodlar = m.map((x) => x.kod);
  const kod = kodlar[0]!, kod2 = kodlar[1]!;
  for (const k of kodlar) assert.ok((await GA.katilimKaydet({ daireKod: k, katilanAd: "Demo Malik" })).ok, `katılım ${k}`); // toplantı nisabı için herkes hazır
  const dis = await GA.oyKaydet({ gundemId: "kamera-alimi", daireKod: kod, deger: "KABUL" });
  assert.ok(!dis.ok && /Gündem dışı karar alınamaz/.test(dis.hata ?? ""));
  assert.equal(await db.oy.count({ where: { siteId, gundemId: "kamera-alimi" } }), 0);
  assert.ok((await G5.gundemDisiOneriKaydet("Kamera alınsın")).ok);
  assert.equal(await db.dilekTemenni.count({ where: { siteId } }), 1);
  assert.equal(await db.karar.count({ where: { siteId } }), 0, "dilek karar üretmez");

  adim("4) İbrada oy yasağı");
  const ibra = t.gundem.find((g) => /ibra/i.test(g.baslik));
  assert.ok(ibra, "demo gündeminde ibra maddesi var");
  assert.ok(ibra.ibra, "başlıktan ibra maddesi tanınır");
  assert.ok((await G5.ibraEdilenleriAyarla(ibra.id, [kod])).ok);
  const yasak = await GA.oyKaydet({ gundemId: ibra.id, daireKod: kod, deger: "KABUL" });
  assert.ok(!yasak.ok && /Bu maddede oy kullanamaz/.test(yasak.hata ?? ""));
  assert.ok((await GA.oyKaydet({ gundemId: ibra.id, daireKod: kod2, deger: "KABUL" })).ok, "diğer bölüm oy kullanır");
  const hd = await GK.hazirunDurumu();
  const gs = hd.gundem.find((x) => x.gundemId === ibra.id)!;
  assert.deepEqual(gs.oyDisiDaireler, [kod]);
  assert.equal(gs.sayi!.taban, hd.toplamOy - 1, "ibra edilen payda dışı");

  adim("5) İptal süresi hatırlatması takvime yükümlülük olarak girer (bilgi)");
  assert.ok((await GA.kararlariOlustur()).ok);
  const yuk = await db.yukumluluk.findMany({ where: { siteId, ad: { startsWith: "Karar iptal süresi hatırlatması (bilgi)" } } });
  assert.ok(yuk.length >= 1, "yükümlülük eklendi");
  assert.equal(yuk[0]!.tur, "YASAL");
  const adet = yuk.length;
  await GA.kararlariOlustur();
  assert.equal(await db.yukumluluk.count({ where: { siteId, ad: { startsWith: "Karar iptal süresi hatırlatması (bilgi)" } } }), adet, "idempotent");

  adim("6) Bilgi amaçlı mod: şerit + tutanak notu");
  await A.genelKurulAyariKaydet({ ...a0, katMulkiyetiDurumu: "KAT_IRTIFAKI" });
  const g2 = await G5R.gk5Durumu(t.id, t.kararlar, t.birinciTarih);
  assert.match(g2.bilgiAmacliSerit ?? "", /bilgi amaçlıdır/);
  const { veri } = await GK.belgeVerisiKur();
  assert.match(String(veri.bilgi_amacli_notu), /bilgi amaçlıdır/);
  await A.genelKurulAyariKaydet({ ...a0 });
  const { veri: v2 } = await GK.belgeVerisiKur();
  assert.equal(v2.bilgi_amacli_notu, undefined, "KAT_MULKIYETI'nde not yok");
  const gecersiz = await A.genelKurulAyariKaydet({ ...a0, katMulkiyetiDurumu: "X" as never }).catch((e) => e);
  assert.ok(gecersiz instanceof Error);

  console.log("\nGK-5 duman: TAMAM");
  await db.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
