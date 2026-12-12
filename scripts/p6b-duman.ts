// P6-B duman testi: m² başına aidat + işletme avansı + 2. yönetici + genel kurul ayarları. Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/p6b-duman.ts
// Elle hesap: 31 bölüm, m² toplamı 2523, 27,50 TL/m² => aidat 69.382,50 TL (6.938.250 kuruş); 2 aylık avans 138.765,00 TL (13.876.500 kuruş).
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
function red(r: R, desen: RegExp, ad = "") { assert.ok(!r.ok, `${ad}: reddedilmeliydi`); assert.match(r.hata ?? "", desen, `${ad}: hata metni: ${r.hata}`); }

// Sahte m² (31 bölüm). Elle toplam: 2523.
const M2 = [62, 75, 88, 54, 120, 95, 70, 66, 83, 101, 58, 77, 92, 110, 64, 71, 85, 97, 60, 79, 68, 90, 105, 73, 81, 59, 87, 69, 115, 76, 93];
const ORAN = 2750; // 27,50 TL/m²

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-p6b-")), "p6b.db");
  const env = temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` });
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const O = await import("../apps/web/src/lib/oturum");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const B = await import("../apps/web/src/lib/veri/borclandirma-actions");
  const KA = await import("../apps/web/src/lib/veri/kullanici-actions");
  const GA = await import("../apps/web/src/app/(yonetici)/ayarlar/genel-kurul/actions");
  const GK = await import("../apps/web/src/lib/veri/genel-kurul");
  const GKA = await import("../apps/web/src/lib/veri/genel-kurul-ayar");
  const { ayarDonustur } = await import("../apps/web/src/lib/veri/daireler");
  const H = await import("../packages/hesap/src");
  const MUH = await import("../packages/muhasebe/src");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  const yonetici = () => kavanoz.clear(); // oturumsuz DEMO = demo yönetici
  const girisYap = async (telefon: string, aktifSite = siteId) => {
    const u = await db.kullanici.findUniqueOrThrow({ where: { telefon }, include: { roller: true } });
    kavanoz.clear();
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: u.id, a: u.ad, e: Date.now() + 3_600_000, r: u.roller.map((r) => ({ s: r.siteId, r: r.rol as never })) }));
    kavanoz.set(IM.SITE_COOKIE, aktifSite);
    return u;
  };

  // ------------------------------------------------------------------ 1) m² başına aidat
  adim("1) 31 bölüm, 27,50 TL/m²: m²'si 0 olan bölüm varsa ENGEL; sonra aidat tutarları elle hesapla eşleşir");
  const tum = await db.daire.findMany({ where: { siteId }, include: { blok: true }, orderBy: [{ blokId: "asc" }, { no: "asc" }] });
  assert.ok(tum.length >= 31, "en az 31 daire");
  const secili = tum.slice(0, 31);
  const kod = (d: (typeof tum)[number]) => `${d.blok.ad.replace(" Blok", "")}-${d.no}`;
  for (let i = 0; i < 31; i++) await db.daire.update({ where: { id: secili[i]!.id }, data: { m2: M2[i]! } });
  assert.equal(M2.reduce((s, x) => s + x, 0), 2523, "m² toplamı elle");
  await db.daire.update({ where: { id: secili[4]!.id }, data: { m2: 0 } }); // 5. bölümün m²'si girilmemiş
  const girdi = {
    tur: "AIDAT" as const, donem: "2027-03", vade: "2027-03-15", yontem: "M2_BIRIM" as const, tutarKurus: ORAN, hedef: "DAIRELER" as const,
    dairelerIds: secili.map((d) => d.id), aciklama: "Mart 2027 aidatı (m²)", sorumlu: "MALIK" as const, kararNo: "2026/1",
  };
  yonetici();
  const engelli = ok(await B.borclandirmaOnizle(girdi), "önizle (m²=0)");
  assert.equal(engelli.onizleme.uygulanabilir, false, "m²=0 varken uygulanamaz");
  assert.match(engelli.onizleme.engeller.join(" "), new RegExp(`m² girilmemiş .*${kod(secili[4]!)}`), "eksik bölüm listelenir");
  red(await B.borclandirmaUygula(engelli.onizleme), /uygulanamaz/, "uygula engelli");
  assert.equal(await db.tahakkuk.count({ where: { siteId, donem: "2027-03" } }), 0, "engelde hiçbir kayıt yok");
  await db.daire.update({ where: { id: secili[4]!.id }, data: { m2: M2[4]! } });

  const on = ok(await B.borclandirmaOnizle(girdi), "önizle").onizleme;
  assert.equal(on.uygulanabilir, true, on.engeller.join("; "));
  assert.equal(on.daireSayisi, 31);
  assert.equal(on.toplamKurus, 6_938_250, "aidat toplamı: 2523 m² × 27,50 TL = 69.382,50 TL");
  for (const s of on.satirlar) assert.equal(s.tutarKurus, ORAN * M2[secili.findIndex((d) => d.id === s.daireId)]!, `${s.daireKod} = 27,50 × m²`);
  const uy = ok(await B.borclandirmaUygula(on), "uygula").sonuc;
  assert.equal(uy.toplamKurus, 6_938_250);
  const tahAidat = await db.tahakkuk.findMany({ where: { siteId, donem: "2027-03", kalem: { kod: "AIDAT" } } });
  assert.equal(tahAidat.length, 31);
  assert.equal(tahAidat.reduce((s, t) => s + t.tutarKurus, 0), 6_938_250);
  // B-1'in elle: m²=62 -> 62 × 2750 = 170.500 kuruş (1.705,00 TL)
  assert.equal(tahAidat.find((t) => t.daireId === secili[0]!.id)!.tutarKurus, 170_500);
  // yinelenen borçlandırma engeli (mükerrer)
  assert.equal(ok(await B.borclandirmaOnizle(girdi)).onizleme.uygulanabilir, false, "aynı dönem aidat tekrar engellenir");

  // ------------------------------------------------------------------ 2) işletme avansı
  adim("2) İşletme avansı: 2 aylık, m² başına aidat yöntemiyle; ayrı kalem; hesap 341; fişler dengeli");
  const avansGirdi = { ...girdi, tur: "ISLETME_AVANSI" as const, avansAySayisi: 2, aciklama: "", kararNo: "2026/2", vade: "2027-03-31" };
  const av = ok(await B.borclandirmaOnizle(avansGirdi), "avans önizle").onizleme;
  assert.equal(av.uygulanabilir, true, av.engeller.join("; "));
  assert.equal(av.toplamKurus, 13_876_500, "avans toplamı: 2 × 69.382,50 = 138.765,00 TL");
  assert.match(av.girdi.aciklama, /işletme avansı \(2 aylık\)/);
  assert.ok(av.uyarilar.some((u) => /işlemez \(varsayılan\)/.test(u)), "tazminat varsayılanı bilgisi");
  ok(await B.borclandirmaUygula(av), "avans uygula");
  const tahAvans = await db.tahakkuk.findMany({ where: { siteId, donem: "2027-03", kalem: { kod: "ISLETME_AVANSI" } } });
  assert.equal(tahAvans.length, 31);
  assert.equal(tahAvans.reduce((s, t) => s + t.tutarKurus, 0), 13_876_500);
  for (let i = 0; i < 31; i++) assert.equal(tahAvans.find((t) => t.daireId === secili[i]!.id)!.tutarKurus, 2 * ORAN * M2[i]!, `avans ${i}`);
  assert.equal(await db.tahakkuk.count({ where: { siteId, donem: "2027-03", kalem: { kod: "AIDAT" } } }), 31, "aidat etkilenmedi");
  const fisler = await db.yevmiyeFis.findMany({ where: { siteId }, include: { satirlar: true } });
  for (const f of fisler) assert.equal(f.satirlar.reduce((s, x) => s + x.borcKurus, 0), f.satirlar.reduce((s, x) => s + x.alacakKurus, 0), `fiş ${f.no} dengeli`);
  // YK-B (ONAY-24 2-A): vadesi gelmemiş (2027-03-31) avans tahakkuku 341'e girmez; fiş vade gününde kesilir (idempotent).
  const s341o = await db.yevmiyeSatir.aggregate({ where: { siteId, hesapKod: "341" }, _sum: { alacakKurus: true } });
  assert.equal(s341o._sum.alacakKurus ?? 0, 0, "vadesi gelmemiş avans: 341 alacak yok");
  assert.equal(await db.tahakkuk.count({ where: { siteId, donem: "2027-03", fisId: null, durum: "AKTIF" } }), 62, "62 tahakkuk fişsiz bekliyor");
  const VF = await import("../apps/web/src/lib/veri/vade-fis");
  const vf = await VF.vadesiGelenleriFisle(siteId, "2027-03-31");
  assert.equal(vf.tahakkukSayisi, 62, "vade günü 62 tahakkuk fişlendi");
  assert.equal((await VF.vadesiGelenleriFisle(siteId, "2027-03-31")).tahakkukSayisi, 0, "ikinci çalıştırma: idempotent");
  const s341 = await db.yevmiyeSatir.aggregate({ where: { siteId, hesapKod: "341" }, _sum: { alacakKurus: true, borcKurus: true } });
  assert.equal(s341._sum.alacakKurus, 13_876_500, "341 alacak = avans toplamı (vade gününde)");
  assert.ok(await db.hesap.findFirst({ where: { siteId, kod: "341" } }), "341 hesap satırı");
  assert.equal(MUH.kalemHesabi("ISLETME_AVANSI"), "341");
  // sabit tutar avansı (3 aylık) ayrı dönemde
  const sabitGirdi = { ...avansGirdi, donem: "2027-04", yontem: "SABIT" as const, tutarKurus: 150_000, avansAySayisi: 3, dairelerIds: secili.slice(0, 3).map((d) => d.id), vade: "2027-04-30" };
  const sabit = ok(await B.borclandirmaOnizle(sabitGirdi)).onizleme;
  assert.deepEqual(sabit.satirlar.map((s) => s.tutarKurus), [450_000, 450_000, 450_000], "1.500,00 × 3 = 4.500,00 TL");
  // geçersiz ay sayısı / yöntem
  red(await B.borclandirmaOnizle({ ...avansGirdi, avansAySayisi: 0 }), /1-24/, "ay=0");
  red(await B.borclandirmaOnizle({ ...avansGirdi, avansAySayisi: 25 }), /1-24/, "ay=25");
  red(await B.borclandirmaOnizle({ ...avansGirdi, yontem: "ESIT" }), /yalnız sabit tutar/, "avans ESIT");
  red(await B.borclandirmaOnizle({ ...girdi, donem: "2027-05", avansAySayisi: 2 }), /yalnız işletme avansında/, "aidatta ay sayısı");

  adim("2b) Bakiye bakiyeHesapla ile: avans kalem bazlı ayrı; tazminat site ayarına bağlı (varsayılan işlemez)");
  const d0 = secili[0]!;
  const veri = async () => {
    const t = await db.tahakkuk.findMany({ where: { siteId, daireId: d0.id, durum: "AKTIF", donem: "2027-03" }, include: { kalem: true } });
    return t.map((x) => ({ id: x.id, kalem: x.kalem.kod, anaparaKurus: x.tutarKurus, vade: x.vade.toISOString().slice(0, 10) }));
  };
  const ayar1 = await db.siteAyar.findUniqueOrThrow({ where: { siteId } });
  assert.equal(ayar1.avansTazminat, false, "varsayılan: uygulanmaz");
  const r1 = H.bakiyeHesapla(await veri(), [], "2027-07-01", ayarDonustur(ayar1));
  assert.deepEqual(r1.kalemBakiyeleri.ISLETME_AVANSI, { anaparaKurus: 2 * 170_500, tazminatKurus: 0, toplamKurus: 341_000 });
  assert.ok(r1.kalemBakiyeleri.AIDAT!.tazminatKurus > 0, "aidata tazminat işler");
  await db.siteAyar.update({ where: { siteId }, data: { avansTazminat: true } });
  const r2 = H.bakiyeHesapla(await veri(), [], "2027-07-01", ayarDonustur(await db.siteAyar.findUniqueOrThrow({ where: { siteId } })));
  assert.ok(r2.kalemBakiyeleri.ISLETME_AVANSI!.tazminatKurus > 0, "ayar açıkken avansa da işler");
  await db.siteAyar.update({ where: { siteId }, data: { avansTazminat: false } });
  // kısmi ödeme: avans en sona (kalem sırası listesinde yok) — ESKI_BORC_ONCE'ta vade sırası: aidat vadesi 15 Mart, avans 31 Mart
  const r3 = H.bakiyeHesapla(await veri(), [{ tarih: "2027-03-20", tutarKurus: 100_000 }], "2027-03-20", ayarDonustur(ayar1));
  // 5 gün tazminat: 170.500 × 0,05 / 30 × 5 = 1.420,83 -> 1.421; ödeme önce tazminata, kalan 98.579 aidat anaparasına
  assert.equal(r3.kalemBakiyeleri.AIDAT!.anaparaKurus, 170_500 - 98_579, "ödeme önce eski (vadesi gelmiş) aidata gider");
  assert.equal(r3.kalemBakiyeleri.ISLETME_AVANSI!.anaparaKurus, 341_000, "avans dokunulmadı");

  // ------------------------------------------------------------------ 3) ikinci yönetici
  adim("3) 2. yönetici: YONETICI rolü yalnız bu sitede; kendini çıkaramaz; en az 1 aktif yönetici");
  const eskiYon = await db.kullanici.findFirstOrThrow({ where: { roller: { some: { siteId, rol: "YONETICI" } } } });
  yonetici();
  red(await KA.kullaniciRolAta(eskiYon.id, "KULLANICI"), /en az bir aktif yönetici/, "tek yöneticiyi düşürme");
  const ek = ok(await KA.kullaniciEkle({ ad: "Sahte İkinci Yönetici", telefon: "05550000777", rol: "YONETICI", geciciSifre: "Gecici-Duman-2026" }), "2. yönetici ekle");
  assert.deepEqual(ek.kullanici.roller, ["YONETICI"]);
  const rolKaydi = await db.kullaniciRol.findMany({ where: { kullaniciId: ek.kullanici.id } });
  assert.deepEqual(rolKaydi.map((r) => [r.siteId, r.rol]), [[siteId, "YONETICI"]], "rol yalnız Kalevar'a bağlı");
  assert.equal(await db.denetimIzi.count({ where: { siteId, islem: "KULLANICI_EKLENDI", kayitId: ek.kullanici.id } }), 1, "denetim izi");
  // başka site
  const site2 = await db.site.create({ data: { ad: "Başka Site (sahte)" } });
  await db.siteAyar.create({ data: { siteId: site2.id } });
  const y2 = await db.kullanici.create({ data: { telefon: "05550000888", ad: "Sahte Başka Yönetici" } });
  await db.kullaniciRol.create({ data: { kullaniciId: y2.id, siteId: site2.id, rol: "YONETICI" } });
  await girisYap("05550000888", site2.id);
  const l2 = ok(await KA.kullaniciListele()).kullanicilar;
  assert.deepEqual(l2.map((k) => k.ad), ["Sahte Başka Yönetici"], "site2 listesinde Kalevar yöneticileri yok");
  red(await KA.kullaniciRolAta(ek.kullanici.id, "KULLANICI"), /bulunamadı/, "site2, Kalevar kullanıcısını değiştiremez");
  red(await KA.kullaniciRolAta(eskiYon.id, "KULLANICI"), /bulunamadı/, "site2, Kalevar yöneticisini değiştiremez");
  // 2. yönetici Kalevar'da yönetici; site2 çerezi verse de site2'ye geçemez
  await girisYap("05550000777", site2.id);
  const bg = await O.aktifBaglam();
  assert.equal(bg.siteId, siteId, "2. yönetici site2'ye sızamaz");
  assert.ok(bg.roller.includes("YONETICI"));
  assert.ok(!ok(await KA.kullaniciListele()).kullanicilar.some((k) => k.ad === "Sahte Başka Yönetici"), "site2 kullanıcısı görünmez");
  assert.equal(await db.kullaniciRol.count({ where: { kullaniciId: ek.kullanici.id, siteId: site2.id } }), 0);
  // kendini çıkaramaz / pasifleştiremez
  await girisYap("05550000777");
  red(await KA.kullaniciRolAta(ek.kullanici.id, "KULLANICI"), /Kendi rolünüzü/, "kendini düşürme");
  red(await KA.kullaniciPasiflestir(ek.kullanici.id), /Kendinizi/, "kendini pasifleştirme");
  // yeni yönetici eskisini düşürebilir (kendisi kalır); iz yazılır
  ok(await KA.kullaniciRolAta(eskiYon.id, "KULLANICI"), "eskiyi düşür");
  assert.equal((await db.kullaniciRol.findMany({ where: { kullaniciId: eskiYon.id, siteId } })).map((r) => r.rol).join(), "KULLANICI");
  const iz = await db.denetimIzi.findFirst({ where: { siteId, islem: "ROL_DEGISTI", kayitId: eskiYon.id }, orderBy: { zaman: "desc" } });
  assert.match(iz?.neden ?? "", /Yöneticilikten alındı/);
  // ve geri yükselt; pasif yönetici sayılmaz
  ok(await KA.kullaniciRolAta(eskiYon.id, "YONETICI"), "tekrar yönetici");
  ok(await KA.kullaniciPasiflestir(eskiYon.id), "diğer yönetici pasif");
  yonetici(); // demo aktör: tek AKTİF yönetici = ek; onu düşürme reddedilir
  red(await KA.kullaniciRolAta(ek.kullanici.id, "DENETCI"), /en az bir aktif yönetici/, "son aktif yönetici");
  red(await KA.kullaniciRolAta(ek.kullanici.id, "SAKIN"), /atanamaz/, "SAKIN buradan atanamaz");
  ok(await KA.kullaniciAktiflestir(eskiYon.id));

  // ------------------------------------------------------------------ 4) genel kurul ayarları
  adim("4) Genel kurul ayarları: periyot + toplantı nisabı modları (kanuni / sabit sayı / özel oran)");
  yonetici();
  const N = await db.daire.count({ where: { siteId } });
  const kanuniGereken = Math.floor(N / 2) + 1;
  const nisapOy = async () => (await GK.hazirunDurumu()).toplanti.oy;
  assert.equal((await GKA.genelKurulAyariOku()).ayar.nisapModu, "KANUNI", "varsayılan KANUNI");
  assert.equal((await nisapOy())!.gereken, kanuniGereken, "kanuni: yarıdan fazla");
  ok(await GA.genelKurulAyariKaydetAction({ genelKurulPeriyot: "YILLIK", nisapModu: "SABIT_SAYI", nisapSabitSayi: 5, nisapOzelYuzde: null }), "sabit sayı");
  assert.equal((await nisapOy())!.gereken, 5, "sabit sayı: 5 bölüm");
  const ac = (await GK.hazirunDurumu()).toplanti.aciklama;
  assert.match(ac, /TASLAK — AVUKAT ONAYI BEKLİYOR/);
  ok(await GA.genelKurulAyariKaydetAction({ genelKurulPeriyot: "YILLIK", nisapModu: "OZEL_ORAN", nisapSabitSayi: null, nisapOzelYuzde: 40 }), "özel oran");
  assert.equal((await nisapOy())!.gereken, Math.ceil((40 * N) / 100), "özel oran %40");
  red(await GA.genelKurulAyariKaydetAction({ genelKurulPeriyot: "YILLIK", nisapModu: "SABIT_SAYI", nisapSabitSayi: N + 1, nisapOzelYuzde: null }), /fazla olamaz/, "sayı > toplam");
  red(await GA.genelKurulAyariKaydetAction({ genelKurulPeriyot: "YILLIK", nisapModu: "OZEL_ORAN", nisapSabitSayi: null, nisapOzelYuzde: 101 }), /1 ile 100/, "oran 101");
  assert.equal((await nisapOy())!.gereken, Math.ceil((40 * N) / 100), "reddedilen kayıt ayarı değiştirmedi");
  // periyot: yükümlülük periyodu ayara uyar
  const yk = await db.yukumluluk.create({ data: { siteId, ad: "Olağan genel kurul toplantısı", tur: "YASAL", periyot: "YILLIK", baslangic: new Date("2027-02-01T00:00:00Z"), vadeGunu: 0 } });
  ok(await GA.genelKurulAyariKaydetAction({ genelKurulPeriyot: "IKI_YILLIK", nisapModu: "KANUNI", nisapSabitSayi: null, nisapOzelYuzde: null }), "2 yılda bir");
  assert.equal((await db.yukumluluk.findUniqueOrThrow({ where: { id: yk.id } })).periyot, "IKI_YILLIK");
  assert.equal((await nisapOy())!.gereken, kanuniGereken, "kanuniye dönünce yarıdan fazla; eski sayı/oran temizlendi");
  const sa = await db.siteAyar.findUniqueOrThrow({ where: { siteId } });
  assert.equal(sa.nisapSabitSayi, null); assert.equal(sa.nisapOzelYuzde, null);
  assert.ok((await db.denetimIzi.count({ where: { siteId, tablo: "SiteAyar", neden: { contains: "Genel kurul ayarı" } } })) >= 3, "ayar değişiklikleri iz bırakır");
  assert.equal((await db.siteAyar.findUniqueOrThrow({ where: { siteId: site2.id } })).nisapModu, "KANUNI", "başka site etkilenmedi");
  // yetki: KULLANICI ayarı değiştiremez
  await girisYap("05550000091");
  red(await GA.genelKurulAyariKaydetAction({ genelKurulPeriyot: "YILLIK", nisapModu: "KANUNI", nisapSabitSayi: null, nisapOzelYuzde: null }), /.+/, "personel ayar değiştiremez");
  console.log("\nP6-B duman: TAMAM");
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
