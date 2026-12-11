// Gider grubu duman testi: pilot kurulumlu (seed'siz) DB'de gider akışı. dev.db'ye DOKUNMAZ.
// A) pilotKur sonrası varsayılan gider grupları var -> tedarikçi + gider + grup atama + ödeme + defter dengesi.
// B) Eski (grupsuz) site simülasyonu: gruplar silinir, 20261207160000 migration'ı çalışır -> gruplar gelir; ikinci çalışma değişmez, ezmez.
// C) Özel grup ekleme (giderGrubuEkle) + mükerrer ad reddi. D) Boş pilot sitede diğer sayfa verileri (borç/tahsilat/kasa/banka) çökmez.
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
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
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (s: string) => console.log(`\n== ${s}`);

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "pilot-gider-"));
  const dbDosya = join(dizin, "sitezeka.db");
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "pilot-gider-gizli-anahtar-0123456789", ERISIM_SIFRE: "erisim-sifresi-1" });
  delete process.env.DEMO_BUGUN;
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    assert.equal(m.status, 0, m.stdout + m.stderr);
    const { PrismaClient } = await import("@prisma/client");
    const { pilotKur } = await import("./pilot-kur");
    const { giderAgaciSatirlari } = await import("../packages/muhasebe/src/index");
    const ham = new PrismaClient({ datasourceUrl: `file:${dbDosya}` });

    adim("A. pilotKur: varsayılan gider grupları");
    const k = await pilotKur(ham, { siteAdi: "Gider Duman Sitesi", il: "Ankara", ilce: "Çankaya", bloklar: [4], aidatTL: "1000,00", yoneticiAd: "Test Yönetici", yoneticiTel: "05550009911" });
    const gr = await ham.giderGrubu.findMany({ where: { siteId: k.siteId } });
    assert.equal(gr.length, giderAgaciSatirlari().length, "GD-1: varsayılan iki seviyeli ağaç (ana + alt gruplar)");
    assert.equal(gr.find((x) => x.kod === "ENERJI.ELEKTRIK")!.hesapKod, "720");
    assert.equal(gr.find((x) => x.kod === "ENERJI.ELEKTRIK")!.kalemKodu, "ELEKTRIK");
    for (const g of gr) assert.ok(await ham.hesap.findFirst({ where: { siteId: k.siteId, kod: g.hesapKod } }), `${g.ad}: ${g.hesapKod} hesap planında olmalı`);

    const O = await import("../apps/web/src/lib/oturum");
    assert.ok(await O.oturumAc(k.yoneticiId));
    const GA = await import("../apps/web/src/lib/veri/gider-actions");
    const g1 = await GA.giderGruplari();
    assert.ok(g1.ok && g1.gruplar.length === giderAgaciSatirlari().length);
    const elk = g1.gruplar.find((x) => x.kod === "ENERJI.ELEKTRIK")!;
    const tem = g1.gruplar.find((x) => x.kod === "HIZMET.TEMIZLIK")!;

    adim("A2. Tedarikçi + grup atama + gider + ödeme");
    const t = await GA.tedarikciEkle({ ad: "Test Elektrik A.S.", tur: "FIRMA" }); // grupsuz
    assert.ok(t.ok, JSON.stringify(t));
    assert.equal(t.tedarikci.giderGrubuId, null);
    const gs = await GA.giderKaydet({ aciklama: "Duman testi gideri", tedarikciId: t.tedarikci.id, giderGrubuId: elk.id, tutarKurus: 123456, tarih: "2026-12-01", vade: "2026-12-20", belgeNo: "F-1" });
    assert.ok(gs.ok, JSON.stringify(gs));
    const gdb = await ham.gider.findUniqueOrThrow({ where: { id: gs.sonuc.giderId } });
    assert.equal(gdb.giderGrubuId, elk.id, "gidere grup atanmış");
    assert.equal(gdb.tutarKurus, 123456);
    const t2 = await GA.tedarikciEkle({ ad: "Test Temizlik Ltd.", tur: "FIRMA", giderGrubuId: tem.id });
    assert.ok(t2.ok && t2.tedarikci.giderGrubuAd === "Temizlik");
    const kasa = await ham.kasaHesap.findFirstOrThrow({ where: { siteId: k.siteId } });
    const od = await GA.giderOde({ giderId: gs.sonuc.giderId, tutarKurus: 100000, kasaId: kasa.id, tarih: "2026-12-05" });
    assert.ok(od.ok, JSON.stringify(od));
    assert.equal(od.sonuc.kalanKurus, 23456);
    const lst = await GA.odenecekler();
    assert.ok(lst.ok && lst.liste.satirlar.some((s) => s.giderGrubu === "Elektrik (ortak alan)" && s.anaGrup === "Enerji ve abonelik"));
    const satirlar = await ham.yevmiyeSatir.findMany({ where: { siteId: k.siteId } });
    assert.equal(satirlar.reduce((a, s) => a + s.borcKurus, 0), satirlar.reduce((a, s) => a + s.alacakKurus, 0), "defter dengeli");
    assert.ok(await ham.denetimIzi.count({ where: { siteId: k.siteId, tablo: "Tedarikci" } }) >= 2);

    adim("C. Özel grup ekleme + mükerrer ad");
    const yg = await GA.giderGrubuEkle({ ad: "Havuz bakımı", ustGrupId: elk.ustGrupId! });
    assert.ok(yg.ok, JSON.stringify(yg)); assert.equal(yg.grup.hesapKod, "720", "alt grup ana grubun hesabını devralır");
    assert.equal((await GA.giderGrubuEkle({ ad: "havuz bakımı", ustGrupId: elk.ustGrupId! })).ok, false);
    assert.equal((await GA.giderGrubuEkle({ ad: "x", ustGrupId: elk.ustGrupId! })).ok, false);
    assert.equal((await GA.giderGrubuEkle({ ad: "Ana grup alt grupsuz" })).ok, false, "ana grup ilk alt grupla açılır");
    assert.ok(await ham.denetimIzi.findFirst({ where: { siteId: k.siteId, tablo: "GiderGrubu" } }));

    adim("B. Eski site: gruplar yok -> migration doldurur, ezmez, tekrarında değişmez");
    await ham.gider.updateMany({ where: { siteId: k.siteId }, data: { giderGrubuId: null } });
    await ham.tedarikci.updateMany({ where: { siteId: k.siteId }, data: { giderGrubuId: null } });
    await ham.giderGrubu.deleteMany({ where: { siteId: k.siteId } });
    const ikinci = await ham.site.create({ data: { ad: "Eski Site 2" } });
    await ham.giderGrubu.create({ data: { siteId: ikinci.id, ad: "Su", hesapKod: "720", kalemKodu: "SU" } }); // önceden var: çift olmamalı
    const sql = readFileSync(join(KOK, "prisma/migrations/20261207160000_gider_grubu_baslangic/migration.sql"), "utf8");
    const calistir = async () => { for (const s of sql.split(";\n").map((x) => x.replace(/^--.*$/gm, "").trim()).filter(Boolean)) await ham.$executeRawUnsafe(s); };
    await calistir();
    assert.equal(await ham.giderGrubu.count({ where: { siteId: k.siteId } }), 14);
    assert.equal(await ham.giderGrubu.count({ where: { siteId: ikinci.id } }), 14, "her siteId için; var olan Su çiftlenmedi");
    assert.equal((await ham.giderGrubu.findFirstOrThrow({ where: { siteId: k.siteId, ad: "Doğalgaz" } })).kalemKodu, "DOGALGAZ");
    await ham.giderGrubu.updateMany({ where: { siteId: k.siteId, ad: "Vergi" }, data: { hesapKod: "799" } });
    await calistir();
    assert.equal(await ham.giderGrubu.count(), 28);
    assert.equal((await ham.giderGrubu.findFirstOrThrow({ where: { siteId: k.siteId, ad: "Vergi" } })).hesapKod, "799", "var olan ezilmez");
    const yeni = (await GA.giderGruplari());
    assert.ok(yeni.ok && yeni.gruplar.length === 14);

    adim("D. Boş pilot sitede sayfa verileri çökmez");
    const KS = await import("../apps/web/src/lib/veri/kasa");
    const BK = await import("../apps/web/src/lib/veri/banka");
    const DR = await import("../apps/web/src/lib/veri/daireler");
    const BO = await import("../apps/web/src/lib/veri/borclandirma");
    const kh = await KS.kasaHesaplari();
    assert.ok(kh.hesaplar.length >= 1);
    const bv = await BK.bankaVeriGetir();
    assert.equal(bv.satirlar.length, 0);
    assert.ok((await DR.daireleriGetir()).length === 4);
    await BO.islemGecmisi();
    const onz = await BO.borclandirmaOnizle({ tur: "AIDAT", donem: "2026-12", vade: "2026-12-15", yontem: "SABIT", tutarKurus: 100000, hedef: "TUMU", aciklama: "Aralık aidatı", sorumlu: "MALIK" } as never, "2026-12-07");
    assert.equal(onz.daireSayisi, 4);
    const uy = await BO.borclandirmaUygula(onz, "2026-12-07");
    assert.ok(uy, "borçlandırma uygulandı");
    const TH = await import("../apps/web/src/lib/veri/tahsilat");
    const ts = await TH.tahsilatKaydet({ daireKod: "A-1", tutarKurus: 100000, tarih: "2026-12-07", kasaId: kasa.id, odeyenSifat: "MALIK" }, "2026-12-07");
    assert.ok(ts);
    await TH.makbuzListesi();
    console.log("\nTAMAM: pilot-gider-duman");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
