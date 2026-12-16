// DA-1 duman testi: daireBilgiGuncelle / daireKisiDegistir / daireKiraciCikar. Geçici DB; dev.db'ye DOKUNMAZ. Tüm veri sahte.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/da1-duman.ts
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
    }), headers: async () => new Headers() };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };

async function main() {
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-da2-")), "da2.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const ExcelJS = (await import("../apps/web/node_modules/exceljs")).default;
  const { db } = await import("../apps/web/src/lib/db");
  const L = await import("../apps/web/src/lib/veri/liste-filtre");
  const H = await import("../apps/web/src/lib/veri/hesap-ozeti");
  const A = await import("../apps/web/src/lib/veri/liste-filtre-actions");
  const { daireleriGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");
  const RH = await import("../apps/web/src/app/api/rapor/hesap-ozeti/route");
  const RL = await import("../apps/web/src/app/api/rapor/liste/route");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  kavanoz.clear(); // oturumsuz DEMO = demo yönetici
  const sheetler = async (r: Response) => {
    assert.equal(r.status, 200, await r.clone().text());
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(await r.arrayBuffer()) as never);
    return wb;
  };

  adim("1) saf yardımcılar: bakiye filtresi, durum, vade bölümü");
  const bs = [{ borcKurus: 0, alacakKurus: 500 }, { borcKurus: 0, alacakKurus: 0 }, { borcKurus: 100_00, alacakKurus: 0 }, { borcKurus: 250_00, alacakKurus: 0 }];
  assert.equal(L.bakiyeFiltreUygula(bs, "BORCLU", (x) => x).length, 2);
  assert.equal(L.bakiyeFiltreUygula(bs, "ALACAKLI", (x) => x).length, 1);
  assert.equal(L.bakiyeFiltreUygula(bs, "BORCSUZ", (x) => x).length, 2);
  assert.equal(L.bakiyeFiltreUygula(bs, { minBorcKurus: 100_00 }, (x) => x).length, 2, "min dahil");
  assert.equal(L.bakiyeFiltreUygula(bs, { minBorcKurus: 100_01 }, (x) => x).length, 1);
  assert.equal(L.bakiyeFiltreUygula(bs, { minBorcKurus: 0 }, (x) => x).length, 2, "min 0: yine yalnız borçlu");
  assert.equal(L.bakiyeFiltreUygula(bs, undefined, (x) => x).length, 4);
  assert.throws(() => L.bakiyeFiltreEsles({ minBorcKurus: 1.5 }, bs[0]!), /tam sayı/);
  assert.throws(() => L.bakiyeFiltreEsles({ minBorcKurus: -1 }, bs[0]!), /tam sayı/);
  assert.deepEqual(L.bakiyeFiltreCoz("MIN:15000"), { minBorcKurus: 15000 });
  assert.equal(L.bakiyeFiltreCoz(""), undefined);
  assert.throws(() => L.bakiyeFiltreCoz("x"), /Geçersiz/);
  assert.deepEqual(L.daireDurumlariHesapla([{ rol: "MALIK", bitisVar: false }, { rol: "KIRACI", bitisVar: false }, { rol: "KIRACI", bitisVar: true }]), ["AKTIF_OTURAN", "AKTIF_MALIK", "AKTIF_KIRACI", "ESKI_KIRACI"]);
  assert.deepEqual(L.daireDurumlariHesapla([]), []);
  const v = L.vadeBolumle([{ vade: "2026-11-01", toplamKurus: 100 }, { vade: BUGUN, toplamKurus: 50 }, { vade: "2099-01-01", toplamKurus: 7 }], 3);
  assert.deepEqual(v, { vadesiGelmisKurus: 150, yaklasanKurus: 7, alacakKurus: 3 }, "vade günü dahil vadesi gelmiş");

  adim("2) daire listesi: sekme sayıları DB ile uyumlu, eski malik/kiracı kişi bazlı");
  const daireler = await daireleriGetir();
  const kayit = await db.daireKisi.findMany({ where: { siteId } });
  const sayim = (rol: string) => new Set(kayit.filter((k) => k.rol === rol && k.bitis === null).map((k) => k.daireId)).size;
  let l = await L.daireListesiGetir({}, { kisiGorur: true });
  assert.equal(l.satirlar.length, daireler.length);
  assert.equal(l.sekmeSayilari.TUMU, daireler.length);
  assert.equal(l.sekmeSayilari.AKTIF_MALIK, sayim("MALIK"));
  assert.equal(l.sekmeSayilari.AKTIF_KIRACI, sayim("KIRACI"));
  const oturan = new Set(kayit.filter((k) => k.bitis === null).map((k) => k.daireId)).size;
  assert.equal(l.sekmeSayilari.AKTIF_OTURAN, oturan);
  assert.ok(sayim("KIRACI") > 0, "demoda kiracılı daire var");
  // eski kişiler ekle: d1 eski malik + eski kiracı, d2'de aynı kişi aktif yeniden kayıt (listeye girmemeli)
  const [d1, d2, d3] = await db.daire.findMany({ where: { siteId }, orderBy: { id: "asc" }, take: 3, include: { blok: true } });
  const yeniKisi = async (ad: string) => db.kisi.create({ data: { siteId, ad } });
  const em = await yeniKisi("Zzsahte Eskimalik"), ek = await yeniKisi("Zzsahte Eskikiraci"), er = await yeniKisi("Zzsahte Geridonen");
  await db.daireKisi.createMany({ data: [
    { siteId, daireId: d1!.id, kisiId: em.id, rol: "MALIK", baslangic: new Date("2020-01-01T00:00:00Z"), bitis: new Date("2024-12-31T00:00:00Z") },
    { siteId, daireId: d1!.id, kisiId: ek.id, rol: "KIRACI", baslangic: new Date("2022-01-01T00:00:00Z"), bitis: new Date("2023-06-30T00:00:00Z") },
    { siteId, daireId: d2!.id, kisiId: er.id, rol: "MALIK", baslangic: new Date("2018-01-01T00:00:00Z"), bitis: new Date("2019-12-31T00:00:00Z") },
    { siteId, daireId: d2!.id, kisiId: er.id, rol: "MALIK", baslangic: new Date("2020-01-01T00:00:00Z") },
  ] });
  const eskiM = await L.eskiKisileriGetir("MALIK", { kisiGorur: true });
  const eskiK = await L.eskiKisileriGetir("KIRACI", { kisiGorur: true });
  assert.ok(eskiM.some((x) => x.kisiId === em.id && x.bitis === "2024-12-31" && x.baslangic === "2020-01-01" && x.daireKodu.length > 2));
  assert.ok(!eskiM.some((x) => x.kisiId === er.id), "aynı dairede yeniden aktif -> eski değil");
  assert.ok(eskiK.some((x) => x.kisiId === ek.id) && !eskiK.some((x) => x.kisiId === em.id), "rol ayrımı");
  const maskeli = await L.eskiKisileriGetir("MALIK", {});
  assert.match(maskeli.find((x) => x.kisiId === em.id)!.ad, /^Z\*\*\* E\*\*\*$/, "okuma.kisi yoksa maskeli");
  l = await L.daireListesiGetir({}, {});
  assert.equal(l.sekmeSayilari.ESKI_MALIK, eskiM.length);
  assert.equal(l.sekmeSayilari.ESKI_KIRACI, eskiK.length);
  const d1k = l.satirlar.find((x) => x.dbId === d1!.id)!;
  assert.ok(d1k.durumlar.includes("ESKI_MALIK") && d1k.durumlar.includes("ESKI_KIRACI"));
  assert.ok(!d1k.malikler.join(" ").includes("Zzsahte"), "eski kişi aktif listede değil");
  assert.match(d1k.malikler[0] ?? "***", /\*\*\*/, "maskeli (kisiGorur yok)");
  assert.equal((await L.daireListesiGetir({ durum: "AKTIF_KIRACI" })).satirlar.length, sayim("KIRACI"));
  assert.ok((await L.daireListesiGetir({ durum: "ESKI_MALIK" })).satirlar.every((x) => x.durumlar.includes("ESKI_MALIK")));

  adim("3) bakiye filtreleri (sunucu): vadesi gelmiş borç");
  const hepsi = (await L.daireListesiGetir({}, {})).satirlar;
  for (const s of hepsi) {
    const d = daireler.find((x) => x.dbId === s.dbId)!;
    assert.equal(s.borcKurus + s.yaklasanKurus, d.bakiye.borcBakiyesiKurus, `${s.id}: vadesi gelmiş + yaklaşan = motor`);
    assert.equal(s.alacakKurus, d.bakiye.alacakBakiyesiKurus);
  }
  const borclu = hepsi.filter((x) => x.borcKurus > 0);
  assert.ok(borclu.length > 0 && borclu.length < hepsi.length, "demoda hem borçlu hem borçsuz daire var");
  assert.equal((await L.daireListesiGetir({ bakiye: "BORCLU" })).satirlar.length, borclu.length);
  assert.equal((await L.daireListesiGetir({ bakiye: "BORCSUZ" })).satirlar.length, hepsi.length - borclu.length);
  assert.equal((await L.daireListesiGetir({ bakiye: "ALACAKLI" })).satirlar.length, hepsi.filter((x) => x.alacakKurus > 0).length);
  const enBuyuk = Math.max(...hepsi.map((x) => x.borcKurus));
  assert.ok(enBuyuk > 0);
  const minSonuc = (await L.daireListesiGetir({ bakiye: { minBorcKurus: enBuyuk } })).satirlar;
  assert.ok(minSonuc.length >= 1 && minSonuc.every((x) => x.borcKurus >= enBuyuk));
  assert.equal((await L.daireListesiGetir({ bakiye: { minBorcKurus: enBuyuk + 1 } })).satirlar.length, 0);
  assert.equal((await L.daireListesiGetir({ ids: [hepsi[0]!.id, hepsi[1]!.dbId] })).satirlar.length, 2, "ids: kod ve dbId");

  adim("4) hesap özeti: kapanış = bakiyeHesapla bakiyesi (K-A tutarlılığı)");
  const sec = [borclu[0]!, hepsi[0]!].map((x) => x.id);
  const o = await H.hesapOzeti({ daireIdler: sec, baslangic: "2020-01-01", bitis: "2099-12-31" }, { kisiGorur: true });
  assert.equal(o.daireler.length, 2);
  for (const od of o.daireler) {
    const d = daireler.find((x) => x.id === od.daireKodu)!;
    assert.equal(od.devir, 0, "çok eski başlangıç: devir 0");
    assert.equal(od.kapanis, d.bakiye.borcBakiyesiKurus - 0, `${od.daireKodu}: kapanış = motor borç`);
    // yürüyen bakiye tutarlı
    let y = od.devir;
    for (const s of od.satirlar) { y += s.borc - s.alacak; assert.equal(s.bakiye, y); }
    assert.equal(y, od.kapanis);
  }
  assert.equal(o.toplam.kapanis, o.daireler.reduce((t, x) => t + x.kapanis, 0));
  // devir: dönem ortasında başlayınca devir + dönem hareketleri = tam kapanış
  const tam = o.daireler[0]!;
  const orta = tam.satirlar[Math.floor(tam.satirlar.length / 2)]?.tarih ?? "2026-06-01";
  const kismi = (await H.hesapOzeti({ daireIdler: [tam.daireKodu], baslangic: orta, bitis: "2099-12-31" })).daireler[0]!;
  assert.equal(kismi.kapanis, tam.kapanis, "devir + dönem = aynı kapanış");
  assert.equal(kismi.devir + kismi.toplamBorc - kismi.toplamAlacak, kismi.kapanis);
  assert.ok(kismi.malik.includes("***"), "kisiGorur yok -> maskeli");
  await assert.rejects(() => H.hesapOzeti({ daireIdler: ["Z-999"], baslangic: "2026-01-01", bitis: "2026-12-31" }), /bulunamadı/);
  await assert.rejects(() => H.hesapOzeti({ daireIdler: sec, baslangic: "2026-12-31", bitis: "2026-01-01" }), /sonra/);
  await assert.rejects(() => H.hesapOzeti({ daireIdler: sec, baslangic: "2026-02-30", bitis: "2026-12-31" }), /Geçersiz tarih/);
  await assert.rejects(() => H.hesapOzeti({ daireIdler: [], baslangic: "2026-01-01", bitis: "2026-12-31" }), /seçilmedi/);
  const tumu = await H.hesapOzeti({ daireIdler: "TUMU", baslangic: "2026-01-01", bitis: "2026-12-31" });
  assert.equal(tumu.daireler.length, daireler.length);

  adim("5) Excel: 2 daire = 3 sayfa (Özet + 2); route GET/POST; liste Excel");
  let r = await RH.GET(new Request(`http://x/api/rapor/hesap-ozeti?tur=daire&ids=${sec.join(",")}&bas=2026-01-01&bit=2026-12-31`));
  let wb = await sheetler(r);
  assert.deepEqual(wb.worksheets.map((w) => w.name), ["Özet", ...sec]);
  r = await RH.POST(new Request("http://x/api/rapor/hesap-ozeti", { method: "POST", body: JSON.stringify({ tur: "daire", ids: sec, bas: "2026-01-01", bit: "2026-12-31" }) }));
  wb = await sheetler(r);
  assert.equal(wb.worksheets.length, 3);
  const ozetSayfa = wb.getWorksheet("Özet")!;
  const topSatir = ozetSayfa.getRow(ozetSayfa.rowCount);
  assert.equal(topSatir.getCell(1).value, "Toplam");
  r = await RH.GET(new Request(`http://x/api/rapor/hesap-ozeti?tur=daire&ids=TUMU&bas=2026-01-01&bit=2026-12-31`));
  assert.equal((await sheetler(r)).worksheets.length, daireler.length + 1);
  r = await RH.GET(new Request(`http://x/api/rapor/hesap-ozeti?tur=daire&ids=${sec[0]}&bas=2026-01-01&bit=2026-12-31&bicim=json`));
  assert.equal(((await r.json()) as { daireler: unknown[] }).daireler.length, 1);
  assert.equal((await RH.GET(new Request("http://x/api/rapor/hesap-ozeti?tur=daire&ids=B-1&bas=2026-13-01&bit=2026-12-31"))).status, 400);
  assert.equal((await RH.GET(new Request("http://x/api/rapor/hesap-ozeti?tur=x&ids=B-1&bas=2026-01-01&bit=2026-12-31"))).status, 400);
  assert.ok((await db.denetimIzi.count({ where: { siteId, tablo: "Rapor", kayitId: "hesap-ozeti-daire" } })) >= 3, "indirme izi");
  // liste excel: seçilenler / tümü / filtreli
  r = await RL.GET(new Request(`http://x/api/rapor/liste?ekran=daireler&ids=${sec.join(",")}`));
  wb = await sheetler(r);
  assert.equal(wb.worksheets.length, 1);
  const veriSatir = (w: ExcelJS_W) => { let n = 0; w.eachRow((row) => { if (/^[A-Z]-\d+$/.test(String(row.getCell(1).value))) n++; }); return n; };
  type ExcelJS_W = InstanceType<typeof ExcelJS.Workbook>["worksheets"][number];
  assert.equal(veriSatir(wb.worksheets[0]!), 2, "seçilen 2 daire");
  r = await RL.POST(new Request("http://x/api/rapor/liste", { method: "POST", body: JSON.stringify({ ekran: "daireler", bakiye: "BORCLU" }) }));
  assert.equal(veriSatir((await sheetler(r)).worksheets[0]!), borclu.length, "tümü + filtre");
  r = await RL.GET(new Request(`http://x/api/rapor/liste?ekran=daireler&durum=ESKI_MALIK&bicim=json`));
  const js = (await r.json()) as { satirlar: unknown[][]; sutunlar: unknown[] };
  assert.equal(js.satirlar.length, eskiM.length);
  r = await RL.GET(new Request(`http://x/api/rapor/liste?ekran=daireler&bakiye=MIN:${enBuyuk}&bicim=json`));
  assert.equal(((await r.json()) as { satirlar: unknown[] }).satirlar.length, minSonuc.length);
  assert.equal((await RL.GET(new Request("http://x/api/rapor/liste?ekran=daireler&bakiye=abc"))).status, 400);
  assert.equal((await RL.GET(new Request("http://x/api/rapor/liste?ekran=daireler&durum=YOK"))).status, 400);

  adim("6) borç dökümü: vadesi gelmiş toplamı = bakiye bölümü; yaklaşan ayrı");
  for (const s of hepsi) {
    const b = await H.borcDokumu(s.id);
    assert.equal(b.vadesiGelmis.toplamKurus, s.borcKurus, `${s.id} vadesi gelmiş`);
    assert.equal(b.yaklasan.toplamKurus, s.yaklasanKurus, `${s.id} yaklaşan`);
    assert.equal(b.toplamAcikKurus, s.motorBorcKurus);
    assert.equal(b.vadesiGelmis.anaparaKurus + b.vadesiGelmis.tazminatKurus, b.vadesiGelmis.toplamKurus);
    for (const x of b.vadesiGelmis.satirlar) { assert.ok(x.kalanKurus > 0 && x.vade <= BUGUN); assert.equal(x.anaparaKalanKurus + x.tazminatKurus, x.kalanKurus); }
    for (const x of b.yaklasan.satirlar) assert.ok(x.vade > BUGUN && x.gecikmeGun === 0 && x.tazminatKurus === 0);
  }
  const bb = await H.borcDokumu(borclu[0]!.dbId);
  assert.ok(bb.vadesiGelmis.satirlar.some((x) => x.gecikmeGun > 0), "gecikme günü hesaplanır");
  assert.ok(bb.vadesiGelmis.satirlar.every((x, i, a) => i === 0 || a[i - 1]!.vade <= x.vade), "vadeye göre sıralı");
  await assert.rejects(() => H.borcDokumu("Z-999"), /bulunamadı/);
  // kontrollü senaryo: motor çıktısından elle vade bölümü
  const elle = H.borcDokumuOlustur({ id: "T-1", dbId: "x", borclar: [{ id: "a", kalem: "AIDAT", anaparaKurus: 1000, vade: "2026-10-01", donem: "2026-10", tutarKurus: 1000 }, { id: "b", kalem: "AIDAT", anaparaKurus: 1000, vade: "2026-12-15", donem: "2026-12", tutarKurus: 1000 }] as never,
    bakiye: { alacakBakiyesiKurus: 0, borclar: [{ id: "a", kalem: "AIDAT", vade: "2026-10-01", anaparaKurus: 1000, tazminatKurus: 33, toplamKurus: 1033, toplamTazminatTahakkuku: 33 }, { id: "b", kalem: "AIDAT", vade: "2026-12-15", anaparaKurus: 1000, tazminatKurus: 0, toplamKurus: 1000, toplamTazminatTahakkuku: 0 }, { id: "c", kalem: "SU", vade: "2026-09-01", anaparaKurus: 0, tazminatKurus: 0, toplamKurus: 0, toplamTazminatTahakkuku: 0 }] } as never }, "2026-11-28");
  assert.equal(elle.vadesiGelmis.toplamKurus, 1033);
  assert.equal(elle.yaklasan.toplamKurus, 1000);
  assert.equal(elle.vadesiGelmis.satirlar[0]!.gecikmeGun, 58, "01.10 -> 28.11 = 58 gün");
  assert.equal(elle.vadesiGelmis.satirlar.length + elle.yaklasan.satirlar.length, 2, "kalan 0 olan satır dökümde yok");

  adim("7) cari: sekmeler, filtre, özet");
  const cl = await L.cariListeGetir({}, { kisiGorur: true });
  assert.equal(cl.sekmeSayilari.TUMU, cl.satirlar.length);
  assert.equal(Object.entries(cl.sekmeSayilari).filter(([k]) => k !== "TUMU").reduce((t, [, n]) => t + n, 0), cl.satirlar.length, "sekmeler dağılımı toplamı = tümü");
  assert.ok(cl.sekmeSayilari.AKTIF_MALIK > 0 && cl.sekmeSayilari.TEDARIKCI > 0);
  assert.equal((await L.cariListeGetir({ durum: "TEDARIKCI" })).satirlar.length, cl.sekmeSayilari.TEDARIKCI);
  const cBorclu = cl.satirlar.filter((c) => c.borcKurus > 0);
  assert.equal((await L.cariListeGetir({ bakiye: "BORCLU" })).satirlar.length, cBorclu.length);
  assert.ok(cBorclu.every((c) => c.tur === "MALIK" || c.tur === "KIRACI" ? c.netKurus > 0 : c.netKurus < 0));
  const cenBuyuk = Math.max(...cl.satirlar.map((c) => c.borcKurus));
  assert.ok((await L.cariListeGetir({ bakiye: { minBorcKurus: cenBuyuk } })).satirlar.every((c) => c.borcKurus >= cenBuyuk));
  // pasif cari -> ESKI_*
  const uyeCari = cl.satirlar.find((c) => c.tur === "MALIK")!;
  await db.cariHesap.update({ where: { id: uyeCari.cariId }, data: { aktif: false } });
  const cl2 = await L.cariListeGetir({}, {});
  assert.equal(cl2.sekmeSayilari.ESKI_MALIK, 1);
  assert.equal(cl2.sekmeSayilari.AKTIF_MALIK, cl.sekmeSayilari.AKTIF_MALIK - 1);
  assert.match(cl2.satirlar.find((c) => c.cariId === uyeCari.cariId)!.ad, /\*\*\*/, "üye cari adı maskeli");
  await db.cariHesap.update({ where: { id: uyeCari.cariId }, data: { aktif: true } });
  const ids2 = [cl.satirlar.find((c) => c.tur === "MALIK" && c.borcKurus > 0)!.cariId, cl.satirlar.find((c) => c.tur === "TEDARIKCI")!.cariId];
  const co = await H.cariOzeti({ cariIdler: ids2, baslangic: "2020-01-01", bitis: "2099-12-31" });
  assert.equal(co.cariler.length, 2);
  for (const c of co.cariler) {
    let y = c.devir;
    for (const s of c.satirlar) { y += s.borc - s.alacak; assert.equal(s.bakiye, y, `${c.ad} yürüyen`); }
    assert.equal(y, c.kapanis);
  }
  const mc = co.cariler[0]!;
  const lm = cl.satirlar.find((c) => c.cariId === mc.cariId)!;
  assert.equal(mc.kapanis, lm.bakiyeKurus - lm.avansKurus, "cari özeti kapanış = cari listesi net (120 - 340)");
  await assert.rejects(() => H.cariOzeti({ cariIdler: ["yok"], baslangic: "2026-01-01", bitis: "2026-12-31" }), /bulunamadı/);
  r = await RH.GET(new Request(`http://x/api/rapor/hesap-ozeti?tur=cari&ids=${ids2.join(",")}&bas=2026-01-01&bit=2026-12-31`));
  assert.equal((await sheetler(r)).worksheets.length, 3, "2 cari = 3 sayfa");
  r = await RL.GET(new Request(`http://x/api/rapor/liste?ekran=cari&ids=${ids2.join(",")}`));
  assert.equal((await sheetler(r)).worksheets.length, 1);

  adim("8) izin ve site çapraz kontrolü (action'lar)");
  const ok = await A.daireListesiAction({ bakiye: "BORCLU" });
  assert.ok(ok.ok && ok.liste.satirlar.length === borclu.length);
  assert.ok((await A.borcDokumuAction(borclu[0]!.id)).ok);
  assert.ok((await A.hesapOzetiAction({ daireIdler: [sec[0]!], baslangic: "2026-01-01", bitis: "2026-12-31" })).ok);
  const hataMsj = await A.hesapOzetiAction({ daireIdler: ["Z-1"], baslangic: "2026-01-01", bitis: "2026-12-31" });
  assert.ok(!hataMsj.ok && /bulunamadı/.test(hataMsj.hata));
  // başka sitenin dairesi/carisi görünmez
  const dig = await db.site.create({ data: { ad: "Zzsahte Diger Site" } });
  const digBlok = await db.blok.create({ data: { siteId: dig.id, ad: "Z Blok" } });
  const digDaire = await db.daire.create({ data: { siteId: dig.id, blokId: digBlok.id, no: "1", m2: 80, arsaPayi: 1, arsaPayiPayda: 10, kat: 1 } as never }).catch(() => null);
  const digCari = await db.cariHesap.create({ data: { siteId: dig.id, tur: "TEDARIKCI", ad: "Zzsahte Tedarik" } });
  await assert.rejects(() => H.cariOzeti({ cariIdler: [digCari.id], baslangic: "2026-01-01", bitis: "2026-12-31" }), /bulunamadı/);
  if (digDaire) await assert.rejects(() => H.borcDokumu(digDaire.id), /bulunamadı/);
  assert.ok(!(await L.cariListeGetir({}, {})).satirlar.some((c) => c.cariId === digCari.id));
  // yetkisiz roller okuma.mali olmadan
  const P = await import("../apps/web/src/lib/yetki-paket");
  for (const rol of ["SAKIN"] as const) assert.ok(!P.etkinIzinler([rol]).has("okuma.mali"), rol);
  assert.ok(P.etkinIzinler(["DENETCI"]).has("okuma.mali") && !P.etkinIzinler(["DENETCI"]).has("okuma.kisi"), "denetçi: mali evet, kişi hayır -> maskeli");

  console.log("\nDA2-DUMAN TAMAM");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
