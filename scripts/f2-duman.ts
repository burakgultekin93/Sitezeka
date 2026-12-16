// F-2 Ödeme talimatı + icra rozeti birleşimi duman testi. Geçici DB (os.tmpdir; dev.db'ye DOKUNMAZ), bitişte silinir.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/f2-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const gecici = mkdtempSync(join(tmpdir(), "sz-f2-"));
const dbDosya = join(gecici, "f2.db");
const adim = (s: string) => console.log(`\n== ${s}`);
const reddedildi = async (f: () => Promise<unknown>, parca: string) => {
  try { await f(); } catch (e) { assert.ok(String((e as Error).message).includes(parca), `beklenen '${parca}', gelen '${(e as Error).message}'`); return; }
  assert.fail(`hata bekleniyordu: ${parca}`);
};

async function main() {
  adim("Hazırlık: geçici DB (migrate deploy + seed)");
  const env = { ...process.env, DATABASE_URL: `file:${dbDosya}`, KONTROL_OZET_YAZMA: "1" } as Record<string, string | undefined>;
  delete env.NODE_OPTIONS; delete env.TSX_TSCONFIG_PATH;
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  const { db } = await import("../apps/web/src/lib/db");
  const { daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const { daireHukukDurumlari } = await import("../apps/web/src/lib/veri/hukuk");
  const T = await import("../apps/web/src/lib/veri/talimat");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });

  adim("Kilit rakamlar + K-A..K-G (seed sonrası)");
  const daireler = await daireleriGetir();
  assert.equal(daireler.filter((d) => d.gecikmis).length, 16);
  assert.equal(daireler.find((d) => d.id === "B-7")!.borcKurus, 458978);
  const k = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: env as NodeJS.ProcessEnv, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(k.includes("KONTROL TAMAM") && k.includes("120:500879,94/441182,91"), k);
  console.log("   16 gecikmiş, B-7 458978, 120 net 5969703, KONTROL TAMAM");

  adim("İcra rozeti: IcraDosyasi (ACIK) kaynağı birleşti");
  const durum = await daireHukukDurumlari();
  for (const kod of ["B-3", "B-14", "A-8"]) assert.equal(durum.get(kod)?.asama, "ICRADA", kod);
  assert.equal([...durum.values()].filter((d) => d.asama === "ICRADA").length, 3);
  const b3 = await db.icraDosyasi.findFirstOrThrow({ where: { siteId: site.id, dosyaNo: { contains: "101" } } });
  await db.icraDosyasi.update({ where: { id: b3.id }, data: { durum: "KAPANDI" } });
  assert.equal((await daireHukukDurumlari()).has("B-3"), false);
  await db.icraDosyasi.update({ where: { id: b3.id }, data: { durum: "ACIK" } });
  console.log("   B-3, B-14, A-8 icrada; KAPANDI olan rozetten düşer");

  adim("Seed talimatı: 1 TASLAK, 3 satır, yevmiye yok");
  const liste = await T.talimatListele();
  assert.equal(liste.talimatlar.length, 1);
  const t1 = await T.talimatGetir(liste.talimatlar[0]!.id);
  assert.equal(t1.durum, "TASLAK"); assert.equal(t1.satirlar.length, 3); assert.equal(t1.kod, "T-1");
  assert.equal(t1.toplamKurus, 1_126_000 + 480_000 + 2_650_000);
  assert.equal(await db.yevmiyeFis.count({ where: { siteId: site.id, belgeNo: { in: t1.satirlar.map((s) => s.belgeNo ?? "x") }, tur: "GIDER_ODEME" as never } }), 0);
  assert.ok(t1.satirlar.every((s) => /^TR\*\* /.test(s.ibanMaske ?? "")));
  assert.ok(!/TR\d{24}/.test(JSON.stringify(t1)), "tam IBAN yok");

  adim("Yazdır/Excel verisi: IBAN ________, enjeksiyon kaçışı, tam IBAN yok");
  const yv = await T.talimatYazdirVerisi(t1.id);
  assert.ok(yv.satirlar.every((s) => s.iban === "________"));
  const ex = await T.talimatExcelVerisi(t1.id);
  assert.equal(ex.sutunlar.length, 7);
  assert.equal(ex.satirlar.length, 3);
  assert.ok(!/TR\d{24}/.test(JSON.stringify(ex)) && !JSON.stringify(ex).includes("TR**"));
  assert.ok(ex.notlar!.some((n) => n.includes("DEĞİLDİR")));
  assert.equal(T.excelMetin("=CMD()"), "'=CMD()"); assert.equal(T.excelMetin("@x"), "'@x"); assert.equal(T.excelMetin("+1"), "'+1"); assert.equal(T.excelMetin("-1"), "'-1"); assert.equal(T.excelMetin("Ali"), "Ali");
  assert.ok(await db.denetimIzi.count({ where: { siteId: site.id, tablo: "BankaTalimati", islem: "DISA_AKTAR" } }) >= 1);
  assert.equal(T.ibanMaskele("TR000000000000000000000026"), "TR** **** **** **** **** **26");

  adim("KVKK: tedarikciEkle tam IBAN verilince DB'ye yalnız maske yazılır");
  const GY = await import("../apps/web/src/lib/veri/gider-yonetim");
  const yeni = await GY.tedarikciEkle({ ad: "IBAN Maske Testi Ltd", tur: "FIRMA", ibanSahte: "TR12 3456 7890 1234 5678 9012 34" });
  const kay = await db.tedarikci.findUniqueOrThrow({ where: { id: yeni.tedarikci.id } });
  assert.equal(kay.ibanSahte, "TR** **** **** **** **** **34");
  assert.ok(!/TR\d{2}\s?\d{4}/.test(JSON.stringify(kay)), "tam IBAN DB'de yok");
  assert.equal(GY.ibanSakla(kay.ibanSahte), kay.ibanSahte, "maskeleme idempotent");
  assert.equal(GY.ibanSakla(""), null); assert.equal(GY.ibanSakla(undefined), null);

  adim("Oluşturma kuralları: kalan aşımı, tekrar, tür uyumu, uyarı");
  const ad = await T.talimatAdaylari("TEDARIKCI");
  const su = ad.adaylar.find((a) => a.tedarikci.includes("SU IDARESI"))!;
  assert.equal(su.kalanKurus, 398_000);
  const banka = ad.kasalar.find((x) => x.ad.startsWith("Banka-1"))!;
  await reddedildi(() => T.talimatOlustur({ tur: "TEDARIKCI", kasaHesapId: banka.id, satirlar: [{ giderId: su.giderId, tutarKurus: 398_001 }] }), "kalan");
  await reddedildi(() => T.talimatOlustur({ tur: "TEDARIKCI", kasaHesapId: banka.id, satirlar: [{ giderId: su.giderId, tutarKurus: 0 }] }), "0'dan büyük");
  await reddedildi(() => T.talimatOlustur({ tur: "TEDARIKCI", kasaHesapId: banka.id, satirlar: [{ giderId: su.giderId }, { giderId: su.giderId }] }), "birden fazla");
  const nakit = await db.kasaHesap.findFirstOrThrow({ where: { siteId: site.id, tur: "KASA" } });
  await reddedildi(() => T.talimatOlustur({ tur: "TEDARIKCI", kasaHesapId: nakit.id, satirlar: [{ giderId: su.giderId }] }), "banka hesabından");
  const per = (await T.talimatAdaylari("PERSONEL")).adaylar;
  assert.equal(per.length, 1); assert.equal(per[0]!.kalanKurus, 2_650_000);
  await reddedildi(() => T.talimatOlustur({ tur: "TEDARIKCI", kasaHesapId: banka.id, satirlar: [{ giderId: per[0]!.giderId }] }), "uyuşmuyor");
  const elk = ad.adaylar.find((a) => a.tedarikci.includes("ELEKTRIK") && a.donem === "2026-10")!;
  assert.equal(elk.acikTalimat, "T-1");
  // kısmi tutar + su: toplam decimal
  const t2 = await T.talimatOlustur({ tur: "TEDARIKCI", kasaHesapId: banka.id, satirlar: [{ giderId: su.giderId, tutarKurus: 123_456 }, { giderId: elk.giderId, tutarKurus: 100_001 }] });
  assert.equal(t2.talimat.toplamKurus, 223_457); assert.equal(t2.talimat.kod, "T-2");
  assert.ok(t2.uyarilar.some((u) => u.includes("T-1'te zaten var")), "tekrar uyarısı");

  adim("İptal: TASLAK iptal, yevmiye yok; ödenemez");
  const fisOnce = await db.yevmiyeFis.count({ where: { siteId: site.id } });
  await reddedildi(() => T.talimatIptal(t2.talimat.id, "x"), "gerekçe");
  await T.talimatIptal(t2.talimat.id, "Yanlış seçim");
  assert.equal(await db.yevmiyeFis.count({ where: { siteId: site.id } }), fisOnce);
  await reddedildi(() => T.talimatIptal(t2.talimat.id, "tekrar iptal"), "zaten iptal");
  await reddedildi(() => T.talimatOdendi(t2.talimat.id, { onayladi: true }), "İptal edilmiş");

  adim("Ödendi: onaysız reddedilir; onayla 320/335 B / 102 A; ikinci kez reddedilir");
  await reddedildi(() => T.talimatOdendi(t1.id, { onayladi: false }), "onay gerekli");
  assert.equal(await db.yevmiyeFis.count({ where: { siteId: site.id } }), fisOnce);
  const on = await T.talimatOdemeOnizleme(t1.id);
  assert.equal(on.yevmiye.filter((y) => y.hesapKod === "335").length, 1);
  assert.equal(on.yevmiye.filter((y) => y.hesapKod === "320").length, 2);
  assert.equal(on.yevmiye.at(-1)!.alacakKurus, t1.toplamKurus);
  assert.equal(await db.yevmiyeFis.count({ where: { siteId: site.id } }), fisOnce, "önizleme yazmaz");
  const bakOnce = (await T.talimatAdaylari("TEDARIKCI")).kasalar.find((x) => x.id === banka.id)!.bakiyeKurus;
  const r = await T.talimatOdendi(t1.id, { onayladi: true, tarih: "2026-11-28" });
  assert.equal(r.fisler.length, 3); assert.equal(r.toplamKurus, 4_256_000);
  const fisler = await db.yevmiyeFis.findMany({ where: { siteId: site.id, no: { in: r.fisler.map((f) => f.fisNo) } }, include: { satirlar: true } });
  for (const f of fisler) {
    assert.ok(f.aciklama.includes("TALIMAT-1"));
    const b = f.satirlar.filter((s) => s.borcKurus > 0)[0]!, a = f.satirlar.filter((s) => s.alacakKurus > 0)[0]!;
    assert.ok(["320", "335"].includes(b.hesapKod)); assert.equal(a.hesapKod, "102");
    assert.equal(b.borcKurus, a.alacakKurus);
  }
  assert.equal(fisler.filter((f) => f.satirlar.some((s) => s.hesapKod === "335" && s.borcKurus > 0)).length, 1);
  assert.equal((await T.talimatGetir(t1.id)).durum, "ODENDI");
  assert.equal((await T.talimatAdaylari("PERSONEL")).adaylar.length, 0, "ödenen gider kalanı düştü");
  assert.equal(bakOnce - (await db.yevmiyeSatir.aggregate({ where: { siteId: site.id, kasaHesapId: banka.id }, _sum: { borcKurus: true, alacakKurus: true } }).then((x) => (x._sum.borcKurus ?? 0) - (x._sum.alacakKurus ?? 0))), 4_256_000);
  const m = await db.yevmiyeSatir.aggregate({ where: { siteId: site.id }, _sum: { borcKurus: true, alacakKurus: true } });
  assert.equal(m._sum.borcKurus, m._sum.alacakKurus, "mizan dengeli");
  await reddedildi(() => T.talimatOdendi(t1.id, { onayladi: true }), "zaten ödendi");
  await reddedildi(() => T.talimatIptal(t1.id, "geri al"), "Ödenmiş talimat");
  assert.equal(await db.giderOdeme.count({ where: { siteId: site.id, giderId: { in: r.fisler.map((f) => f.giderId) }, durum: "AKTIF", tarih: new Date("2026-11-28T00:00:00.000Z") } }), 3, "çift ödeme yok");
  assert.ok(await db.denetimIzi.count({ where: { siteId: site.id, tablo: "BankaTalimati", kayitId: t1.id } }) >= 3);
  console.log("   3 fiş (2x320, 1x335 / 102), mizan dengeli, ikinci ödeme ve iptal reddedildi");

  console.log("\nF-2 DUMAN TAMAM");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { rmSync(gecici, { recursive: true, force: true }); process.exit(process.exitCode ?? 0); });
