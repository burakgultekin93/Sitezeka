// SIF-1 duman: scripts/site-sifirla.ts — demo seed'li GEÇİCİ DB kopyasında (dev.db'ye DOKUNMAZ).
// Kapsam: şema kapsama (her model sınıflı), kuru çalışma (hiçbir şey yazmaz, çıktıda kişi adı yok), yanlış/eksik onay ret, yedek başarısızsa silme yok,
// uygula (korunanlar aynen, silinenler 0, diğer site aynen, yedek açılabilir, numaralama sıfır), ikinci çalıştırma 0 iş (yeni yedek yok), bayraklar.
// Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/sif1-duman.ts
import assert from "node:assert";
import { execSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

const KOK = resolve(__dirname, "..");
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x as NodeJS.ProcessEnv; };
const adim = (s: string) => console.log(`\n== ${s}`);
const PAROLA = "sif1-duman-yedek-parolasi-0123456789";

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "sz-sif1-"));
  const dbDosya = join(dizin, "t.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  process.env.OTURUM_GIZLI = "sif1-duman-gizli-anahtar-0123456789";
  delete process.env.DEMO_MODE;
  try { await govde(dizin, dbDosya); } finally { rmSync(dizin, { recursive: true, force: true }); }
}

async function govde(dizin: string, dbDosya: string) {
  const S = await import("./site-sifirla");
  const { yedekCoz } = await import("./pilot-ortak");
  const db = new PrismaClient();
  const BUGUN = "2026-11-28";
  const yedekDizin = join(dizin, "yedek");

  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;

  adim("0. Şema kapsaması: her Prisma modeli sınıflandırılmış");
  const modeller = [...readFileSync(join(KOK, "prisma/schema.prisma"), "utf8").matchAll(/^model (\w+) /gm)].map((m) => m[1]!);
  const bilinen = new Set([...S.SINIFLAMA.map((g) => g.model), ...S.KORUNANLAR.map((g) => g.model), ...Object.keys(S.SITEID_YOK)]);
  const eksik = modeller.filter((m) => !bilinen.has(m));
  assert.deepEqual(eksik, [], `sınıflandırılmamış model(ler): ${eksik.join(", ")} — site-sifirla.ts'e ekleyin`);
  assert.deepEqual([...bilinen].filter((m) => !modeller.includes(m)), [], "sınıflamada şemada olmayan model var");
  // siteId'si olmayan model sınıflamada olmamalı; olan model SITEID_YOK'ta olmamalı
  for (const g of [...S.SINIFLAMA, ...S.KORUNANLAR]) assert.ok(new RegExp(`model ${g.model} \\{[^}]*\\n\\s+siteId\\s`, "s").test(readFileSync(join(KOK, "prisma/schema.prisma"), "utf8")), `${g.model} siteId'siz görünüyor`);
  console.log(`  ${modeller.length} model: ${S.SINIFLAMA.length} silme/koşullu + ${S.KORUNANLAR.length} korunan/elle + ${Object.keys(S.SITEID_YOK).length} siteId'siz`);

  adim("1. Bayrak ayrıştırma");
  assert.deepEqual(S.bayrakOku({}), { kasaTanimKoru: true, ayarKoru: true, tedarikciKoru: true, denetimIziSil: true });
  assert.deepEqual(S.bayrakOku({ "kasa-tanim-koru": "false", "ayar-sil": true, "tedarikci-koru": true, "denetim-izi-koru": true }), { kasaTanimKoru: false, ayarKoru: false, tedarikciKoru: true, denetimIziSil: false });
  assert.equal(S.bayrakOku({ "denetim-izi-sil": "false" }).denetimIziSil, false);
  assert.equal(S.bayrakOku({ "denetim-izi-sil": true }).denetimIziSil, true);

  adim("2. Hazırlık: ikinci site + HD_MESAJ şablonu + her silinecek grupta veri var");
  const diger = await db.site.create({ data: { ad: "Diger Demo Sitesi" } });
  await db.siteAyar.create({ data: { siteId: diger.id, sonFisNo: 7, sonMakbuzNo: 3 } });
  const dBlok = await db.blok.create({ data: { siteId: diger.id, ad: "A" } });
  const dDaire = await db.daire.create({ data: { siteId: diger.id, blokId: dBlok.id, no: "1", m2: 100, arsaPayi: 1, arsaPayiPayda: 1 } });
  const dKalem = await db.kalem.create({ data: { siteId: diger.id, kod: "AIDAT", ad: "Aidat" } });
  await db.tahakkuk.create({ data: { siteId: diger.id, daireId: dDaire.id, kalemId: dKalem.id, donem: "2026-11", tutarKurus: 123456, vade: new Date("2026-11-15") } });
  await db.denetimIzi.create({ data: { siteId: diger.id, tablo: "Tahakkuk", kayitId: "x", islem: "OLUSTUR" } });
  await db.duyuru.create({ data: { siteId: diger.id, baslik: "d", metin: "m", yayinTarihi: new Date() } });
  await db.iletisimSablon.create({ data: { siteId: diger.id, kod: "HD_MESAJ_NAZIK", ad: "x", sms: "x", aktif: false } });
  await db.iletisimSablon.create({ data: { siteId, kod: "HD_MESAJ_NAZIK", ad: "x", sms: "x", aktif: false } });
  await db.denetimIzi.create({ data: { siteId, tablo: "Tahakkuk", kayitId: "t1", islem: "OLUSTUR" } });
  await db.denetimIzi.create({ data: { siteId, tablo: "Kisi", kayitId: "k1", islem: "DUZELT" } });
  await db.denetimIzi.create({ data: { siteId, tablo: "TanimsizTablo", kayitId: "z1", islem: "DUZELT" } });
  await db.siteAyar.update({ where: { siteId }, data: { sonFisNo: Math.max((await db.siteAyar.findUniqueOrThrow({ where: { siteId } })).sonFisNo, 5), kilitTarihi: new Date("2026-01-01") } });
  const ayar = await db.aidatGrubu.findFirst({ where: { siteId } });
  if (!ayar) await db.aidatGrubu.create({ data: { siteId, ad: "Test grubu", tutarKurus: 1000 } });
  const ag = await db.aidatGrubu.findFirstOrThrow({ where: { siteId } });
  await db.daire.updateMany({ where: { siteId }, data: { aidatGrubuId: ag.id } });
  const ted = (await db.tedarikci.count({ where: { siteId } })) > 0;

  const snap = async (sid: string) => ({
    daire: await db.daire.count({ where: { siteId: sid } }),
    m2: (await db.daire.aggregate({ where: { siteId: sid }, _sum: { m2: true, arsaPayi: true, arsaPayiPayda: true } }))._sum,
    daireler: JSON.stringify(await db.daire.findMany({ where: { siteId: sid }, orderBy: { id: "asc" } })),
    kisiler: JSON.stringify(await db.kisi.findMany({ where: { siteId: sid }, orderBy: { id: "asc" } })),
    daireKisi: JSON.stringify(await db.daireKisi.findMany({ where: { siteId: sid }, orderBy: { id: "asc" } })),
    blok: await db.blok.count({ where: { siteId: sid } }),
    kullaniciRol: await db.kullaniciRol.count({ where: { siteId: sid } }),
    kullanici: await db.kullanici.count(),
    hesap: await db.hesap.count({ where: { siteId: sid } }),
    kalem: await db.kalem.count({ where: { siteId: sid } }),
    rizaOkundu: (await db.rizaKaydi.count({ where: { siteId: sid } })) + (await db.aydinlatmaOkundu.count({ where: { siteId: sid } })),
    sakinDavet: await db.sakinDavet.count({ where: { siteId: sid } }),
    kasa: await db.kasaHesap.count({ where: { siteId: sid } }),
    aidatGrubu: await db.aidatGrubu.count({ where: { siteId: sid } }),
    tedarikci: await db.tedarikci.count({ where: { siteId: sid } }),
    sayac: await db.sayac.count({ where: { siteId: sid } }),
  });
  const islemSayilari = async (sid: string) => {
    const o: Record<string, number> = {};
    for (const g of S.SINIFLAMA.filter((x) => x.sinif === "SIL")) o[g.model] = await (db as never as Record<string, { count(a: unknown): Promise<number> }>)[g.model[0]!.toLowerCase() + g.model.slice(1)]!.count({ where: { siteId: sid } });
    return o;
  };
  const once = await snap(siteId);
  const digerOnce = await snap(diger.id);
  const digerIslemOnce = await islemSayilari(diger.id);
  const islemOnce = await islemSayilari(siteId);
  for (const k of ["Tahakkuk", "Odeme", "Mahsup", "YevmiyeFis", "YevmiyeSatir", "BankaHareket", "Gider", "Makbuz"]) assert.ok(islemOnce[k]! > 0, `${k}: demo verisinde yok (test anlamsız)`);
  const kisiAdlari = (await db.kisi.findMany({ where: { siteId }, select: { ad: true } })).map((k) => k.ad);
  const izOnce = await db.denetimIzi.count({ where: { siteId } });
  console.log(`  hedef site: ${Object.values(islemOnce).reduce((a, b) => a + b, 0)} işlem satırı; diğer site: ${Object.values(digerIslemOnce).reduce((a, b) => a + b, 0)}; tedarikçi var=${ted}`);

  adim("3. KURU ÇALIŞTIRMA (CLI): hiçbir şey yazmaz, çıktıda kişi adı/tutar yok");
  const cli = (args: string[], env: Record<string, string> = {}) => spawnSync("node_modules/.bin/tsx", ["--tsconfig", "apps/web/tsconfig.json", "scripts/site-sifirla.ts", ...args], { cwd: KOK, env: temizEnv({ ...process.env, ...env }), encoding: "utf8" });
  const k = cli(["--site", siteId, "--bugun", BUGUN]);
  assert.equal(k.status, 0, k.stderr + k.stdout);
  assert.match(k.stdout, /KURU ÇALIŞTIRMA/);
  assert.match(k.stdout, /SINIFLAMA/);
  assert.match(k.stdout, /satır silinecekti; hiçbir şey yazılmadı/);
  for (const ad of kisiAdlari) assert.ok(!k.stdout.includes(ad), "çıktıda kişi adı var");
  assert.deepEqual(await snap(siteId), once);
  assert.deepEqual(await islemSayilari(siteId), islemOnce, "kuru çalışma veri değiştirdi");
  assert.equal(await db.denetimIzi.count({ where: { siteId } }), izOnce);
  console.log("  " + k.stdout.split("\n").filter((s) => /^(Tahakkuk|Odeme|YevmiyeFis|DenetimIzi|Daire|Kisi) /.test(s)).map((s) => s.replace(/\s+/g, " ").slice(0, 70)).join("\n  "));

  adim("4. Reddedilenler: onaysız / yanlış onay / site yok; hiçbir şey silinmez");
  assert.notEqual(cli(["--site", siteId, "--uygula"]).status, 0);
  const yanlis = cli(["--site", siteId, "--uygula", "--onay", "kalevar demo sitesi"], { YEDEK_PAROLA: PAROLA, YEDEK_DIZIN: yedekDizin });
  assert.notEqual(yanlis.status, 0); assert.match(yanlis.stderr, /birebir/);
  assert.notEqual(cli(["--site", "yok-site", "--bugun", BUGUN]).status, 0);
  assert.notEqual(cli(["--uygula", "--onay", "x"]).status, 0);
  assert.deepEqual(await islemSayilari(siteId), islemOnce);
  assert.ok(!existsSync(yedekDizin) || readdirSync(yedekDizin).length === 0, "reddedilen çalıştırma yedek bıraktı");

  adim("5. Yedek başarısızsa (parola yok) hiçbir şey silinmez");
  await assert.rejects(S.siteSifirla({ siteId, uygula: true, onay: site.ad, bugun: BUGUN, yedekDizin, yedekParola: "kisa", client: db }), /Yedek alınamadı; HİÇBİR ŞEY SİLİNMEDİ/);
  assert.deepEqual(await islemSayilari(siteId), islemOnce);
  assert.deepEqual(await snap(siteId), once);

  adim("6. UYGULA (varsayılan bayraklar)");
  const r = await S.siteSifirla({ siteId, uygula: true, onay: site.ad, bugun: BUGUN, yedekDizin, yedekParola: PAROLA, client: db });
  assert.equal(r.uygulandi, true);
  assert.ok(r.yedek && existsSync(r.yedek.dosya));
  assert.deepEqual(r.bozukSonra, []);
  const sonra = await snap(siteId);
  assert.deepEqual(sonra, once, "korunanlar (daire m²/arsa payı, kişi, bağ, kullanıcı, hesap planı, KVKK, kasa/aidat grubu/tedarikçi tanımı) değişti");
  const islemSonra = await islemSayilari(siteId);
  for (const [t, n] of Object.entries(islemSonra)) assert.equal(n, 0, `${t} silinmedi`);
  assert.equal(await db.iletisimSablon.count({ where: { siteId, kod: { startsWith: "HD_MESAJ_" } } }), 0);
  const ay = await db.siteAyar.findUniqueOrThrow({ where: { siteId } });
  assert.equal(ay.sonFisNo, 0); assert.equal(ay.sonMakbuzNo, 0); assert.equal(ay.kilitTarihi, null);
  assert.equal((await db.denetimIzi.count({ where: { siteId, tablo: "Tahakkuk" } })), 0, "işlem izi silinmedi");
  assert.equal((await db.denetimIzi.count({ where: { siteId, tablo: "Kisi" } })) > 0, true, "kişi izi korunmalıydı");
  assert.equal((await db.denetimIzi.count({ where: { siteId, tablo: "TanimsizTablo" } })), 1, "tanınmayan tablo izi korunmalıydı");
  assert.deepEqual(await snap(diger.id), digerOnce, "diğer site değişti");
  assert.deepEqual(await islemSayilari(diger.id), digerIslemOnce, "diğer site işlem verisi değişti");
  assert.equal((await db.siteAyar.findUniqueOrThrow({ where: { siteId: diger.id } })).sonFisNo, 7);
  assert.equal(await db.denetimIzi.count({ where: { siteId: diger.id } }), 1);
  assert.equal((await db.$queryRawUnsafe<unknown[]>("PRAGMA foreign_key_check")).length, 0);
  console.log(`  ${r.toplamSilinecek} satır silindi; korunanlar aynen; diğer site aynen`);

  adim("7. Yedek açılır ve ESKİ veriyi içerir");
  const yedekDb = join(dizin, "yedekten.db");
  writeFileSync(yedekDb, yedekCoz(readFileSync(r.yedek!.dosya), PAROLA));
  const yp = new PrismaClient({ datasourceUrl: `file:${yedekDb}` });
  try { assert.equal(await yp.tahakkuk.count({ where: { siteId } }), islemOnce.Tahakkuk); assert.equal(await yp.yevmiyeFis.count({ where: { siteId } }), islemOnce.YevmiyeFis); } finally { await yp.$disconnect(); }

  adim("8. İKİNCİ ÇALIŞTIRMA: 0 iş, yeni yedek yok");
  const yedekSayi = readdirSync(yedekDizin).length;
  const r2 = await S.siteSifirla({ siteId, uygula: true, onay: site.ad, bugun: BUGUN, yedekDizin, yedekParola: PAROLA, client: db });
  assert.equal(r2.toplamSilinecek, 0); assert.equal(r2.uygulandi, false); assert.equal(r2.yedek, undefined);
  assert.equal(readdirSync(yedekDizin).length, yedekSayi);
  assert.deepEqual(await snap(siteId), once);
  const k2 = cli(["--site", siteId, "--bugun", BUGUN]);
  assert.match(k2.stdout, /yapılacak iş yok/);

  adim("9. Bayraklar: --ayar-sil --tedarikci-sil --kasa-tanim-sil (Daire yapısı yine aynen)");
  // yeni işlem + tanım izi ekle ki yedek/sil çalışsın
  await db.denetimIzi.create({ data: { siteId, tablo: "AidatGrubu", kayitId: "a1", islem: "OLUSTUR" } });
  const rb = await S.siteSifirla({ siteId, uygula: true, onay: site.ad, bugun: BUGUN, bayrak: { ayarKoru: false, tedarikciKoru: false, kasaTanimKoru: false }, yedekDizin, yedekParola: PAROLA, client: db });
  assert.equal(rb.uygulandi, true);
  assert.equal(await db.aidatGrubu.count({ where: { siteId } }), 0);
  assert.equal(await db.kasaHesap.count({ where: { siteId } }), 0);
  assert.equal(await db.tedarikci.count({ where: { siteId } }), 0);
  assert.equal(await db.cariHesap.count({ where: { siteId, tedarikciId: { not: null } } }), 0);
  assert.equal(await db.daire.count({ where: { siteId, aidatGrubuId: { not: null } } }), 0);
  const sb = await snap(siteId);
  assert.equal(sb.daireler.replace(/"aidatGrubuId":"[^"]*"/g, '"aidatGrubuId":null'), once.daireler.replace(/"aidatGrubuId":"[^"]*"/g, '"aidatGrubuId":null'), "daire yapısı değişti");
  assert.equal(sb.kisiler, once.kisiler); assert.equal(sb.daireKisi, once.daireKisi);
  assert.equal(await db.denetimIzi.count({ where: { siteId, tablo: "AidatGrubu" } }), 0);
  assert.deepEqual(await snap(diger.id), digerOnce);

  adim("10. --denetim-izi-koru: işlem izleri kalır");
  await db.denetimIzi.create({ data: { siteId, tablo: "Tahakkuk", kayitId: "t9", islem: "OLUSTUR" } });
  await db.duyuru.create({ data: { siteId, baslik: "b", metin: "m", yayinTarihi: new Date() } });
  await S.siteSifirla({ siteId, uygula: true, onay: site.ad, bugun: BUGUN, bayrak: { denetimIziSil: false }, yedekDizin, yedekParola: PAROLA, client: db });
  assert.equal(await db.duyuru.count({ where: { siteId } }), 0);
  assert.equal(await db.denetimIzi.count({ where: { siteId, tablo: "Tahakkuk" } }), 1);

  await db.$disconnect();
  console.log("\nSIF-1 duman: TAMAM");
}

main().catch((e) => { console.error(e); process.exit(1); });
