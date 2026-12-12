// GD-1 duman testi: gider grup / alt grup ağacı + fatura türü = alt grup. dev.db'ye DOKUNMAZ (geçici DB).
// A) Yeni kurulumda ağaç. B) Eski 14 düz grup -> migration (20261208170100_gd1_veri) eşler; id/kalem/hesap korunur; özel grup 'Diğer' altına; idempotent; çoklu site.
// C) Alt grupla gider, ana grup reddi, özel alt/ana grup, yeniden adlandırma, pasifleştirme (eski kayıt görünür), süzgeç, denetim izi, siteId.
// D) Fatura: eski tür (ELEKTRIK) alt gruba eşlenir, alt grup seçimi, pasif alt grup reddi. E) Defter dengeli.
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
const sqlParcala = (dosya: string) => readFileSync(join(KOK, "prisma/migrations", dosya, "migration.sql"), "utf8").split(";\n").map((x) => x.replace(/^--.*$/gm, "").trim()).filter(Boolean);

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "gd1-"));
  const dbDosya = join(dizin, "sitezeka.db");
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "gd1-gizli-anahtar-0123456789", ERISIM_SIFRE: "erisim-sifresi-1" });
  delete process.env.DEMO_BUGUN;
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    assert.equal(m.status, 0, m.stdout + m.stderr);
    const { PrismaClient } = await import("@prisma/client");
    const { pilotKur } = await import("./pilot-kur");
    const { giderAgaciSatirlari, ESKI_GRUP_KODU, VARSAYILAN_GIDER_GRUPLARI } = await import("../packages/muhasebe/src/index");
    const ham = new PrismaClient({ datasourceUrl: `file:${dbDosya}` });
    const AGAC = giderAgaciSatirlari();

    adim("A. Yeni kurulumda varsayılan ağaç");
    const k = await pilotKur(ham, { siteAdi: "GD1 Sitesi", il: "Ankara", ilce: "Çankaya", bloklar: [4], aidatTL: "1000,00", yoneticiAd: "Test Yönetici", yoneticiTel: "05550009922" });
    let gr = await ham.giderGrubu.findMany({ where: { siteId: k.siteId } });
    assert.equal(gr.length, AGAC.length);
    assert.equal(gr.filter((g) => !g.ustGrupId).length, 9, "9 ana grup");
    for (const g of gr.filter((x) => x.ustGrupId)) assert.ok(gr.find((x) => x.id === g.ustGrupId && !x.ustGrupId), `${g.ad}: üstü ana grup`);
    for (const g of gr) assert.ok(await ham.hesap.findFirst({ where: { siteId: k.siteId, kod: g.hesapKod } }), `${g.ad}: ${g.hesapKod} hesap planında`);
    assert.ok(gr.every((g) => g.aktif));
    assert.equal(gr.filter((g) => g.ustGrupId && g.ustGrupId === gr.find((x) => x.kod === "ANA.PERSONEL")!.id).length, 8);

    adim("B. Eski 14 düz grup -> migration eşler (çoklu site, idempotent)");
    // Eski durum simülasyonu: ağacı sil, 20261207160000 (eski 14 grup) çalıştır.
    await ham.giderGrubu.deleteMany({ where: { siteId: k.siteId } });
    const ikinci = await ham.site.create({ data: { ad: "Eski Site 2" } });
    for (const s of sqlParcala("20261207160000_gider_grubu_baslangic")) await ham.$executeRawUnsafe(s);
    // Eski gruplarda ek durum: Vergi hesabı özelleştirilmiş, özel grup, gider + tedarikçi eski gruplara bağlı.
    await ham.giderGrubu.updateMany({ where: { siteId: k.siteId, ad: "Vergi" }, data: { hesapKod: "799" } });
    const ozel = await ham.giderGrubu.create({ data: { siteId: k.siteId, ad: "Peyzaj eski özel", hesapKod: "731" } });
    const leg = async (ad: string) => ham.giderGrubu.findFirstOrThrow({ where: { siteId: k.siteId, ad } });
    const eskiElk = await leg("Elektrik"); const eskiPer = await leg("Personel"); const eskiDiger = await leg("Diğer");
    const kElk = await ham.kalem.findFirstOrThrow({ where: { siteId: k.siteId, kod: "ELEKTRIK" } });
    const eskiGider = await ham.gider.create({ data: { siteId: k.siteId, kalemId: kElk.id, tedarikci: "Eski Elektrik", donem: "2026-10", tutarKurus: 500000, giderGrubuId: eskiElk.id, durum: "ONAYLI" } });
    const eskiGider2 = await ham.gider.create({ data: { siteId: k.siteId, kalemId: kElk.id, tedarikci: "Eski Özel", donem: "2026-10", tutarKurus: 100000, giderGrubuId: ozel.id, durum: "ONAYLI" } });
    assert.equal(await ham.giderGrubu.count({ where: { siteId: ikinci.id } }), 14);
    const veriSql = sqlParcala("20261208170100_gd1_veri");
    const calistir = async () => { for (const s of veriSql) await ham.$executeRawUnsafe(s); };
    await calistir();
    for (const siteId of [k.siteId, ikinci.id]) {
      const l = await ham.giderGrubu.findMany({ where: { siteId } });
      const beklenen = AGAC.length + (siteId === k.siteId ? 1 : 0);
      assert.equal(l.length, beklenen, `site ${siteId === k.siteId ? "1" : "2"}: ağaç tamam, çift yok`);
      assert.equal(new Set(l.map((x) => x.ad)).size, l.length, "ad benzersiz");
      for (const [eskiAd, kod] of Object.entries(ESKI_GRUP_KODU)) {
        const x = l.find((y) => y.kod === kod)!;
        assert.ok(x && x.ustGrupId, `${eskiAd} -> ${kod} alt grup`);
        assert.equal(l.find((y) => y.id === x.ustGrupId)!.ustGrupId, null);
      }
      assert.equal(l.filter((x) => !x.ustGrupId).length, 9);
    }
    // id, kalem, hesap korunur; ad yenilenir; gider bağı bozulmaz
    const elkSon = await ham.giderGrubu.findUniqueOrThrow({ where: { id: eskiElk.id } });
    assert.equal(elkSon.kod, "ENERJI.ELEKTRIK"); assert.equal(elkSon.ad, "Elektrik (ortak alan)"); assert.equal(elkSon.kalemKodu, "ELEKTRIK"); assert.equal(elkSon.hesapKod, "720");
    assert.equal((await ham.giderGrubu.findUniqueOrThrow({ where: { id: eskiPer.id } })).ad, "Maaş");
    assert.equal((await ham.giderGrubu.findUniqueOrThrow({ where: { id: eskiDiger.id } })).kod, "DIGER.DIGER");
    assert.equal((await ham.giderGrubu.findFirstOrThrow({ where: { siteId: k.siteId, kod: "SIGORTA.VERGI" } })).hesapKod, "799", "var olan hesap kodu ezilmez");
    assert.equal((await ham.gider.findUniqueOrThrow({ where: { id: eskiGider.id } })).giderGrubuId, eskiElk.id);
    assert.equal(VARSAYILAN_GIDER_GRUPLARI.length, 14);
    const ozelSon = await ham.giderGrubu.findUniqueOrThrow({ where: { id: ozel.id } });
    assert.equal(ozelSon.kod, null); assert.equal(ozelSon.ustGrupId, (await ham.giderGrubu.findFirstOrThrow({ where: { siteId: k.siteId, kod: "ANA.DIGER" } })).id, "özel grup 'Diğer' ana grubunun altında");
    assert.equal((await ham.gider.findUniqueOrThrow({ where: { id: eskiGider2.id } })).giderGrubuId, ozel.id);
    const once = await ham.giderGrubu.findMany({ orderBy: { id: "asc" } });
    await calistir();
    const sonra = await ham.giderGrubu.findMany({ orderBy: { id: "asc" } });
    assert.deepEqual(sonra, once, "ikinci çalıştırma hiçbir şeyi değiştirmez");

    adim("C. Alt grupla gider, özel grup, adlandırma, pasifleştirme, süzgeç");
    const O = await import("../apps/web/src/lib/oturum");
    assert.ok(await O.oturumAc(k.yoneticiId));
    const GA = await import("../apps/web/src/lib/veri/gider-actions");
    const g1 = await GA.giderGruplari(); assert.ok(g1.ok);
    const bul = (kod: string) => g1.gruplar.find((x) => x.kod === kod)!;
    const su = bul("ENERJI.SU"); const enerji = g1.gruplar.find((x) => x.kod === "ANA.ENERJI")!;
    assert.equal(su.anaGrupAd, "Enerji ve abonelik");
    assert.equal(g1.gruplar.find((x) => x.id === eskiElk.id)!.kullanimSayisi, 1);
    const t = await GA.tedarikciEkle({ ad: "GD1 Su İdaresi", tur: "FIRMA", giderGrubuId: su.id }); assert.ok(t.ok, JSON.stringify(t));
    const kayit = await GA.giderKaydet({ aciklama: "Duman testi gideri", tedarikciId: t.tedarikci.id, giderGrubuId: su.id, tutarKurus: 250000, tarih: "2026-12-01", vade: "2026-12-20", belgeNo: "GD1-1" });
    assert.ok(kayit.ok, JSON.stringify(kayit));
    const gsu = await ham.gider.findUniqueOrThrow({ where: { id: kayit.sonuc.giderId }, include: { kalem: true } });
    assert.equal(gsu.giderGrubuId, su.id); assert.equal(gsu.kalem.kod, "SU"); assert.equal(gsu.siteId, k.siteId);
    const ana = await GA.giderKaydet({ aciklama: "Duman testi gideri", tedarikciId: t.tedarikci.id, giderGrubuId: enerji.id, tutarKurus: 100, tarih: "2026-12-01", vade: "2026-12-20", belgeNo: "GD1-ANA" });
    assert.ok(!ana.ok && /alt grup/i.test(ana.hata), "ana gruba doğrudan gider yazılamaz");
    assert.ok(!(await GA.tedarikciEkle({ ad: "GD1 Ana grup tedarikçi", tur: "FIRMA", giderGrubuId: enerji.id })).ok);

    // Özel alt grup (ana grubun hesabını devralır) + özel ana grup (ilk alt grupla)
    const yAlt = await GA.giderGrubuEkle({ ad: "Havuz bakımı", ustGrupId: bul("ANA.BAKIM").id });
    assert.ok(yAlt.ok, JSON.stringify(yAlt)); assert.equal(yAlt.grup.hesapKod, "730"); assert.equal(yAlt.grup.anaGrupAd, "Bakım ve onarım"); assert.equal(yAlt.grup.kod, null);
    assert.ok(!(await GA.giderGrubuEkle({ ad: "HAVUZ BAKIMI", ustGrupId: bul("ANA.BAKIM").id })).ok, "mükerrer ad (tr büyük/küçük)");
    assert.ok(!(await GA.giderGrubuEkle({ ad: "x", ustGrupId: bul("ANA.BAKIM").id })).ok);
    assert.ok(!(await GA.giderGrubuEkle({ ad: "Alt altı", ustGrupId: yAlt.grup.id })).ok, "üç seviye yok");
    assert.ok(!(await GA.giderGrubuEkle({ ad: "Yeni ana", altAd: "" })).ok, "ana grup alt grupsuz açılmaz");
    const yAna = await GA.giderGrubuEkle({ ad: "Sosyal tesis", altAd: "Havuz işletme", hesapKod: "731" });
    assert.ok(yAna.ok, JSON.stringify(yAna)); assert.equal(yAna.grup.hesapKod, "731"); assert.equal(yAna.grup.anaGrupAd, "Sosyal tesis");
    const yOzel = await GA.giderKaydet({ aciklama: "Duman testi gideri", tedarikciId: t.tedarikci.id, giderGrubuId: yAna.grup.id, tutarKurus: 70000, tarih: "2026-12-02", vade: "2026-12-25", belgeNo: "GD1-OZEL" });
    assert.ok(yOzel.ok, JSON.stringify(yOzel));
    const fOzel = await ham.yevmiyeSatir.findFirst({ where: { siteId: k.siteId, fisId: yOzel.sonuc.fisId, hesapKod: "731" } });
    assert.ok(fOzel && fOzel.borcKurus === 70000, "özel alt grubun 7xx hesabına yazıldı");

    // Yeniden adlandırma
    const ad1 = await GA.giderGrubuAdlandir({ id: yAlt.grup.id, ad: "Havuz ve süs havuzu bakımı" });
    assert.ok(ad1.ok && ad1.grup.ad === "Havuz ve süs havuzu bakımı");
    assert.ok(!(await GA.giderGrubuAdlandir({ id: yAlt.grup.id, ad: "Tesisat" })).ok, "başka grubun adına dönüştürülemez");
    const adIz = await ham.denetimIzi.findFirstOrThrow({ where: { siteId: k.siteId, tablo: "GiderGrubu", kayitId: yAlt.grup.id, islem: "DUZELT" } });
    assert.equal(JSON.parse(adIz.onceki!).ad, "Havuz bakımı");

    // Pasifleştirme: yeni girişte seçilemez, eski kayıt listede görünmeye devam eder; geri açılır
    const pas = await GA.giderGrubuDurum({ id: su.id, aktif: false }); assert.ok(pas.ok && !pas.grup.aktif);
    const reddet = await GA.giderKaydet({ aciklama: "Duman testi gideri", tedarikciId: t.tedarikci.id, giderGrubuId: su.id, tutarKurus: 100, tarih: "2026-12-03", vade: "2026-12-20", belgeNo: "GD1-PAS" });
    assert.ok(!reddet.ok && /pasif/.test(reddet.hata));
    assert.ok(!(await GA.tedarikciEkle({ ad: "GD1 Pasif grup tedarikçi", tur: "FIRMA", giderGrubuId: su.id })).ok);
    const lst = await GA.odenecekler(); assert.ok(lst.ok);
    const suSatir = lst.liste.satirlar.find((s) => s.giderId === kayit.sonuc.giderId);
    assert.ok(suSatir && suSatir.giderGrubu === "Su" && suSatir.anaGrup === "Enerji ve abonelik", "pasif alt grubu kullanan eski kayıt görünür");
    const pasAna = await GA.giderGrubuDurum({ id: enerji.id, aktif: false }); assert.ok(pasAna.ok);
    assert.ok(!(await GA.giderKaydet({ aciklama: "Duman testi gideri", tedarikciId: t.tedarikci.id, giderGrubuId: bul("ENERJI.DOGALGAZ").id, tutarKurus: 100, tarih: "2026-12-03", vade: "2026-12-20" })).ok, "pasif ana grubun altı seçilemez");
    assert.ok((await GA.giderGrubuDurum({ id: enerji.id, aktif: true })).ok); assert.ok((await GA.giderGrubuDurum({ id: su.id, aktif: true })).ok);
    assert.ok((await GA.giderKaydet({ aciklama: "Duman testi gideri", tedarikciId: t.tedarikci.id, giderGrubuId: su.id, tutarKurus: 100, tarih: "2026-12-03", vade: "2026-12-20", belgeNo: "GD1-AKTIF" })).ok, "yeniden etkinleştirilince seçilir");

    // Süzgeç: ana grup = altındaki tümü; alt grup = yalnız o
    const fAna = await GA.odenecekler({ giderGrubuId: enerji.id }); assert.ok(fAna.ok);
    assert.ok(fAna.liste.satirlar.length >= 2 && fAna.liste.satirlar.every((s) => s.anaGrup === "Enerji ve abonelik"));
    const fAlt = await GA.odenecekler({ giderGrubuId: yAna.grup.id }); assert.ok(fAlt.ok);
    assert.equal(fAlt.liste.satirlar.length, 1); assert.equal(fAlt.liste.satirlar[0]!.giderGrubu, "Havuz işletme");
    assert.equal((await GA.odenecekler({ giderGrubuId: "yok" })) .ok && (await GA.odenecekler({ giderGrubuId: "yok" })).liste.satirlar.length, 0);

    // siteId: ikinci siteye hiçbir şey sızmadı; denetim izi var
    assert.equal(await ham.giderGrubu.count({ where: { siteId: ikinci.id } }), AGAC.length);
    assert.ok(await ham.denetimIzi.count({ where: { siteId: k.siteId, tablo: "GiderGrubu", islem: "OLUSTUR" } }) >= 3);
    assert.ok(await ham.denetimIzi.count({ where: { siteId: k.siteId, tablo: "GiderGrubu", islem: "DUZELT" } }) >= 5);
    assert.equal(await ham.denetimIzi.count({ where: { siteId: ikinci.id } }), 0);

    adim("D. Fatura türü = alt grup (eski tür eşlemesi, alt grup, pasif reddi)");
    // Pilot kurulumunda arsa payı girilmemiş olabilir (0): fatura önizlemesi iki anahtarı da hesaplar; test için pay girilir.
    await ham.daire.updateMany({ where: { siteId: k.siteId }, data: { arsaPayi: 25, arsaPayiPayda: 100 } });
    const FA = await import("../apps/web/src/app/(yonetici)/faturalar/actions");
    const form = (tur: string, no: string) => ({ tedarikci: `GD1 Fatura ${no}`, faturaTuru: tur, donemBaslangic: "2026-11-01", donemBitis: "2026-11-30", sonOdemeTarihi: "2026-12-28", tutar: "1.200,00", aboneNo: `AB-${no}` });
    const f1 = await FA.faturaOnayla(form("ELEKTRIK", "1"), "ESIT", "Elle girildi", {});
    assert.ok(f1.tamam, JSON.stringify(f1));
    const gf1 = await ham.gider.findFirstOrThrow({ where: { siteId: k.siteId, tedarikci: "GD1 Fatura 1" }, include: { kalem: true } });
    assert.equal(gf1.giderGrubuId, bul("ENERJI.ELEKTRIK").id, "eski ELEKTRIK -> Elektrik (ortak alan) alt grubu"); assert.equal(gf1.kalem.kod, "ELEKTRIK"); assert.ok(gf1.fisId, "muhasebeye bağlandı");
    const f2 = await FA.faturaOnayla(form(bul("BAKIM.ASANSOR").id, "2"), "ESIT", "Elle girildi", {});
    assert.ok(f2.tamam, JSON.stringify(f2));
    const gf2 = await ham.gider.findFirstOrThrow({ where: { siteId: k.siteId, tedarikci: "GD1 Fatura 2" }, include: { kalem: true } });
    assert.equal(gf2.giderGrubuId, bul("BAKIM.ASANSOR").id); assert.equal(gf2.kalem.kod, "DIGER");
    const fis2 = await ham.yevmiyeSatir.findFirst({ where: { siteId: k.siteId, fisId: gf2.fisId!, hesapKod: "730" } });
    assert.ok(fis2 && fis2.borcKurus === 120000, "alt grubun 730 hesabına yazıldı");
    const f3 = await FA.faturaOnayla(form("DOGALGAZ", "3"), "ESIT", "Elle girildi", {});
    assert.ok(f3.tamam, JSON.stringify(f3));
    await GA.giderGrubuDurum({ id: bul("BAKIM.ASANSOR").id, aktif: false });
    const f4 = await FA.faturaOnayla(form(bul("BAKIM.ASANSOR").id, "4"), "ESIT", "Elle girildi", {});
    assert.ok(!f4.tamam && /pasif/.test(f4.mesaj), JSON.stringify(f4));
    const f5 = await FA.faturaOnayla(form("", "5"), "ESIT", "Elle girildi", {}); assert.ok(!f5.tamam);
    const f6 = await FA.faturaOnayla(form(bul("ANA.BAKIM").id, "6"), "ESIT", "Elle girildi", {}); assert.ok(!f6.tamam, "ana grup fatura türü olamaz");
    await GA.giderGrubuDurum({ id: bul("BAKIM.ASANSOR").id, aktif: true });

    adim("GA-1. Açıklama zorunlu");
    for (const bos of ["", "   ", "ab", " a "]) {
      const r = await GA.giderKaydet({ aciklama: bos, tedarikciId: t.tedarikci.id, giderGrubuId: su.id, tutarKurus: 100, tarih: "2026-12-01", vade: "2026-12-20", belgeNo: `GA1-${bos.length}` });
      assert.ok(!r.ok && r.hata === "Açıklama yazılmadan gider kaydedilemez.", `boş/kısa açıklama reddedilir: ${JSON.stringify(r)}`);
    }
    const aciksiz = await GA.giderKaydet({ tedarikciId: t.tedarikci.id, giderGrubuId: su.id, tutarKurus: 100, tarih: "2026-12-01", vade: "2026-12-20" } as never);
    assert.ok(!aciksiz.ok, "aciklama alanı hiç yoksa reddedilir");
    const ga1 = await GA.giderKaydet({ aciklama: "Aralık su faturası", tedarikciId: t.tedarikci.id, giderGrubuId: su.id, tutarKurus: 100, tarih: "2026-12-01", vade: "2026-12-20", belgeNo: "GA1-OK" });
    assert.ok(ga1.ok, JSON.stringify(ga1));
    // GA-2: açıklama Gider.aciklama alanında (yalnız denetim izinde değil).
    const ga1Satir = await ham.gider.findUniqueOrThrow({ where: { id: ga1.sonuc.giderId } });
    assert.equal(ga1Satir.aciklama, "Aralık su faturası", "Gider.aciklama yazıldı");
    const gaOdn = await GA.odenecekler({});
    assert.ok(gaOdn.ok);
    assert.equal(gaOdn.ok && gaOdn.liste.satirlar.find((x) => x.giderId === ga1.sonuc.giderId)?.aciklama, "Aralık su faturası", "odenecekler aciklama döndürür");
    const gaFatura = await ham.gider.findFirstOrThrow({ where: { siteId: k.siteId, tedarikci: "GD1 Fatura 2" } });
    assert.ok(gaFatura.aciklama.length >= 3, "fatura onayı da açıklama yazar");
    // Eski açıklamasız kayıt: silinmez/değişmez, yalnız onaylanması (muhasebeye bağlama) engellenir.
    const eski = await ham.gider.create({ data: { siteId: k.siteId, kalemId: gsu.kalemId, tedarikci: "GD1 Eski", donem: "2026-11", tutarKurus: 500, durum: "ONAYLI" } });
    assert.equal(eski.aciklama, "", "varsayılan açıklama boş");
    await ham.denetimIzi.create({ data: { siteId: k.siteId, tablo: "Gider", kayitId: eski.id, islem: "OLUSTUR", kullanici: "test", neden: "Fatura elle girildi, yönetici kontrol edip onayladı" } });
    const onay = await GA.faturaDagitimiFisle(eski.id);
    assert.ok(!onay.ok && onay.hata === "Açıklaması olmayan gider onaylanamaz; önce açıklama ekleyin.", JSON.stringify(onay));
    assert.ok(await ham.gider.findUnique({ where: { id: eski.id } }), "eski kayıt silinmedi");
    await ham.denetimIzi.deleteMany({ where: { kayitId: eski.id } });
    await ham.gider.delete({ where: { id: eski.id } });

    adim("E. Defter dengeli; gider fişleri 7xx");
    const satirlar = await ham.yevmiyeSatir.findMany({ where: { siteId: k.siteId } });
    assert.equal(satirlar.reduce((a, s) => a + s.borcKurus, 0), satirlar.reduce((a, s) => a + s.alacakKurus, 0), "defter dengeli");
    console.log("\nTAMAM: gd1-duman");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
