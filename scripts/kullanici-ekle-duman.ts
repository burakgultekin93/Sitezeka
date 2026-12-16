// KUL-CLI duman: pilot:kullanici-ekle çekirdeği + stdin akışı. Geçici DB; tüm veri sahte.
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }) };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;
const KOK = resolve(__dirname, "..");
console.error = ((o) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith('{"zaman"')) return; o(...a); })(console.error);

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "kul-cli-"));
  const dbDosya = join(dizin, "t.db");
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "kul-cli-duman-gizli-anahtar-0123456789" });
  const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
  assert.equal(m.status, 0, m.stdout + m.stderr);
  const { db } = await import("../apps/web/src/lib/db");
  const { kimlikGiris } = await import("../apps/web/src/lib/kimlik");
  const { pilotKullaniciEkle } = await import("./pilot-kullanici-ekle");
  const s1 = await db.site.create({ data: { ad: "Deneme Sitesi A (sahte)" } });
  const s2 = await db.site.create({ data: { ad: "Deneme Sitesi B (sahte)" } });
  const SIFRE = "Gecici-Deneme-8x";
  const g = (o: object) => ({ siteId: s1.id, ad: "Deneme Kişi", rol: "YONETICI", gecici: true, kuru: false, telefon: "0555 000 00 01", sifre: SIFRE, ...o });

  console.log("1. --kuru hiçbir şey yazmaz");
  const kuru = await pilotKullaniciEkle(db, g({ kuru: true }));
  assert.equal(kuru.durum, "yeni"); assert.equal(await db.kullanici.count(), 0); assert.equal(await db.denetimIzi.count(), 0);

  console.log("2. yeni ekleme + giriş + sifreDegistirmeli");
  const r = await pilotKullaniciEkle(db, g({}));
  assert.equal(r.durum, "yeni");
  const k = await db.kullanici.findUniqueOrThrow({ where: { id: r.kullaniciId }, include: { roller: true } });
  assert.equal(k.sifreDegistirmeli, true); assert.equal(k.roller[0]!.rol, "YONETICI");
  const giris = await kimlikGiris("05550000001", SIFRE, "203.0.113.7");
  assert.equal(giris.ok, true, "şifreyle girer");
  const iz = await db.denetimIzi.findMany({ where: { kayitId: k.id } });
  assert.ok(iz.length >= 2 && iz.every((x) => x.kullanici === "pilot:kullanici-ekle" && !JSON.stringify(x).includes(SIFRE)));

  console.log("3. aynı telefonla ikinci site: mevcut kullanıcıya rol");
  const r2 = await pilotKullaniciEkle(db, g({ siteId: s2.id, sifre: "" }));
  assert.equal(r2.durum, "mevcut"); assert.equal(r2.kullaniciId, r.kullaniciId);
  assert.equal(await db.kullanici.count(), 1); assert.equal(await db.kullaniciRol.count({ where: { kullaniciId: k.id } }), 2);

  console.log("4. tekrar çalıştırma: bilgi, değişiklik yok");
  const once = await db.denetimIzi.count();
  const r3 = await pilotKullaniciEkle(db, g({ siteId: s2.id }));
  assert.equal(r3.durum, "mevcut"); assert.ok(r3.bilgi);
  assert.equal(await db.kullaniciRol.count({ where: { kullaniciId: k.id } }), 2); assert.equal(await db.denetimIzi.count(), once);

  console.log("5. doğrulamalar");
  await assert.rejects(pilotKullaniciEkle(db, g({ siteId: "yok" })), /Site bulunamadı/);
  await assert.rejects(pilotKullaniciEkle(db, g({ telefon: "123" })), /Telefon/);
  await assert.rejects(pilotKullaniciEkle(db, g({ telefon: "0555 000 00 02", sifre: "kisa" })));
  await assert.rejects(pilotKullaniciEkle(db, g({ telefon: "0555 000 00 02", rol: "SAKIN" })), /Rol/);
  assert.equal(await db.kullanici.count(), 1);

  console.log("6. CLI stdin akışı (çıktıda telefon/şifre/ad yok)");
  const cli = spawnSync("node_modules/.bin/tsx", ["--tsconfig", "apps/web/tsconfig.json", "scripts/pilot-kullanici-ekle.ts", "--site", s1.id, "--ad", "Deneme Kişi Iki", "--rol", "YONETICI", "--gecici"], { cwd: KOK, env: process.env, input: `0555 000 00 03\n${SIFRE}\n`, encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stdout + cli.stderr);
  assert.match(cli.stdout, /^tamam: kullanıcı \S+ · site \S+ · rol YONETICI · yeni$/m);
  assert.ok(!/0555|Gecici-Deneme|Deneme/.test(cli.stdout + cli.stderr));
  assert.equal(await db.kullanici.count(), 2);
  console.log("\nKUL-CLI duman: TAMAM");
  await db.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
