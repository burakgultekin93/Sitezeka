// P1-7b duman testi: bilgi bankası (dosyadan), icra dosyası + avukat, adres etiketi, kilit rakamlar, F-1 asansör planı.
// Kendi geçici veritabanını kurar (os.tmpdir; dev.db'ye DOKUNMAZ) ve bitişte siler.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/p17b-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const KOK = resolve(__dirname, "..");
const gecici = mkdtempSync(join(tmpdir(), "sz-p17b-"));
const dbDosya = join(gecici, "p17b.db");
const adim = (s: string) => console.log(`\n== ${s}`);
const reddedildi = async (f: () => Promise<unknown>, parca: string) => {
  try { await f(); } catch (e) { assert.ok(String((e as Error).message).includes(parca), `beklenen hata '${parca}', gelen '${(e as Error).message}'`); return; }
  assert.fail(`hata bekleniyordu: ${parca}`);
};

async function main() {
  adim("Hazırlık: geçici DB (migrate deploy + seed)");
  const env = { ...process.env, DATABASE_URL: `file:${dbDosya}`, KONTROL_OZET_YAZMA: "1" } as Record<string, string | undefined>;
  delete env.NODE_OPTIONS; delete env.TSX_TSCONFIG_PATH;
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env, stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  process.env.BILGI_BANKASI_DIZIN = join(KOK, "docs", "hukuk", "bilgi-bankasi");
  const { db } = await import("../apps/web/src/lib/db");
  const { daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const B = await import("../apps/web/src/lib/veri/bilgi-bankasi");
  const I = await import("../apps/web/src/lib/veri/icra");
  const E = await import("../apps/web/src/lib/veri/adres-etiketi");
  const F = await import("../apps/web/src/lib/veri/ileri-tarihli");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });

  adim("Kilit rakamlar (icra seed bakiyeyi değiştirmez)");
  const daireler = await daireleriGetir();
  assert.equal(daireler.filter((d) => d.gecikmis).length, 16);
  assert.equal(daireler.find((d) => d.id === "B-7")!.borcKurus, 458978);
  const k = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: env as NodeJS.ProcessEnv, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(k.includes("KONTROL TAMAM") && k.includes("120:500879,94/441182,91"));
  console.log("   16 gecikmiş, B-7 458978, 120 net 5969703, kontrol TAMAM");

  adim("F-1: asansör yenileme planı = Tahmin (tahakkuk değil)");
  assert.equal(await db.tahakkuk.count({ where: { siteId: site.id, aciklama: { contains: "Asansör" } } }), 0);
  const m = await F.ileriTarihliMatris({ bitis: "2027-12-31" });
  const asansor = m.satirlar.filter((s) => s.ad?.startsWith("Asansör yenileme"));
  assert.equal(asansor.length, 6 * 48);
  assert.ok(asansor.every((s) => s.kaynak === "TAHMIN" && s.kalem === "DEMIRBAS"));
  assert.equal(asansor.filter((s) => s.donem === "2027-01").length, 48);
  for (const d of ["2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06"]) {
    assert.equal(asansor.filter((s) => s.donem === d).reduce((t, s) => t + s.kalanKurus, 0), 6_000_000, `taksit ${d} toplamı`);
  }
  console.log("   6 taksit x 60.000,00 TL, her taksit 48 daireye arsa payına göre");

  adim("Bilgi bankası (dosya kaynaklı, siteId'siz)");
  const hepsi = B.bilgiBankasiListele();
  assert.ok(hepsi.length >= 15, `15+ madde: ${hepsi.length}`);
  for (const x of hepsi) {
    assert.ok(x.baslik && x.kategori && x.avukataDanisinEsigi.length > 10 && x.ozet, x.slug);
    if (x.durum === "DOGRULANMADI") assert.notEqual(x.danismaSeviyesi, "BILGI", x.slug);
  }
  assert.ok(B.bilgiKategorileri().length >= 4);
  const kmk = B.bilgiBankasiListele({ kategori: "KMK" });
  assert.ok(kmk.length >= 5 && kmk.every((x) => x.kategori === "KMK"));
  const gt = B.bilgiBankasiListele({ arama: "gecikme tazminatı" });
  assert.ok(gt.length >= 1 && gt[0]!.slug === "gecikme-tazminati");
  const etiket = B.bilgiEtiketleri()[0]!;
  assert.ok(B.bilgiBankasiListele({ etiket: etiket.etiket }).length === etiket.adet);
  assert.equal(B.bilgiBankasiListele({ arama: "zzzyokboyle" }).length, 0);
  const madde = B.bilgiMaddesiGetir("devirde-eski-borc-ve-ipotek")!;
  assert.equal(madde.danismaSeviyesi, "AVUKAT_ZORUNLU");
  assert.ok(!madde.metin.includes("TASLAK — AVUKAT ONAYI BEKLİYOR"));
  assert.equal(B.bilgiMaddesiGetir("../../../etc/passwd"), null);
  assert.equal(B.bilgiMaddesiGetir("index"), null);
  assert.equal(B.bilgiMaddesiGetir("olmayan-madde"), null);
  console.log(`   ${hepsi.length} madde, ${B.bilgiKategorileri().length} kategori`);

  adim("İcra dosyası: seed, kalan borç = bakiye motoru, toplamlar, filtre");
  const l = await I.icraDosyalariListele();
  assert.equal(l.satirlar.length, 3);
  for (const s of l.satirlar) {
    assert.equal(s.kalanKurus, daireler.find((d) => d.id === s.daireKod)!.borcKurus, `${s.daireKod} kalan = motor`);
    assert.equal(s.kalanKurus, s.kalanAnaparaKurus + s.kalanTazminatKurus);
    assert.ok(!/\d{10,}/.test(JSON.stringify(s)), "telefon/TCKN benzeri sayı yok");
  }
  assert.equal(l.satirlar.find((s) => s.daireKod === "B-3")!.kalanKurus, 1824133);
  const kalanToplam = l.satirlar.reduce((t, s) => t + s.kalanKurus, 0);
  assert.equal(l.toplamlar.kalanKurus, kalanToplam);
  assert.equal(l.toplamlar.avukatBazli.reduce((t, a) => t + a.kalanKurus, 0), l.toplamlar.kalanKurus, "avukat alt toplamları = toplam");
  assert.equal(l.toplamlar.takipKurus, 1_585_073 + 574_525 + 420_000);
  const bir = (await I.avukatListele()).find((a) => a.ad === "Av. Demo Bir")!;
  const lb = await I.icraDosyalariListele({ avukatId: bir.id });
  assert.equal(lb.satirlar.length, 2);
  assert.ok(lb.satirlar.every((s) => s.avukatAd === "Av. Demo Bir"));
  assert.equal((await I.icraDosyalariListele({ arama: "b-14" })).satirlar.length, 1);
  assert.equal((await I.icraDosyalariListele({ durum: "KAPANDI" })).satirlar.length, 0);

  adim("İcra CRUD: kurallar + denetim izi");
  const denetimOnce = await db.denetimIzi.count({ where: { siteId: site.id, tablo: "IcraDosyasi" } });
  await reddedildi(() => I.icraDosyasiOlustur({ daireKod: "B-3", dosyaNo: "X-1", acilis: "2026-11-01", takipKurus: 100 }), "açık icra dosyası");
  await reddedildi(() => I.icraDosyasiOlustur({ daireKod: "A-2", dosyaNo: "2026/101 Demo İcra", acilis: "2026-11-01", takipKurus: 100 }), "dosya no zaten");
  await reddedildi(() => I.icraDosyasiOlustur({ daireKod: "A-2", dosyaNo: "X-2", acilis: "2026-11-01", takipKurus: 10.5 }), "tamsayı");
  await reddedildi(() => I.icraDosyasiOlustur({ daireKod: "A-2", dosyaNo: "X-2", acilis: "2026-02-30", takipKurus: 100 }), "");
  await reddedildi(() => I.icraDosyasiOlustur({ daireKod: "Z-99", dosyaNo: "X-3", acilis: "2026-11-01", takipKurus: 100 }), "Daire bulunamadı");
  const yeni = await I.icraDosyasiOlustur({ daireKod: "A-2", avukatId: bir.id, dosyaNo: "2026/104 Demo İcra", acilis: "2026-11-20", takipKurus: 250_000 });
  await I.icraDosyasiGuncelle(yeni.id, { takipKurus: 260_000, not: "güncel" });
  await reddedildi(() => I.icraDosyasiGuncelle(yeni.id, { durum: "IPTAL" }), "neden");
  await I.icraDosyasiGuncelle(yeni.id, { durum: "IPTAL" }, "Yanlış daire girildi");
  await reddedildi(() => I.icraDosyasiGuncelle(yeni.id, { not: "x" }), "değiştirilemez");
  assert.equal(await db.icraDosyasi.count({ where: { id: yeni.id } }), 1, "silme yok");
  assert.equal(await db.denetimIzi.count({ where: { siteId: site.id, tablo: "IcraDosyasi" } }) - denetimOnce, 3, "oluştur + güncelle + iptal");
  const lt = await I.icraDosyalariListele();
  assert.equal(lt.toplamlar.acikDosyaSayisi, 3, "iptal dosya toplama girmez");
  assert.equal(lt.toplamlar.durumBazli.IPTAL, 1);
  const av = await I.avukatKaydet({ ad: "Av. Demo Üç" });
  await reddedildi(() => I.avukatKaydet({ ad: "Av. Demo Üç" }), "zaten");
  await I.avukatKaydet({ id: av.id, ad: "Av. Demo Üç", aktif: false });
  await reddedildi(() => I.icraDosyasiGuncelle(lt.satirlar.find((s) => s.daireKod === "B-3")!.id, { avukatId: av.id }), "pasif");

  adim("Tenant izolasyonu");
  const s2 = await db.site.create({ data: { ad: "Başka Site (test)" } });
  const b2 = await db.blok.create({ data: { siteId: s2.id, ad: "A Blok" } });
  const d2 = await db.daire.create({ data: { siteId: s2.id, blokId: b2.id, no: "1", m2: 100, arsaPayi: 1, arsaPayiPayda: 1 } });
  const a2 = await db.avukat.create({ data: { siteId: s2.id, ad: "Av. Yabancı" } });
  const x2 = await db.icraDosyasi.create({ data: { siteId: s2.id, daireId: d2.id, avukatId: a2.id, dosyaNo: "2026/101 Demo İcra", acilis: new Date("2026-01-01"), takipKurus: 1 } });
  assert.ok(!(await I.avukatListele()).some((a) => a.id === a2.id));
  assert.ok(!(await I.icraDosyalariListele()).satirlar.some((s) => s.id === x2.id));
  await reddedildi(() => I.icraDosyasiGuncelle(x2.id, { not: "x" }), "bulunamadı");
  await reddedildi(() => I.icraDosyasiOlustur({ daireKod: "A-2", avukatId: a2.id, dosyaNo: "T-9", acilis: "2026-11-01", takipKurus: 100 }), "Avukat bulunamadı");
  console.log("   başka sitenin avukatı/dosyası görünmez, değiştirilemez");

  adim("Adres etiketi");
  const e = await E.adresEtiketiVerisi();
  assert.equal(e.etiketler.length + e.eksik.length, 48);
  assert.equal(e.yerlesim.sayfaBasinaEtiket, 24);
  assert.equal(e.yerlesim.sayfaSayisi, Math.ceil(e.etiketler.length / 24));
  const e7 = await E.adresEtiketiVerisi({ daireler: ["b-7"] });
  assert.equal(e7.etiketler.length, 1);
  const et = e7.etiketler[0]!;
  assert.equal(et.daireKod, "B-7"); assert.ok(et.ad && et.adres && et.siteAdi);
  assert.deepEqual(Object.keys(et).sort(), ["ad", "adres", "daireKod", "daireSatiri", "siteAdi"], "yalnız ad/adres alanları");
  assert.ok(!/\d{7,}|tckn|telefon|@/i.test(JSON.stringify(e)), "TCKN/telefon/e-posta yok");
  assert.equal((await E.adresEtiketiVerisi({ borclu: true })).etiketler.length + (await E.adresEtiketiVerisi({ borclu: true })).eksik.length, 16);
  assert.equal((await E.adresEtiketiVerisi({ blok: "B" })).etiketler.every((x) => x.daireKod.startsWith("B-")), true);
  await reddedildi(() => E.adresEtiketiVerisi({ daireler: ["Z-99"] }), "bulunamadı");
  const kir = await E.adresEtiketiVerisi({ muhatap: "KIRACI" });
  assert.equal(kir.muhatap, "KIRACI"); assert.equal(kir.etiketler.length + kir.eksik.length, 48);
  assert.ok(kir.eksik.length > 0 && kir.eksik[0]!.neden.includes("kiracı"));
  const c = await E.adresEtiketiCiktiKaydet({ daireler: ["B-7"] }, 1);
  const iz = await db.denetimIzi.findUniqueOrThrow({ where: { id: c.id } });
  assert.ok(iz.siteId === site.id && iz.tablo === "AdresEtiketi" && !iz.sonraki!.includes(et.ad));
  console.log(`   ${e.etiketler.length} etiket, ${e.eksik.length} eksik, ${e.yerlesim.sayfaSayisi} sayfa`);
}

main().then(() => { rmSync(gecici, { recursive: true, force: true }); console.log("\nP1-7b DUMAN TAMAM"); }, (e) => { rmSync(gecici, { recursive: true, force: true }); console.error(e); process.exit(1); });
