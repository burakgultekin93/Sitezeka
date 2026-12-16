// PL-K1 duman: platform kullanıcı yönetimi (liste/arama/detay, rol ekle-kaldır-değiştir, siteye taşı, geçici şifre, aktiflik, oluştur),
// son yönetici uyarısı (zorla), iz (PlatformIzi + DenetimIzi; şifre sızmaz), DESTEK MODU (çerez tek başına işe yaramaz, süresi geçmiş reddedilir,
// destek bağlamı + "Platform: ad" izi) ve normal kullanıcı site izolasyonu (regresyon). Sahte veri; geçici boş DB.
// Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/pl-k1-duman.ts
import assert from "node:assert";
import { spawnSync } from "node:child_process";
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
const HOUR = 3_600_000;

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-plk1-")), "t.db");
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "plk1-duman-gizli-anahtar-0123456789" });
  const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
  assert.equal(m.status, 0, m.stdout + m.stderr);
  const { db } = await import("../apps/web/src/lib/db");
  const K = await import("../apps/web/src/lib/platform/kullanici");
  const D = await import("../apps/web/src/lib/platform/destek");
  const C = await import("../apps/web/src/lib/platform/cerez");
  const O = await import("../apps/web/src/lib/oturum");
  const I = await import("../apps/web/src/lib/oturum-imza");
  const { sifreDogrula } = await import("../apps/web/src/lib/sifre");

  const sA = await db.site.create({ data: { ad: "Site A (sahte)" } });
  const sB = await db.site.create({ data: { ad: "Site B (sahte)" } });
  const adm = await db.kullanici.create({ data: { ad: "Platform Deneme", girisEposta: "admin@ornek.test", platformYonetici: { create: {} } } });
  const yA = await db.kullanici.create({ data: { ad: "Ayşe Yönetici", telefon: "05550000001", eposta: "ayse@ornek.test", roller: { create: { siteId: sA.id, rol: "YONETICI" } } } });
  const yB = await db.kullanici.create({ data: { ad: "Bora Yönetici", telefon: "05550000002", roller: { create: { siteId: sB.id, rol: "YONETICI" } } } });
  const hataAra = async (p: Promise<unknown>, re: RegExp, msg: string) => { try { await p; assert.fail(`${msg}: hata bekleniyordu`); } catch (e) { assert.ok(re.test(String((e as Error).message)), `${msg}: ${(e as Error).message}`); return e as Error; } return null as never; };

  adim("1. liste / arama / filtre / detay");
  const hepsi = await K.platformKullaniciListesi();
  assert.equal(hepsi.length, 3);
  const a1 = (await K.platformKullaniciListesi({ ara: "ayşe" }))[0]!;
  assert.equal(a1.id, yA.id); assert.equal(a1.telefon, "05550000001"); assert.equal(a1.eposta, "ayse@ornek.test"); assert.equal(a1.roller[0]!.siteAd, "Site A (sahte)"); assert.equal(a1.sifreVar, false);
  assert.equal((await K.platformKullaniciListesi({ ara: "0555 000 00 02" })).length, 1, "telefon arama (biçimden bağımsız)");
  assert.equal((await K.platformKullaniciListesi({ ara: "ornek.test" })).length, 2, "e-posta arama");
  assert.equal((await K.platformKullaniciListesi({ siteId: sB.id })).length, 1);
  assert.equal((await K.platformKullaniciListesi({ rol: "YONETICI", durum: "PASIF" })).length, 0);
  assert.equal((await K.platformKullaniciDetay(yA.id))!.izler.length, 0);
  assert.equal(await K.platformKullaniciDetay("yok"), null);

  adim("2. rol ekle / değiştir / kaldır (+ iz)");
  const e1 = await K.rolEkle(adm.id, { kullaniciId: yA.id, siteId: sB.id, rol: "DENETCI" });
  await hataAra(K.rolEkle(adm.id, { kullaniciId: yA.id, siteId: sB.id, rol: "DENETCI" }), /zaten/, "aynı rol iki kez");
  await hataAra(K.rolEkle(adm.id, { kullaniciId: yA.id, siteId: sB.id, rol: "SAKIN" }), /atanamaz/, "SAKIN atanamaz");
  await hataAra(K.rolEkle(adm.id, { kullaniciId: yA.id, siteId: "yok", rol: "KULLANICI" }), /Site bulunamadı/, "site yok");
  await K.rolDegistir(adm.id, { rolId: e1.rolId, yeniRol: "KULLANICI", neden: "Destek talebi 42" });
  assert.equal((await db.kullaniciRol.findUniqueOrThrow({ where: { id: e1.rolId } })).rol, "KULLANICI");
  await K.rolKaldir(adm.id, { rolId: e1.rolId });
  assert.equal(await db.kullaniciRol.count({ where: { id: e1.rolId } }), 0);
  const pi = await db.platformIzi.findMany({ where: { platformKullaniciId: adm.id }, orderBy: { zaman: "asc" } });
  assert.deepEqual(pi.map((x) => x.eylem), ["PLATFORM_ROL_EKLE", "PLATFORM_ROL_DEGISTIR", "PLATFORM_ROL_KALDIR"]);
  assert.equal(pi[0]!.neden, "Platform yönetimi", "neden boşsa varsayılan"); assert.equal(pi[1]!.neden, "Destek talebi 42");
  const si = await db.denetimIzi.findMany({ where: { siteId: sB.id, kayitId: yA.id } });
  assert.equal(si.length, 3); assert.ok(si.every((x) => x.kullanici === "Platform: Platform Deneme" && x.kullaniciId === adm.id));

  adim("3. siteye taşı + son yönetici uyarısı + zorla");
  const rolA = (await db.kullaniciRol.findFirstOrThrow({ where: { kullaniciId: yA.id, siteId: sA.id } })).id;
  await hataAra(K.siteyeTasi(adm.id, { rolId: rolA, hedefSiteId: sB.id }), /Uyarı.*Site A/, "son yönetici uyarısı");
  const uy = await K.siteyeTasi(adm.id, { rolId: rolA, hedefSiteId: sB.id }).catch((e) => e);
  assert.ok(uy instanceof K.SonYoneticiUyarisi);
  assert.equal(await db.kullaniciRol.count({ where: { id: rolA, siteId: sA.id } }), 1, "uyarıda değişiklik yok");
  await db.kullaniciRol.create({ data: { kullaniciId: yB.id, siteId: sA.id, rol: "KULLANICI" } }); // A'da başka rol var ama YONETICI değil -> uyarı sürer
  await hataAra(K.siteyeTasi(adm.id, { rolId: rolA, hedefSiteId: sB.id }), /Uyarı/, "başka yönetici değil");
  await K.siteyeTasi(adm.id, { rolId: rolA, hedefSiteId: sB.id, zorla: true });
  assert.equal((await db.kullaniciRol.findUniqueOrThrow({ where: { id: rolA } })).siteId, sB.id);
  assert.ok((await db.denetimIzi.count({ where: { siteId: sA.id, islem: "PLATFORM_SITEYE_TASI" } })) === 1 && (await db.denetimIzi.count({ where: { siteId: sB.id, islem: "PLATFORM_SITEYE_TASI" } })) === 1, "iki siteye de iz");
  const rolB = (await db.kullaniciRol.findFirstOrThrow({ where: { kullaniciId: yB.id, siteId: sB.id } })).id;
  await hataAra(K.siteyeTasi(adm.id, { rolId: rolB, hedefSiteId: sB.id }), /zaten bu sitede/, "aynı site");
  await K.rolEkle(adm.id, { kullaniciId: yB.id, siteId: sA.id, rol: "DENETCI" }).catch(() => null);
  await hataAra(K.siteyeTasi(adm.id, { rolId: rolB, hedefSiteId: sA.id }), /hedef sitede zaten/, "hedefte rol varsa hata");
  // B sitesinde artık iki YONETICI (yA taşındı + yB): yB'yi kaldırmak uyarısız
  await K.rolKaldir(adm.id, { rolId: rolB });
  await hataAra(K.rolKaldir(adm.id, { rolId: rolA }), /Uyarı.*Site B/, "B'de son yönetici (yA) kaldırılıyor");
  await hataAra(K.aktiflik(adm.id, { kullaniciId: yA.id, aktif: false }), /Uyarı/, "pasifleştirmede de uyarı");
  await K.aktiflik(adm.id, { kullaniciId: yA.id, aktif: false, zorla: true });
  assert.equal((await db.kullanici.findUniqueOrThrow({ where: { id: yA.id } })).aktif, false);
  await K.aktiflik(adm.id, { kullaniciId: yA.id, aktif: true });
  await hataAra(K.aktiflik(adm.id, { kullaniciId: adm.id, aktif: false }), /Platform yöneticisi/, "platform yöneticisi pasifleştirilemez");

  adim("4. geçici şifre (özet ize sızmaz) ");
  await hataAra(K.geciciSifreBelirle(adm.id, { kullaniciId: yA.id, sifre: "kisa" }), /./, "zayıf şifre");
  await K.geciciSifreBelirle(adm.id, { kullaniciId: yA.id, sifre: "Gecici-Sifre-9x" });
  const ka = await db.kullanici.findUniqueOrThrow({ where: { id: yA.id } });
  assert.equal(ka.sifreDegistirmeli, true); assert.ok(await sifreDogrula("Gecici-Sifre-9x", ka.sifreOzeti!, ka.sifreTuzu!));
  const tumIz = JSON.stringify([...(await db.platformIzi.findMany()), ...(await db.denetimIzi.findMany())]);
  assert.ok(!tumIz.includes("Gecici-Sifre-9x") && !tumIz.includes(ka.sifreOzeti!), "şifre/özet izde yok");
  await hataAra(K.geciciSifreBelirle(adm.id, { kullaniciId: adm.id, sifre: "Gecici-Sifre-9x" }), /Platform yöneticisi/, "admin şifresi buradan değişmez");

  adim("5. kullanıcı oluştur (yeni / mevcut telefon)");
  const n = await K.kullaniciOlustur(adm.id, { ad: "Cem Yeni", telefon: "0555 000 00 03", siteId: sA.id, rol: "KULLANICI", geciciSifre: "Yeni-Sifre-77x" });
  assert.equal(n.durum, "yeni");
  const kn = await db.kullanici.findUniqueOrThrow({ where: { id: n.kullaniciId }, include: { roller: true } });
  assert.equal(kn.telefon, "05550000003"); assert.equal(kn.sifreDegistirmeli, true); assert.equal(kn.roller[0]!.siteId, sA.id);
  const n2 = await K.kullaniciOlustur(adm.id, { ad: "Başka Ad", telefon: "05550000003", siteId: sB.id, rol: "DENETCI", geciciSifre: "" });
  assert.equal(n2.durum, "mevcut"); assert.equal(n2.kullaniciId, n.kullaniciId); assert.equal(await db.kullanici.count({ where: { telefon: "05550000003" } }), 1);
  await hataAra(K.kullaniciOlustur(adm.id, { ad: "X", telefon: "05550000009", siteId: sA.id, rol: "KULLANICI", geciciSifre: "Yeni-Sifre-77x" }), /Ad/, "ad kuralı (ortak)");
  await hataAra(K.kullaniciOlustur(adm.id, { ad: "Dana Yeni", telefon: "05550000009", siteId: sA.id, rol: "KULLANICI", geciciSifre: "" }), /şifre/i, "yeni için şifre zorunlu");
  assert.ok((await K.platformKullaniciDetay(n.kullaniciId))!.izler.length >= 2);

  adim("6. destek modu: giriş kaydı + çerez doğrulama");
  const simdi = Date.now();
  const pj = (await C.platformJetonImzala(adm.id, simdi))!;
  const g = await D.destekGirisiKaydet(adm.id, sA.id, undefined, simdi);
  assert.equal(g.siteAd, "Site A (sahte)");
  assert.ok((await db.platformIzi.count({ where: { eylem: "DESTEK_GIRIS", hedefSiteId: sA.id } })) === 1 && (await db.denetimIzi.count({ where: { siteId: sA.id, islem: "DESTEK_GIRIS", kullanici: "Platform: Platform Deneme" } })) === 1);
  assert.ok(await D.destekCoz(pj, g.jeton, simdi + 1000), "ikisi birlikte geçerli");
  assert.equal(await D.destekCoz(undefined, g.jeton, simdi + 1000), null, "platform oturumu yokken destek çerezi tek başına işe yaramaz");
  assert.equal(await D.destekCoz("sahte.imza", g.jeton, simdi + 1000), null, "geçersiz platform çerezi");
  assert.equal(await D.destekCoz(pj, g.jeton + "x", simdi + 1000), null, "imza bozuk");
  assert.equal(await D.destekCoz(pj, g.jeton, simdi + 9 * HOUR), null, "süresi geçmiş (8 saat)");
  assert.equal(await D.destekCoz(await C.platformJetonImzala(yB.id, simdi), g.jeton, simdi + 1000), null, "başka kullanıcının platform çerezi");
  assert.equal(await D.destekCoz(pj, (await C.destekJetonImzala(yB.id, "x", sA.id, simdi))!, simdi + 1000), null, "başka kullanıcıya ait destek jetonu");
  assert.equal(await D.destekCoz(g.jeton, pj, simdi + 1000), null, "çerezler yer değiştirirse imza etki alanı reddeder");
  await db.platformYonetici.update({ where: { kullaniciId: adm.id }, data: { aktif: false } });
  assert.equal(await D.destekCoz(pj, g.jeton, simdi + 1000), null, "pasif platform yöneticisi");
  await db.platformYonetici.update({ where: { kullaniciId: adm.id }, data: { aktif: true } });
  await hataAra(D.destekGirisiKaydet(yA.id, sA.id), /Platform yöneticisi/, "platform yöneticisi olmayan destek açamaz");

  adim("7. destek modu: aktifBaglam / oturum / iz etiketi");
  kavanoz.clear();
  kavanoz.set(C.DESTEK_COOKIE, g.jeton); // yalnız destek çerezi
  await assert.rejects(O.aktifBaglam(), /Giriş yapmanız gerekiyor/, "tek başına destek çerezi bağlam vermez");
  assert.equal(await O.denetimKullanicisi(), null);
  kavanoz.set(C.PLATFORM_COOKIE, (await C.platformJetonImzala(adm.id))!);
  kavanoz.set(C.DESTEK_COOKIE, (await C.destekJetonImzala(adm.id, adm.ad, sA.id))!);
  const b = await O.aktifBaglam();
  assert.equal(b.destekModu, true); assert.equal(b.siteId, sA.id); assert.deepEqual(b.roller, ["YONETICI"]);
  assert.equal(b.oturum!.ad, "Platform: Platform Deneme");
  const { izinKontrol } = await import("../apps/web/src/lib/yetki");
  assert.equal(await izinKontrol(b, "kullanici.yonet" as never), true, "tam YONETICI izinleri");
  assert.equal((await O.oturumGetir())!.roller.length, 1); assert.equal((await O.kullaniciGostergesi()).destekModu, true);
  kavanoz.set(O.SITE_COOKIE, sB.id); // site çerezi oynansa da destek yalnız kendi sitesi
  assert.equal((await O.aktifBaglam()).siteId, sA.id);
  await db.denetimIzi.create({ data: { siteId: sA.id, tablo: "Duman", kayitId: "x", islem: "OLUSTUR" } }); // db uzantısı etiketi ekler
  const yazilan = await db.denetimIzi.findFirstOrThrow({ where: { tablo: "Duman" } });
  assert.equal(yazilan.kullanici, "Platform: Platform Deneme"); assert.equal(yazilan.kullaniciId, adm.id);
  await D.destekCikisKaydet(adm.id, sA.id);
  assert.ok((await db.platformIzi.count({ where: { eylem: "DESTEK_CIKIS" } })) === 1 && (await db.denetimIzi.count({ where: { siteId: sA.id, islem: "DESTEK_CIKIS" } })) === 1);
  kavanoz.delete(C.DESTEK_COOKIE);
  await assert.rejects(O.aktifBaglam(), /Giriş yapmanız gerekiyor/, "çıkıştan sonra bağlam yok");

  adim("8. regresyon: normal kullanıcı başka siteye erişemez");
  kavanoz.clear();
  const aktif = await db.kullanici.findUniqueOrThrow({ where: { id: n.kullaniciId }, include: { roller: true } }); // Cem: A'da KULLANICI + B'de DENETCI
  const ydn = await db.kullanici.create({ data: { ad: "Sadece B", telefon: "05550000044", roller: { create: { siteId: sB.id, rol: "YONETICI" } } } });
  void aktif;
  const jeton = await I.jetonImzala({ k: ydn.id, a: ydn.ad, e: Date.now() + HOUR, r: [{ s: sB.id, r: "YONETICI" }] });
  kavanoz.set(I.OTURUM_COOKIE, jeton);
  kavanoz.set(O.SITE_COOKIE, sA.id); // başka siteyi zorlama
  const nb = await O.aktifBaglam();
  assert.equal(nb.siteId, sB.id, "yetkisiz site çerezi yok sayılır"); assert.equal(nb.destekModu, false);
  kavanoz.set(C.DESTEK_COOKIE, g.jeton); // sızmış destek çerezi (platform çerezi yok) etkisiz
  const nb2 = await O.aktifBaglam();
  assert.equal(nb2.siteId, sB.id); assert.equal(nb2.destekModu, false);
  assert.equal((await O.denetimKullanicisi())!.ad, "Sadece B");
  kavanoz.set(C.PLATFORM_COOKIE, (await C.platformJetonImzala(yB.id))!); // başka kullanıcının platform çerezi + destek: eşleşmez
  assert.equal((await O.aktifBaglam()).destekModu, false);

  adim("9. ortak kural: ekran ve CLI aynı yardımcı");
  const KY = await import("../apps/web/src/lib/veri/kullanici-yonetim");
  const KR = await import("../apps/web/src/lib/kullanici-kurallari");
  assert.equal(KY.ATANABILIR_ROLLER, KR.ATANABILIR_ROLLER); assert.ok(KY.KullaniciHatasi === KR.KullaniciHatasi);
  console.log("\nPL-K1 duman: TAMAM");
  await db.$disconnect();
}
main().catch((e) => { console.error("PL-K1 duman HATA:", e); process.exit(1); });
