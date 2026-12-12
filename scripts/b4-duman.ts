// Ticari sürüm B4 duman testi: markdown -> HTML kaçışı, yasal sayfa yayın kapısı (env + yer tutucu), ödeme bildirimi action'ı
// (tutar sunucuda hesaplanır Int, çift BEKLIYOR engeli, salt-okunurda da açık, yetki, DenetimIzi). Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/b4-duman.ts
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
    }) };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
const GUN = 86_400_000;

async function main() {
  adim("1. Markdown -> HTML: kaçış ve biçim");
  const { markdownHtml, htmlKacir } = await import("../apps/web/src/lib/markdown-html");
  assert.equal(htmlKacir(`<a href="x">&'`), "&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  let h = markdownHtml("# Başlık <script>alert(1)</script>\n\nMetin **kalın** ve `kod <b>`\n[tıkla](javascript:alert(1)) <img src=x onerror=alert(1)>");
  assert.ok(!/<script|<img|<b>/i.test(h), `ham etiket yok: ${h}`);
  assert.match(h, /<h2 [^>]*>Başlık &lt;script&gt;/); assert.match(h, /<strong>kalın<\/strong>/); assert.match(h, /<code [^>]*>kod &lt;b&gt;<\/code>/);
  assert.ok(!/<a /i.test(h), "bağlantı sözdizimi etiket üretmez");
  h = markdownHtml("- bir\n- iki **x**\n\n1. a\n2. b\n\n| A | B |\n|---|---|\n| 1 | <i>2</i> |");
  assert.match(h, /<ul [^>]*><li>bir<\/li><li>iki <strong>x<\/strong><\/li><\/ul>/); assert.match(h, /<ol [^>]*><li>a<\/li><li>b<\/li><\/ol>/);
  assert.match(h, /<th [^>]*>A<\/th>/); assert.match(h, /<td [^>]*>&lt;i&gt;2&lt;\/i&gt;<\/td>/);
  assert.equal(markdownHtml(""), "");

  adim("2. Yasal sayfa kapısı (YASAL_YAYIN + zorunlu yer tutucular)");
  const Y = await import("../apps/web/src/lib/yasal");
  const tam = { YASAL_YAYIN: "true", YASAL_SORUMLU: "Örnek <Yazılım> A.Ş. (sahte)", YASAL_ADRES: "Örnek Mah. 1, İstanbul", YASAL_VKN: "1234567890", YASAL_MERSIS: "0123456789012345", YASAL_YURURLUK: "01.01.2027" };
  for (const slug of Object.keys(Y.YASAL_SAYFALAR)) {
    assert.equal(Y.yasalSayfaGetir(slug, { ...tam, YASAL_YAYIN: "" }).durum, "hazirlaniyor", `${slug}: YASAL_YAYIN yoksa kapalı`);
    assert.equal(Y.yasalSayfaGetir(slug, { ...tam, YASAL_ADRES: "" }).durum, "hazirlaniyor", `${slug}: zorunlu boşsa kapalı`);
    const r = Y.yasalSayfaGetir(slug, tam);
    assert.equal(r.durum, "yayinda", `${slug}: tam env ile yayında (kalan yer tutucu/iç not yok)`);
    if (r.durum === "yayinda") {
      assert.ok(!/TASLAK|\{\{|\[__|Burak|kontrol edilmeli|<script/i.test(r.html), `${slug}: iç not/yer tutucu sızmamış`);
    }
  }
  const kk = Y.yasalSayfaGetir("kullanim-kosullari", tam);
  assert.ok(kk.durum === "yayinda" && kk.html.includes("Örnek &lt;Yazılım&gt; A.Ş."), "env değeri HTML'e kaçırılarak yazılır");
  const ms = Y.yasalSayfaGetir("mesafeli-satis", { ...tam, YASAL_EPOSTA: "ozel@ornek.test" });
  assert.ok(ms.durum === "yayinda" && ms.html.includes("ozel@ornek.test") && !ms.html.includes("KEP:") && !ms.html.includes("Telefon:"), "boş isteğe bağlı alanlar ve e-posta env");
  assert.equal(Y.yasalSayfaGetir("yok", tam).durum, "yok");

  adim("3. Ödeme bilgisi ayarları");
  const T = await import("../apps/web/src/lib/ticari-ayar");
  assert.deepEqual(T.odemeBilgisi({}), { alici: "", iban: "", hazir: false });
  assert.equal(T.odemeBilgisi({ ODEME_ALICI: "X", ODEME_IBAN: "tr00 0000" }).iban, "TR000000");
  assert.equal(T.odemeBilgisi({ ODEME_ALICI: "X" }).hazir, false);
  assert.equal(T.kdvOrani({}), 20); assert.equal(T.kdvOrani({ KDV_ORAN: "10" }), 10); assert.equal(T.kdvOrani({ KDV_ORAN: "abc" }), 20);

  adim("4. Ödeme bildirimi action'ı (DB)");
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-b4-")), "b4.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "b4-duman-gizli-anahtar-0123456789" });
  const { db } = await import("../apps/web/src/lib/db");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const C = await import("../apps/web/src/lib/veri/kurulum-cekirdek");
  const KT = await import("../apps/web/src/lib/veri/kurulum-tipler");
  const O = await import("../apps/web/src/lib/veri/abonelik-odeme");
  const A = await import("../apps/web/src/lib/veri/abonelik-odeme-actions");
  const H = await import("../packages/hesap/src/fiyat");
  const bugun = (await import("../apps/web/src/lib/bugun")).bugun();
  const imzala = async (k: { id: string; ad: string }, roller: { s: string; r: "YONETICI" | "DENETCI" | "SAKIN" }[]) => kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k.id, a: k.ad, e: Date.now() + 3_600_000, r: roller }));

  const gir = { ...KT.varsayilanGirdi(), siteAdi: "Ödeme Sitesi (sahte)", il: "Ankara", ilce: "Çankaya", aidatTL: "1.000,00" };
  const ku = await db.kullanici.create({ data: { ad: "Ödeme Yönetici (sahte)", girisEposta: "odeme@ornek.test" } });
  const s1 = await db.$transaction((tx) => C.siteKurCekirdek(tx, gir, ku.id, ku.ad, "test"));
  await imzala(ku, [{ s: s1.siteId, r: "YONETICI" }]);
  kavanoz.set(IM.SITE_COOKIE, s1.siteId);

  // Beklenen tutar: PlanFiyat + daire sayısı, motorla (UI değil)
  const ekran = await O.abonelikEkraniOku(s1.siteId);
  assert.ok(ekran.tutarlar, "fiyat tablosu var"); assert.equal(ekran.daireSayisi, s1.daireSayisi);
  assert.equal(ekran.aciklamaKodu, `DY-${s1.siteId.slice(-6).toUpperCase()}`); assert.equal(ekran.odeme.hazir, false);
  const bek = ekran.tutarlar!.YILLIK;
  assert.equal(bek.kdvDahilKurus, bek.kdvHaricKurus + bek.kdvKurus); assert.ok(Number.isInteger(bek.kdvDahilKurus));
  assert.equal(bek.kdvKurus, H.kdvHesapla(bek.kdvHaricKurus, 20).kdvKurus);

  // İndirim: yüzde ve sabit (tutar sunucuda, KDV net üzerinden)
  const uyg = async (tur: "YUZDE" | "SABIT", v: number) => {
    await db.siteIndirim.updateMany({ where: { siteId: s1.siteId }, data: { aktifSiteId: null, pasifTarihi: new Date() } });
    await db.siteIndirim.create({ data: { siteId: s1.siteId, aktifSiteId: s1.siteId, tur, yuzdeBp: tur === "YUZDE" ? v : null, sabitKurus: tur === "SABIT" ? v : null, aciklama: "Test indirimi (sahte)", olusturanId: ku.id } });
    return O.abonelikEkraniOku(s1.siteId);
  };
  const liste = bek.kdvHaricKurus;
  let ie = await uyg("YUZDE", 2000);
  assert.equal(ie.tutarlar!.YILLIK.listeKurus, liste); assert.equal(ie.tutarlar!.YILLIK.indirimKurus, (await import("../packages/hesap/src/indirim")).indirimUygula(liste, { tur: "YUZDE", yuzdeBp: 2000 }).indirimKurus);
  assert.equal(ie.tutarlar!.YILLIK.kdvHaricKurus, liste - ie.tutarlar!.YILLIK.indirimKurus); assert.ok(ie.tutarlar!.YILLIK.indirimKurus > 0);
  assert.equal(ie.tutarlar!.YILLIK.kdvKurus, H.kdvHesapla(ie.tutarlar!.YILLIK.kdvHaricKurus, 20).kdvKurus, "KDV net üzerinden");
  ie = await uyg("SABIT", 10000);
  assert.equal(ie.tutarlar!.YILLIK.indirimKurus, 10000); assert.equal(ie.tutarlar!.YILLIK.kdvHaricKurus, liste - 10000);
  assert.equal(ie.tutarlar!.YILLIK.kdvDahilKurus, H.kdvHesapla(liste - 10000, 20).kdvDahilKurus);
  // Faturalanan daire geçersiz kılma
  await db.abonelik.update({ where: { siteId: s1.siteId }, data: { faturaDaireSayisi: s1.daireSayisi + 5 } });
  ie = await uyg("SABIT", 10000);
  assert.equal(ie.daireSayisi, s1.daireSayisi); assert.equal(ie.faturaDaire, s1.daireSayisi + 5);
  await db.abonelik.update({ where: { siteId: s1.siteId }, data: { faturaDaireSayisi: null } });
  await db.siteIndirim.updateMany({ where: { siteId: s1.siteId }, data: { aktifSiteId: null, pasifTarihi: new Date() } });

  // Geçersiz girdiler
  const dene = (g: object) => A.odemeBildir(g as never);
  let r = await dene({ donem: "HAFTALIK", havaleTarihi: bugun }); assert.ok(!r.ok);
  r = await dene({ donem: "YILLIK", havaleTarihi: "2999-01-01" }); assert.ok(!r.ok && /ileri/.test(r.hata), "gelecek tarih reddedilir");
  r = await dene({ donem: "YILLIK", havaleTarihi: "2020-01-01" }); assert.ok(!r.ok && /90 gün/.test(r.hata), "çok eski tarih reddedilir");
  r = await dene({ donem: "YILLIK", havaleTarihi: bugun, dekontNo: "<script>" }); assert.ok(!r.ok, "dekont karakter denetimi");
  assert.equal(await db.odemeKaydi.count({ where: { siteId: s1.siteId } }), 0, "hatalı girdi kayıt açmaz");

  // Salt-okunur (süresi dolmuş) hesap yine de ödeme bildirebilir; istemci tutarı yok sayılır
  await db.abonelik.update({ where: { siteId: s1.siteId }, data: { denemeBitis: new Date(Date.now() - 3 * GUN) } });
  const kilitli = await (await import("../apps/web/src/lib/veri/abonelik")).aktifAbonelikOzeti();
  assert.equal(kilitli?.saltOkunur, true, "hesap salt-okunur");
  r = await dene({ donem: "YILLIK", havaleTarihi: bugun, dekontNo: "DK-123", tutarKurus: 1 });
  assert.ok(r.ok, `kilitliyken bildirim açık: ${!r.ok ? r.hata : ""}`);
  if (r.ok) { assert.equal(r.tutarKurus, bek.kdvDahilKurus, "tutar sunucuda hesaplandı"); assert.ok(Number.isInteger(r.tutarKurus)); }
  const k = await db.odemeKaydi.findFirstOrThrow({ where: { siteId: s1.siteId } });
  assert.equal(k.durum, "BEKLIYOR"); assert.equal(k.tutarKurus, bek.kdvDahilKurus); assert.equal(k.kdvKurus, bek.kdvKurus); assert.equal(k.yontem, "HAVALE");
  assert.equal(k.dekontNo, "DK-123"); assert.equal(k.aciklamaKodu, ekran.aciklamaKodu); assert.equal(k.havaleTarihi?.toISOString().slice(0, 10), bugun);
  assert.equal((await db.abonelik.findUniqueOrThrow({ where: { siteId: s1.siteId } })).donem, "YILLIK", "seçilen plan abonelikte");
  const iz = await db.denetimIzi.findMany({ where: { siteId: s1.siteId, tablo: "OdemeKaydi" } });
  assert.equal(iz.length, 1); assert.match(iz[0]!.sonraki!, /"donem":"YILLIK"/);

  // Çift BEKLIYOR engeli
  r = await dene({ donem: "AYLIK", havaleTarihi: bugun }); assert.ok(!r.ok && /kontrol ediliyor/.test(r.hata), "ikinci açık bildirim engellenir");
  assert.equal(await db.odemeKaydi.count({ where: { siteId: s1.siteId } }), 1);
  const e2 = await O.abonelikEkraniOku(s1.siteId); assert.equal(e2.bekleyen?.tutarKurus, bek.kdvDahilKurus);
  // Reddedilince yeniden bildirilebilir; ret nedeni gösterilir
  await db.odemeKaydi.update({ where: { id: k.id }, data: { durum: "REDDEDILDI", redNedeni: "Tutar eksik" } });
  assert.equal((await O.abonelikEkraniOku(s1.siteId)).sonRed?.redNedeni, "Tutar eksik");
  r = await dene({ donem: "AYLIK", havaleTarihi: bugun }); assert.ok(r.ok, "ret sonrası yeni bildirim");
  assert.equal(await db.odemeKaydi.count({ where: { siteId: s1.siteId, durum: "BEKLIYOR" } }), 1);

  // Başka rol / pilot (roller veritabanındaki KullaniciRol'den okunur)
  await db.odemeKaydi.updateMany({ where: { siteId: s1.siteId, durum: "BEKLIYOR" }, data: { durum: "REDDEDILDI" } }); // çift-engel devre dışı: yetki reddinin tek nedeni rol olsun
  const den = await db.kullanici.create({ data: { ad: "Denetçi (sahte)", girisEposta: "denetci@ornek.test" } });
  await db.kullaniciRol.create({ data: { kullaniciId: den.id, siteId: s1.siteId, rol: "DENETCI" } });
  await imzala(den, [{ s: s1.siteId, r: "DENETCI" }]);
  r = await dene({ donem: "AYLIK", havaleTarihi: bugun }); assert.ok(!r.ok && /Denetçi|yetki/.test(r.hata), `denetçi bildiremez: ${JSON.stringify(r)}`);
  const pilot = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  await db.kullaniciRol.create({ data: { kullaniciId: ku.id, siteId: pilot.id, rol: "YONETICI" } });
  kavanoz.set(IM.SITE_COOKIE, pilot.id); await imzala(ku, [{ s: pilot.id, r: "YONETICI" }]);
  r = await dene({ donem: "AYLIK", havaleTarihi: bugun }); assert.ok(!r.ok && /Pilot/.test(r.hata), `pilot hesapta ödeme yok: ${JSON.stringify(r)}`);
  assert.equal(await db.odemeKaydi.count({ where: { siteId: pilot.id } }), 0);

  // Kilit mesajı yönlendirir
  const OT = await import("../apps/web/src/lib/oturum");
  kavanoz.set(IM.SITE_COOKIE, s1.siteId); await imzala(ku, [{ s: s1.siteId, r: "YONETICI" }]);
  await assert.rejects(() => OT.yazmaYetkisi(), /salt okunur; ödeme için \/abonelik/);
  console.log("\nB4 duman: TAMAM");
  await db.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
