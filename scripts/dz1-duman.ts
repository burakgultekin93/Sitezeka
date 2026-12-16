// DZ-1 duman: gider / tahsilat / harici gelir DÜZENLEME. Demo seed'li geçici DB; dev.db'ye DOKUNMAZ.
// Kurallar: tutarı etkilemeyen alan doğrudan (+iz); tutar/tarih/hesap değişince iptal + ters fiş + yeni kayıt (tek transaction, iz bağlı);
// ödemeli gider tutarı ödenenin altına inemez; mahsuplu dağıtım engellenir; kilitli dönem açık döneme yazılır; her adımdan sonra K-A…K-G temiz.
// Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/dz1-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const temizEnv = (e: Record<string, string | undefined>) => { const x = { ...e }; delete x.NODE_OPTIONS; delete x.TSX_TSCONFIG_PATH; return x; };
const adim = (s: string) => console.log(`\n== ${s}`);

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "sz-dz1-"));
  const dbDosya = join(dizin, "t.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  process.env.OTURUM_GIZLI = "dz1-duman-gizli-anahtar-0123456789";
  delete process.env.DEMO_MODE;
  try { await govde(); } finally { rmSync(dizin, { recursive: true, force: true }); }
}

async function govde() {
  const { db } = await import("../apps/web/src/lib/db");
  const { BUGUN, daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
  const T = await import("../apps/web/src/lib/veri/tahsilat");
  const K = await import("../apps/web/src/lib/veri/kasa");
  const G = await import("../apps/web/src/lib/veri/gider-yonetim");
  const S = await import("../apps/web/src/lib/veri/silme");
  const D = await import("../apps/web/src/lib/veri/duzenle");
  const DA = await import("../apps/web/src/lib/veri/duzenle-actions");
  const BU = await import("../apps/web/src/lib/veri/butunluk");
  const F = await import("../apps/web/src/lib/veri/fatura");
  const { etkinIzinler } = await import("../apps/web/src/lib/yetki-paket");

  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  const kasa = await db.kasaHesap.findFirstOrThrow({ where: { siteId, tur: "BANKA" } });
  const nakitKasa = await db.kasaHesap.findFirst({ where: { siteId, tur: "KASA" } });

  const hepsiOk = async (etiket: string) => {
    const r = await BU.butunlukKontrol(db as never, siteId, BUGUN);
    const kotu = r.filter((x) => !x.ok);
    assert.equal(kotu.length, 0, `${etiket}: bütünlük bozuk: ${kotu.map((x) => `${x.kod} (${x.ayrinti})`).join(" | ")}`);
  };
  const daire = async (kod: string) => { const d = (await daireleriGetir()).find((x) => x.id === kod)!; return { borc: d.bakiye.borcBakiyesiKurus, alacak: d.bakiye.alacakBakiyesiKurus, defter: d.defterBorcKurus }; };
  const kasaBakiye = async () => { const a = await db.yevmiyeSatir.aggregate({ where: { siteId, kasaHesapId: kasa.id, hesapKod: { in: ["100", "102"] } }, _sum: { borcKurus: true, alacakKurus: true } }); return (a._sum.borcKurus ?? 0) - (a._sum.alacakKurus ?? 0); };
  const fisSayisi = () => db.yevmiyeFis.count({ where: { siteId } });
  const tedarikciOdenecek = async (tedId: string) => {
    const cari = await db.cariHesap.findFirstOrThrow({ where: { siteId, tedarikciId: tedId } });
    const g = await db.yevmiyeSatir.aggregate({ where: { siteId, cariId: cari.id, hesapKod: { in: ["320", "335"] } }, _sum: { borcKurus: true, alacakKurus: true } });
    return (g._sum.alacakKurus ?? 0) - (g._sum.borcKurus ?? 0);
  };

  adim("0. Taban + yetki: kayit.iptal yalnız yönetici paketinde; kayıt yok / değişiklik yok / tür doğrulama");
  await hepsiOk("seed");
  assert.ok(!etkinIzinler(["KULLANICI"]).has("kayit.iptal") && !etkinIzinler(["DENETCI"]).has("kayit.iptal") && etkinIzinler(["YONETICI"]).has("kayit.iptal"));
  await assert.rejects(D.giderDuzenle({ giderId: "yok", aciklama: "xxx" }), /Gider bulunamadı/);
  await assert.rejects(D.tahsilatDuzenle({ odemeId: "yok", tutarKurus: 100 }), /Tahsilat bulunamadı/);
  await assert.rejects(D.hariciGelirDuzenle({ id: "yok", tutarKurus: 100 }), /bulunamadı/);
  const bosEylem = await DA.giderDuzenleEylem({ giderId: "yok", aciklama: "xxx" });
  assert.equal(bosEylem.ok, false);

  adim("1. GİDER (aidatla karşılanan): doğrudan alan düzenleme -> yeni fiş YOK, iz önceki/sonraki");
  const grup = await db.giderGrubu.findFirstOrThrow({ where: { siteId, ustGrupId: { not: null }, aktif: true } });
  const grup2 = await db.giderGrubu.findFirstOrThrow({ where: { siteId, ustGrupId: { not: null }, aktif: true, id: { not: grup.id } } });
  const ted = await db.tedarikci.findFirstOrThrow({ where: { siteId, aktif: true } });
  const ted2 = await db.tedarikci.findFirstOrThrow({ where: { siteId, aktif: true, id: { not: ted.id } } });
  const gk = await G.giderKaydet({ tedarikciId: ted.id, giderGrubuId: grup.id, tutarKurus: 400000, tarih: BUGUN, vade: BUGUN, belgeNo: "DZ1-F1", aciklama: "Düzenleme testi faturası" }, BUGUN);
  const odenecek0 = await tedarikciOdenecek(ted.id);
  const fis0 = await fisSayisi();
  const r1 = await D.giderDuzenle({ giderId: gk.giderId, aciklama: "Düzeltilmiş açıklama", belgeNo: "DZ1-F1-B" });
  assert.equal(r1.yontem, "DOGRUDAN");
  assert.equal(await fisSayisi(), fis0, "doğrudan düzenlemede yeni fiş yok");
  const g1 = await db.gider.findUniqueOrThrow({ where: { id: gk.giderId } });
  assert.equal(g1.durum, "ONAYLI"); assert.equal(g1.aciklama, "Düzeltilmiş açıklama"); assert.equal(g1.belgeNo, "DZ1-F1-B"); assert.equal(g1.tutarKurus, 400000);
  const iz1 = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "Gider", kayitId: gk.giderId, islem: "DUZELT" } });
  assert.ok(JSON.parse(iz1.onceki!).aciklama === "Düzenleme testi faturası" && JSON.parse(iz1.sonraki!).aciklama === "Düzeltilmiş açıklama", "önceki/sonraki izde");
  assert.equal(await tedarikciOdenecek(ted.id), odenecek0, "tedarikçi borcu değişmedi");
  await hepsiOk("gider doğrudan düzenlendi");
  await assert.rejects(D.giderDuzenle({ giderId: gk.giderId, aciklama: "Düzeltilmiş açıklama" }), /Değişen bir alan yok/);
  await assert.rejects(D.giderDuzenle({ giderId: gk.giderId, aciklama: "ab" }), /Açıklama yazılmadan/);
  await assert.rejects(D.giderDuzenle({ giderId: gk.giderId, tutarKurus: 450000 }), /neden yazmak zorunlu/);
  await assert.rejects(D.giderDuzenle({ giderId: gk.giderId, tutarKurus: 0, neden: "geçersiz" }), /0'dan büyük/);
  // mükerrer belge no (başka gider)
  const gk2 = await G.giderKaydet({ tedarikciId: ted.id, giderGrubuId: grup.id, tutarKurus: 10000, tarih: BUGUN, vade: BUGUN, belgeNo: "DZ1-F2", aciklama: "İkinci fatura" }, BUGUN);
  await assert.rejects(D.giderDuzenle({ giderId: gk2.giderId, belgeNo: "DZ1-F1-B" }), /mükerrer/);

  adim("2. GİDER: tutar değişikliği -> eski İPTAL + ters fiş, yeni gider + fiş, tek işlem; iz bağlı; geri al/sil kuralları");
  const fis1 = await fisSayisi();
  const odenecekOnce2 = await tedarikciOdenecek(ted.id);
  const r2 = await D.giderDuzenle({ giderId: gk.giderId, tutarKurus: 450000, neden: "Fatura tutarı yanlış girilmişti" });
  assert.equal(r2.yontem, "DUZELT"); assert.ok(r2.yeniGiderId && r2.tersFisNo && r2.yeniFisNo);
  assert.equal(await fisSayisi() - fis1, 2, "bir ters + bir yeni fiş");
  const eskiG = await db.gider.findUniqueOrThrow({ where: { id: gk.giderId } });
  const yeniG = await db.gider.findUniqueOrThrow({ where: { id: r2.yeniGiderId! } });
  assert.equal(eskiG.durum, "IPTAL"); assert.equal(yeniG.durum, "ONAYLI"); assert.equal(yeniG.tutarKurus, 450000);
  assert.equal(yeniG.duzeltilenId, gk.giderId); assert.equal(yeniG.belgeNo, "DZ1-F1-B"); assert.equal(yeniG.aciklama, "Düzeltilmiş açıklama"); assert.ok(yeniG.fisId);
  assert.equal((await db.yevmiyeFis.findUniqueOrThrow({ where: { id: eskiG.fisId! } })).durum, "TERS_EDILDI");
  assert.equal(await tedarikciOdenecek(ted.id), odenecekOnce2 + 50000, "tedarikçi borcu 450.000 oldu (eski 400.000 ters)");
  const bag = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "Gider", kayitId: gk.giderId, islem: "DUZELT", neden: "Fatura tutarı yanlış girilmişti" } });
  assert.equal(JSON.parse(bag.sonraki!).yeniGiderId, yeniG.id); assert.equal(JSON.parse(bag.onceki!).tutarKurus, 400000);
  assert.ok(await db.denetimIzi.findFirst({ where: { siteId, tablo: "Gider", kayitId: gk.giderId, islem: "IPTAL" } }), "iptal izi");
  assert.ok(await db.denetimIzi.findFirst({ where: { siteId, tablo: "Gider", kayitId: yeniG.id, islem: "OLUSTUR" } }), "yeni kayıt izi");
  await hepsiOk("gider tutarı düzenlendi");
  const od1 = await G.odenecekler({}, BUGUN);
  assert.ok(od1.satirlar.some((x) => x.giderId === yeniG.id && x.tutarKurus === 450000) && !od1.satirlar.some((x) => x.giderId === gk.giderId), "ödenecekler yeni kaydı gösterir");
  assert.ok(!(await S.silinenleriListele("GIDER")).some((x) => x.id === gk.giderId), "düzeltilen eski kayıt Silinenler'de görünmez");
  await assert.rejects(S.izliGeriAl("GIDER", gk.giderId, "geri al dene"), /zaten geri alınmış ya da düzeltilmiş/);
  await assert.rejects(D.giderDuzenle({ giderId: gk.giderId, aciklama: "eski kayıt" }), /silinmiş; düzenlenemez/);
  // tedarikçi + grup (gider hesabı) değişikliği: ters + yeni; iki carinin borcu doğru yer değiştirir
  const t1 = await tedarikciOdenecek(ted.id); const t2 = await tedarikciOdenecek(ted2.id);
  const r2b = await D.giderDuzenle({ giderId: yeniG.id, tedarikciId: ted2.id, giderGrubuId: grup2.id, neden: "Fatura başka firmaya ait" });
  assert.equal(await tedarikciOdenecek(ted.id), t1 - 450000); assert.equal(await tedarikciOdenecek(ted2.id), t2 + 450000);
  const yeniG2 = await db.gider.findUniqueOrThrow({ where: { id: r2b.yeniGiderId! } });
  assert.equal(yeniG2.giderGrubuId, grup2.id); assert.equal(yeniG2.tedarikciId, ted2.id);
  await hepsiOk("tedarikçi/grup değişti");

  adim("3. GİDER ÖDEMELİ: ödenenin altına inemez; tedarikçi değişmez; tutar artınca ödemeler yeni gidere taşınır; silme engeli");
  const kasaA = await kasaBakiye();
  const go = await G.giderOde({ giderId: yeniG2.id, tutarKurus: 150000, kasaId: kasa.id, tarih: BUGUN }, BUGUN);
  await assert.rejects(D.giderDuzenle({ giderId: yeniG2.id, tutarKurus: 100000, neden: "düşür" }), /ödemenin .* altına düşürülemez/);
  await assert.rejects(D.giderDuzenle({ giderId: yeniG2.id, tedarikciId: ted.id, neden: "ted değiş" }), /tedarikçi değiştirilemez/);
  await assert.rejects(S.izliSil("GIDER", yeniG2.id, "sil dene"), /ödeme yapılmış/);
  const r3 = await D.giderDuzenle({ giderId: yeniG2.id, tutarKurus: 500000, neden: "Fatura tutarı artırıldı" });
  const yeniG3 = await db.gider.findUniqueOrThrow({ where: { id: r3.yeniGiderId! } });
  assert.equal((await db.giderOdeme.findUniqueOrThrow({ where: { id: go.giderOdemeId } })).giderId, yeniG3.id, "ödeme yeni gidere taşındı");
  assert.equal(await kasaBakiye(), kasaA - 150000, "kasa değişmedi");
  const od3 = (await G.odenecekler({}, BUGUN)).satirlar.find((x) => x.giderId === yeniG3.id)!;
  assert.equal(od3.odenenKurus, 150000); assert.equal(od3.kalanKurus, 350000);
  await hepsiOk("ödemeli gider düzenlendi");
  // ödeme silinince taşınmış ödeme yeni gideri bulur (geri al çalışır)
  await S.izliSil("GIDER_ODEME", go.giderOdemeId, "ödeme yanlış");
  const ggo = await S.izliGeriAl("GIDER_ODEME", go.giderOdemeId, "ödeme doğruydu");
  assert.equal((await db.giderOdeme.findUniqueOrThrow({ where: { id: ggo.yeniId! } })).giderId, yeniG3.id);
  await hepsiOk("taşınmış ödeme sil/geri al");
  await S.izliSil("GIDER_ODEME", ggo.yeniId!, "temizlik");
  await S.izliSil("GIDER", yeniG3.id, "temizlik");
  await hepsiOk("gider temizlendi");

  adim("4. DAĞITIMLI GİDER: tutar değişince eski dağıtım geri alınır, yenisi yazılır; mahsuplu ise engellenir");
  const kalem = (await db.kalem.findFirst({ where: { siteId, kod: "DIGER" } }))!;
  const dagitimliOlustur = async (tutar: number, ad: string) => {
    const set = (await F.onizlemeSeti(tutar))!;
    const dag = set.ESIT;
    const g = await db.gider.create({ data: { siteId, kalemId: kalem.id, tedarikci: ad, donem: BUGUN.slice(0, 7), tutarKurus: tutar, sonOdeme: new Date(`${BUGUN}T00:00:00Z`), giderGrubuId: grup.id, dagitimAnahtari: "ESIT", durum: "ONAYLI", aciklama: `Fatura: ${ad}` } });
    for (const s of dag!.satirlar) {
      await db.giderDagitim.create({ data: { siteId, giderId: g.id, daireId: s.id, tutarKurus: s.payKurus } });
      await db.tahakkuk.create({ data: { siteId, daireId: s.id, kalemId: kalem.id, donem: BUGUN.slice(0, 7), tutarKurus: s.payKurus, vade: new Date(`${BUGUN}T00:00:00Z`), giderId: g.id, aciklama: `${ad} faturası (eşit dağıtım)` } });
    }
    await G.faturaDagitimiFisle(g.id, BUGUN);
    return g.id;
  };
  const temiz = (await daireleriGetir()).find((d) => d.borcKurus === 0 && d.bakiye.alacakBakiyesiKurus === 0)!;
  const temizOnce = await daire(temiz.id);
  const dg = await dagitimliOlustur(30000, "Düzenleme Testi Elektrik A.Ş.");
  const topTah = async (gid: string) => (await db.tahakkuk.aggregate({ where: { siteId, giderId: gid, durum: "AKTIF" }, _sum: { tutarKurus: true } }))._sum.tutarKurus ?? 0;
  assert.equal(await topTah(dg), 30000);
  const sonraDagitim = await daire(temiz.id);
  assert.ok(sonraDagitim.borc > temizOnce.borc, "daire borcu yazıldı");
  await hepsiOk("dağıtımlı gider kuruldu");
  // direct: dağıtımlı gider açıklaması doğrudan
  const rd0 = await D.giderDuzenle({ giderId: dg, aciklama: "Fatura: elektrik (düzeltildi)" });
  assert.equal(rd0.yontem, "DOGRUDAN");
  await assert.rejects(D.giderDuzenle({ giderId: dg, tarih: "2026-01-05", neden: "tarih" }), /tarih \(dönem\) değiştirilemez/);
  // mahsuplu: tahsilat -> engel
  const ts = await T.tahsilatKaydet({ daireKod: temiz.id, tutarKurus: 500, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK" });
  assert.ok((await db.mahsup.count({ where: { siteId, durum: "AKTIF", tahakkuk: { giderId: dg } } })) > 0, "tahsilat dağıtıma mahsup edildi");
  await assert.rejects(D.giderDuzenle({ giderId: dg, tutarKurus: 60000, neden: "tutar" }), /mahsup edilmiş/);
  assert.equal((await db.gider.findUniqueOrThrow({ where: { id: dg } })).durum, "ONAYLI", "engelde hiçbir şey değişmedi");
  assert.equal(await topTah(dg), 30000);
  await hepsiOk("mahsup engeli sonrası");
  await S.izliSil("TAHSILAT", ts.odemeId, "test temizliği");
  const rd = await D.giderDuzenle({ giderId: dg, tutarKurus: 60000, neden: "Fatura tutarı yanlış girilmişti" });
  assert.equal(rd.yontem, "DUZELT");
  const yeniDg = rd.yeniGiderId!;
  assert.equal(await topTah(dg), 0, "eski dağıtım geri alındı");
  assert.equal(await topTah(yeniDg), 60000, "yeni dağıtım tutara eşit");
  assert.equal(await db.giderDagitim.count({ where: { siteId, giderId: yeniDg } }), await db.giderDagitim.count({ where: { siteId, giderId: dg } }), "aynı daire kapsamı");
  assert.ok((await daire(temiz.id)).borc > sonraDagitim.borc, "daire payı arttı");
  await hepsiOk("dağıtımlı gider tutarı düzenlendi");
  await S.izliSil("GIDER", yeniDg, "test temizliği");
  assert.deepEqual(await daire(temiz.id), temizOnce, "dağıtım tamamen geri alındı");
  await hepsiOk("dağıtımlı gider silindi");

  adim("5. TAHSİLAT: yöntem/sıfat doğrudan; tutar/tarih/daire -> iptal + ters + yeni makbuz");
  const B3 = "B-3"; const B4 = (await daireleriGetir()).find((d) => d.id !== B3 && d.borcKurus > 100000)!.id;
  const b3Once = await daire(B3); const b4Once = await daire(B4);
  const kasa0 = await kasaBakiye();
  const t1k = await T.tahsilatKaydet({ daireKod: B3, tutarKurus: 50000, tarih: BUGUN, kasaId: kasa.id, odeyenSifat: "MALIK", yontem: "HAVALE_EFT" });
  const fisT0 = await fisSayisi();
  const rt1 = await D.tahsilatDuzenle({ odemeId: t1k.odemeId, yontem: "KART", odeyenSifat: "KIRACI" });
  assert.equal(rt1.yontem, "DOGRUDAN"); assert.equal(await fisSayisi(), fisT0, "doğrudan düzenlemede fiş yok");
  const o1 = await db.odeme.findUniqueOrThrow({ where: { id: t1k.odemeId } });
  assert.equal(o1.yontem, "KART"); assert.equal(o1.odeyenSifat, "KIRACI"); assert.equal(o1.durum, "AKTIF");
  assert.equal((await db.makbuz.findFirstOrThrow({ where: { odemeId: t1k.odemeId } })).yontem, "KART");
  assert.ok(await db.denetimIzi.findFirst({ where: { siteId, tablo: "Odeme", kayitId: t1k.odemeId, islem: "DUZELT" } }));
  await hepsiOk("tahsilat yöntemi düzenlendi");
  await assert.rejects(D.tahsilatDuzenle({ odemeId: t1k.odemeId, yontem: "KART" }), /Değişen bir alan yok/);
  await assert.rejects(D.tahsilatDuzenle({ odemeId: t1k.odemeId, tutarKurus: 40000 }), /neden yazmak zorunlu/);
  await assert.rejects(D.tahsilatDuzenle({ odemeId: t1k.odemeId, tarih: "2999-01-01", neden: "ileri" }), /İleri tarihli/);
  if (nakitKasa) {
    const tn = await T.tahsilatKaydet({ daireKod: B3, tutarKurus: 1000, tarih: BUGUN, kasaId: nakitKasa.id, odeyenSifat: "MALIK" });
    await assert.rejects(D.tahsilatDuzenle({ odemeId: tn.odemeId, yontem: "HAVALE_EFT" }), /Nakit kasaya yalnız nakit/);
    await S.izliSil("TAHSILAT", tn.odemeId, "test temizliği");
  }
  // tutar
  const rt2 = await D.tahsilatDuzenle({ odemeId: t1k.odemeId, tutarKurus: 30000, neden: "Tutar yanlış girilmişti" });
  assert.equal(rt2.yontem, "DUZELT"); assert.ok(rt2.yeniMakbuzNo && rt2.yeniMakbuzNo !== t1k.makbuzNo, "yeni makbuz no");
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: t1k.odemeId } })).durum, "IPTAL");
  assert.equal((await db.makbuz.findFirstOrThrow({ where: { odemeId: t1k.odemeId } })).durum, "IPTAL");
  const yo = await db.odeme.findUniqueOrThrow({ where: { id: rt2.yeniOdemeId! } });
  assert.equal(yo.tutarKurus, 30000); assert.equal(yo.duzeltilenId, t1k.odemeId); assert.equal(yo.durum, "AKTIF"); assert.equal(yo.yontem, "KART"); assert.equal(yo.odeyenSifat, "KIRACI");
  assert.equal(await kasaBakiye(), kasa0 + 30000, "kasa yeni tutarı yansıtır");
  assert.equal((await daire(B3)).borc, b3Once.borc - 30000 < 0 ? 0 : b3Once.borc - 30000, "borç yeni tutar kadar düştü");
  const izT = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "Odeme", kayitId: t1k.odemeId, islem: "DUZELT", neden: "Tutar yanlış girilmişti" } });
  assert.equal(JSON.parse(izT.sonraki!).yeniOdemeId, yo.id); assert.equal(JSON.parse(izT.onceki!).tutarKurus, 50000);
  await hepsiOk("tahsilat tutarı düzenlendi");
  await assert.rejects(S.izliGeriAl("TAHSILAT", t1k.odemeId, "geri al dene"), /zaten geri alınmış ya da düzeltilmiş/);
  await assert.rejects(D.tahsilatDuzenle({ odemeId: t1k.odemeId, tutarKurus: 1000, neden: "eski" }), /silinmiş\) tahsilat düzenlenemez/);
  // daire
  const rt3 = await D.tahsilatDuzenle({ odemeId: rt2.yeniOdemeId!, daireKod: B4, neden: "Yanlış daireye girilmişti" });
  assert.equal(rt3.yontem, "DUZELT");
  assert.equal((await daire(B3)).borc, b3Once.borc, "B-3 eski haline döndü");
  assert.ok((await daire(B4)).borc < b4Once.borc, "B-4 borcu düştü");
  assert.equal(await kasaBakiye(), kasa0 + 30000);
  await hepsiOk("tahsilat dairesi düzenlendi");
  // tarih
  const rt4 = await D.tahsilatDuzenle({ odemeId: rt3.yeniOdemeId!, tarih: "2026-11-10", neden: "Tarih düzeltildi" });
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: rt4.yeniOdemeId! } })).tarih.toISOString().slice(0, 10), "2026-11-10");
  await hepsiOk("tahsilat tarihi düzenlendi");
  await S.izliSil("TAHSILAT", rt4.yeniOdemeId!, "test temizliği");
  assert.deepEqual(await daire(B4), b4Once);
  assert.equal(await kasaBakiye(), kasa0);

  adim("6. HARİCİ GELİR: açıklama doğrudan; tutar/tür değişince iptal + ters + yeni; silinenlerde düzeltilen görünmez");
  const hg = await K.hariciGelir({ tur: "KIRA", tutarKurus: 250000, kasaId: kasa.id, tarih: BUGUN, aciklama: "Test kira" });
  const kasaH = await kasaBakiye();
  const fisH = await fisSayisi();
  const rh1 = await D.hariciGelirDuzenle({ id: hg.hariciGelirId, aciklama: "Test kira (düzeltildi)" });
  assert.equal(rh1.yontem, "DOGRUDAN"); assert.equal(await fisSayisi(), fisH);
  assert.equal((await db.hariciGelir.findUniqueOrThrow({ where: { id: hg.hariciGelirId } })).aciklama, "Test kira (düzeltildi)");
  await assert.rejects(D.hariciGelirDuzenle({ id: hg.hariciGelirId, tutarKurus: 300000 }), /neden yazmak zorunlu/);
  const rh2 = await D.hariciGelirDuzenle({ id: hg.hariciGelirId, tutarKurus: 300000, tur: "REKLAM", neden: "Tutar ve tür yanlıştı" });
  assert.equal(rh2.yontem, "DUZELT");
  assert.equal(await kasaBakiye(), kasaH + 50000);
  assert.equal((await db.hariciGelir.findUniqueOrThrow({ where: { id: hg.hariciGelirId } })).durum, "IPTAL");
  const yh = await db.hariciGelir.findUniqueOrThrow({ where: { id: rh2.yeniId! } });
  assert.equal(yh.tutarKurus, 300000); assert.equal(yh.grup, "Reklam"); assert.equal(yh.aciklama, "Test kira (düzeltildi)");
  await hepsiOk("harici gelir düzenlendi");
  assert.ok(!(await S.silinenleriListele("HARICI_GELIR")).some((x) => x.id === hg.hariciGelirId), "düzeltilen eski kayıt Silinenler'de yok");
  await assert.rejects(S.izliGeriAl("HARICI_GELIR", hg.hariciGelirId, "geri"), /düzenleme ile yeni kayda/);
  await S.izliSil("HARICI_GELIR", rh2.yeniId!, "test temizliği");
  assert.equal(await kasaBakiye(), kasaH - 250000);

  adim("7. KİLİTLİ DÖNEM: eski tarihli kayıt düzenlenince ters + yeni fiş açık döneme (kilit tarihi) yazılır");
  const eskiTarih = "2026-10-15";
  const gkE = await G.giderKaydet({ tedarikciId: ted.id, giderGrubuId: grup.id, tutarKurus: 80000, tarih: eskiTarih, vade: eskiTarih, belgeNo: "DZ1-KILIT", aciklama: "Kilit öncesi fatura" }, BUGUN);
  await db.siteAyar.update({ where: { siteId }, data: { kilitTarihi: new Date("2026-11-01T00:00:00Z") } });
  const fisOnce = await fisSayisi();
  const rk = await D.giderDuzenle({ giderId: gkE.giderId, tutarKurus: 90000, neden: "Kilitli dönem düzeltmesi" });
  const yeniFisler = await db.yevmiyeFis.findMany({ where: { siteId }, orderBy: { no: "desc" }, take: (await fisSayisi()) - fisOnce });
  assert.equal(yeniFisler.length, 2);
  for (const f of yeniFisler) assert.ok(f.tarih.toISOString().slice(0, 10) >= "2026-11-01", `kilitli döneme fiş yazılmadı (${f.tarih.toISOString().slice(0, 10)})`);
  assert.ok(rk.uyarilar.some((u) => /Kilitli dönem/.test(u)), "uyarı kilitli dönem");
  await hepsiOk("kilitli dönem düzeltmesi");
  await db.siteAyar.update({ where: { siteId }, data: { kilitTarihi: null } });

  console.log("\nDZ-1 duman: tamam.");
}

main().catch((e) => { console.error(e); process.exit(1); });
