// Ticari sürüm B3+B5 duman testi: abonelik motoru (saf birimler: 30./31. gün, saat dilimi, 7/3/1, uzatma, aktivasyon, ay sonu),
// yazma kilidi (tahsilat/borçlandırma/sakin/kurulum, Excel indirme açık, kalıcı geçiş + denetim izi, tek kayıt), ek site (ONAY-44),
// aynı ad (kendi siteleri içinde), 12 saat kayan e-posta oturumu, kilit demo/pilot sitesini etkilemez. Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/b3-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";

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

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
const GUN = 86_400_000;
type R = { ok: boolean; hata?: string };
const KILIT = /salt-okunur/;

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-b3-")), "b3.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "b3-duman-gizli-anahtar-0123456789", ACIK_KAYIT: "true" });
  delete process.env.DENEME_GUN;

  adim("1. Saf motor: deneme günleri, sınırlar, İstanbul saat dilimi, 7/3/1");
  const A = await import("../apps/web/src/lib/abonelik");
  // Deneme 2026-12-07 09:00Z (12:00 İstanbul) + 30 gün = 2027-01-06 09:00Z
  const bit = new Date("2027-01-06T09:00:00.000Z");
  const g = (durum: "DENEME" | "AKTIF" | "SURESI_DOLDU" | "ASKIDA" | "IPTAL" | "PILOT", ek: Partial<{ denemeBitis: Date | null; donemBitis: Date | null; notPlatform: string }> = {}) => ({ durum, denemeBitis: null, donemBitis: null, ...ek });
  let d = A.abonelikDegerlendir(g("DENEME", { denemeBitis: bit }), "2026-12-07");
  assert.equal(d.kalanGun, 30); assert.equal(d.yazmaIzni, true); assert.equal(d.uyariSeviyesi, null); assert.equal(d.mesaj, null); assert.equal(d.durumDegisti, false);
  d = A.abonelikDegerlendir(g("DENEME", { denemeBitis: bit }), "2027-01-06"); // 30. gün (son gün)
  assert.equal(d.kalanGun, 0); assert.equal(d.yazmaIzni, true, "bitiş günü dahil: yazma açık"); assert.equal(d.uyariSeviyesi, 1);
  d = A.abonelikDegerlendir(g("DENEME", { denemeBitis: bit }), "2027-01-07"); // 31. gün
  assert.equal(d.yazmaIzni, false); assert.equal(d.etkinDurum, "SURESI_DOLDU"); assert.equal(d.durumDegisti, true); assert.equal(d.neden, "DENEME_BITTI"); assert.match(d.mesaj!, KILIT);
  for (const [bugun, kalan, u] of [["2026-12-30", 7, 7], ["2026-12-29", 8, null], ["2027-01-03", 3, 3], ["2027-01-02", 4, 7], ["2027-01-05", 1, 1], ["2027-01-04", 2, 3]] as const) {
    d = A.abonelikDegerlendir(g("DENEME", { denemeBitis: bit }), bugun);
    assert.equal(d.kalanGun, kalan, `${bugun} kalan`); assert.equal(d.uyariSeviyesi, u, `${bugun} uyarı`);
  }
  // Saat dilimi: 2027-01-06T21:30Z = İstanbul 07 Ocak 00:30 -> bitiş günü 7 Ocak (UTC'ye göre 6 Ocak olurdu)
  const gece = new Date("2027-01-06T21:30:00.000Z");
  assert.equal(A.abonelikDegerlendir(g("DENEME", { denemeBitis: gece }), "2027-01-07").yazmaIzni, true, "bitiş anı İstanbul gününe çevrilir");
  assert.equal(A.abonelikDegerlendir(g("DENEME", { denemeBitis: gece }), "2027-01-08").yazmaIzni, false);
  // Kalıcı durumlar
  assert.equal(A.abonelikDegerlendir(g("PILOT"), "2099-01-01").yazmaIzni, true);
  assert.equal(A.abonelikDegerlendir(g("AKTIF"), "2099-01-01").yazmaIzni, true, "süresiz aktif");
  for (const x of ["SURESI_DOLDU", "ASKIDA", "IPTAL"] as const) assert.equal(A.abonelikDegerlendir(g(x), "2026-12-07").yazmaIzni, false, x);
  assert.equal(A.abonelikDegerlendir(g("SURESI_DOLDU", { notPlatform: A.EK_SITE_ISARETI }), "2026-12-07").neden, "EK_SITE_ODEME");
  // AKTIF dönemi + 7 gün ek süre
  const donem = new Date("2027-02-01T09:00:00.000Z");
  d = A.abonelikDegerlendir(g("AKTIF", { donemBitis: donem }), "2027-02-01"); assert.ok(d.yazmaIzni && !d.odemeBekleniyor && d.kalanGun === 0);
  d = A.abonelikDegerlendir(g("AKTIF", { donemBitis: donem }), "2027-02-08"); assert.ok(d.yazmaIzni && d.odemeBekleniyor, "7. gün hâlâ açık (ödeme bekleniyor)");
  d = A.abonelikDegerlendir(g("AKTIF", { donemBitis: donem }), "2027-02-09"); assert.ok(!d.yazmaIzni && d.neden === "DONEM_BITTI" && d.etkinDurum === "SURESI_DOLDU");
  // Uzatma / aktivasyon / ay sonu
  const simdi = new Date("2027-01-10T09:00:00.000Z");
  const uz = A.denemeUzat(bit, simdi, 14); // süresi dolmuş: şimdiden itibaren
  assert.equal(uz.denemeBitis.toISOString(), "2027-01-24T09:00:00.000Z"); assert.equal(uz.durum, "DENEME");
  assert.equal(A.denemeUzat(new Date("2027-01-20T09:00:00.000Z"), simdi, 7).denemeBitis.toISOString(), "2027-01-27T09:00:00.000Z", "süresi sürüyorsa mevcut bitişe eklenir");
  assert.throws(() => A.denemeUzat(bit, simdi, 0)); assert.throws(() => A.denemeUzat(bit, simdi, 400));
  assert.equal(A.abonelikDegerlendir(g("DENEME", { denemeBitis: uz.denemeBitis }), "2027-01-10").yazmaIzni, true, "uzatma kilidi açar");
  assert.equal(A.ayEkle(new Date("2027-01-31T09:00:00Z"), 1).toISOString().slice(0, 10), "2027-02-28", "31 Ocak + 1 ay = Şubat sonu");
  assert.equal(A.ayEkle(new Date("2028-01-31T09:00:00Z"), 1).toISOString().slice(0, 10), "2028-02-29", "artık yıl");
  assert.equal(A.ayEkle(new Date("2027-12-15T09:00:00Z"), 1).toISOString().slice(0, 10), "2028-01-15");
  const ak = A.aktivasyonDonemi(simdi, "YILLIK"); assert.equal(ak.donemBitis.toISOString().slice(0, 10), "2028-01-10"); assert.equal(ak.durum, "AKTIF");
  assert.equal(A.aktivasyonDonemi(simdi, "AYLIK", new Date("2027-01-25T09:00:00Z")).donemBitis.toISOString().slice(0, 10), "2027-02-25", "dönem sürerken yenileme bitişten devam eder");

  adim("2. Veritabanı: kilit tek merkez, kalıcı geçiş + denetim izi");
  const { db } = await import("../apps/web/src/lib/db");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const O = await import("../apps/web/src/lib/oturum");
  const C = await import("../apps/web/src/lib/veri/kurulum-cekirdek");
  const T = await import("../apps/web/src/lib/veri/tahsilat-actions");
  const B = await import("../apps/web/src/lib/veri/borclandirma-actions");
  const SA = await import("../apps/web/src/lib/veri/sakin-actions");
  const KT = await import("../apps/web/src/lib/veri/kurulum-tipler");
  const KA = await import("../apps/web/src/lib/veri/kurulum-actions");
  const KM = await import("../apps/web/src/lib/kimlik");
  const AB = await import("../apps/web/src/lib/veri/abonelik");
  const ExcelRoute = await import("../apps/web/src/app/api/liste/excel/route");
  const imzala = async (k: { id: string; ad: string }, roller: { s: string; r: "YONETICI" }[], m?: "E") => kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k.id, a: k.ad, e: Date.now() + 3_600_000, r: roller, ...(m ? { m } : {}) }));

  const kalevar = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" }, include: { abonelik: true } });
  assert.equal(kalevar.abonelik?.durum, "PILOT", "demo seed sitesi PILOT (kilitlenmez)");
  const gir = { ...KT.varsayilanGirdi(), siteAdi: "Kilit Sitesi (sahte)", il: "Ankara", ilce: "Çankaya", aidatTL: "1.000,00" };
  const ku = await db.kullanici.create({ data: { ad: "Kilit Yönetici (sahte)", girisEposta: "kilit@ornek.test" } });
  const s1 = await db.$transaction((tx) => C.siteKurCekirdek(tx, gir, ku.id, ku.ad, "test"));
  await imzala(ku, [{ s: s1.siteId, r: "YONETICI" }]);
  kavanoz.set(IM.SITE_COOKIE, s1.siteId);
  const yaz = async () => T.tahsilatKaydet({} as never) as Promise<R>;
  const borc = async () => B.borclandirmaUygula({} as never) as Promise<R>;
  // Deneme sürüyor: kilit mesajı DÖNMEZ (başka doğrulama hatası dönebilir)
  let r = await yaz(); assert.ok(!KILIT.test(r.hata ?? ""), `deneme sürerken kilit yok: ${r.hata}`);
  // Süresi geçir (dün bitmiş)
  const dun = new Date(Date.now() - 2 * GUN);
  await db.abonelik.update({ where: { siteId: s1.siteId }, data: { denemeBitis: dun } });
  r = await yaz(); assert.ok(!r.ok && KILIT.test(r.hata!), `tahsilat reddedilir: ${r.hata}`);
  r = await borc(); assert.ok(!r.ok && KILIT.test(r.hata!), `borçlandırma reddedilir: ${r.hata}`);
  const ab = await db.abonelik.findUniqueOrThrow({ where: { siteId: s1.siteId } });
  assert.equal(ab.durum, "SURESI_DOLDU", "durum kalıcı güncellendi (cron yok)");
  const iz = await db.denetimIzi.findMany({ where: { siteId: s1.siteId, tablo: "Abonelik" } });
  assert.equal(iz.length, 1, "denetim izi tek kez"); assert.match(iz[0]!.sonraki!, /SURESI_DOLDU/);
  assert.equal(await db.odeme.count({ where: { siteId: s1.siteId } }), 0, "hiçbir ödeme yazılmadı");
  // Okuma + Excel indirme açık
  const mk = await T.makbuzListesi(); assert.ok(mk.ok, "okuma açık");
  const ex = await ExcelRoute.POST(new Request("http://x/api/liste/excel", { method: "POST", body: JSON.stringify({ baslik: "Liste", dosya: "liste", sutunlar: [{ ad: "A", tur: "METIN" }], satirlar: [["x"]] }) }));
  assert.equal(ex.status, 200, "Excel indirme salt-okunurda açık");
  // Özet (F2 için)
  const oz = (await AB.aktifAbonelikOzeti())!;
  assert.equal(oz.etkinDurum, "SURESI_DOLDU"); assert.equal(oz.saltOkunur, true); assert.equal(oz.siteId, s1.siteId); assert.equal(oz.odemeYolu, "/abonelik"); assert.match(oz.mesaj!, KILIT);
  // Sakin yazması da kilitli (sakin portalı salt-okunur bilgi)
  const sk = await SA.odemeBildir("A-1", "100", "2026-01-01"); assert.ok(!sk.ok && KILIT.test(sk.hata!), `sakin yazması: ${sk.hata}`);
  // Uzatma -> kilit açılır
  const uzD = A.denemeUzat(ab.denemeBitis, new Date(), 10);
  await db.abonelik.update({ where: { siteId: s1.siteId }, data: uzD });
  r = await yaz(); assert.ok(!KILIT.test(r.hata ?? ""), `uzatma sonrası kilit yok: ${r.hata}`);
  // Askıda / İptal / Aktif
  await db.abonelik.update({ where: { siteId: s1.siteId }, data: { durum: "ASKIDA" } });
  r = await yaz(); assert.ok(!r.ok && /askıya/.test(r.hata!), r.hata);
  await db.abonelik.update({ where: { siteId: s1.siteId }, data: { durum: "IPTAL" } });
  r = await yaz(); assert.ok(!r.ok && /iptal/.test(r.hata!), r.hata);
  await db.abonelik.update({ where: { siteId: s1.siteId }, data: { durum: "AKTIF", ...(() => { const a2 = A.aktivasyonDonemi(new Date(), "AYLIK"); return { donemBaslangic: a2.donemBaslangic, donemBitis: a2.donemBitis }; })() } });
  r = await yaz(); assert.ok(!KILIT.test(r.hata ?? ""), `aktif: ${r.hata}`);
  // Aktif dönemi + 7 gün geçmiş -> SURESI_DOLDU (kalıcı)
  await db.abonelik.update({ where: { siteId: s1.siteId }, data: { donemBitis: new Date(Date.now() - 9 * GUN) } });
  r = await yaz(); assert.ok(!r.ok && KILIT.test(r.hata!)); assert.equal((await db.abonelik.findUniqueOrThrow({ where: { siteId: s1.siteId } })).durum, "SURESI_DOLDU");
  // Demo/pilot sitesi kilitlenmez
  kavanoz.set(IM.SITE_COOKIE, kalevar.id);
  await imzala({ id: "x", ad: "x" }, []); kavanoz.delete(IM.OTURUM_COOKIE); // oturumsuz + DEMO_MODE=false -> yazma reddi (kilitten bağımsız)
  // PILOT: yetkili yönetici (rolsüz değil) ile
  const pk = await db.kullanici.create({ data: { ad: "Pilot Y (sahte)", girisEposta: "pilot@ornek.test", roller: { create: { siteId: kalevar.id, rol: "YONETICI" } } } });
  await imzala(pk, [{ s: kalevar.id, r: "YONETICI" }]); kavanoz.set(IM.SITE_COOKIE, kalevar.id);
  r = await yaz(); assert.ok(!KILIT.test(r.hata ?? ""), `PILOT kilitlenmez: ${r.hata}`);
  assert.equal((await db.abonelik.findUniqueOrThrow({ where: { siteId: kalevar.id } })).durum, "PILOT");

  adim("3. B5: kayıt -> kurulum (sitesiz oturum), YONETICI + DENEME, aynı ad, ek site (ONAY-44)");
  kavanoz.clear();
  const kay = await KM.kayitOl({ ad: "Yeni Üye", eposta: "yeni@ornek.test", sifre: "Deneme-Sifre-2026x", sifreTekrar: "Deneme-Sifre-2026x", kvkkOnay: true, kosulOnay: true }, "203.0.113.50");
  assert.ok(kay.ok && kay.yeni);
  const oa = await O.oturumAc(kay.kullanici.id); assert.equal(oa!.siteVar, false); assert.equal(oa!.yonlendir, "/kurulum");
  const j0 = await IM.jetonDogrula(kavanoz.get(IM.OTURUM_COOKIE));
  assert.equal(j0!.m, "E"); assert.ok(j0!.e - Date.now() <= 12 * 3600_000 && j0!.e - Date.now() > 11.9 * 3600_000, "e-posta oturumu 12 saat");
  assert.equal((await O.oturumGetir())!.roller.length, 0, "sitesiz oturum geçerli");
  const k1 = await KA.siteKur({ ...gir, siteAdi: "Yeni Site (sahte)" }); assert.ok(k1.tamam, JSON.stringify(k1)); assert.ok(!k1.ekSite);
  const ya = await db.kullaniciRol.findFirstOrThrow({ where: { kullaniciId: kay.kullanici.id, siteId: k1.siteId } }); assert.equal(ya.rol, "YONETICI");
  const a1 = await db.abonelik.findUniqueOrThrow({ where: { siteId: k1.siteId } }); assert.equal(a1.durum, "DENEME");
  assert.ok(Math.abs(a1.denemeBitis!.getTime() - Date.now() - 30 * GUN) < 60_000, "30 gün");
  const j1 = await IM.jetonDogrula(kavanoz.get(IM.OTURUM_COOKIE)); assert.equal(j1!.m, "E", "oturumYenile süre türünü korur"); assert.equal(j1!.r.length, 1);
  assert.equal(kavanoz.get(IM.SITE_COOKIE), k1.siteId);
  let ozet = (await AB.aktifAbonelikOzeti())!; assert.equal(ozet.kalanGun, 30); assert.equal(ozet.saltOkunur, false);
  // aynı kullanıcı aynı ad -> reddedilir; başka kullanıcı aynı ad -> serbest
  const ayni = await KA.siteKur({ ...gir, siteAdi: "Yeni Site (sahte)" }); assert.ok(!ayni.tamam && /zaten/.test(ayni.mesaj), "kendi sitelerinde aynı ad reddi");
  // ek site: denemesiz, ödeme bekler
  const ek = await KA.siteKur({ ...gir, siteAdi: "Ek Site (sahte)" }); assert.ok(ek.tamam && ek.ekSite, JSON.stringify(ek));
  const a2 = await db.abonelik.findUniqueOrThrow({ where: { siteId: ek.siteId } });
  assert.equal(a2.durum, "SURESI_DOLDU"); assert.equal(a2.denemeBitis, null); assert.equal(a2.notPlatform, A.EK_SITE_ISARETI);
  ozet = (await AB.aktifAbonelikOzeti())!; assert.equal(ozet.siteId, ek.siteId); assert.equal(ozet.neden, "EK_SITE_ODEME"); assert.equal(ozet.saltOkunur, true); assert.match(ozet.mesaj!, /ödeme/i);
  r = await yaz(); assert.ok(!r.ok && KILIT.test(r.hata!), "ek site ödeme gelene kadar salt-okunur");
  // ilk site hâlâ yazılabilir
  kavanoz.set(IM.SITE_COOKIE, k1.siteId);
  r = await yaz(); assert.ok(!KILIT.test(r.hata ?? ""), "ilk site etkilenmedi");
  // başka kullanıcı aynı adı kurabilir
  const kay2 = await KM.kayitOl({ ad: "Diğer Üye", eposta: "diger@ornek.test", sifre: "Deneme-Sifre-2026x", sifreTekrar: "Deneme-Sifre-2026x", kvkkOnay: true, kosulOnay: true }, "203.0.113.51");
  assert.ok(kay2.ok); kavanoz.clear(); await O.oturumAc(kay2.kullanici.id);
  const d2 = await KA.siteKur({ ...gir, siteAdi: "Yeni Site (sahte)" }); assert.ok(d2.tamam && !d2.ekSite, "başka müşteri aynı adı kurabilir");
  assert.equal((await db.abonelik.findUniqueOrThrow({ where: { siteId: d2.siteId } })).durum, "DENEME");

  adim("4. Telefon+kod oturumu 7 gün (değişmedi)");
  const jt = await IM.jetonDogrula(await IM.jetonImzala({ k: "a", a: "b", e: Date.now() + IM.OTURUM_SURESI_MS, r: [] }));
  assert.ok(jt && jt.m === undefined && IM.OTURUM_SURESI_MS === 7 * 24 * 3600_000);
  adim("5. Middleware: e-posta oturumu KAYAN 12 saat; telefon oturumu yenilenmez");
  const { NextRequest } = createRequire(resolve(KOK, "apps/web/package.json"))("next/server") as typeof import("next/server");
  const { middleware } = await import("../apps/web/src/middleware");
  const istek = async (cerez: string) => middleware(new NextRequest("http://localhost:3000/panel", { headers: { cookie: `${IM.OTURUM_COOKIE}=${cerez}` } }));
  const yenisi = async (r: Response) => { const m = /sz_oturum=([^;]+)/.exec(r.headers.get("set-cookie") ?? ""); return m ? IM.jetonDogrula(decodeURIComponent(m[1]!)) : null; };
  const roller = [{ s: kalevar.id, r: "YONETICI" as const }];
  // 11 saat kalmış e-posta oturumu (1 saat önce yenilenmiş): yenilenir
  let r2 = await istek(await IM.jetonImzala({ k: pk.id, a: pk.ad, e: Date.now() + 11 * 3600_000, r: roller, m: "E" }));
  let yj = await yenisi(r2); assert.ok(yj && yj.m === "E" && yj.e - Date.now() > 11.9 * 3600_000, "kayan yenileme: yeniden 12 saat");
  // yeni yenilenmiş (11 sa 59 dk kalmış): tekrar imzalanmaz
  r2 = await istek(await IM.jetonImzala({ k: pk.id, a: pk.ad, e: Date.now() + 11.99 * 3600_000, r: roller, m: "E" })); assert.equal(await yenisi(r2), null, "gereksiz yenileme yok");
  // telefon+kod oturumu (m yok): yenilenmez
  r2 = await istek(await IM.jetonImzala({ k: pk.id, a: pk.ad, e: Date.now() + 3600_000, r: roller })); assert.equal(await yenisi(r2), null, "telefon oturumu aynen");
  // süresi dolmuş e-posta oturumu: yenilenmez, girişe gider (kayan süre ölü oturumu diriltmez)
  r2 = await istek(await IM.jetonImzala({ k: pk.id, a: pk.ad, e: Date.now() - 1000, r: roller, m: "E" })); assert.equal(await yenisi(r2), null); assert.equal(r2.status, 307);

  console.log("\nB3+B5 DUMAN: TAMAM");
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
