// Ticari sürüm B1+B2 duman testi: şifre/VKN/IBAN birimleri, kayıt/giriş (hız sınırı, kilit, honeypot), API route'ları, middleware kapı kuralı,
// site kurulum çekirdeği (KUR-FIX + abonelik), pilot aboneliği. Geçici DB'de çalışır; dev.db'ye DOKUNMAZ.
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import Module, { createRequire } from "node:module";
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
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const hataYaz = console.error; // lib/log.ts JSON satırlarını stderr'e de yazar; testte gürültü olmasın
console.error = (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith('{"zaman"')) return; hataYaz(...a); };
const adim = (s: string) => console.log(`\n== ${s}`);
const SIFRE = "Deneme-Sifre-2026x"; // sahte
const IP = "203.0.113.7"; // TEST-NET-3 (belgeleme aralığı)
const DAKIKA = 60_000;

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "b1b2-duman-"));
  Object.assign(process.env, { DATABASE_URL: `file:${join(dizin, "t.db")}`, DEMO_MODE: "false", OTURUM_GIZLI: "b1b2-duman-gizli-anahtar-0123456789", ACIK_KAYIT: "true" });
  delete process.env.ERISIM_SIFRE; delete process.env.DENEME_GUN;
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    assert.equal(m.status, 0, m.stdout + m.stderr);

    adim("1. Saf doğrulayıcılar (VKN, IBAN, e-posta, şifre kuralı)");
    const D = await import("../apps/web/src/lib/dogrulama");
    const S = await import("../apps/web/src/lib/sifre");
    assert.equal(D.ibanDogrula("TR33 0006 1005 1978 6457 8413 26"), true, "bilinen geçerli TR IBAN");
    assert.equal(D.ibanDogrula("tr330006100519786457841326"), true, "küçük harf/boşluksuz");
    assert.equal(D.ibanDogrula("TR33 0006 1005 1978 6457 8413 27"), false, "kontrol hanesi bozuk");
    assert.equal(D.ibanDogrula("TR330006100519786457841"), false, "kısa");
    assert.equal(D.ibanDogrula("DE89370400440532013000"), false, "TR değil");
    // VKN: algoritmayla üretilmiş geçerli numaralar + bozuk son hane
    const vknUret = (d9: string) => { let t = 0; for (let i = 0; i < 9; i++) { const x = (Number(d9[i]) + (9 - i)) % 10; let v = (x * 2 ** (9 - i)) % 9; if (x !== 0 && v === 0) v = 9; t += v; } return d9 + String((10 - (t % 10)) % 10); };
    for (const d9 of ["123456789", "987654321", "100000000", "555555555", "000000001"]) {
      const v = vknUret(d9);
      assert.equal(D.vknDogrula(v), true, `geçerli ${v}`);
      assert.equal(D.vknDogrula(v.slice(0, 9) + String((Number(v[9]) + 1) % 10)), false, `bozuk ${v}`);
    }
    assert.equal(D.vknDogrula("123456789"), false, "9 hane");
    assert.equal(D.vknDogrula("12345678901"), false, "11 hane (TCKN) kabul edilmez");
    assert.equal(D.vknDogrula("12345abcde"), false);
    assert.equal(D.epostaNormallestir("  Ali.Veli@Ornek.COM "), "ali.veli@ornek.com");
    assert.equal(D.epostaNormallestir("a@b"), null);
    assert.equal(D.epostaNormallestir("bosluk var@ornek.com"), null);
    assert.equal(D.epostaMaske("ali@ornek.com"), "a***@ornek.com");
    assert.equal(D.telefonMaske("05550000001"), "0555***0001");
    assert.equal(S.sifreKuraliHatasi("kisa1"), "Şifre en az 10 karakter olmalı.");
    assert.ok(S.sifreKuraliHatasi("sadeceharflerburada"), "rakamsız reddedilir");
    assert.ok(S.sifreKuraliHatasi("12345678901234"), "harfsiz reddedilir");
    assert.ok(S.sifreKuraliHatasi("Password123"), "yaygın şifre reddedilir");
    assert.ok(S.sifreKuraliHatasi("aaaaaaaaa1"), "tek karakter tekrarı reddedilir");
    assert.equal(S.sifreKuraliHatasi("Kalem-Defter-42x"), null);
    assert.equal(S.sifreKuraliHatasi("ŞifreÇok1234İyi"), null, "Türkçe harfler harf sayılır");

    adim("2. scrypt: tuz benzersiz, doğrulama, yanlış şifre, bozuk girdi");
    const a = await S.sifreOzetle(SIFRE), b = await S.sifreOzetle(SIFRE);
    assert.notEqual(a.tuz, b.tuz, "her özetin tuzu farklı"); assert.notEqual(a.ozet, b.ozet);
    assert.equal(a.ozet.length, 128, "64 bayt hex"); assert.notEqual(a.ozet, SIFRE);
    assert.equal(await S.sifreDogrula(SIFRE, a.ozet, a.tuz), true);
    assert.equal(await S.sifreDogrula(SIFRE + "x", a.ozet, a.tuz), false);
    assert.equal(await S.sifreDogrula(SIFRE, a.ozet, b.tuz), false, "başka tuzla tutmaz");
    assert.equal(await S.sifreDogrula(SIFRE, "zz", a.tuz), false, "bozuk özet çökmez");
    assert.equal(await S.sahteSifreDogrula(SIFRE), false);

    adim("3. Ayarlar ve kapı yol listesi");
    const A = await import("../apps/web/src/lib/ticari-ayar");
    assert.equal(A.denemeGunu({}), 30); assert.equal(A.denemeGunu({ DENEME_GUN: "14" }), 14);
    assert.equal(A.denemeGunu({ DENEME_GUN: "abc" }), 30); assert.equal(A.denemeGunu({ DENEME_GUN: "0" }), 30);
    const Y = await import("../apps/web/src/lib/yol-kapi");
    for (const y of ["/", "/giris", "/giris/kvkk/x", "/kayit", "/fiyat", "/yasal/kosullar", "/api/kayit", "/api/giris", "/d/jeton", "/robots.txt"]) assert.equal(Y.ziyaretciYolu(y), true, y);
    for (const y of ["/panel", "/daireler", "/api/rapor/x", "/kurulum", "/sakin/A-1", "/giris-sahte", "/platform", "/kayitli"]) assert.equal(Y.ziyaretciYolu(y), false, y);
    assert.equal(Y.erisimKapisiUygulanir({ ACIK_KAYIT: "true" }), false); assert.equal(Y.erisimKapisiUygulanir({}), true); assert.equal(Y.erisimKapisiUygulanir({ ACIK_KAYIT: "1" }), true);
    const { pilotOrtamHatalari } = await import("../apps/web/src/lib/pilot-ortam");
    const tam = { DEMO_MODE: "false", OTURUM_GIZLI: "x".repeat(20), DATABASE_URL: "file:/data/a.db" };
    assert.equal(pilotOrtamHatalari({ ...tam }).length, 1, "ACIK_KAYIT yokken ERISIM_SIFRE zorunlu");
    assert.equal(pilotOrtamHatalari({ ...tam, ACIK_KAYIT: "true" }).length, 0, "ACIK_KAYIT=true: ERISIM_SIFRE gerekmez");

    adim("4. Kurulum doğrulaması (KUR-FIX) ve VKN profili");
    const T = await import("../apps/web/src/lib/veri/kurulum-tipler");
    const g = { ...T.varsayilanGirdi(), siteAdi: "Deneme Sitesi (sahte)", il: "Ankara", ilce: "Çankaya", aidatTL: "1.000,00" };
    assert.deepEqual(T.tumunuDogrula({ ...g, aidatYontem: "sabit" }), {});
    assert.ok(T.tumunuDogrula({ ...g, aidatYontem: "sabir" as never }).aidatYontem, "yazım hatası reddedilir");
    assert.ok(T.tumunuDogrula({ ...g, aidatYontem: "" as never }).aidatYontem);
    assert.ok(T.tumunuDogrula({ ...g, profil: { vkn: "12345" } }).vkn, "kısa VKN reddedilir");
    assert.deepEqual(T.tumunuDogrula({ ...g, profil: { vkn: vknUret("123456789"), unvan: "Örnek Site Yönetimi" } }), {});

    const { db } = await import("../apps/web/src/lib/db");
    const C = await import("../apps/web/src/lib/veri/kurulum-cekirdek");
    adim("5. Kurulum çekirdeği: geçersiz girdi hiçbir şey yazmaz; DENEME aboneliği (30 gün / ayar); PILOT");
    await assert.rejects(() => db.$transaction((tx) => C.siteKurCekirdek(tx, { ...g, aidatYontem: "sabir" as never }, null, "t", "test")), /Aidat yöntemi/);
    assert.equal(await db.site.count(), 0, "reddedilen kurulum site bırakmadı");
    const t0 = new Date("2026-12-07T09:00:00.000Z");
    const s1 = await db.$transaction((tx) => C.siteKurCekirdek(tx, { ...g, profil: { unvan: "Örnek Yönetim", vkn: vknUret("123456789"), vergiDairesi: "Çankaya", adres: "Sahte Mah." } }, null, "t", "test", { simdi: t0 }));
    const ab1 = await db.abonelik.findUniqueOrThrow({ where: { siteId: s1.siteId }, include: { site: true } });
    assert.equal(ab1.durum, "DENEME"); assert.equal(ab1.planKodu, "PROFESYONEL");
    assert.equal(ab1.denemeBitis!.toISOString(), "2027-01-06T09:00:00.000Z", "30 gün");
    assert.equal(ab1.site.pilot, false); assert.equal(ab1.site.il, "Ankara"); assert.equal(ab1.site.vkn, vknUret("123456789")); assert.equal(ab1.site.siteIban, null, "IBAN yazılmaz (ONAY-42)");
    assert.equal(ab1.daireSayisiFiyatlanan, T.toplamDaire(g));
    const s2 = await db.$transaction((tx) => C.siteKurCekirdek(tx, { ...g, siteAdi: "İkinci (sahte)" }, null, "t", "test", { simdi: t0, denemeGun: 14 }));
    assert.equal((await db.abonelik.findUniqueOrThrow({ where: { siteId: s2.siteId } })).denemeBitis!.toISOString(), "2026-12-21T09:00:00.000Z", "ayarlanan süre");
    process.env.DENEME_GUN = "10";
    const s3 = await db.$transaction((tx) => C.siteKurCekirdek(tx, { ...g, siteAdi: "Üçüncü (sahte)" }, null, "t", "test", { simdi: t0 }));
    assert.equal((await db.abonelik.findUniqueOrThrow({ where: { siteId: s3.siteId } })).denemeBitis!.toISOString(), "2026-12-17T09:00:00.000Z", "DENEME_GUN ortamı");
    delete process.env.DENEME_GUN;
    const sp = await db.$transaction((tx) => C.siteKurCekirdek(tx, { ...g, siteAdi: "Pilot (sahte)" }, null, "t", "test", { abonelik: "PILOT" }));
    const abp = await db.abonelik.findUniqueOrThrow({ where: { siteId: sp.siteId }, include: { site: true } });
    assert.equal(abp.durum, "PILOT"); assert.equal(abp.planKodu, "PILOT"); assert.equal(abp.denemeBitis, null); assert.equal(abp.site.pilot, true);
    assert.equal(await db.plan.count(), 3, "PILOT + TEMEL + PROFESYONEL (idempotent: tekrar kurulum çoğaltmadı)");
    assert.equal(await db.planFiyat.count(), 4, "iki plan x aylık/yıllık");
    const pf = await db.planFiyat.findFirstOrThrow({ where: { planKodu: "PROFESYONEL", donem: "AYLIK" } });
    assert.equal(pf.daireBasiKurus, 1800); assert.equal(pf.tabanKurus, 60000);

    adim("6. pilot:kur: aidat-yontem doğrulaması ve PILOT aboneliği (boş DB şartı için ayrı DB)");
    const { PrismaClient } = await import("@prisma/client");
    const dbDosya2 = join(dizin, "k.db");
    const m2 = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: { ...process.env, DATABASE_URL: `file:${dbDosya2}` }, encoding: "utf8" });
    assert.equal(m2.status, 0, m2.stdout + m2.stderr);
    const ham = new PrismaClient({ datasourceUrl: `file:${dbDosya2}` });
    const { pilotKur } = await import("./pilot-kur");
    const gir = { siteAdi: "Pilot Deneme (sahte)", il: "Ankara", ilce: "Çankaya", bloklar: [6], aidatTL: "1.000,00", yoneticiAd: "Sahte Yönetici", yoneticiTel: "05550009911" };
    await assert.rejects(() => pilotKur(ham, { ...gir, aidatYontem: "sabir" as never }), /Aidat yöntemi/);
    assert.equal(await ham.site.count(), 0, "geçersiz yöntemde hiçbir kayıt yok");
    assert.equal(await ham.kullanici.count(), 0, "yönetici de oluşmadı (tek transaction)");
    const pk = await pilotKur(ham, { ...gir, aidatYontem: "sabit" });
    const pab = await ham.abonelik.findUniqueOrThrow({ where: { siteId: pk.siteId } });
    assert.equal(pab.durum, "PILOT"); assert.equal((await ham.site.findUniqueOrThrow({ where: { id: pk.siteId } })).pilot, true);
    await ham.$disconnect();

    adim("7. Kayıt: doğrulama, KVKK/koşul zorunluluğu, çift e-posta, honeypot");
    const K = await import("../apps/web/src/lib/kimlik");
    const L = await import("../apps/web/src/lib/kayit-siniri");
    const gecerli = { ad: "Ayşe Deneme", eposta: "Ayse.Deneme@Ornek.test", telefon: "0555 000 99 21", sifre: SIFRE, sifreTekrar: SIFRE, kvkkOnay: true, kosulOnay: true };
    const t = new Date("2026-12-07T10:00:00.000Z");
    let r = await K.kayitOl({ ...gecerli, kvkkOnay: false }, IP, t); assert.ok(!r.ok && r.durum === 400 && r.alanlar?.kvkkOnay);
    r = await K.kayitOl({ ...gecerli, kosulOnay: "true" }, IP, t); assert.ok(!r.ok && r.alanlar?.kosulOnay, "yalnız boolean true kabul");
    r = await K.kayitOl({ ...gecerli, sifre: "kisa", sifreTekrar: "kisa" }, IP, t); assert.ok(!r.ok && r.alanlar?.sifre);
    r = await K.kayitOl({ ...gecerli, sifreTekrar: "baska-sifre-123" }, IP, t); assert.ok(!r.ok && r.alanlar?.sifreTekrar);
    r = await K.kayitOl({ ...gecerli, eposta: "gecersiz" }, IP, t); assert.ok(!r.ok && r.alanlar?.eposta);
    r = await K.kayitOl({ ...gecerli, telefon: "123" }, IP, t); assert.ok(!r.ok && r.alanlar?.telefon);
    assert.equal(await db.kullanici.count({ where: { girisEposta: { not: null } } }), 0, "doğrulama hatalarında kullanıcı oluşmadı");
    r = await K.kayitOl(gecerli, IP, t); assert.ok(r.ok && r.yeni);
    const ku = await db.kullanici.findUniqueOrThrow({ where: { girisEposta: "ayse.deneme@ornek.test" } });
    assert.equal(ku.telefon, null, "doğrulanmamış telefon giriş kimliğine YAZILMAZ"); assert.equal(ku.iletisimTelefon, "05550009921");
    assert.equal(ku.epostaDogrulandi, false); assert.ok(ku.kvkkOnayTarihi && ku.kosulOnayTarihi && ku.kosulSurumu);
    assert.notEqual(ku.sifreOzeti, SIFRE); assert.equal(ku.sifreOzeti!.length, 128); assert.ok(!JSON.stringify(ku).includes(SIFRE));
    r = await K.kayitOl({ ...gecerli, eposta: "AYSE.DENEME@ornek.test" }, "203.0.113.8", t);
    assert.ok(!r.ok && r.durum === 409 && !/kayıtlı bir hesap/.test(r.hata), "aynı e-posta (büyük/küçük) reddedilir, kayıt varlığı açıkça söylenmez");
    r = await K.kayitOl({ ...gecerli, eposta: "bot@ornek.test", web_sitesi: "http://spam.example" }, "203.0.113.9", t);
    assert.ok(r.ok && r.sahte, "honeypot: sahte başarı"); assert.equal(await db.kullanici.count({ where: { girisEposta: "bot@ornek.test" } }), 0, "honeypot hesap açmaz");
    const kayitSatiri = await db.kayitDenemesi.findFirstOrThrow({ where: { sonuc: "HONEYPOT" } });
    assert.ok(!JSON.stringify(kayitSatiri).includes("bot@ornek") && !JSON.stringify(kayitSatiri).includes("203.0.113"), "ham e-posta/IP saklanmaz");

    adim("8. Kayıt hız sınırı: IP başına 3/saat (DB'de), 1 saat sonra açılır");
    const ipK = "198.51.100.5";
    for (let i = 1; i <= 3; i++) { r = await K.kayitOl({ ...gecerli, eposta: `k${i}@ornek.test` }, ipK, t); assert.ok(r.ok, `kayıt ${i}`); }
    r = await K.kayitOl({ ...gecerli, eposta: "k4@ornek.test" }, ipK, new Date(t.getTime() + 5 * DAKIKA)); assert.ok(!r.ok && r.durum === 429, "4. kayıt engellendi");
    assert.equal(await db.kullanici.count({ where: { girisEposta: "k4@ornek.test" } }), 0);
    r = await K.kayitOl({ ...gecerli, eposta: "k4@ornek.test" }, ipK, new Date(t.getTime() + 61 * DAKIKA)); assert.ok(r.ok, "1 saat sonra tekrar açık");
    assert.equal(await L.gunlukTavanAsildi(2, new Date(t.getTime() + 2 * DAKIKA)), true, "günlük tavan ayarı çalışır");
    assert.equal(await L.gunlukTavanAsildi(1000, t), false);

    adim("9. Giriş: başarı, genel hata, kullanıcı varlığı sızmaz, telefon-kullanıcı e-posta ile giremez");
    const t1 = new Date("2026-12-07T12:00:00.000Z");
    let gr = await K.epostaGiris("ayse.deneme@ornek.test", SIFRE, "192.0.2.1", t1); assert.ok(gr.ok);
    assert.ok((await db.kullanici.findUniqueOrThrow({ where: { id: ku.id } })).sonGiris);
    const yanlis = await K.epostaGiris("ayse.deneme@ornek.test", "yanlis-sifre-99", "192.0.2.1", t1);
    const yok = await K.epostaGiris("yok.kimse@ornek.test", "yanlis-sifre-99", "192.0.2.1", t1);
    assert.ok(!yanlis.ok && !yok.ok && yanlis.hata === yok.hata && yanlis.durum === yok.durum, "yanlış şifre ile yok kullanıcı aynı yanıt");
    await db.kullanici.create({ data: { telefon: "05550009931", ad: "Telefonlu (sahte)" } });
    assert.ok(!(await K.epostaGiris("05550009931", SIFRE, "192.0.2.1", t1)).ok);
    await db.kullanici.update({ where: { id: ku.id }, data: { aktif: false } });
    assert.ok(!(await K.epostaGiris("ayse.deneme@ornek.test", SIFRE, "192.0.2.2", t1)).ok, "pasif kullanıcı giremez");
    await db.kullanici.update({ where: { id: ku.id }, data: { aktif: true } });

    adim("10. Giriş kilidi: 5 hatada 15 dk; kilitliyken doğru şifre de reddedilir; engeller kilidi uzatmaz; 15 dk sonra açılır");
    const ep = "kilit.deneme@ornek.test";
    await K.kayitOl({ ...gecerli, eposta: ep }, "198.51.100.77", new Date("2026-12-08T08:00:00.000Z")); // 3/saat IP sınırı için ayrı IP
    const tk = new Date("2026-12-08T09:00:00.000Z");
    for (let i = 0; i < 5; i++) { const x = await K.epostaGiris(ep, "yanlis-sifre-99", `192.0.2.${10 + i}`, new Date(tk.getTime() + i * 1000)); assert.ok(!x.ok && x.durum === 401, `hata ${i + 1}`); }
    const kilitli = await K.epostaGiris(ep, SIFRE, "192.0.2.50", new Date(tk.getTime() + 60_000));
    assert.ok(!kilitli.ok && kilitli.durum === 429 && kilitli.beklemeSn && kilitli.beklemeSn <= 15 * 60, "6. deneme (doğru şifre) kilitli");
    const yokKilit = await (async () => { for (let i = 0; i < 5; i++) await K.epostaGiris("hic.yok@ornek.test", "yanlis-sifre-99", `192.0.2.${60 + i}`, new Date(tk.getTime() + i * 1000)); return K.epostaGiris("hic.yok@ornek.test", SIFRE, "192.0.2.70", new Date(tk.getTime() + 60_000)); })();
    assert.ok(!yokKilit.ok && yokKilit.durum === 429, "olmayan e-posta da aynı kilit davranışı (varlık sızmaz)");
    await K.epostaGiris(ep, SIFRE, "192.0.2.51", new Date(tk.getTime() + 14 * DAKIKA)); // engellenen deneme: kilidi uzatmamalı
    const acik = await K.epostaGiris(ep, SIFRE, "192.0.2.52", new Date(tk.getTime() + 4_000 + 15 * DAKIKA + 1000));
    assert.ok(acik.ok, "son hatadan 15 dk sonra doğru şifre girer");
    const sonra = await K.epostaGiris(ep, "yanlis-sifre-99", "192.0.2.53", new Date(tk.getTime() + 20 * DAKIKA));
    assert.ok(!sonra.ok && sonra.durum === 401, "başarılı girişten sonra sayaç sıfırlandı (kilit yok)");

    adim("11. Giriş IP sınırı: aynı IP'den saatte 20 hatalı");
    const tip = new Date("2026-12-09T09:00:00.000Z");
    for (let i = 0; i < 20; i++) await K.epostaGiris(`ip${i}@ornek.test`, "yanlis-sifre-99", "192.0.2.200", new Date(tip.getTime() + i * 1000));
    const ipEngel = await K.epostaGiris("ayse.deneme@ornek.test", SIFRE, "192.0.2.200", new Date(tip.getTime() + 30_000));
    assert.ok(!ipEngel.ok && ipEngel.durum === 429, "IP engeli (doğru şifre de)");
    assert.ok((await K.epostaGiris("ayse.deneme@ornek.test", SIFRE, "192.0.2.201", new Date(tip.getTime() + 31_000))).ok, "başka IP etkilenmez");
    assert.ok((await K.epostaGiris("ayse.deneme@ornek.test", SIFRE, "192.0.2.200", new Date(tip.getTime() + 61 * DAKIKA))).ok, "1 saat sonra açılır");
    assert.ok((await L.eskiDenemeleriSil(new Date("2027-03-01T00:00:00Z"))) > 0, "30 günden eski sayaç satırları temizlenir");

    adim("12. API route'ları: çerez, yönlendirme, kapalı kayıt, Origin, bozuk gövde");
    const RK = await import("../apps/web/src/app/api/kayit/route");
    const RG = await import("../apps/web/src/app/api/giris/route");
    const I = await import("../apps/web/src/lib/oturum-imza");
    const post = (yol: string, govde: unknown, ek: Record<string, string> = {}) => new Request(`http://localhost:3000${yol}`, { method: "POST", headers: { "content-type": "application/json", host: "localhost:3000", "x-forwarded-for": "192.0.2.150", ...ek }, body: JSON.stringify(govde) });
    kavanoz.clear();
    let y = await RK.POST(post("/api/kayit", { ...gecerli, eposta: "api.kullanici@ornek.test" }));
    let j = await y.json();
    assert.equal(y.status, 200); assert.equal(j.ok, true); assert.equal(j.yonlendir, "/kurulum"); assert.equal(j.siteVar, false);
    const jeton = await I.jetonDogrula(kavanoz.get(I.OTURUM_COOKIE));
    assert.ok(jeton && jeton.r.length === 0 && jeton.a === "Ayşe Deneme", "oturum açıldı, henüz site rolü yok");
    assert.equal(y.headers.get("cache-control"), "no-store");
    kavanoz.clear();
    y = await RG.POST(post("/api/giris", { eposta: "api.kullanici@ornek.test", sifre: SIFRE })); j = await y.json();
    assert.equal(y.status, 200); assert.equal(j.yonlendir, "/kurulum"); assert.ok(kavanoz.has(I.OTURUM_COOKIE));
    kavanoz.clear();
    y = await RG.POST(post("/api/giris", { eposta: "api.kullanici@ornek.test", sifre: "yanlis-sifre-99" })); j = await y.json();
    assert.equal(y.status, 401); assert.equal(j.hata, "E-posta veya şifre hatalı."); assert.ok(!kavanoz.has(I.OTURUM_COOKIE), "hatada çerez yok");
    y = await RG.POST(post("/api/giris", { eposta: "x@ornek.test", sifre: "x" }, { origin: "https://baska-site.example" })); assert.equal(y.status, 403, "başka Origin reddedilir");
    y = await RG.POST(new Request("http://localhost:3000/api/giris", { method: "POST", headers: { "content-type": "text/plain", host: "localhost:3000" }, body: "x" })); assert.equal(y.status, 400);
    y = await RG.POST(post("/api/giris", "dizge")); assert.equal(y.status, 400);
    kavanoz.clear();
    y = await RK.POST(post("/api/kayit", { ...gecerli, eposta: "bot2@ornek.test", web_sitesi: "x" })); j = await y.json();
    assert.equal(y.status, 200); assert.ok(!kavanoz.has(I.OTURUM_COOKIE), "honeypot: oturum AÇILMAZ");
    // site sahibi kullanıcı: giriş -> ilk sayfa /panel, rol jetonda
    const sahip = await db.kullanici.findUniqueOrThrow({ where: { girisEposta: "api.kullanici@ornek.test" } });
    await db.kullaniciRol.create({ data: { kullaniciId: sahip.id, siteId: s1.siteId, rol: "YONETICI" } });
    y = await RG.POST(post("/api/giris", { eposta: "api.kullanici@ornek.test", sifre: SIFRE })); j = await y.json();
    assert.equal(j.yonlendir, "/panel"); assert.equal(j.siteVar, true);
    process.env.ACIK_KAYIT = "false";
    y = await RK.POST(post("/api/kayit", { ...gecerli, eposta: "kapali@ornek.test" })); assert.equal(y.status, 403, "ACIK_KAYIT kapalıyken kayıt 403");
    assert.equal(await db.kullanici.count({ where: { girisEposta: "kapali@ornek.test" } }), 0);
    process.env.ACIK_KAYIT = "true";

    adim("13. Middleware: kapı kuralı (ACIK_KAYIT), oturumsuz yollar, sitesiz kullanıcı");
    const { NextRequest } = createRequire(resolve(KOK, "apps/web/package.json"))("next/server") as typeof import("next/server");
    const { middleware } = await import("../apps/web/src/middleware");
    const git = async (yol: string, cerez?: string, ek: Record<string, string> = {}) => {
      const r = await middleware(new NextRequest(`http://localhost:3000${yol}`, { headers: { ...(cerez ? { cookie: `${I.OTURUM_COOKIE}=${cerez}` } : {}), ...ek } }));
      return { durum: r.status, yer: r.headers.get("location") ? new URL(r.headers.get("location")!).pathname : null, devam: r.headers.get("x-middleware-next") === "1" };
    };
    process.env.ERISIM_SIFRE = "kapi-sifresi-test";
    for (const yol of ["/", "/giris", "/kayit", "/fiyat", "/yasal/kosullar", "/api/kayit", "/api/giris"]) assert.equal((await git(yol)).devam, true, `ACIK_KAYIT: ${yol} kapısız ve oturumsuz açık`);
    let x = await git("/panel"); assert.equal(x.durum, 307); assert.equal(x.yer, "/giris", "uygulama ekranı oturumsuz giriş ister (kapı şifresi DEĞİL)");
    x = await git("/api/rapor/x"); assert.equal(x.durum, 401, "API oturumsuz 401");
    const sitesiz = await I.jetonImzala({ k: "k1", a: "Sitesiz", e: Date.now() + 60_000, r: [] });
    assert.equal((await git("/kurulum", sitesiz)).devam, true, "sitesiz kullanıcı kurulum sihirbazına girer");
    x = await git("/panel", sitesiz); assert.equal(x.yer, "/kurulum", "sitesiz kullanıcı uygulama ekranından /kurulum'a döner (giriş döngüsü yok)");
    assert.equal((await git("/api/daireler", sitesiz)).durum, 403);
    const yonetici = await I.jetonImzala({ k: "k2", a: "Y", e: Date.now() + 60_000, r: [{ s: s1.siteId, r: "YONETICI" }] });
    assert.equal((await git("/panel", yonetici)).devam, true, "site sahibi içeri girer");
    process.env.ACIK_KAYIT = "false";
    x = await git("/"); assert.equal(x.durum, 401, "ACIK_KAYIT kapalı + ERISIM_SIFRE: eski kapı tüm yollarda");
    x = await git("/panel"); assert.equal(x.durum, 401);
    x = await git("/giris"); assert.equal(x.durum, 401);
    delete process.env.ERISIM_SIFRE; process.env.ACIK_KAYIT = "true";

    adim("14. Log maskesi (e-posta/telefon loglara düşmez)");
    const { maskele } = await import("../apps/web/src/lib/log-maske");
    assert.ok(!maskele("kayıt ayse@ornek.test 05550009921").includes("ayse@") && !maskele("05550009921").includes("5550009921"));
    console.log("\nB1+B2 DUMAN: TAMAM");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
