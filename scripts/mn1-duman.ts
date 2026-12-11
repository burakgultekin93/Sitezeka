// KK-1 + DA-3 duman testi: kişi kartı, kişi bilgisi düzeltme, daire kişi geçmişi, borç bildirimi (YAZI/PORTAL/SMS-simülasyon). Geçici DB; dev.db'ye DOKUNMAZ. Tüm veri sahte.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/kk1-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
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
    }), headers: async () => new Headers() };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
type R = { ok: boolean; hata?: string };
function ok<T extends R>(r: T, ad = ""): Extract<T, { ok: true }> { assert.ok(r.ok, `${ad}: beklenen başarı, hata: ${(r as { hata?: string }).hata}`); return r as Extract<T, { ok: true }>; }
function red(r: R, desen: RegExp, ad = "") { assert.ok(!r.ok, `${ad}: reddedilmeliydi`); assert.match(r.hata ?? "", desen, `${ad}: hata metni: ${r.hata}`); }

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-mn1-")), "mn1.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const MR = await import("../apps/web/src/lib/veri/menu-rozet");
  const { onbellegiTemizle } = await import("../apps/web/src/lib/veri/surum-onbellek");
  const { daireleriGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");
  const TK = await import("../apps/web/src/lib/veri/takvim");
  const { gunEkle } = await import("../apps/web/src/lib/veri/bildirim-sablon");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  kavanoz.clear();

  adim("1) tanımlar: eylem gerektiren sayılar (demo)");
  const s0 = await MR.menuSayilari();
  const daireler = await daireleriGetir();
  assert.equal(s0.gecikmisDaire, daireler.filter((d) => d.gecikmis).length, "Daireler: vadesi gelmiş borçlu daire");
  assert.equal(s0.bildirimBekleyen, await db.odemeBildirimi.count({ where: { siteId, durum: "BEKLIYOR" } }));
  assert.equal(s0.tahsilatEylem, s0.bildirimBekleyen, "Tahsilat: onay bekleyen ödeme bildirimi");
  assert.equal(s0.giderOnayBekleyen, await db.gider.count({ where: { siteId, durum: "TASLAK" } }), "Gider: onay bekleyen");
  assert.equal(s0.buHaftaYukumluluk, await TK.buHaftaYukumlulukSayisi(), "Takvim: bu hafta");
  assert.equal(s0.bankaBekleyen, await db.bankaHareket.count({ where: { siteId, durum: "YENI" } }), "eski anahtar: ham ekstre (panel/ay sonu sözleşmesi)");
  assert.ok(s0.tahsilatEylem < 50, `Tahsilat rozeti ham ekstre sayısı (${s0.bankaBekleyen}) değil`);
  assert.equal(menuRozetleri_ayni(MR), true);

  adim("2) veri değişince sayılar değişir");
  const d = daireler[0]!;
  await db.odemeBildirimi.create({ data: { siteId, daireId: d.dbId, tutarKurus: 100000, tarih: new Date(`${BUGUN}T00:00:00.000Z`), bildiren: `sakin:${d.id}` } });
  await db.gider.create({ data: { siteId, kalemId: (await db.kalem.findFirstOrThrow({ where: { siteId } })).id, tedarikci: "MN1 Sahte Tedarikçi", donem: BUGUN.slice(0, 7), tutarKurus: 5000, durum: "TASLAK" } });
  onbellegiTemizle();
  const s1 = await MR.menuSayilari();
  assert.equal(s1.tahsilatEylem, s0.tahsilatEylem + 1); assert.equal(s1.bildirimBekleyen, s0.bildirimBekleyen + 1);
  assert.equal(s1.giderOnayBekleyen, s0.giderOnayBekleyen + 1);

  adim("3) bu hafta yükümlülük: 7 gün penceresi, YAPILDI sayılmaz");
  const once = await TK.buHaftaYukumlulukSayisi();
  const y = await db.yukumluluk.create({ data: { siteId, ad: "MN1 Haftalık Deneme", tur: "BAKIM", periyot: "AYLIK", baslangic: new Date(`${BUGUN.slice(0, 7)}-01T00:00:00.000Z`), vadeGunu: Number(BUGUN.slice(8)), aktif: true } });
  assert.equal(await TK.buHaftaYukumlulukSayisi(), once + 1, "bugün vadeli yükümlülük bu haftada sayılır");
  await db.yukumlulukKaydi.create({ data: { siteId, yukumlulukId: y.id, donem: BUGUN.slice(0, 7), sonTarih: new Date(`${BUGUN}T00:00:00.000Z`), durum: "YAPILDI", tamamlanma: new Date() } });
  assert.equal(await TK.buHaftaYukumlulukSayisi(), once, "YAPILDI olan sayılmaz");
  const uzak = await db.yukumluluk.create({ data: { siteId, ad: "MN1 Uzak Deneme", tur: "BAKIM", periyot: "YILLIK", baslangic: new Date(`${gunEkle(BUGUN, 40)}T00:00:00.000Z`), vadeGunu: 15, aktif: true } });
  assert.ok(uzak.id); assert.equal(await TK.buHaftaYukumlulukSayisi(), once, "7 günden uzak sayılmaz");
  console.log("\nMN1-DUMAN TAMAM");
}
function menuRozetleri_ayni(m: { menuSayilari: unknown; menuRozetleri: unknown }) { return m.menuSayilari === m.menuRozetleri; }
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
