// Ticari sürüm B7 duman testi: platform ÖZEL YETKİLERİ (site adı, faturalanan daire, fiyat satırı, siteye özel indirim, siteAbonelikFiyati).
// Yetkisiz red · neden zorunlu · tek transaction · PlatformIzi + site DenetimIzi (eski->yeni) · fiyat kilidi · kayıt silinmez. Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/b7-duman.ts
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
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-b7-")), "b7.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "b7-duman-gizli-anahtar-0123456789", ACIK_KAYIT: "true" });
  delete process.env.ERISIM_SIFRE;
  const { PrismaClient } = await import("@prisma/client");
  const { db } = await import("../apps/web/src/lib/db");
  const p = new PrismaClient({ datasourceUrl: `file:${dbDosya}` });
  const CLI = await import("./platform-yonetici");
  const T = await import("../apps/web/src/lib/platform/totp");
  const O = await import("../apps/web/src/lib/platform/oturum");
  const C = await import("../apps/web/src/lib/platform/cerez");
  const KT = await import("../apps/web/src/lib/veri/kurulum-tipler");
  const KC = await import("../apps/web/src/lib/veri/kurulum-cekirdek");
  const Y = await import("../apps/web/src/lib/platform/ozel-yetki");
  const E = await import("../apps/web/src/lib/platform/eylem");
  const V = await import("../apps/web/src/lib/platform/veri");
  const AF = await import("../apps/web/src/lib/abonelik-fiyat");
  const { istanbulTarihi: trGun } = await import("../apps/web/src/lib/bugun"); // HATA-TZ1: takvim günü İstanbul (UTC slice değil)
  const AC = await import("../apps/web/src/app/platform/actions");
  const SIFRE = "Platform-B7-Sifre-2026x";
  const py = await CLI.platformYoneticiOlustur(p, { eposta: "platform@ornek.test", ad: "Platform Yönetici (sahte)", sifre: SIFRE });
  const AD = py.kullaniciId;
  const giris = await O.platformGiris("platform@ornek.test", SIFRE, T.totpUret(py.totpSir), "203.0.113.7");
  assert.ok(giris.ok); if (!giris.ok) throw new Error();
  const yon = await db.kullanici.create({ data: { ad: "Site Yönetici (sahte)", girisEposta: "yonetici1@ornek.test" } });
  const girdi = { ...KT.varsayilanGirdi(), siteAdi: "Ozel Yetki Sitesi (sahte)", il: "İzmir", ilce: "Karşıyaka", aidatTL: "1.000,00" };
  const s1 = await db.$transaction((tx) => KC.siteKurCekirdek(tx, girdi, yon.id, yon.ad, "test"));
  const s2 = await db.$transaction((tx) => KC.siteKurCekirdek(tx, { ...girdi, siteAdi: "Ikinci Site (sahte)" }, null, "x", "test"));
  const SID = s1.siteId;
  assert.equal(s1.daireSayisi, 16);
  const izSay = (eylem: string) => db.platformIzi.count({ where: { eylem } });
  const siteIz = (siteId: string, tablo: string) => db.denetimIzi.findMany({ where: { siteId, tablo, kullanici: "Platform yönetimi" }, orderBy: { zaman: "asc" } });

  adim("1. Yetkisiz: oturumsuz action reddedilir, hiçbir iz/değişiklik yok");
  kavanoz.clear();
  const reds = [
    await AC.siteAdiDegistirAction(SID, "Hack Adı", "yetkisiz deneme"),
    await AC.faturaDaireAyarlaAction(SID, "5", "yetkisiz deneme"),
    await AC.fiyatEkleAction({ planKodu: "PROFESYONEL", donem: "AYLIK", daireBasiKurus: "1", tabanKurus: "1", kademe: "[]", gecerlilikTarihi: "2099-01-01", neden: "yetkisiz deneme" }),
    await AC.indirimTanimlaAction({ siteId: SID, tur: "YUZDE", deger: "50", bitis: "", aciklama: "hack", neden: "yetkisiz deneme" }),
    await AC.indirimKaldirAction(SID, "yetkisiz deneme"),
  ];
  for (const r of reds) assert.ok(!r.ok && /Oturum/.test(r.hata), "oturumsuz reddedilir");
  assert.equal((await db.site.findUniqueOrThrow({ where: { id: SID } })).ad, "Ozel Yetki Sitesi (sahte)");
  assert.equal(await db.platformIzi.count({ where: { eylem: { in: ["SITE_AD_DEGISTIR", "FATURA_DAIRE_AYARLA", "FIYAT_EKLE", "INDIRIM_TANIMLA", "INDIRIM_KALDIR"] } } }), 0);
  assert.equal(await db.siteIndirim.count(), 0);
  // Site yöneticisi (platform dışı) çerezi bir şey kazandırmaz: sahte jeton reddedilir
  kavanoz.set(C.PLATFORM_COOKIE, "sahte.jeton.degeri");
  assert.ok(!(await AC.siteAdiDegistirAction(SID, "Hack Adı", "sahte jeton")).ok);
  kavanoz.clear();

  adim("2. Site adı: neden zorunlu, boş/uzun/aynı ad reddi, iz (eski->yeni), tek transaction");
  await assert.rejects(Y.siteAdiDegistir(AD, { siteId: SID, yeniAd: "Yeni Ad", neden: "" }), /Neden/);
  await assert.rejects(Y.siteAdiDegistir(AD, { siteId: SID, yeniAd: "   ", neden: "geçerli neden" }), /boş/);
  await assert.rejects(Y.siteAdiDegistir(AD, { siteId: SID, yeniAd: "x".repeat(121), neden: "geçerli neden" }), /120/);
  await assert.rejects(Y.siteAdiDegistir(AD, { siteId: SID, yeniAd: null, neden: "geçerli neden" }), /boş/);
  await assert.rejects(Y.siteAdiDegistir(AD, { siteId: SID, yeniAd: "Ozel Yetki Sitesi (sahte)", neden: "geçerli neden" }), /aynı/);
  await assert.rejects(Y.siteAdiDegistir(AD, { siteId: "yok", yeniAd: "Yeni Ad", neden: "geçerli neden" }), /bulunamadı/);
  assert.equal(await izSay("SITE_AD_DEGISTIR"), 0, "reddedilen eylem iz bırakmadı");
  const r1 = await Y.siteAdiDegistir(AD, { siteId: SID, yeniAd: "  Güneş   Sitesi\u0000 ", neden: "Tabela adı düzeltildi" });
  assert.equal(r1.ad, "Güneş Sitesi");
  assert.equal((await db.site.findUniqueOrThrow({ where: { id: SID } })).ad, "Güneş Sitesi");
  const pi1 = await db.platformIzi.findFirstOrThrow({ where: { eylem: "SITE_AD_DEGISTIR" } });
  assert.equal(pi1.hedefSiteId, SID); assert.equal(pi1.platformKullaniciId, AD); assert.match(pi1.neden!, /Tabela adı/);
  assert.deepEqual(JSON.parse(pi1.onceki!), { ad: "Ozel Yetki Sitesi (sahte)" }); assert.deepEqual(JSON.parse(pi1.sonraki!), { ad: "Güneş Sitesi" });
  const di1 = await siteIz(SID, "Site"); assert.equal(di1.length, 1); assert.deepEqual(JSON.parse(di1[0]!.onceki!), { ad: "Ozel Yetki Sitesi (sahte)" }); assert.equal(di1[0]!.kayitId, SID);
  assert.equal(await db.daire.count({ where: { siteId: SID } }), 16, "daire kayıtlarına dokunulmadı");

  adim("3. Faturalanan daire sayısı: geçersiz kılma; gerçek daire kayıtları ve muhasebe değişmez");
  const daireOnce = await db.daire.findMany({ where: { siteId: SID }, orderBy: { id: "asc" } });
  const tahakkukOnce = await db.tahakkuk.count({ where: { siteId: SID } });
  for (const kotu of [0, -3, 1.5, "abc", 100001]) await assert.rejects(Y.faturaDaireSayisiAyarla(AD, { siteId: SID, sayi: kotu, neden: "geçerli neden" }), /tam sayı/, String(kotu));
  await assert.rejects(Y.faturaDaireSayisiAyarla(AD, { siteId: SID, sayi: 40, neden: "" }), /Neden/);
  await assert.rejects(Y.faturaDaireSayisiAyarla(AD, { siteId: SID, sayi: null, neden: "geçerli neden" }), /zaten/, "zaten null");
  await assert.rejects(Y.faturaDaireSayisiAyarla(AD, { siteId: "yok", sayi: 5, neden: "geçerli neden" }), /aboneliği yok/);
  let d = await AF.daireSayilari(SID); assert.deepEqual(d, { gercek: 16, faturalanan: 16, gecersizKilindi: false });
  await Y.faturaDaireSayisiAyarla(AD, { siteId: SID, sayi: "40", neden: "Eski blok da faturalanır" });
  d = await AF.daireSayilari(SID); assert.deepEqual(d, { gercek: 16, faturalanan: 40, gecersizKilindi: true });
  assert.deepEqual(await db.daire.findMany({ where: { siteId: SID }, orderBy: { id: "asc" } }), daireOnce, "daire satırları birebir aynı");
  assert.equal(await db.tahakkuk.count({ where: { siteId: SID } }), tahakkukOnce);
  const pi2 = await db.platformIzi.findFirstOrThrow({ where: { eylem: "FATURA_DAIRE_AYARLA" } });
  assert.deepEqual(JSON.parse(pi2.onceki!), { faturaDaireSayisi: null }); assert.deepEqual(JSON.parse(pi2.sonraki!), { faturaDaireSayisi: 40, gercekDaire: 16 });
  assert.equal((await siteIz(SID, "Abonelik")).length, 1);
  const det = (await V.siteDetayi(SID))!; assert.equal(det.fatura.gercekDaire, 16); assert.equal(det.fatura.faturaDaire, 40); assert.equal(det.abonelik!.faturaDaireSayisi, 40);

  adim("4. siteAbonelikFiyati: faturalanan daire kullanılır, taban, kademe, kuruş Int");
  const simdi = new Date();
  let f = (await AF.siteAbonelikFiyati(SID, "AYLIK", simdi))!;
  assert.equal(f.faturaDaire, 40); assert.equal(f.gercekDaire, 16); assert.equal(f.faturaDaireGecersizKilindi, true);
  assert.equal(f.listeKurus, 40 * 1800, "40 x 18 TL = 720 TL (> taban 600 TL)"); assert.equal(f.netKurus, 72000); assert.equal(f.indirim, null); assert.equal(f.tabanUygulandi, false);
  assert.equal((await AF.siteAbonelikFiyati(SID, "YILLIK", simdi))!.netKurus, 720000);
  const fS2 = (await AF.siteAbonelikFiyati(s2.siteId, "AYLIK", simdi))!; assert.equal(fS2.faturaDaire, 16); assert.equal(fS2.netKurus, 60000, "16 daire taban 600 TL"); assert.equal(fS2.tabanUygulandi, true);
  assert.equal(await AF.siteAbonelikFiyati("yok", "AYLIK"), null);
  const pilotSite = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  assert.equal(await AF.siteAbonelikFiyati(pilotSite.id, "AYLIK"), null, "pilot planın fiyat satırı yok");
  const onr = await V.siteDetayi(SID); assert.equal(onr!.oneri.aylikKurus, 72000, "platform önerisi faturalanan daireden");
  await Y.faturaDaireSayisiAyarla(AD, { siteId: SID, sayi: "", neden: "Geçersiz kılma kaldırıldı" });
  assert.deepEqual(await AF.daireSayilari(SID), { gercek: 16, faturalanan: 16, gecersizKilindi: false });
  await Y.faturaDaireSayisiAyarla(AD, { siteId: SID, sayi: 40, neden: "Tekrar 40 faturalanır" });

  adim("5. İndirim: yüzde/sabit, doğrulama, tek aktif, süre dolumu, kaldırma = pasifleştirme");
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "YUZDE", deger: "10", aciklama: "x yok", neden: "" }), /Neden/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "YUZDE", deger: "10", aciklama: "", neden: "geçerli neden" }), /açıklama/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "YUZDE", deger: "0", aciklama: "sıfır", neden: "geçerli neden" }), /Yüzde/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "YUZDE", deger: "100,01", aciklama: "fazla", neden: "geçerli neden" }), /Yüzde/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "YUZDE", deger: "10,555", aciklama: "ondalık", neden: "geçerli neden" }), /Yüzde/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "SABIT", deger: "-5", aciklama: "eksi", neden: "geçerli neden" }), /Sabit/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "SABIT", deger: "12.5", aciklama: "kesirli", neden: "geçerli neden" }), /Sabit/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "BEDAVA", deger: "1", aciklama: "tür", neden: "geçerli neden" }), /tür/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "YUZDE", deger: "10", bitis: "2020-01-01", aciklama: "geçmiş", neden: "geçerli neden" }), /geçmişte/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "YUZDE", deger: "10", bitis: "2027-02-30", aciklama: "geçersiz tarih", neden: "geçerli neden" }), /geçerli bir tarih/);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: "yok", tur: "YUZDE", deger: "10", aciklama: "yok site", neden: "geçerli neden" }), /aboneliği yok/);
  assert.equal(await db.siteIndirim.count(), 0, "reddedilenler kayıt bırakmadı");
  await assert.rejects(Y.indirimKaldir(AD, { siteId: SID, neden: "kaldır" }), /aktif indirimi yok/);
  const i1 = await Y.indirimTanimla(AD, { siteId: SID, tur: "YUZDE", deger: "12,5", aciklama: "Yönetim kurulu anlaşması", neden: "Burak onayı" }, simdi);
  await assert.rejects(Y.indirimTanimla(AD, { siteId: SID, tur: "SABIT", deger: 5000, aciklama: "ikinci", neden: "geçerli neden" }, simdi), /zaten aktif/);
  const yar = await Promise.allSettled([Y.indirimTanimla(AD, { siteId: s2.siteId, tur: "SABIT", deger: 1000, aciklama: "yarış A", neden: "yarış testi" }, simdi), Y.indirimTanimla(AD, { siteId: s2.siteId, tur: "SABIT", deger: 2000, aciklama: "yarış B", neden: "yarış testi" }, simdi)]);
  assert.equal(yar.filter((x) => x.status === "fulfilled").length, 1, "eşzamanlı çift tanımda tek aktif");
  assert.equal(await db.siteIndirim.count({ where: { siteId: s2.siteId, aktifSiteId: s2.siteId } }), 1);
  await Y.indirimKaldir(AD, { siteId: s2.siteId, neden: "yarış temizliği" });
  f = (await AF.siteAbonelikFiyati(SID, "AYLIK", simdi))!;
  assert.equal(f.listeKurus, 72000); assert.equal(f.indirimKurus, 9000, "%12,5 x 720 TL = 90 TL"); assert.equal(f.netKurus, 63000); assert.equal(f.indirim!.id, i1.id);
  assert.equal((await AF.siteAbonelikFiyati(SID, "YILLIK", simdi))!.netKurus, 630000);
  assert.equal((await V.siteDetayi(SID))!.oneri.aylikKurus, 63000, "platform tutar önerisi indirimli net");
  const pi3 = await db.platformIzi.findFirstOrThrow({ where: { eylem: "INDIRIM_TANIMLA", hedefSiteId: SID } });
  assert.equal(JSON.parse(pi3.onceki!), null); assert.equal(JSON.parse(pi3.sonraki!).yuzdeBp, 1250);
  assert.equal((await siteIz(SID, "SiteIndirim")).length, 1);
  // kaldır
  await assert.rejects(Y.indirimKaldir(AD, { siteId: SID, neden: " " }), /Neden/);
  await Y.indirimKaldir(AD, { siteId: SID, neden: "Anlaşma sona erdi" }, simdi);
  const kayit = await db.siteIndirim.findUniqueOrThrow({ where: { id: i1.id } });
  assert.equal(kayit.aktifSiteId, null); assert.ok(kayit.pasifTarihi); assert.equal(kayit.pasifNedeni, "Anlaşma sona erdi"); assert.equal(kayit.yuzdeBp, 1250, "kayıt silinmedi");
  assert.equal((await AF.siteAbonelikFiyati(SID, "AYLIK", simdi))!.netKurus, 72000, "kaldırınca tam fiyat");
  await assert.rejects(Y.indirimKaldir(AD, { siteId: SID, neden: "tekrar" }), /aktif indirimi yok/);
  // sabit tutar + bitiş + süre dolumu
  const yarin = trGun(new Date(simdi.getTime() + GUN));
  const i2 = await Y.indirimTanimla(AD, { siteId: SID, tur: "SABIT", deger: "5000", bitis: yarin, aciklama: "Kampanya", neden: "Kampanya" }, simdi);
  f = (await AF.siteAbonelikFiyati(SID, "AYLIK", simdi))!; assert.equal(f.netKurus, 67000); assert.equal(f.indirimKurus, 5000);
  const uc = new Date(simdi.getTime() + 3 * GUN);
  assert.equal((await AF.siteAbonelikFiyati(SID, "AYLIK", uc))!.netKurus, 72000, "bitiş geçince indirim etkisiz");
  assert.equal((await AF.siteAbonelikFiyati(SID, "AYLIK", new Date(simdi.getTime() + GUN)))!.netKurus, 67000, "bitiş günü dahil");
  // süresi dolan aktif kayıt yeni indirimi engellemez; otomatik pasifleşir
  const i3 = await Y.indirimTanimla(AD, { siteId: SID, tur: "YUZDE", deger: "100", aciklama: "Tam muafiyet", neden: "Süresi dolan yerine" }, uc);
  assert.equal((await db.siteIndirim.findUniqueOrThrow({ where: { id: i2.id } })).aktifSiteId, null);
  assert.equal((await AF.siteAbonelikFiyati(SID, "AYLIK", uc))!.netKurus, 0, "%100 -> 0, negatif olmaz");
  await Y.indirimKaldir(AD, { siteId: SID, neden: "muafiyet bitti" }, uc);
  // sabit tutar liste fiyatını aşarsa negatif olmaz
  await Y.indirimTanimla(AD, { siteId: SID, tur: "SABIT", deger: 9_999_999, aciklama: "çok büyük", neden: "taşma testi" }, simdi);
  assert.equal((await AF.siteAbonelikFiyati(SID, "AYLIK", simdi))!.netKurus, 0);
  await Y.indirimKaldir(AD, { siteId: SID, neden: "taşma testi bitti" }, simdi);
  assert.equal(await db.siteIndirim.count({ where: { siteId: SID } }), 4, "hiçbir indirim kaydı silinmedi");
  assert.equal(i3.id.length > 0, true);
  // Taban önce uygulanır: 16 daireli site (taban 600 TL) %10 indirim -> 540 TL
  await Y.indirimTanimla(AD, { siteId: s2.siteId, tur: "YUZDE", deger: "10", aciklama: "taban sonrası", neden: "taban testi" }, simdi);
  const fT = (await AF.siteAbonelikFiyati(s2.siteId, "AYLIK", simdi))!; assert.equal(fT.listeKurus, 60000); assert.equal(fT.netKurus, 54000);
  for (const k of [f.netKurus, fT.netKurus, fT.indirimKurus]) assert.ok(Number.isInteger(k) && k >= 0);
  await Y.indirimKaldir(AD, { siteId: s2.siteId, neden: "taban testi bitti" });

  adim("6. Fiyat satırı: ekleme, doğrulama, eski satır korunur, mevcut abonelik ve fiyat kilidi etkilenmez");
  // Mevcut abonelik: aktive et (kilit yazılır)
  const t0 = new Date();
  await E.siteAktifEt(AD, { siteId: SID, donem: "AYLIK", neden: "kilit için aktive" }, t0);
  const abOnce = await db.abonelik.findUniqueOrThrow({ where: { siteId: SID } });
  const kilitOnce = JSON.parse(abOnce.fiyatKilidiJson!);
  assert.equal(kilitOnce.daire, 40, "kilit faturalanan daire ile"); assert.equal(kilitOnce.toplamKurus, 72000); assert.equal(kilitOnce.daireBasiKurus, 1800);
  const pfOnce = await db.planFiyat.findMany({ where: { planKodu: "PROFESYONEL", donem: "AYLIK" }, orderBy: { id: "asc" } });
  assert.equal(pfOnce.length, 1);
  const ileri = trGun(new Date(t0.getTime() + 10 * GUN));
  const gecerliTarih = (n: number) => trGun(new Date(t0.getTime() + n * GUN));
  const gecerli = { planKodu: "PROFESYONEL", donem: "AYLIK", daireBasiKurus: 2400, tabanKurus: 80000, kademe: [{ ustDaire: 50, indirimYuzde: 0 }, { ustDaire: null, indirimYuzde: 20 }], gecerlilikTarihi: ileri, neden: "2027 fiyat güncellemesi" };
  const kotu = (o: Record<string, unknown>, re: RegExp, ad: string) => assert.rejects(Y.fiyatSatiriEkle(AD, { ...gecerli, ...o }, t0), re, ad);
  await kotu({ neden: "" }, /Neden/, "neden"); await kotu({ planKodu: "YOK" }, /Geçersiz plan/, "plan"); await kotu({ planKodu: "PILOT" }, /Geçersiz plan/, "pilot plan");
  await kotu({ donem: "HAFTALIK" }, /Dönem/, "dönem"); await kotu({ daireBasiKurus: 0 }, /Daire başı/, "sıfır"); await kotu({ daireBasiKurus: 18.5 }, /Daire başı/, "float"); await kotu({ tabanKurus: -1 }, /Taban/, "negatif taban");
  await kotu({ gecerlilikTarihi: "2020-01-01" }, /geçmişte/, "geçmiş"); await kotu({ gecerlilikTarihi: "bugün" }, /biçiminde/, "biçim"); await kotu({ gecerlilikTarihi: "2027-13-40" }, /geçerli bir tarih/, "tarih");
  await kotu({ kademe: [{ ustDaire: 50, indirimYuzde: 101 }] }, /indirimi/, "kademe indirim"); await kotu({ kademe: [{ ustDaire: null, indirimYuzde: 0 }, { ustDaire: 50, indirimYuzde: 0 }] }, /sonuncu/, "null ara"); await kotu({ kademe: [{ ustDaire: 50, indirimYuzde: 0 }, { ustDaire: 40, indirimYuzde: 5 }] }, /artan/, "artan değil"); await kotu({ kademe: "{bozuk" }, /Kademe/, "json");
  assert.equal(await db.planFiyat.count(), 4, "reddedilenler satır eklemedi"); assert.equal(await izSay("FIYAT_EKLE"), 0);
  const yeniF = await Y.fiyatSatiriEkle(AD, gecerli, t0);
  await assert.rejects(Y.fiyatSatiriEkle(AD, gecerli, t0), /aynı anda geçerli/, "aynı tarih çift satır");
  assert.equal(await db.planFiyat.count(), 5);
  assert.deepEqual(await db.planFiyat.findMany({ where: { id: { in: pfOnce.map((x) => x.id) } }, orderBy: { id: "asc" } }), pfOnce, "eski satır birebir korundu");
  const pi4 = await db.platformIzi.findFirstOrThrow({ where: { eylem: "FIYAT_EKLE" } });
  assert.equal(pi4.hedefSiteId, null); assert.equal(JSON.parse(pi4.onceki!).daireBasiKurus, 1800); assert.equal(JSON.parse(pi4.sonraki!).daireBasiKurus, 2400); assert.match(pi4.neden!, /2027 fiyat/);
  // Mevcut abonelik ve kilit değişmedi
  const abSonra = await db.abonelik.findUniqueOrThrow({ where: { siteId: SID } });
  assert.equal(abSonra.fiyatKilidiJson, abOnce.fiyatKilidiJson, "fiyatKilidiJson etkilenmedi"); assert.equal(abSonra.daireSayisiFiyatlanan, abOnce.daireSayisiFiyatlanan); assert.equal(abSonra.donemBitis!.toISOString(), abOnce.donemBitis!.toISOString());
  // Geçerlilikten önce eski fiyat, sonra yeni fiyat
  assert.equal((await AF.siteAbonelikFiyati(SID, "AYLIK", t0))!.netKurus, 72000, "geçerlilik öncesi eski fiyat");
  const sonraki = new Date(t0.getTime() + 11 * GUN);
  const fy = (await AF.siteAbonelikFiyati(SID, "AYLIK", sonraki))!;
  assert.equal(fy.kilitli, true, "ONAY-48: kilitli site eski fiyatla"); assert.equal(fy.listeKurus, 40 * 1800); assert.equal(fy.netKurus, 72000);
  assert.equal((await AF.siteAbonelikFiyati(SID, "YILLIK", sonraki))!.kilitDonemKarsiligiYok, true, "kilitte yıllık karşılığı yok -> güncel + işaret");
  assert.equal((await AF.siteAbonelikFiyati(s2.siteId, "AYLIK", sonraki))!.netKurus, 80000, "16 x 24 = 384 < yeni taban 800 TL");
  assert.equal((await AF.siteAbonelikFiyati(s2.siteId, "YILLIK", sonraki))!.netKurus, 600000, "yıllık satır değişmedi");
  void yeniF; void gecerliTarih;

  adim("6b. ONAY-48: fiyat kilidi — yenilemede korunur, kaldırınca güncel fiyat, kilitsiz site güncel fiyat, iz kayıtları");
  await E.siteAktifEt(AD, { siteId: SID, donem: "AYLIK", neden: "yenileme (kilit korunmalı)" }, sonraki);
  const abYen = await db.abonelik.findUniqueOrThrow({ where: { siteId: SID } });
  assert.equal(abYen.fiyatKilidiJson, abOnce.fiyatKilidiJson, "yenilemede kilit yeniden yazılmadı");
  assert.equal((await AF.siteAbonelikFiyati(SID, "AYLIK", sonraki))!.netKurus, 72000);
  // kilitsiz site: güncel fiyat yazılır ve kilitlenir
  assert.equal((await db.abonelik.findUniqueOrThrow({ where: { siteId: s2.siteId } })).fiyatKilidiJson, null);
  await E.siteAktifEt(AD, { siteId: s2.siteId, donem: "AYLIK", neden: "kilitsiz yeni site" }, sonraki);
  const k2 = JSON.parse((await db.abonelik.findUniqueOrThrow({ where: { siteId: s2.siteId } })).fiyatKilidiJson!);
  assert.equal(k2.daireBasiKurus, 2400, "kilitsiz site güncel fiyatla kilitlendi");
  assert.equal((await AF.siteAbonelikFiyati(s2.siteId, "AYLIK", sonraki))!.netKurus, 80000);
  // kaldırma: neden zorunlu, yetkisiz/kilitsiz red
  await assert.rejects(Y.fiyatKilidiKaldir(AD, { siteId: SID, neden: "" }), /Neden/);
  await assert.rejects(Y.fiyatKilidiKaldir(AD, { siteId: "yok", neden: "deneme kaldır" }), /aboneliği yok/);
  assert.equal(await izSay("FIYAT_KILIDI_KALDIR"), 0);
  await Y.fiyatKilidiKaldir(AD, { siteId: SID, neden: "müşteri talebi: güncel fiyata geçiş" });
  const abK = await db.abonelik.findUniqueOrThrow({ where: { siteId: SID } });
  assert.equal(abK.fiyatKilidiJson, null, "kilit null (silme yok)");
  await assert.rejects(Y.fiyatKilidiKaldir(AD, { siteId: SID, neden: "ikinci kez" }), /kilidi yok/);
  const piK = await db.platformIzi.findFirstOrThrow({ where: { eylem: "FIYAT_KILIDI_KALDIR" } });
  assert.equal(piK.hedefSiteId, SID); assert.equal(JSON.parse(piK.onceki!).fiyatKilidi.daireBasiKurus, 1800, "eski değer izde"); assert.equal(JSON.parse(piK.sonraki!).fiyatKilidi, null);
  const diK = await db.denetimIzi.findFirst({ where: { siteId: SID, kullanici: "Platform yönetimi", neden: { contains: "güncel fiyata geçiş" } } });
  assert.ok(diK, "site denetim izi");
  // kilit kalktı: kilitsiz görünür; bir sonraki yenilemede yeni fiyat
  assert.equal((await AF.siteAbonelikFiyati(SID, "AYLIK", sonraki))!.netKurus, 96000);
  await E.siteAktifEt(AD, { siteId: SID, donem: "AYLIK", neden: "yenileme (kilit kalktı)" }, sonraki);
  const kYeni = JSON.parse((await db.abonelik.findUniqueOrThrow({ where: { siteId: SID } })).fiyatKilidiJson!);
  assert.equal(kYeni.daireBasiKurus, 2400, "yenilemede güncel fiyat kilitlendi"); assert.equal((await AF.siteAbonelikFiyati(SID, "AYLIK", sonraki))!.netKurus, 96000);
  // Bugün tarihli satır hemen geçerli olur (aynı anda)
  const bugunS = await Y.fiyatSatiriEkle(AD, { ...gecerli, planKodu: "TEMEL", gecerlilikTarihi: trGun(new Date(t0.getTime())), daireBasiKurus: 1500, tabanKurus: 30000 }, t0);
  assert.ok(bugunS.gecerlilikBaslangic.getTime() === t0.getTime(), "bugün -> şimdiki an");

  adim("7. Action'lar: oturumlu çalışır, mesaj döner, neden zorunlu");
  kavanoz.set(C.PLATFORM_COOKIE, giris.jeton);
  let sr = await AC.siteAdiDegistirAction(SID, "Güneş Sitesi 2", ""); assert.ok(!sr.ok && /Neden/.test(sr.hata));
  sr = await AC.siteAdiDegistirAction(SID, "Güneş Sitesi 2", "action üzerinden"); assert.ok(sr.ok, JSON.stringify(sr));
  sr = await AC.faturaDaireAyarlaAction(SID, "45", "action üzerinden"); assert.ok(sr.ok && /45/.test(sr.mesaj), JSON.stringify(sr));
  sr = await AC.indirimTanimlaAction({ siteId: SID, tur: "YUZDE", deger: "5", bitis: "", aciklama: "action indirimi", neden: "action üzerinden" }); assert.ok(sr.ok, JSON.stringify(sr));
  sr = await AC.indirimKaldirAction(SID, "action üzerinden"); assert.ok(sr.ok);
  sr = await AC.fiyatEkleAction({ planKodu: "TEMEL", donem: "YILLIK", daireBasiKurus: "15000", tabanKurus: "300000", kademe: "[]", gecerlilikTarihi: gecerliTarih(30), neden: "action üzerinden" }); assert.ok(sr.ok, JSON.stringify(sr));
  kavanoz.clear();

  adim("8. Veri bütünlüğü: kayıtlar silinmedi, muhasebe/daire değişmedi, siteler arası izolasyon");
  assert.deepEqual((await db.daire.findMany({ where: { siteId: SID }, orderBy: { id: "asc" } })).map((x) => x.id), daireOnce.map((x) => x.id));
  assert.equal(await db.tahakkuk.count({ where: { siteId: SID } }), tahakkukOnce);
  assert.equal((await db.abonelik.findUniqueOrThrow({ where: { siteId: s2.siteId } })).faturaDaireSayisi, null, "diğer site etkilenmedi");
  assert.equal((await db.site.findUniqueOrThrow({ where: { id: s2.siteId } })).ad, "Ikinci Site (sahte)");
  const gecmis = (await V.siteDetayi(SID))!.gecmis.map((g) => g.eylem);
  for (const e of ["SITE_AD_DEGISTIR", "FATURA_DAIRE_AYARLA", "INDIRIM_TANIMLA", "INDIRIM_KALDIR"]) assert.ok(gecmis.includes(e), `geçmişte ${e}`);

  console.log("\nB7 duman testi: TÜM KONTROLLER GEÇTİ");
  await p.$disconnect();
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
