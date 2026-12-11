// Ticari sürüm B6+F3 duman testi: TOTP (RFC 6238 vektörleri), TOTP sırrı şifreleme, platform çerezi, CLI çekirdeği, giriş (hız sınırı/kilit),
// middleware 404, eylemler (onayla->AKTIF, reddet, uzat, askıya al/aç, aktive et), PlatformIzi, çift onay/yarış, tutar önerisi,
// VERİ MİNİMİZASYONU (yanıtta sakin kişi alanı/verisi yok). Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/b6-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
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
    }), headers: async () => new Headers() };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
const GUN = 86_400_000;

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-b6-")), "b6.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "b6-duman-gizli-anahtar-0123456789", ACIK_KAYIT: "true" });
  delete process.env.ERISIM_SIFRE;

  adim("1. TOTP: RFC 6238 SHA1 vektörleri, pencere, biçim");
  const T = await import("../apps/web/src/lib/platform/totp");
  const rfcSir = T.base32Kodla(Buffer.from("12345678901234567890"));
  assert.equal(rfcSir, "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  assert.equal(T.base32Coz(rfcSir)!.toString(), "12345678901234567890");
  assert.equal(T.base32Coz("gezd gnbv-gy3t qojq gezd gnbv gy3t qojq")!.toString(), "12345678901234567890", "boşluk/tire/küçük harf hoşgörülü");
  assert.equal(T.base32Coz("A1"), null, "geçersiz karakter");
  for (const [t, kod8] of [[59, "94287082"], [1111111109, "07081804"], [1111111111, "14050471"], [1234567890, "89005924"], [2000000000, "69279037"], [20000000000, "65353130"]] as const) {
    assert.equal(T.totpUret(rfcSir, t * 1000, 8), kod8, `RFC t=${t}`);
    assert.equal(T.totpUret(rfcSir, t * 1000), kod8.slice(2), `6 hane t=${t}`);
  }
  const t0 = 1_700_000_000_000;
  const k0 = T.totpUret(rfcSir, t0);
  assert.ok(T.totpDogrula(rfcSir, k0, t0));
  assert.ok(T.totpDogrula(rfcSir, T.totpUret(rfcSir, t0 - 30_000), t0), "-1 adım kabul");
  assert.ok(T.totpDogrula(rfcSir, T.totpUret(rfcSir, t0 + 30_000), t0), "+1 adım kabul");
  assert.ok(!T.totpDogrula(rfcSir, T.totpUret(rfcSir, t0 - 61_000), t0), "-2 adım ret");
  assert.ok(!T.totpDogrula(rfcSir, T.totpUret(rfcSir, t0 + 61_000), t0), "+2 adım ret");
  assert.ok(!T.totpDogrula(rfcSir, "12345", t0) && !T.totpDogrula(rfcSir, "1234567", t0) && !T.totpDogrula(rfcSir, "abcdef", t0) && !T.totpDogrula(rfcSir, "", t0));
  assert.ok(!T.totpDogrula("###", k0, t0), "bozuk anahtar");
  const yeniSir = T.totpSirUret(); assert.match(yeniSir, /^[A-Z2-7]{32}$/); assert.notEqual(yeniSir, T.totpSirUret());
  assert.match(T.otpauthUrl(yeniSir, "a@ornek.test"), /^otpauth:\/\/totp\/.+secret=[A-Z2-7]{32}&issuer=Platform&algorithm=SHA1&digits=6&period=30$/);

  adim("2. TOTP sırrı AES-GCM şifreli; bozulursa/anahtar değişirse çözülmez");
  const S = await import("../apps/web/src/lib/platform/sir");
  const sifreli = S.sirSifrele(yeniSir);
  assert.ok(!sifreli.includes(yeniSir) && sifreli.startsWith("v1:"));
  assert.equal(S.sirCoz(sifreli), yeniSir);
  assert.notEqual(S.sirSifrele(yeniSir), sifreli, "her seferinde farklı iv");
  const bozBayt = (alan: 2 | 3) => { const q = sifreli.split(":"); const b = Buffer.from(q[alan]!, "hex"); b[Math.floor(b.length / 2)]! ^= 0x01; q[alan] = b.toString("hex"); return q.join(":"); };
  assert.equal(S.sirCoz(bozBayt(3)), null, "bozuk veri");
  assert.equal(S.sirCoz(bozBayt(2)), null, "bozuk etiket");
  { const q = sifreli.split(":"); q[2] = q[2]!.slice(0, 8); assert.equal(S.sirCoz(q.join(":")), null, "4 baytlık kısa etiket reddedilir"); q[2] = sifreli.split(":")[2]!.toUpperCase(); assert.equal(S.sirCoz(q.join(":")), null, "büyük harf hex reddedilir"); const r = sifreli.split(":"); r[1] = r[1]!.slice(0, 16); assert.equal(S.sirCoz(r.join(":")), null, "kısa iv reddedilir"); }
  assert.equal(S.sirCoz(null), null); assert.equal(S.sirCoz("düz-metin"), null);
  const eskiGizli = process.env.OTURUM_GIZLI;
  process.env.OTURUM_GIZLI = "baska-bir-gizli-anahtar-9876543210"; assert.equal(S.sirCoz(sifreli), null, "farklı anahtar çözemez"); process.env.OTURUM_GIZLI = eskiGizli;

  adim("3. Platform çerezi: imza, süre, ayrı etki alanı");
  const C = await import("../apps/web/src/lib/platform/cerez");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const j = (await C.platformJetonImzala("kul1"))!;
  assert.equal((await C.platformJetonDogrula(j))!.k, "kul1");
  assert.equal(C.PLATFORM_OTURUM_MS, 8 * 3600_000);
  const jd = (await C.platformJetonDogrula(j))!; assert.ok(jd.e - Date.now() <= 8 * 3600_000 && jd.e - Date.now() > 7.99 * 3600_000, "8 saat");
  assert.equal(await C.platformJetonDogrula(j, Date.now() + 8 * 3600_000 + 1000), null, "süre dolunca geçersiz");
  assert.equal(await C.platformJetonDogrula(j.slice(0, -3) + "AAA"), null, "imza bozuk");
  assert.equal(await C.platformJetonDogrula(`${j.split(".")[0]}.${j.split(".")[1]}.x`), null);
  const siteJeton = await IM.jetonImzala({ k: "kul1", a: "x", e: Date.now() + 3600_000, r: [] });
  assert.equal(await C.platformJetonDogrula(siteJeton), null, "site oturum jetonu platform çerezi olarak geçmez");
  assert.equal(await IM.jetonDogrula(j), null, "platform jetonu site oturumu olarak geçmez");
  assert.ok(C.platformYolu("/platform") && C.platformYolu("/platform/siteler/x") && C.platformYolu("/api/platform/cikis") && !C.platformYolu("/platformx") && !C.platformYolu("/panel"));
  delete process.env.OTURUM_GIZLI; assert.equal(await C.platformJetonImzala("kul1"), null, "OTURUM_GIZLI yoksa (demo sabiti dahil) platform oturumu açılmaz"); process.env.OTURUM_GIZLI = eskiGizli;

  adim("4. CLI çekirdeği: platform yöneticisi oluşturma");
  const { PrismaClient } = await import("@prisma/client");
  const { db } = await import("../apps/web/src/lib/db");
  const CLI = await import("./platform-yonetici");
  const p = new PrismaClient({ datasourceUrl: `file:${dbDosya}` });
  const SIFRE = "Platform-Sifre-2026x";
  await assert.rejects(CLI.platformYoneticiOlustur(p, { eposta: "gecersiz", ad: "Test Yönetici", sifre: SIFRE }), /e-posta/);
  await assert.rejects(CLI.platformYoneticiOlustur(p, { eposta: "p@ornek.test", ad: "Test Yönetici", sifre: "kisa1" }), /en az 10/);
  await assert.rejects(CLI.platformYoneticiOlustur(p, { eposta: "p@ornek.test", ad: "T", sifre: SIFRE }), /Ad/);
  assert.equal(await p.platformYonetici.count(), 0, "doğrulama hatasında kayıt yok");
  const musteri = await db.kullanici.create({ data: { ad: "Müşteri (sahte)", girisEposta: "musteri@ornek.test" } });
  await assert.rejects(CLI.platformYoneticiOlustur(p, { eposta: "Musteri@Ornek.test", ad: "Test Yönetici", sifre: SIFRE }), /hesap zaten var/);
  const py = await CLI.platformYoneticiOlustur(p, { eposta: "Platform@Ornek.test", ad: "Platform Yönetici (sahte)", sifre: SIFRE });
  assert.match(py.totpSir, /^[A-Z2-7]{32}$/);
  const kayit = await p.platformYonetici.findUniqueOrThrow({ where: { kullaniciId: py.kullaniciId } });
  assert.ok(kayit.totpSir && !kayit.totpSir.includes(py.totpSir), "TOTP sırrı DB'de düz metin değil");
  assert.equal(S.sirCoz(kayit.totpSir), py.totpSir);
  const ku = await p.kullanici.findUniqueOrThrow({ where: { id: py.kullaniciId } });
  assert.equal(ku.girisEposta, "platform@ornek.test"); assert.ok(ku.sifreOzeti && !ku.sifreOzeti.includes(SIFRE));
  assert.equal(await p.platformIzi.count({ where: { eylem: "PLATFORM_YONETICI_OLUSTUR" } }), 1);
  await assert.rejects(CLI.platformYoneticiOlustur(p, { eposta: "ikinci@ornek.test", ad: "İkinci Yönetici", sifre: SIFRE }), /zaten var/);
  await p.$disconnect();

  adim("5. Giriş: e-posta + şifre + TOTP; genel hata; hız sınırı/kilit");
  const O = await import("../apps/web/src/lib/platform/oturum");
  const kod = () => T.totpUret(py.totpSir);
  const ip = (n: number) => `203.0.113.${n}`;
  const hatalar = [
    await O.platformGiris("platform@ornek.test", SIFRE, "000000", ip(1)),       // yanlış TOTP
    await O.platformGiris("platform@ornek.test", "Yanlis-Sifre-2026", kod(), ip(1)), // yanlış şifre
    await O.platformGiris("yok@ornek.test", SIFRE, kod(), ip(1)),                  // olmayan kullanıcı
    await O.platformGiris("musteri@ornek.test", SIFRE, kod(), ip(1)),              // müşteri (platform yöneticisi değil)
    await O.platformGiris("platform@ornek.test", SIFRE, "", ip(1)),                 // kod yok
  ];
  for (const h of hatalar) { assert.ok(!h.ok && h.durum === 401 && h.hata === O.PLATFORM_GENEL_HATA, "tek genel hata"); }
  assert.equal(await db.platformIzi.count({ where: { eylem: "PLATFORM_GIRIS" } }), 0, "başarısız girişte iz yok");
  // 5. hatalı (platform e-postası): kilit
  const t1 = new Date();
  for (let i = 0; i < 4; i++) await O.platformGiris("platform@ornek.test", SIFRE, "111111", ip(2), t1);
  // yukarıdaki 1 yanlış-TOTP + 1 yanlış-şifre + 4 = 6 hata -> kilit
  const kilitli = await O.platformGiris("platform@ornek.test", SIFRE, kod(), ip(3), t1);
  assert.ok(!kilitli.ok && kilitli.durum === 429 && (kilitli.beklemeSn ?? 0) > 0, "5 hatadan sonra DOĞRU bilgiyle bile kilit");
  const sonra = new Date(t1.getTime() + 16 * 60_000);
  const ok = await O.platformGiris("platform@ornek.test", SIFRE, T.totpUret(py.totpSir, sonra.getTime()), ip(4), sonra);
  assert.ok(ok.ok, "kilit süresi sonunda giriş"); if (!ok.ok) throw new Error();
  assert.equal(await db.platformIzi.count({ where: { eylem: "PLATFORM_GIRIS" } }), 1);
  // Site girişinin sayacıyla karışmaz: aynı e-postayla site girişi kilitli değil
  const KS = await import("../apps/web/src/lib/kayit-siniri");
  assert.equal((await KS.girisKilidi("platform@ornek.test", t1)).kilitli, false, "platform kilidi site girişi sayacını etkilemez");
  // IP hız sınırı
  for (let i = 0; i < 21; i++) await O.platformGiris(`x${i}@ornek.test`, SIFRE, "000000", ip(9), t1);
  const ipEngel = await O.platformGiris("platform@ornek.test", SIFRE, T.totpUret(py.totpSir, t1.getTime()), ip(9), new Date(t1.getTime() + 20 * 60_000));
  assert.ok(!ipEngel.ok && ipEngel.durum === 429, "IP saatlik sınır");
  // Oturum okuma
  assert.equal(await O.platformOturum(), null, "çerez yok -> oturum yok");
  kavanoz.set(C.PLATFORM_COOKIE, ok.jeton);
  assert.equal((await O.platformOturum())!.kullaniciId, py.kullaniciId);
  await db.platformYonetici.update({ where: { kullaniciId: py.kullaniciId }, data: { aktif: false } });
  assert.equal(await O.platformOturum(), null, "pasif yönetici oturumu geçersiz");
  await assert.rejects(O.platformGerekli(), O.PlatformYetkiHatasi);
  await db.platformYonetici.update({ where: { kullaniciId: py.kullaniciId }, data: { aktif: true } });
  assert.ok(await O.platformOturum());
  // site oturumu çerezi platformu AÇMAZ
  kavanoz.delete(C.PLATFORM_COOKIE); kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: py.kullaniciId, a: "x", e: Date.now() + 3600_000, r: [] }));
  assert.equal(await O.platformOturum(), null, "site oturumu platform yetkisi vermez");
  kavanoz.clear();

  adim("6. Giriş uç noktası (çerez bayrakları) + middleware 404");
  const GirisRoute = await import("../apps/web/src/app/api/platform/giris/route");
  const kodT = T.totpUret(py.totpSir);
  const gir = (govde: unknown, ek: Record<string, string> = {}) => GirisRoute.POST(new Request("http://localhost:3000/api/platform/giris", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.7", ...ek }, body: JSON.stringify(govde) }));
  let r = await gir({ eposta: "platform@ornek.test", sifre: SIFRE, kod: "000000" }); assert.equal(r.status, 401);
  assert.ok(!(r.headers.get("set-cookie") ?? "").includes("sz_platform"), "başarısızda çerez yok");
  r = await gir({ eposta: "platform@ornek.test", sifre: SIFRE, kod: kodT }, { origin: "http://kotu.example" }); assert.equal(r.status, 403, "farklı origin reddi");
  r = await gir({ eposta: "platform@ornek.test", sifre: SIFRE, kod: kodT });
  assert.equal(r.status, 200);
  const sc = r.headers.get("set-cookie") ?? "";
  assert.match(sc, /sz_platform=/); assert.match(sc, /HttpOnly/i); assert.match(sc, /SameSite=strict/i); assert.match(sc, /Max-Age=28800/); assert.match(sc, /Path=\//);
  const cerezDeger = /sz_platform=([^;]+)/.exec(sc)![1]!;
  assert.ok(!sc.includes("sz_oturum"), "site oturumuna dokunmaz");

  const { NextRequest } = createRequire(resolve(KOK, "apps/web/package.json"))("next/server") as typeof import("next/server");
  const { middleware } = await import("../apps/web/src/middleware");
  const mw = async (yol: string, cerez?: string, yontem = "GET") => middleware(new NextRequest(`http://localhost:3000${yol}`, { method: yontem, headers: cerez ? { cookie: cerez } : {} }));
  for (const yol of ["/platform", "/platform/siteler", "/platform/siteler/abc", "/platform/odemeler"]) {
    assert.equal((await mw(yol)).status, 404, `oturumsuz ${yol} -> 404`);
    assert.equal((await mw(yol, `${IM.OTURUM_COOKIE}=${await IM.jetonImzala({ k: py.kullaniciId, a: "x", e: Date.now() + 3600_000, r: [{ s: "s", r: "YONETICI" }] })}`)).status, 404, `site oturumuyla ${yol} -> 404`);
    assert.equal((await mw(yol, `sz_platform=bozuk.imza`)).status, 404, `bozuk çerez ${yol}`);
    assert.notEqual((await mw(yol, `sz_platform=${cerezDeger}`)).status, 404, `platform oturumuyla ${yol} açık`);
  }
  assert.notEqual((await mw("/platform/giris")).status, 404, "giriş sayfası herkese açık");
  assert.notEqual((await mw("/api/platform/giris", undefined, "POST")).status, 404);
  assert.equal((await mw("/platform", `sz_platform=${cerezDeger}`)).headers.get("location"), null, "geçerli oturum yönlendirilmez");
  const CK = await import("../apps/web/src/app/api/platform/cikis/route");
  const cr = await CK.POST(new Request("http://localhost:3000/api/platform/cikis", { method: "POST" }));
  assert.equal(cr.status, 303); assert.match(cr.headers.get("set-cookie") ?? "", /sz_platform=;|sz_platform=""|Max-Age=0/i);
  // Çıkış: oturumsuz GET/POST middleware'den geçer, 303 /platform/giris + çerez silme; diğer /api/platform yolları oturumsuz 404
  for (const yontem of ["GET", "POST"]) {
    const m = await mw("/api/platform/cikis", undefined, yontem); assert.notEqual(m.status, 404, `oturumsuz ${yontem} cikis middleware muaf`);
    const rr = yontem === "GET" ? await CK.GET(new Request("http://iç:3000/api/platform/cikis")) : await CK.POST(new Request("http://iç:3000/api/platform/cikis", { method: "POST" }));
    assert.equal(rr.status, 303); assert.equal(rr.headers.get("location"), "/platform/giris", "göreli yönlendirme (proxy güvenli)");
    assert.match(rr.headers.get("set-cookie") ?? "", /sz_platform=;/); assert.match(rr.headers.get("set-cookie") ?? "", /Max-Age=0/i);
    assert.match(rr.headers.get("set-cookie") ?? "", /Path=\//); assert.match(rr.headers.get("set-cookie") ?? "", /SameSite=strict/i);
  }
  for (const yol of ["/api/platform/siteler", "/api/platform/cikis/x", "/api/platform"]) assert.equal((await mw(yol)).status, 404, `oturumsuz ${yol} hâlâ 404`);

  adim("7. Eylemler: veri hazırlığı");
  const KT = await import("../apps/web/src/lib/veri/kurulum-tipler");
  const KC = await import("../apps/web/src/lib/veri/kurulum-cekirdek");
  const E = await import("../apps/web/src/lib/platform/eylem");
  const V = await import("../apps/web/src/lib/platform/veri");
  const F = await import("../apps/web/src/lib/platform/fiyat");
  const A = await import("../apps/web/src/lib/abonelik");
  const yon = await db.kullanici.create({ data: { ad: "Site Yönetici (sahte)", girisEposta: "yonetici1@ornek.test" } });
  const girdi = { ...KT.varsayilanGirdi(), siteAdi: "Platform Test Sitesi (sahte)", il: "İzmir", ilce: "Karşıyaka", aidatTL: "1.000,00" };
  const s1 = await db.$transaction((tx) => KC.siteKurCekirdek(tx, girdi, yon.id, yon.ad, "test"));
  const AD = py.kullaniciId;
  const ab = () => db.abonelik.findUniqueOrThrow({ where: { siteId: s1.siteId } });
  assert.equal((await ab()).durum, "DENEME"); assert.equal(s1.daireSayisi, 16);
  const aboId = (await ab()).id;
  const odemeYap = (tutar: number, kdv = 0) => db.odemeKaydi.create({ data: { siteId: s1.siteId, abonelikId: aboId, tutarKurus: tutar, kdvKurus: kdv, dekontNo: "DK-1" } });

  adim("8. Tutar önerisi (fiyatHesapla; kuruş Int)");
  const oneri = await F.tutarOner("PROFESYONEL", 16);
  assert.equal(oneri.aylikKurus, 60000, "16 daire x 18 TL = 288 TL < taban 600 TL -> taban"); assert.equal(oneri.yillikKurus, 600000);
  assert.ok(Number.isInteger(oneri.aylikKurus!));
  assert.equal((await F.tutarOner("PROFESYONEL", 125)).aylikKurus, 50 * 1800 + 75 * 1530, "125 daire: marjinal kademe");
  assert.equal((await F.tutarOner("YOKPLAN", 10)).aylikKurus, null);

  adim("9. Ödeme onayla -> AKTIF; PlatformIzi; fiyat kilidi; çift onay olmaz");
  const o1 = await odemeYap(60000);
  const beklePre = await V.bekleyenOdemeler();
  assert.equal(beklePre.length, 1); assert.equal(beklePre[0]!.siteAd, "Platform Test Sitesi (sahte)"); assert.equal(beklePre[0]!.oneri.aylikKurus, 60000); assert.equal(beklePre[0]!.tutarUyusmuyor, false); assert.equal(beklePre[0]!.donemOnerisi, "AYLIK");
  await assert.rejects(E.odemeOnayla(AD, { odemeId: o1.id, donem: "HAFTALIK" }), /Dönem/);
  await assert.rejects(E.odemeOnayla(AD, { odemeId: "yok", donem: "AYLIK" }), /bulunamadı/);
  const simdi = new Date("2027-01-31T09:00:00.000Z");
  const on = await E.odemeOnayla(AD, { odemeId: o1.id, donem: "AYLIK", not: "Havale teyit edildi" }, simdi);
  assert.equal(on.donemBitis.toISOString().slice(0, 10), "2027-02-28", "31 Ocak + 1 ay = 28 Şubat");
  let a = await ab();
  assert.equal(a.durum, "AKTIF"); assert.equal(a.donem, "AYLIK"); assert.equal(a.denemeBitis, null); assert.equal(a.donemBaslangic!.toISOString(), simdi.toISOString()); assert.equal(a.daireSayisiFiyatlanan, 16);
  const kilit = JSON.parse(a.fiyatKilidiJson!); assert.equal(kilit.toplamKurus, 60000); assert.equal(kilit.daire, 16); assert.equal(kilit.planKodu, "PROFESYONEL");
  const od = await db.odemeKaydi.findUniqueOrThrow({ where: { id: o1.id } });
  assert.equal(od.durum, "ONAYLANDI"); assert.equal(od.onaylayan, AD); assert.ok(od.onayTarihi);
  assert.equal((await db.site.findUniqueOrThrow({ where: { id: s1.siteId } })).durum, "AKTIF");
  let iz = await db.platformIzi.findMany({ where: { hedefSiteId: s1.siteId } });
  assert.equal(iz.length, 1); assert.equal(iz[0]!.eylem, "ODEME_ONAY"); assert.equal(iz[0]!.platformKullaniciId, AD); assert.match(iz[0]!.neden!, /Havale teyit edildi/);
  assert.equal((await db.denetimIzi.findMany({ where: { siteId: s1.siteId, tablo: "Abonelik" } })).filter((x) => x.kullanici === "Platform yönetimi").length, 1, "siteye de iz");
  await assert.rejects(E.odemeOnayla(AD, { odemeId: o1.id, donem: "AYLIK" }, simdi), /artık beklemede değil/);
  assert.equal((await ab()).donemBitis!.toISOString(), on.donemBitis.toISOString(), "çift onay dönemi uzatmadı");
  assert.equal((await V.bekleyenOdemeler()).length, 0);
  // Yarış: aynı bildirim iki kez eşzamanlı -> yalnız biri geçer
  const o2 = await odemeYap(60000);
  const yar = await Promise.allSettled([E.odemeOnayla(AD, { odemeId: o2.id, donem: "AYLIK" }, simdi), E.odemeOnayla(AD, { odemeId: o2.id, donem: "AYLIK" }, simdi)]);
  assert.equal(yar.filter((x) => x.status === "fulfilled").length, 1, "eşzamanlı çift onayda tek başarı");
  // Dönem sürerken yenileme: bitişten devam
  assert.equal((await ab()).donemBitis!.toISOString().slice(0, 10), "2027-03-28", "dönem sürerken yenileme bitişten devam (28 Şub + 1 ay)");

  adim("10. Reddet: neden zorunlu; abonelik değişmez");
  const o3 = await odemeYap(12345, 0);
  const once = await ab();
  await assert.rejects(E.odemeReddet(AD, { odemeId: o3.id, neden: "" }), /Neden/);
  await assert.rejects(E.odemeReddet(AD, { odemeId: o3.id, neden: "ab" }), /Neden/);
  assert.equal((await db.odemeKaydi.findUniqueOrThrow({ where: { id: o3.id } })).durum, "BEKLIYOR");
  const bk = await V.bekleyenOdemeler(); assert.equal(bk[0]!.tutarUyusmuyor, true, "tutar uyuşmazlığı işaretlenir");
  await E.odemeReddet(AD, { odemeId: o3.id, neden: "Tutar eksik, bankada yok" });
  const rd = await db.odemeKaydi.findUniqueOrThrow({ where: { id: o3.id } });
  assert.equal(rd.durum, "REDDEDILDI"); assert.equal(rd.redNedeni, "Tutar eksik, bankada yok");
  const sonra2 = await ab(); assert.equal(sonra2.durum, once.durum); assert.equal(sonra2.donemBitis!.toISOString(), once.donemBitis!.toISOString());
  await assert.rejects(E.odemeReddet(AD, { odemeId: o3.id, neden: "tekrar" }), /beklemede değil/);
  assert.ok((await db.platformIzi.findMany({ where: { eylem: "ODEME_RED" } })).length === 1);

  adim("11. Askıya al / yeniden aç: neden zorunlu; kilit uygular");
  await assert.rejects(E.siteAskiyaAl(AD, { siteId: s1.siteId, neden: " " }), /Neden/);
  await E.siteAskiyaAl(AD, { siteId: s1.siteId, neden: "Ödeme itirazı" });
  assert.equal((await ab()).durum, "ASKIDA"); assert.equal((await db.site.findUniqueOrThrow({ where: { id: s1.siteId } })).durum, "ASKIDA");
  assert.equal((await (await import("../apps/web/src/lib/abonelik-kilit")).siteAboneligi(s1.siteId))!.yazmaIzni, false, "askıda yazma kapalı");
  await assert.rejects(E.siteAskiyaAl(AD, { siteId: s1.siteId, neden: "tekrar" }), /zaten askıda/);
  await assert.rejects(E.siteAktifEt(AD, { siteId: s1.siteId, donem: "AYLIK", neden: "deneme" }), /askıda/, "askıdayken aktive edilmez");
  const o4 = await odemeYap(60000);
  await assert.rejects(E.odemeOnayla(AD, { odemeId: o4.id, donem: "AYLIK" }), /askıda/);
  assert.equal((await db.odemeKaydi.findUniqueOrThrow({ where: { id: o4.id } })).durum, "BEKLIYOR", "onay hatasında bildirim BEKLIYOR kalır (tek transaction)");
  await E.odemeReddet(AD, { odemeId: o4.id, neden: "askıda test" });
  await assert.rejects(E.siteYenidenAc(AD, { siteId: s1.siteId, neden: "" }), /Neden/);
  const ac = await E.siteYenidenAc(AD, { siteId: s1.siteId, neden: "İtiraz çözüldü" }); assert.equal(ac.durum, "AKTIF");
  assert.equal((await ab()).durum, "AKTIF"); assert.equal((await db.site.findUniqueOrThrow({ where: { id: s1.siteId } })).durum, "AKTIF");
  await assert.rejects(E.siteYenidenAc(AD, { siteId: s1.siteId, neden: "gereksiz" }), /Yalnız askıdaki/);

  adim("12. Deneme uzat: gün sınırı, neden, yalnız deneme");
  await assert.rejects(E.denemeUzatEylem(AD, { siteId: s1.siteId, gun: 10, neden: "x yok" }), /deneme süresi/, "ücretli siteye uzatma yok");
  const s2 = await db.$transaction((tx) => KC.siteKurCekirdek(tx, { ...girdi, siteAdi: "Uzatma Sitesi (sahte)" }, null, "x", "test"));
  const dun = new Date(Date.now() - 2 * GUN);
  await db.abonelik.update({ where: { siteId: s2.siteId }, data: { denemeBitis: dun, durum: "SURESI_DOLDU" } });
  await assert.rejects(E.denemeUzatEylem(AD, { siteId: s2.siteId, gun: 0, neden: "geçersiz" }), /1-365/);
  await assert.rejects(E.denemeUzatEylem(AD, { siteId: s2.siteId, gun: 366, neden: "geçersiz" }), /1-365/);
  await assert.rejects(E.denemeUzatEylem(AD, { siteId: s2.siteId, gun: 7.5, neden: "geçersiz" }), /1-365/);
  await assert.rejects(E.denemeUzatEylem(AD, { siteId: s2.siteId, gun: 7, neden: "" }), /Neden/);
  const t2 = new Date();
  const uz = await E.denemeUzatEylem(AD, { siteId: s2.siteId, gun: 14, neden: "Müşteri talebi" }, t2);
  assert.equal(uz.denemeBitis.getTime(), t2.getTime() + 14 * GUN, "süresi dolmuşsa şimdiden itibaren");
  const a2 = await db.abonelik.findUniqueOrThrow({ where: { siteId: s2.siteId } });
  assert.equal(a2.durum, "DENEME"); assert.equal((await (await import("../apps/web/src/lib/abonelik-kilit")).siteAboneligi(s2.siteId, t2))!.yazmaIzni, true, "uzatma kilidi açar");
  const iz2 = await db.platformIzi.findMany({ where: { hedefSiteId: s2.siteId } });
  assert.equal(iz2.length, 1); assert.equal(iz2[0]!.eylem, "DENEME_UZAT"); assert.match(iz2[0]!.neden!, /\+14 gün · Müşteri talebi/);
  // süresi sürüyorsa mevcut bitişe eklenir
  const uz2 = await E.denemeUzatEylem(AD, { siteId: s2.siteId, gun: 7, neden: "ikinci uzatma" }, t2);
  assert.equal(uz2.denemeBitis.getTime(), uz.denemeBitis.getTime() + 7 * GUN);

  adim("13. Elle aktive et (yıllık); ek site işareti temizlenir; pilot/aboneliksiz korunur");
  const sEk = await db.$transaction((tx) => KC.siteKurCekirdek(tx, { ...girdi, siteAdi: "Ek Site (sahte)" }, null, "x", "test", { abonelik: "EK_SITE" }));
  assert.equal((await db.abonelik.findUniqueOrThrow({ where: { siteId: sEk.siteId } })).notPlatform, A.EK_SITE_ISARETI);
  await assert.rejects(E.siteAktifEt(AD, { siteId: sEk.siteId, donem: "YILLIK", neden: "" }), /Neden/);
  const ak = await E.siteAktifEt(AD, { siteId: sEk.siteId, donem: "YILLIK", neden: "Havale dışı kanaldan alındı" }, simdi);
  assert.equal(ak.donemBitis.toISOString().slice(0, 10), "2028-01-31");
  const aEk = await db.abonelik.findUniqueOrThrow({ where: { siteId: sEk.siteId } });
  assert.equal(aEk.durum, "AKTIF"); assert.equal(aEk.donem, "YILLIK"); assert.equal(aEk.notPlatform, null); assert.equal(JSON.parse(aEk.fiyatKilidiJson!).toplamKurus, 600000);
  const kalevar = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  await assert.rejects(E.siteAktifEt(AD, { siteId: kalevar.id, donem: "AYLIK", neden: "pilot dene" }), /Pilot/);
  await assert.rejects(E.siteAktifEt(AD, { siteId: "yok", donem: "AYLIK", neden: "yok site" }), /aboneliği yok/);
  const pa = await E.siteAktifEt(AD, { siteId: kalevar.id, donem: "AYLIK", neden: "pilot -> ücretli", planKodu: "TEMEL" }, simdi);
  assert.ok(pa.donemBitis); await assert.rejects(E.siteAktifEt(AD, { siteId: sEk.siteId, donem: "AYLIK", neden: "geçersiz plan", planKodu: "PILOT" }), /Geçersiz plan/);
  // Pilot siteyi geri al: sonraki testler Kalevar'ı PILOT varsayıyor
  await db.abonelik.update({ where: { siteId: kalevar.id }, data: { planKodu: "PILOT", durum: "PILOT", donemBaslangic: null, donemBitis: null, fiyatKilidiJson: null, daireSayisiFiyatlanan: null } });

  adim("14. Pilot askıya al/aç -> PILOT'a döner");
  await E.siteAskiyaAl(AD, { siteId: kalevar.id, neden: "pilot test" });
  assert.equal((await E.siteYenidenAc(AD, { siteId: kalevar.id, neden: "pilot geri" })).durum, "PILOT");

  adim("15. Server action'lar: oturumsuz reddeder, oturumlu çalışır");
  const AC = await import("../apps/web/src/app/platform/actions");
  kavanoz.clear();
  let sr = await AC.denemeUzatAction(s2.siteId, 5, "yetkisiz deneme"); assert.ok(!sr.ok && /Oturum/.test(sr.hata), "oturumsuz action reddedilir");
  assert.equal(await db.platformIzi.count({ where: { eylem: "DENEME_UZAT" } }), 2, "reddedilen eylem iz bırakmadı");
  kavanoz.set(C.PLATFORM_COOKIE, cerezDeger);
  sr = await AC.denemeUzatAction(s2.siteId, 5, ""); assert.ok(!sr.ok && /Neden/.test(sr.hata));
  sr = await AC.denemeUzatAction(s2.siteId, 5, "action üzerinden"); assert.ok(sr.ok, JSON.stringify(sr)); assert.match(sr.mesaj, /uzatıldı/);
  const o5 = await odemeYap(600000);
  sr = await AC.odemeOnaylaAction(o5.id, "YILLIK", ""); assert.ok(sr.ok, JSON.stringify(sr));
  assert.equal((await ab()).donem, "YILLIK");
  sr = await AC.askiyaAlAction(s1.siteId, "action askı"); assert.ok(sr.ok);
  sr = await AC.yenidenAcAction(s1.siteId, "action aç"); assert.ok(sr.ok);
  sr = await AC.aktifEtAction(s1.siteId, "AYLIK", "action aktif"); assert.ok(sr.ok);
  kavanoz.clear();

  adim("16. Okuma: özet, liste, detay");
  const oz = await V.platformOzet();
  const toplamSite = await db.site.count();
  assert.equal(oz.toplamSite, toplamSite);
  assert.equal(Object.values(oz.durumSayilari).reduce((x, y) => x + y, 0) + oz.aboneliksiz, toplamSite, "durum sayıları toplamı = toplam site");
  assert.equal(oz.durumSayilari.PILOT, 1); assert.ok(oz.durumSayilari.AKTIF >= 2);
  assert.equal(oz.bekleyenOdeme, 0);
  assert.equal(oz.buAyYeniKayit, toplamSite, "hepsi bu ay kuruldu");
  await odemeYap(1000); assert.equal((await V.platformOzet()).bekleyenOdeme, 1);
  // bu ay onaylanan: onay tarihi bu ay olan (action onayı = şimdi) toplamı Decimal ile
  assert.equal(oz.buAyOnaylananKurus, 600000, "bu ay onaylanan = action ile onaylanan 6.000 TL (eski onay 2027 tarihli, bu ay değil)");
  const lis = await V.siteListesi();
  const l1 = lis.find((x) => x.id === s1.siteId)!;
  assert.equal(l1.ad, "Platform Test Sitesi (sahte)"); assert.equal(l1.il, "İzmir"); assert.equal(l1.ilce, "Karşıyaka"); assert.equal(l1.daireSayisi, 16); assert.equal(l1.durum, "AKTIF");
  assert.equal(l1.uyeGun, 0); assert.deepEqual(l1.yoneticiEposta, ["yonetici1@ornek.test"]); assert.equal(l1.bekleyenOdeme, 1);
  assert.ok(l1.bitis && l1.kalanGun !== null);
  const lDeneme = await V.siteListesi({ durum: "DENEME" }); assert.ok(lDeneme.length >= 1 && lDeneme.every((x) => x.durum === "DENEME"));
  assert.deepEqual((await V.siteListesi({ sirala: "ad" })).map((x) => x.ad), (await V.siteListesi({ sirala: "ad" })).map((x) => x.ad).slice().sort((p1, p2) => p1.localeCompare(p2, "tr")));
  assert.equal((await V.siteListesi({ durum: "SAÇMA" })).length, lis.length, "geçersiz süzgeç yok sayılır");
  const dt = (await V.siteDetayi(s1.siteId))!;
  assert.equal(dt.metrik.daireSayisi, 16); assert.equal(dt.abonelik!.durum, "AKTIF"); assert.equal(dt.oneri.aylikKurus, 60000);
  assert.ok(dt.gecmis.some((g) => g.eylem === "ODEME_ONAY") && dt.gecmis.some((g) => g.eylem === "ASKIYA_AL"));
  assert.ok(dt.odemeler.length >= 4); assert.equal(await V.siteDetayi("yok"), null);

  adim("17. VERİ MİNİMİZASYONU: platform yanıtında sakin kişi verisi YOK");
  const kisiler = await db.kisi.findMany({ select: { ad: true, telefon: true, eposta: true } });
  assert.ok(kisiler.length > 20, "demo sitede sakin verisi var (test anlamlı)");
  const tumu = JSON.stringify([oz, await V.siteListesi(), await V.bekleyenOdemeler(), await V.siteDetayi(kalevar.id), await V.siteDetayi(s1.siteId)]);
  for (const k of kisiler) {
    for (const v of [k.ad, k.telefon, k.eposta]) if (v && v.length >= 5) assert.ok(!tumu.includes(v), `yanıtta sakin verisi sızdı: ${v.slice(0, 3)}…`);
  }
  assert.ok(!/"(kisi|kisiler|telefon|malik|kiraci|bakiye|borc|tahsilat|cari|tcKimlik|iban)[A-Za-z]*"\s*:/i.test(tumu), "yanıt anahtarlarında kişi/finans alanı yok");
  const kal = (await V.siteDetayi(kalevar.id))!; assert.equal(kal.metrik.daireSayisi, await db.daire.count({ where: { siteId: kalevar.id } })); assert.ok(kal.metrik.tahakkukAdedi > 0);
  assert.deepEqual(Object.keys(kal.metrik).sort(), ["daireSayisi", "sonGiris", "tahakkukAdedi"], "yalnız toplu metrik");
  // Platform kodu kişi/finans tablosunu seçmez (statik kontrol)
  const { readFileSync, readdirSync } = await import("node:fs");
  const kokDizin = resolve(KOK, "apps/web/src/lib/platform");
  for (const f of readdirSync(kokDizin)) {
    const src = readFileSync(join(kokDizin, f), "utf8");
    assert.ok(!/db\.(kisi|daireKisi|cariHesap|odeme\b|makbuz|bankaHareket|yevmiyeFis|gider|sakinDavet|girisKodu)\b/.test(src), `${f}: kişi/finans tablosuna erişim yok`);
  }

  adim("18. Kayıtlı yönetici hesabıyla site girişi etkilenmez / platform kullanıcısı site rolü almaz");
  assert.equal(await db.kullaniciRol.count({ where: { kullaniciId: py.kullaniciId } }), 0);

  console.log("\nB6 duman testi: TÜM KONTROLLER GEÇTİ");
  void musteri;
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
