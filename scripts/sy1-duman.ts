// SY-1 duman testi: sayaç TANIMLAMA (toplu, ortak, tek tek, Excel, pasifleştirme, ayar/menü). Geçici DB; dev.db'ye DOKUNMAZ.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/sy1-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { mkdtempSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import ExcelJS from "exceljs";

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

async function xlsx64(satirlar: (string | number)[][]): Promise<string> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Sayaçlar");
  ws.addRow(["Bölüm", "Tür", "Birim", "Seri no", "Başlangıç okuma"]);
  satirlar.forEach((r) => ws.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer()).toString("base64");
}

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-sy1-")), "sy1.db");
  const env = temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` });
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const SA = await import("../apps/web/src/lib/veri/sayac-actions");
  const ST = await import("../apps/web/src/lib/veri/sayac-tanim");
  const S = await import("../apps/web/src/lib/veri/sayac");
  const MENU = await import("../apps/web/src/components/yerlesim/menu");
  const { IZINLER } = await import("../apps/web/src/lib/yetki-paket");

  // Temiz site: 31 bölüm (A: 16, B: 15), sayaçsız; bir de başka site (sızıntı kontrolü).
  const site = await db.site.create({ data: { ad: "SY1 Sahte Site" } });
  await db.siteAyar.create({ data: { siteId: site.id } });
  const A = await db.blok.create({ data: { siteId: site.id, ad: "A Blok" } });
  const B = await db.blok.create({ data: { siteId: site.id, ad: "B Blok" } });
  for (let i = 1; i <= 31; i++) await db.daire.create({ data: { siteId: site.id, blokId: i <= 16 ? A.id : B.id, no: String(i <= 16 ? i : i - 16), m2: 80, arsaPayi: 1, arsaPayiPayda: 31 } });
  const diger = await db.site.create({ data: { ad: "Başka Site (sahte)" } });
  await db.siteAyar.create({ data: { siteId: diger.id } });
  const yon = await db.kullanici.create({ data: { telefon: "05550001001", ad: "Sahte Yönetici" } });
  await db.kullaniciRol.create({ data: { kullaniciId: yon.id, siteId: site.id, rol: "YONETICI" } });
  const gir = async () => {
    kavanoz.clear();
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: yon.id, a: yon.ad, e: Date.now() + 3_600_000, r: [{ s: site.id, r: "YONETICI" as never }] }));
    kavanoz.set(IM.SITE_COOKIE, site.id);
  };
  await gir();
  const sayacSay = (w: object = {}) => db.sayac.count({ where: { siteId: site.id, ...w } });

  adim("1) Toplu: 31 bölüme ISI sayacı; ikinci çalıştırma hepsini atlar");
  assert.equal(ok(await SA.sayacTanimListe()).veri.sayaclar.length, 0, "başta sayaç yok");
  const t1 = ok(await SA.sayacTopluTanimla({ tur: "ISI", birim: "kWh", basOkuma: "0" }), "toplu 1").sonuc;
  assert.deepEqual(t1, { eklenen: 31, atlanan: 0, bolumSayisi: 31 });
  assert.equal(await sayacSay({ tur: "ISI", ortak: false, aktif: true }), 31);
  const t2 = ok(await SA.sayacTopluTanimla({ tur: "ISI", birim: "kWh", basOkuma: "0" }), "toplu 2").sonuc;
  assert.deepEqual(t2, { eklenen: 0, atlanan: 31, bolumSayisi: 31 }, "ikinci kez atlanır");
  assert.equal(await sayacSay(), 31, "çift kayıt yok");
  assert.equal(await db.denetimIzi.count({ where: { siteId: site.id, tablo: "Sayac", islem: "OLUSTUR" } }), 31, "31 denetim izi");
  // blok filtresi + başka tür
  const t3 = ok(await SA.sayacTopluTanimla({ tur: "SU", birim: "m³", basOkuma: "12,5", blok: "B Blok" }), "toplu SU B").sonuc;
  assert.deepEqual(t3, { eklenen: 15, atlanan: 0, bolumSayisi: 15 });
  const su = await db.sayac.findFirstOrThrow({ where: { siteId: site.id, tur: "SU" } });
  assert.equal(su.basOkuma, 12_500, "12,5 -> x1000 Int");
  assert.equal(su.birim, "m³");
  red(await SA.sayacTopluTanimla({ tur: "ISI", basOkuma: "-1" }), /negatif/, "negatif başlangıç");
  red(await SA.sayacTopluTanimla({ tur: "ISI", basOkuma: "abc" }), /geçersiz/, "geçersiz başlangıç");
  red(await SA.sayacTopluTanimla({ tur: "ISI", blok: "Yok Blok" }), /blokta bölüm yok/, "olmayan blok");

  adim("2) Ortak sayaç: daireId null, ortak=true; okuma tablosunda çıkmaz");
  const o = ok(await SA.sayacTekEkle({ ortak: true, tur: "ISI", birim: "kWh", seriNo: "ISI-ANA", basOkuma: "1000" }), "ortak");
  const ortak = await db.sayac.findUniqueOrThrow({ where: { id: o.id } });
  assert.equal(ortak.daireId, null); assert.equal(ortak.ortak, true); assert.equal(ortak.basOkuma, 1_000_000);
  red(await SA.sayacTekEkle({ ortak: true, tur: "ISI", seriNo: "ISI-ANA" }), /zaten kayıtlı/, "aynı seri no");
  const ok1 = ok(await SA.sayacOkumalar("2026-12", "ISI")).liste;
  assert.equal(ok1.satirlar.length, 31, "okuma listesinde yalnız bölüm sayaçları");
  const liste = ok(await SA.sayacTanimListe()).veri;
  assert.ok(liste.sayaclar.some((s) => s.bolum === "Ortak alan" && s.ortak), "listede ortak alan");

  adim("3) Tek tek: ekle (çift aktif engeli), düzenle (okuması olan sayaçta başlangıç kilitli), pasifleştir");
  const d1 = await db.daire.findFirstOrThrow({ where: { siteId: site.id, blokId: A.id, no: "1" } });
  red(await SA.sayacTekEkle({ daireId: d1.id, tur: "ISI" }), /zaten aktif/, "aynı bölümde ikinci ISI");
  const dg = ok(await SA.sayacTekEkle({ daireId: d1.id, tur: "DOGALGAZ", seriNo: "DG-1", basOkuma: "5,2504" }), "doğalgaz");
  assert.equal((await db.sayac.findUniqueOrThrow({ where: { id: dg.id } })).basOkuma, 5_250, "3 haneye yuvarlama (5,2504 -> 5,250)");
  const isi1 = await db.sayac.findFirstOrThrow({ where: { siteId: site.id, daireId: d1.id, tur: "ISI" } });
  ok(await SA.sayacTekDuzenle(isi1.id, { seriNo: "S-100", basOkuma: "250,5", birim: "kWh" }), "düzenle (okuması yok)");
  assert.equal((await db.sayac.findUniqueOrThrow({ where: { id: isi1.id } })).basOkuma, 250_500);
  assert.equal((await db.sayac.findUniqueOrThrow({ where: { id: isi1.id } })).seriNo, "S-100");
  ok(await SA.sayacTekDuzenle(dg.id, { seriNo: "S-100" }), "başka türde aynı seri no serbest");
  red(await SA.sayacTekDuzenle(isi1.id, { seriNo: "ISI-ANA" }), /zaten kayıtlı/, "aynı türde seri no çakışması");
  // okuma gir -> başlangıç kilitlenir
  ok(await SA.sayacOkumaKaydet("2026-12", [{ daireKod: "A-1", yeni: "300" }]), "okuma");
  red(await SA.sayacTekDuzenle(isi1.id, { basOkuma: "100" }), /okuması var/, "okuması olan sayaçta başlangıç değişmez");
  ok(await SA.sayacTekDuzenle(isi1.id, { basOkuma: "250,5", seriNo: "S-101" }), "aynı başlangıç + seri no serbest");
  assert.equal((await db.sayac.findUniqueOrThrow({ where: { id: isi1.id } })).basOkuma, 250_500, "başlangıç değişmedi");
  assert.ok(await db.denetimIzi.count({ where: { siteId: site.id, tablo: "Sayac", kayitId: isi1.id, islem: "DUZELT" } }) >= 2, "düzenleme izi");

  adim("4) Pasifleştirme: okuma listesinden düşer, geçmiş okuma durur; silme yok");
  const okumaOnce = await db.sayacOkuma.count({ where: { siteId: site.id, sayacId: isi1.id } });
  assert.equal(okumaOnce, 1);
  ok(await SA.sayacAktiflikDegistir(isi1.id, false), "pasif");
  const satirlar = ok(await SA.sayacOkumalar("2026-12", "ISI")).liste.satirlar;
  assert.equal(satirlar.length, 30, "pasif sayaç okuma listesinde yok");
  assert.ok(!satirlar.some((x) => x.daireKod === "A-1"));
  assert.equal(await db.sayacOkuma.count({ where: { siteId: site.id, sayacId: isi1.id } }), 1, "geçmiş okuma durur");
  assert.equal(await db.sayac.count({ where: { id: isi1.id } }), 1, "sayaç kaydı silinmedi");
  assert.equal(ok(await SA.sayacTanimListe()).veri.sayaclar.find((x) => x.id === isi1.id)!.aktif, false, "tanım listesinde pasif görünür");
  assert.ok(await db.denetimIzi.findFirst({ where: { siteId: site.id, tablo: "Sayac", kayitId: isi1.id, islem: "IPTAL" } }), "pasifleştirme izi");
  // pasif bölüme yeni sayaç eklenebilir (sayaç değişimi); eski geri açılamaz
  const yeni = ok(await SA.sayacTekEkle({ daireId: d1.id, tur: "ISI", seriNo: "S-NEW", basOkuma: "300" }), "değişim");
  red(await SA.sayacAktiflikDegistir(isi1.id, true), /başka aktif sayaç/, "iki aktif olamaz");
  // toplu: A-1'de aktif sayaç var -> atlanır
  assert.deepEqual(ok(await SA.sayacTopluTanimla({ tur: "ISI" })).sonuc, { eklenen: 0, atlanan: 31, bolumSayisi: 31 });
  void yeni;

  adim("5) Excel: şablon, önizleme (hata satır no ile), hepsi-ya-hiç, uygula");
  const sablon = await ST.sablonUret(["A-1", "A-2"]);
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(sablon as never);
  assert.deepEqual((wb.getWorksheet("Sayaçlar")!.getRow(1).values as unknown[]).slice(1), ["Bölüm", "Tür", "Birim", "Seri no", "Başlangıç okuma"]);
  const once = await sayacSay();
  const hatali = await xlsx64([["A-1", "Isı", "kWh", "X1", 0], ["Z-99", "Isı", "kWh", "X2", 0], ["A-2", "Plazma", "kWh", "", 0], ["A-3", "Su", "m3", "X3", "-5"], ["A-4", "Su", "m³", "X4", "10,5"]]);
  const on1 = ok(await SA.sayacExcelOnizle(hatali), "önizle hatalı").onizleme;
  assert.equal(on1.hata, 3); assert.equal(on1.atlanacak, 1); assert.equal(on1.eklenecek, 1);
  assert.deepEqual(on1.satirlar.map((x) => [x.satirNo, x.durum]), [[2, "ATLANACAK"], [3, "HATA"], [4, "HATA"], [5, "HATA"], [6, "EKLENECEK"]]);
  assert.match(on1.satirlar[1]!.mesaj, /Z-99.*bulunamadı/); assert.match(on1.satirlar[2]!.mesaj, /Plazma/); assert.match(on1.satirlar[3]!.mesaj, /negatif/);
  assert.equal(await sayacSay(), once, "önizleme yazmaz");
  red(await SA.sayacExcelUygula(hatali), /3 satırda hata.*satır 3/, "hatalıyken uygulanmaz");
  assert.equal(await sayacSay(), once, "hatalıysa hiçbiri eklenmez");
  const temiz = await xlsx64([["A-1", "ısı", "", "", ""], ["A-4", "Su", "m3", "X4", "10,5"], ["Ortak", "Doğalgaz", "m³", "DG-ANA", 100], ["A-5", "Doğal gaz", "birim", "", 0]]);
  const on2 = ok(await SA.sayacExcelOnizle(temiz)).onizleme;
  assert.equal(on2.hata, 0); assert.equal(on2.eklenecek, 3); assert.equal(on2.atlanacak, 1);
  const u = ok(await SA.sayacExcelUygula(temiz), "uygula");
  assert.deepEqual([u.eklenen, u.atlanan], [3, 1]);
  assert.equal(await sayacSay(), once + 3);
  const a4 = await db.sayac.findFirstOrThrow({ where: { siteId: site.id, seriNo: "X4" } });
  assert.equal(a4.basOkuma, 10_500); assert.equal(a4.birim, "m³"); assert.equal(a4.tur, "SU");
  const dgAna = await db.sayac.findFirstOrThrow({ where: { siteId: site.id, seriNo: "DG-ANA" } });
  assert.equal(dgAna.ortak, true); assert.equal(dgAna.daireId, null); assert.equal(dgAna.basOkuma, 100_000);
  red(await SA.sayacExcelUygula(temiz), /satırda hata/, "aynı seri no ikinci yükleme");
  // kod biçimleri: küçük harf, boşluk, eski "1.-4" tarzı noktalı yazım aynı bölüme eşlenir
  const bicim = ok(await SA.sayacExcelOnizle(await xlsx64([["a-9", "Isı", "", "", ""], [" A -10 ", "Isı", "", "", ""], ["A.-11", "Isı", "", "", ""], ["Ortak Alan", "Su", "", "", ""]]))).onizleme;
  assert.equal(bicim.satirlar.filter((x) => x.durum === "HATA").length, 0, "kod biçimleri bulunur: " + JSON.stringify(bicim.satirlar.map((x) => x.mesaj)));
  red(await SA.sayacExcelOnizle(Buffer.from("PK-degil").toString("base64")), /.+/, "bozuk dosya");

  adim("6) Site yalıtımı: başka sitenin sayaçları görünmez / değiştirilemez");
  const yabanci = await db.sayac.create({ data: { siteId: diger.id, tur: "ISI", ortak: true } });
  assert.ok(!ok(await SA.sayacTanimListe()).veri.sayaclar.some((x) => x.id === yabanci.id));
  red(await SA.sayacTekDuzenle(yabanci.id, { seriNo: "H" }), /bulunamadı/, "başka site düzenleme");
  red(await SA.sayacAktiflikDegistir(yabanci.id, false), /bulunamadı/, "başka site pasifleştirme");
  assert.equal((await db.sayac.findUniqueOrThrow({ where: { id: yabanci.id } })).aktif, true);
  red(await SA.sayacTekEkle({ daireId: (await db.daire.findFirstOrThrow({ where: { siteId: { not: site.id } } })).id, tur: "SU" }), /Bölüm seçin/, "başka sitenin bölümü");

  adim("7) Ayar: sayacKullan false -> menüde /sayac yok; true -> var; yeni kurulum varsayılanı false");
  const menuVar = (izinler: string[]) => MENU.menuRoleGore("YONETICI", izinler).some((g) => g.maddeler.some((m) => m.href === "/sayac"));
  assert.equal((await db.siteAyar.findUniqueOrThrow({ where: { siteId: site.id } })).sayacKullan, true, "mevcut site varsayılanı true");
  assert.equal(menuVar([...IZINLER]), true, "ayar açık: menüde");
  ok(await SA.sayacKullanimDegistir(false));
  assert.equal((await db.siteAyar.findUniqueOrThrow({ where: { siteId: site.id } })).sayacKullan, false);
  assert.equal(menuVar([...IZINLER, MENU.SAYAC_GIZLI]), false, "ayar kapalı: menüde yok");
  assert.equal(MENU.menuRoleGore("KULLANICI", [...IZINLER, MENU.SAYAC_GIZLI]).some((g) => g.maddeler.some((m) => m.href === "/sayac")), false, "personel menüsünde de yok");
  assert.equal(menuVar(["borclandir"]), true, "işaret yoksa görünür (diğer menüler etkilenmez)");
  assert.ok(await db.denetimIzi.findFirst({ where: { siteId: site.id, tablo: "SiteAyar", neden: "Sayaç kullanımı ayarı" } }), "ayar izi");
  ok(await SA.sayacKullanimDegistir(true));
  assert.equal((await db.siteAyar.findUniqueOrThrow({ where: { siteId: site.id } })).sayacKullan, true);
  assert.equal((await db.siteAyar.findUniqueOrThrow({ where: { siteId: diger.id } })).sayacKullan, true, "başka site etkilenmedi");
  const kurSrc = await import("node:fs").then((f) => f.readFileSync(join(KOK, "apps/web/src/lib/veri/kurulum-cekirdek.ts"), "utf8"));
  assert.match(kurSrc, /siteAyar\.create\(\{ data: \{ siteId: site\.id, sayacKullan: false \}/, "yeni kurulum: sayaç kapalı");

  adim("8) Yetki: salt-okunur rol tanımlayamaz");
  const den = await db.kullanici.create({ data: { telefon: "05550001002", ad: "Sahte Denetçi" } });
  await db.kullaniciRol.create({ data: { kullaniciId: den.id, siteId: site.id, rol: "DENETCI" } });
  kavanoz.clear();
  kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: den.id, a: den.ad, e: Date.now() + 3_600_000, r: [{ s: site.id, r: "DENETCI" as never }] }));
  kavanoz.set(IM.SITE_COOKIE, site.id);
  red(await SA.sayacTopluTanimla({ tur: "SU" }), /.+/, "denetçi toplu tanımlayamaz");
  red(await SA.sayacKullanimDegistir(false), /.+/, "denetçi ayar değiştiremez");
  ok(await SA.sayacTanimListe(), "denetçi listeyi görür");
  void S;
  console.log("\nSY-1 duman: TAMAM");
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
