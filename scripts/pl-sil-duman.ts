// PL-SIL duman: deneme sitesini kalıcı silme (ONAY-56 A). Demo seed'li geçici DB üzerinde: deneme=false reddedilir, yanlış ad reddedilir,
// yedek dosyası oluşur, silinen siteden hiçbir tabloda satır kalmaz, diğer sitenin satır sayıları değişmez, ortak kullanıcı korunur,
// yedek başarısızsa silme yapılmaz, PlatformIzi yazılır. Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/pl-sil-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "sz-plsil-"));
  const dbDosya = join(dizin, "t.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const yedekDizin = join(dizin, "yedek");
  process.env.YEDEK_DIZIN = yedekDizin;
  const { Prisma } = await import("@prisma/client");
  const { db } = await import("../apps/web/src/lib/db");
  const S = await import("../apps/web/src/lib/platform/site-sil");
  const A = await import("../apps/web/src/app/platform/site-sil-actions");

  const hedef = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  // Diğer site: küçük ama dolu; ortak kullanıcı iki sitede rol sahibi, tek-site kullanıcı yalnız hedefte.
  const diger = await db.site.create({ data: { ad: "Diğer Site (sahte)", deneme: false } });
  const blok = await db.blok.create({ data: { siteId: diger.id, ad: "A" } as never }).catch(() => null);
  void blok;
  const ortak = await db.kullanici.create({ data: { ad: "Ortak Kişi", telefon: "05550009901", roller: { create: [{ siteId: hedef.id, rol: "KULLANICI" }, { siteId: diger.id, rol: "KULLANICI" }] } } });
  const tek = await db.kullanici.create({ data: { ad: "Tek Site Kişi", telefon: "05550009902", roller: { create: { siteId: hedef.id, rol: "KULLANICI" } } } });
  const adm = await db.kullanici.create({ data: { ad: "Platform Deneme", girisEposta: "admin-sil@ornek.test", platformYonetici: { create: {} } } });

  const modeller = Prisma.dmmf.datamodel.models.filter((m) => m.fields.some((f) => f.name === "siteId" && f.kind === "scalar")).map((m) => m.name);
  const say = async (siteId: string) => {
    const o: Record<string, number> = {};
    for (const m of modeller) o[m] = await (db as never as Record<string, { count(a: object): Promise<number> }>)[m.charAt(0).toLowerCase() + m.slice(1)]!.count({ where: { siteId } });
    return o;
  };
  const hedefOnce = await say(hedef.id);
  assert.ok(Object.values(hedefOnce).filter((n) => n > 0).length > 20, "hedef site çok tabloda veri taşımalı");
  const digerOnce = await say(diger.id);
  const digerSiteSatir = await db.site.count();

  console.log("1. deneme=false reddedilir");
  await assert.rejects(S.denemeSiteSil(adm.id, { siteId: hedef.id, onayAdi: hedef.ad }), /deneme sitesi olarak işaretli değil/);
  assert.equal(await db.site.count({ where: { id: hedef.id } }), 1);

  console.log("2. işaretle; yanlış ad reddedilir; yedek oluşmaz");
  await S.denemeIsaretle(adm.id, { siteId: hedef.id, deneme: true });
  assert.equal((await db.site.findUniqueOrThrow({ where: { id: hedef.id } })).deneme, true);
  for (const yanlis of ["", "kalevar demo sitesi", hedef.ad + " ", 5 as unknown as string]) await assert.rejects(S.denemeSiteSil(adm.id, { siteId: hedef.id, onayAdi: yanlis }), /birebir/);
  assert.ok(!existsSync(yedekDizin) || readdirSync(yedekDizin).length === 0, "ad hatasında yedek alınmaz");
  assert.deepEqual(await say(hedef.id), hedefOnce);

  console.log("3. yedek alınamazsa silinmez");
  writeFileSync(join(dizin, "dosya"), "x"); process.env.YEDEK_DIZIN = join(dizin, "dosya", "alt"); // dizin oluşturulamaz
  await assert.rejects(S.denemeSiteSil(adm.id, { siteId: hedef.id, onayAdi: hedef.ad }), /yedek alınamadı/);
  assert.equal(await db.site.count({ where: { id: hedef.id } }), 1); assert.deepEqual(await say(hedef.id), hedefOnce);
  process.env.YEDEK_DIZIN = yedekDizin;

  console.log("4. silme (action üzerinden değil, çekirdek)");
  const r = await S.denemeSiteSil(adm.id, { siteId: hedef.id, onayAdi: hedef.ad });
  assert.ok(existsSync(r.yedekDosya) && r.yedekDosya.startsWith(yedekDizin));
  assert.equal(await db.site.count({ where: { id: hedef.id } }), 0);
  const kalan = await say(hedef.id);
  for (const [m, n] of Object.entries(kalan)) assert.equal(n, 0, `${m}: silinen siteden satır kalmamalı`);
  assert.deepEqual(await say(diger.id), digerOnce, "diğer site satır sayıları değişmedi");
  assert.equal(await db.site.count(), digerSiteSatir - 1);
  assert.ok(r.satirSayilari.Daire! > 0 && r.satirSayilari.KullaniciRol! >= 2);

  console.log("5. kullanıcılar");
  const o2 = await db.kullanici.findUniqueOrThrow({ where: { id: ortak.id }, include: { roller: true } });
  assert.equal(o2.aktif, true); assert.deepEqual(o2.roller.map((x) => x.siteId), [diger.id]);
  const t2 = await db.kullanici.findUniqueOrThrow({ where: { id: tek.id }, include: { roller: true } });
  assert.equal(t2.aktif, false, "tek-site kullanıcı pasif"); assert.equal(t2.roller.length, 0);
  assert.equal(await db.kullanici.count({ where: { id: adm.id } }), 1);

  console.log("6. iz");
  const iz = await db.platformIzi.findFirstOrThrow({ where: { eylem: "DENEME_SITE_SILINDI" } });
  assert.equal(iz.hedefSiteId, hedef.id); assert.match(iz.neden ?? "", /Kalevar Demo Sitesi/);
  assert.equal(JSON.parse(iz.sonraki!).satirSayilari.Daire, r.satirSayilari.Daire);
  assert.ok(await db.platformIzi.findFirst({ where: { eylem: "DENEME_ISARETLENDI" } }));

  console.log("7. action oturumsuz reddedilir");
  const a = await A.denemeSiteSilAction(diger.id, diger.ad);
  assert.equal(a.ok, false); assert.equal(await db.site.count({ where: { id: diger.id } }), 1);

  console.log("8. pilot site işaretlenemez; sıra çözülür");
  const p = await db.site.create({ data: { ad: "Pilot (sahte)", pilot: true } });
  await assert.rejects(S.denemeIsaretle(adm.id, { siteId: p.id, deneme: true }), /Pilot/);
  assert.ok(S.siteSilmeSirasi().length === modeller.length);
  console.log("\nPL-SIL duman: TAMAM");
  await db.$disconnect();
}
main().catch((e) => { console.error("PL-SIL duman HATA:", e); process.exit(1); });
