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
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-da1-")), "da1.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  delete process.env.DEMO_MODE;
  const { db } = await import("../apps/web/src/lib/db");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const P = await import("../apps/web/src/lib/yetki-paket");
  const A = await import("../apps/web/src/lib/veri/daire-actions");
  const { daireleriGetir, hisseOzetiGetir } = await import("../apps/web/src/lib/veri/daireler");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;

  const girisYap = async (telefon: string) => {
    const u = await db.kullanici.findUniqueOrThrow({ where: { telefon }, include: { roller: true } });
    kavanoz.clear();
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: u.id, a: u.ad, e: Date.now() + 3_600_000, r: u.roller.map((r) => ({ s: r.siteId, r: r.rol as never })) }));
    kavanoz.set(IM.SITE_COOKIE, siteId);
  };
  const yonetici = () => kavanoz.clear(); // oturumsuz DEMO = demo yönetici

  adim("0) izin anahtarı: yalnız yönetici paketinde");
  assert.ok(P.IZINLER.includes("daire.duzenle"));
  assert.ok(P.etkinIzinler(["YONETICI"]).has("daire.duzenle"));
  for (const r of ["KULLANICI", "KURUL_UYESI", "DENETCI", "SAKIN"] as const) assert.ok(!P.etkinIzinler([r]).has("daire.duzenle"), r);

  yonetici();
  const d1 = await db.daire.findFirstOrThrow({ where: { siteId }, orderBy: { id: "asc" }, include: { blok: true } });
  const tahakkukOnce = await db.tahakkuk.findMany({ where: { daireId: d1.id }, select: { id: true, tutarKurus: true } });
  const hata = <T extends { ok: boolean }>(r: T): string => { assert.ok(!r.ok); return (r as unknown as { hata: string }).hata; };

  adim("1) m² güncelle (hisse aynı), DenetimIzi önceki/sonraki, tahakkuk değişmez");
  const yeniM2 = d1.m2 + 7;
  let r = await A.daireBilgiGuncelle({ daireId: d1.id, m2: yeniM2, arsaPayi: d1.arsaPayi, arsaPayiPayda: d1.arsaPayiPayda, gerekce: "ölçü düzeltmesi" });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal((await db.daire.findUniqueOrThrow({ where: { id: d1.id } })).m2, yeniM2);
  const iz = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "Daire", kayitId: d1.id }, orderBy: { zaman: "desc" } });
  assert.equal(JSON.parse(iz.onceki!).m2, d1.m2);
  assert.equal(JSON.parse(iz.sonraki!).m2, yeniM2);
  assert.equal(iz.neden, "ölçü düzeltmesi");
  assert.deepEqual(await db.tahakkuk.findMany({ where: { daireId: d1.id }, select: { id: true, tutarKurus: true } }), tahakkukOnce, "geçmiş tahakkuk değişmez");
  // kod ile de bulunur; listede görünür
  r = await A.daireBilgiGuncelle({ daireId: `${d1.blok.ad.replace(/\s*Blok$/i, "").toUpperCase()}-${d1.no}`, m2: yeniM2 + 1, arsaPayi: d1.arsaPayi, arsaPayiPayda: d1.arsaPayiPayda });
  assert.ok(r.ok, "daire kodu ile: " + JSON.stringify(r));
  const liste = await daireleriGetir();
  assert.equal(liste.find((x) => x.dbId === d1.id)!.m2, yeniM2 + 1);

  adim("2) doğrulama");
  assert.match(hata(await A.daireBilgiGuncelle({ daireId: d1.id, m2: 0, arsaPayi: 1, arsaPayiPayda: 10 })), /m²/);
  assert.match(hata(await A.daireBilgiGuncelle({ daireId: d1.id, m2: 10.5, arsaPayi: 1, arsaPayiPayda: 10 })), /m²/);
  assert.match(hata(await A.daireBilgiGuncelle({ daireId: d1.id, m2: 80, arsaPayi: 5, arsaPayiPayda: null })), /birlikte/);
  assert.match(hata(await A.daireBilgiGuncelle({ daireId: d1.id, m2: 80, arsaPayi: 11, arsaPayiPayda: 10 })), /büyük olamaz/);
  assert.match(hata(await A.daireBilgiGuncelle({ daireId: d1.id, m2: 80, arsaPayi: 1, arsaPayiPayda: 0 })), /payda/);
  assert.match(hata(await A.daireBilgiGuncelle({ daireId: d1.id, m2: 80, arsaPayi: -1, arsaPayiPayda: 10 })), /negatif/);
  assert.match(hata(await A.daireBilgiGuncelle({ daireId: d1.id, m2: yeniM2 + 1, arsaPayi: d1.arsaPayi, arsaPayiPayda: d1.arsaPayiPayda })), /Değişiklik yok/);

  adim("3) hisse toplamı uyuşmazsa ENGELLEMEZ, uyarı verir; hisse yok = 0/1");
  const toplamDiger = (await db.daire.aggregate({ where: { siteId, id: { not: d1.id }, arsaPayi: { gt: 0 } }, _sum: { arsaPayi: true } }))._sum.arsaPayi ?? 0;
  const payda = d1.arsaPayiPayda;
  const verilecek = Math.max(1, Math.min(payda, (payda - toplamDiger) - 3 > 0 ? (payda - toplamDiger) - 3 : 1));
  r = await A.daireBilgiGuncelle({ daireId: d1.id, m2: 90, arsaPayi: verilecek, arsaPayiPayda: payda });
  assert.ok(r.ok);
  const topl = toplamDiger + verilecek;
  console.log("  uyari:", (r as { uyari?: string }).uyari ?? "(yok)");
  if (topl !== payda) assert.match((r as { uyari?: string }).uyari ?? "", new RegExp(`Toplam hisse ${topl}/${payda} — (eksik|fazla) ${Math.abs(payda - topl)}`));
  assert.equal((await db.daire.findUniqueOrThrow({ where: { id: d1.id } })).arsaPayi, verilecek, "uyarıya rağmen kaydedildi");
  // toplam tam tutturulursa uyarı yok
  const tam = payda - toplamDiger;
  if (tam >= 0 && tam <= payda) { r = await A.daireBilgiGuncelle({ daireId: d1.id, m2: 91, arsaPayi: tam, arsaPayiPayda: payda }); assert.ok(r.ok); assert.equal((r as { uyari?: string }).uyari, undefined, "toplam tam -> uyarı yok"); }
  r = await A.daireBilgiGuncelle({ daireId: d1.id, m2: 92, arsaPayi: null, arsaPayiPayda: null });
  assert.ok(r.ok);
  const bos = await db.daire.findUniqueOrThrow({ where: { id: d1.id } });
  assert.deepEqual([bos.arsaPayi, bos.arsaPayiPayda], [0, 1]);
  const oz = await hisseOzetiGetir();
  assert.ok(oz.hisseGirilmeyen >= 1);
  // ONARIM: sonraki testler için eski hisseye dön
  assert.ok((await A.daireBilgiGuncelle({ daireId: d1.id, m2: d1.m2, arsaPayi: d1.arsaPayi, arsaPayiPayda: d1.arsaPayiPayda })).ok);

  adim("4) malik değişimi: eski kayıt silinmez, bitis dolu, yenisi açık");
  const eskiMalik = await db.daireKisi.findMany({ where: { daireId: d1.id, rol: "MALIK", bitis: null } });
  assert.ok(eskiMalik.length >= 1, "demo dairede aktif malik var");
  const sayiOnce = await db.daireKisi.count({ where: { daireId: d1.id } });
  const kisiSayiOnce = await db.kisi.count({ where: { siteId } });
  // tek malik varsay: test için ilkini kullan, diğerleri de kapanır (belgelenmiş davranış)
  r = await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", yeniKisi: { ad: "Zzsahte", soyad: "Yenimalik", telefon: "05550009999" }, baslangic: "2026-12-01" });
  assert.ok(r.ok, JSON.stringify(r));
  const sonra = await db.daireKisi.findMany({ where: { daireId: d1.id }, orderBy: { baslangic: "asc" } });
  assert.equal(sonra.length, sayiOnce + 1, "kayıt silinmedi, 1 yeni eklendi");
  for (const e of eskiMalik) {
    const g = sonra.find((x) => x.id === e.id)!;
    assert.ok(g, "eski kayıt duruyor");
    assert.equal(g.bitis?.toISOString().slice(0, 10), "2026-11-30");
  }
  const yeniKayit = sonra.find((x) => !eskiMalik.some((e) => e.id === x.id) && x.rol === "MALIK")!;
  assert.equal(yeniKayit.bitis, null);
  assert.equal(yeniKayit.baslangic.toISOString().slice(0, 10), "2026-12-01");
  assert.equal(await db.kisi.count({ where: { siteId } }), kisiSayiOnce + 1);
  const dizi = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "DaireKisi", kayitId: yeniKayit.id } });
  assert.ok(!(dizi.sonraki ?? "").includes("05550009999") && !(dizi.sonraki ?? "").includes("Yenimalik"), "iz kaydında telefon/ad yok");
  // aynı kişi tekrar: reddedilir; eski kişiye geri dönüş (mevcut kisiId) yapılabilir
  assert.match(hata(await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", kisiId: yeniKayit.kisiId, baslangic: "2026-12-05" })), /zaten/);
  assert.match(hata(await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", kisiId: eskiMalik[0]!.kisiId, baslangic: "2026-12-01" })), /sonra olmalı/);
  r = await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", kisiId: eskiMalik[0]!.kisiId, baslangic: "2026-12-10" });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal((await db.daireKisi.findUniqueOrThrow({ where: { id: yeniKayit.id } })).bitis?.toISOString().slice(0, 10), "2026-12-09");
  // girdi doğrulama
  assert.match(hata(await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", baslangic: "2026-12-10" })), /Mevcut kişi/);
  assert.match(hata(await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", kisiId: "x", yeniKisi: { ad: "a", soyad: "b" }, baslangic: "2026-12-10" })), /ikisi birden/);
  assert.match(hata(await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", yeniKisi: { ad: "a", soyad: "b" }, baslangic: "10.12.2026" })), /YYYY/);
  assert.match(hata(await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", yeniKisi: { ad: "a", soyad: "" }, baslangic: "2026-12-20" })), /soyad/);
  assert.match(hata(await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", kisiId: "olmayan", baslangic: "2026-12-20" })), /bulunamadı/);

  adim("5) kiracı ekle, listede görünür, çıkar");
  assert.equal(await db.daireKisi.count({ where: { daireId: d1.id, rol: "KIRACI", bitis: null } }) >= 0, true);
  await db.daireKisi.updateMany({ where: { daireId: d1.id, rol: "KIRACI", bitis: null }, data: { bitis: new Date("2026-01-01T00:00:00.000Z") } });
  assert.match(hata(await A.daireKiraciCikar({ daireId: d1.id, bitis: "2026-12-11" })), /aktif kiracı yok/);
  r = await A.daireKisiDegistir({ daireId: d1.id, rol: "KIRACI", yeniKisi: { ad: "Zzsahte", soyad: "Kiraci" }, baslangic: "2026-12-02" });
  assert.ok(r.ok);
  assert.equal((await daireleriGetir()).find((x) => x.dbId === d1.id)!.kiraci, "Zzsahte Kiraci");
  assert.match(hata(await A.daireKiraciCikar({ daireId: d1.id, bitis: "2026-12-01" })), /önce olamaz/);
  assert.match(hata(await A.daireKiraciCikar({ daireId: d1.id, bitis: "2026-02-30" })), /geçerli/);
  const kBefore = await db.daireKisi.count({ where: { daireId: d1.id } });
  r = await A.daireKiraciCikar({ daireId: d1.id, bitis: "2026-12-11" });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(await db.daireKisi.count({ where: { daireId: d1.id } }), kBefore, "silinmedi");
  assert.equal(await db.daireKisi.count({ where: { daireId: d1.id, rol: "KIRACI", bitis: null } }), 0);
  assert.equal((await daireleriGetir()).find((x) => x.dbId === d1.id)!.kiraci, null);

  adim("6) yetkisiz kullanıcı reddi (KULLANICI, KURUL_UYESI, DENETCI, SAKIN)");
  const durumOnce = JSON.stringify(await db.daire.findUniqueOrThrow({ where: { id: d1.id } }));
  const kayitOnce = await db.daireKisi.count({ where: { siteId } });
  for (const tel of ["05550000091", "05550000003", "05550000002", "05550000007"]) {
    await girisYap(tel);
    for (const x of [
      await A.daireBilgiGuncelle({ daireId: d1.id, m2: 500, arsaPayi: 1, arsaPayiPayda: 10 }),
      await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", yeniKisi: { ad: "A", soyad: "B" }, baslangic: "2026-12-20" }),
      await A.daireKiraciCikar({ daireId: d1.id, bitis: "2026-12-20" }),
    ]) assert.ok(!x.ok && /yetki|izin|değişiklik/i.test(x.hata), `${tel}: ${JSON.stringify(x)}`);
  }
  assert.equal(JSON.stringify(await db.daire.findUniqueOrThrow({ where: { id: d1.id } })), durumOnce, "yetkisizde değişmedi");
  assert.equal(await db.daireKisi.count({ where: { siteId } }), kayitOnce);
  // kişi başı VER ile açılır
  const ayse = await db.kullanici.findUniqueOrThrow({ where: { telefon: "05550000091" } });
  await db.kullaniciIzin.create({ data: { siteId, kullaniciId: ayse.id, izin: "daire.duzenle", islem: "VER", veren: "test" } });
  await girisYap("05550000091");
  assert.ok((await A.daireBilgiGuncelle({ daireId: d1.id, m2: d1.m2 + 3, arsaPayi: d1.arsaPayi, arsaPayiPayda: d1.arsaPayiPayda })).ok, "VER ile izinli");
  const izK = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "Daire", kayitId: d1.id }, orderBy: { zaman: "desc" } });
  assert.equal(izK.kullaniciId, ayse.id);

  adim("7) başka sitenin dairesi reddi");
  const site2 = await db.site.create({ data: { ad: "Başka Site (sahte)" } });
  await db.siteAyar.create({ data: { siteId: site2.id } });
  const blok2 = await db.blok.create({ data: { siteId: site2.id, ad: "Z Blok" } });
  const d2 = await db.daire.create({ data: { siteId: site2.id, blokId: blok2.id, no: "1", m2: 50, arsaPayi: 1, arsaPayiPayda: 10 } });
  const k2 = await db.kisi.create({ data: { siteId: site2.id, ad: "Zzsahte Baska" } });
  yonetici(); // Kalevar yöneticisi
  assert.match(hata(await A.daireBilgiGuncelle({ daireId: d2.id, m2: 99, arsaPayi: 1, arsaPayiPayda: 10 })), /bulunamadı/);
  assert.match(hata(await A.daireKisiDegistir({ daireId: d2.id, rol: "MALIK", yeniKisi: { ad: "A", soyad: "B" }, baslangic: "2026-12-20" })), /bulunamadı/);
  assert.match(hata(await A.daireKiraciCikar({ daireId: d2.id, bitis: "2026-12-20" })), /bulunamadı/);
  assert.match(hata(await A.daireKisiDegistir({ daireId: d1.id, rol: "MALIK", kisiId: k2.id, baslangic: "2026-12-20" })), /bulunamadı/, "başka sitenin kişisi");
  assert.equal((await db.daire.findUniqueOrThrow({ where: { id: d2.id } })).m2, 50);
  assert.equal(await db.daireKisi.count({ where: { daireId: d2.id } }), 0);

  adim("8) hissedarlı bölüm: tek malik değişimi, malik ekle/çıkar, son malik koruması");
  yonetici();
  const blokK = await db.blok.findFirstOrThrow({ where: { siteId } });
  const dh = await db.daire.create({ data: { siteId, blokId: blokK.id, no: "H99", m2: 100, arsaPayi: 1, arsaPayiPayda: 100 } });
  const [m1, m2k, m3] = await Promise.all(["Zzsahte Hisse1", "Zzsahte Hisse2", "Zzsahte Hisse3"].map((ad) => db.kisi.create({ data: { siteId, ad } })));
  for (const m of [m1!, m2k!]) await db.daireKisi.create({ data: { siteId, daireId: dh.id, kisiId: m.id, rol: "MALIK", baslangic: new Date("2020-01-01T00:00:00.000Z") } });
  const aktifMalik = async () => (await db.daireKisi.findMany({ where: { daireId: dh.id, rol: "MALIK", bitis: null } })).map((x) => x.kisiId).sort();
  // degisenKisiId yok + çok malik -> hata, değişiklik yok
  assert.match(hata(await A.daireKisiDegistir({ daireId: dh.id, rol: "MALIK", yeniKisi: { ad: "A", soyad: "B" }, baslangic: "2026-12-01" })), /birden fazla malik var; hangisinin değiştiğini seçin/);
  assert.deepEqual(await aktifMalik(), [m1!.id, m2k!.id].sort());
  // yanlış degisenKisiId
  assert.match(hata(await A.daireKisiDegistir({ daireId: dh.id, rol: "MALIK", kisiId: m3!.id, degisenKisiId: m3!.id, baslangic: "2026-12-01" })), /aktif maliki değil/);
  // tek malik değişimi: diğeri açık kalır
  r = await A.daireKisiDegistir({ daireId: dh.id, rol: "MALIK", kisiId: m3!.id, degisenKisiId: m1!.id, baslangic: "2026-12-01" });
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(await aktifMalik(), [m2k!.id, m3!.id].sort(), "diğer hissedar kapanmadı");
  assert.equal((await db.daireKisi.findFirstOrThrow({ where: { daireId: dh.id, kisiId: m1!.id } })).bitis?.toISOString().slice(0, 10), "2026-11-30");
  // tarih kuralı mesajı GG.AA.YYYY
  assert.match(hata(await A.daireKisiDegistir({ daireId: dh.id, rol: "MALIK", yeniKisi: { ad: "A", soyad: "B" }, degisenKisiId: m2k!.id, baslangic: "2020-01-01" })), /\(01\.01\.2020\) sonra olmalı/);
  // malik ekle
  assert.match(hata(await A.daireMalikEkle({ daireId: dh.id, kisiId: m3!.id, baslangic: "2026-12-02" })), /zaten/);
  assert.match(hata(await A.daireMalikEkle({ daireId: dh.id, baslangic: "2026-12-02" })), /Mevcut kişi/);
  r = await A.daireMalikEkle({ daireId: dh.id, yeniKisi: { ad: "Zzsahte", soyad: "Hisse4", telefon: "05550008888" }, baslangic: "2026-12-02" });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal((await aktifMalik()).length, 3, "3 aktif hissedar");
  const ekIz = await db.denetimIzi.findFirstOrThrow({ where: { siteId, tablo: "DaireKisi", neden: "Hissedar malik eklendi" } });
  assert.ok(!(ekIz.sonraki ?? "").includes("05550008888") && !(ekIz.sonraki ?? "").includes("Hisse4"), "iz kaydında ad/telefon yok");
  // listede malikListesi
  const dl = (await daireleriGetir()).find((x) => x.dbId === dh.id)!;
  assert.equal(dl.malikListesi.length, 3);
  assert.deepEqual(dl.malikListesi.map((x) => x.kisiId).sort(), await aktifMalik());
  assert.equal(dl.malikler.length, 3);
  // malik çıkar
  const kayitSayi = await db.daireKisi.count({ where: { daireId: dh.id } });
  assert.match(hata(await A.daireMalikCikar({ daireId: dh.id, kisiId: m1!.id, bitis: "2026-12-10" })), /aktif maliki değil/);
  assert.match(hata(await A.daireMalikCikar({ daireId: dh.id, kisiId: m3!.id, bitis: "2026-11-01" })), /önce olamaz/);
  r = await A.daireMalikCikar({ daireId: dh.id, kisiId: m3!.id, bitis: "2026-12-10" });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(await db.daireKisi.count({ where: { daireId: dh.id } }), kayitSayi, "silinmedi");
  assert.equal((await aktifMalik()).length, 2);
  const yeni4 = (await aktifMalik()).filter((k) => k !== m2k!.id);
  r = await A.daireMalikCikar({ daireId: dh.id, kisiId: yeni4[0]!, bitis: "2026-12-10" });
  assert.ok(r.ok, JSON.stringify(r));
  // son malik reddi
  assert.match(hata(await A.daireMalikCikar({ daireId: dh.id, kisiId: m2k!.id, bitis: "2026-12-11" })), /en az bir malik kalmalı; değiştir'i kullanın/);
  assert.deepEqual(await aktifMalik(), [m2k!.id]);
  // tek malikte degisenKisiId'siz değişim serbest
  r = await A.daireKisiDegistir({ daireId: dh.id, rol: "MALIK", yeniKisi: { ad: "Zzsahte", soyad: "Tek" }, baslangic: "2026-12-12" });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal((await aktifMalik()).length, 1);
  // başka site / yetkisiz
  assert.match(hata(await A.daireMalikEkle({ daireId: d2.id, yeniKisi: { ad: "A", soyad: "B" }, baslangic: "2026-12-20" })), /bulunamadı/);
  assert.match(hata(await A.daireMalikCikar({ daireId: d2.id, kisiId: k2.id, bitis: "2026-12-20" })), /bulunamadı/);
  assert.match(hata(await A.daireMalikEkle({ daireId: dh.id, kisiId: k2.id, baslangic: "2026-12-20" })), /bulunamadı/, "başka sitenin kişisi");
  const oncekiH = await db.daireKisi.count({ where: { siteId } });
  await db.kullaniciIzin.deleteMany({ where: { siteId, izin: "daire.duzenle" } });
  for (const tel of ["05550000091", "05550000003", "05550000002", "05550000007"]) {
    await girisYap(tel);
    for (const x of [
      await A.daireMalikEkle({ daireId: dh.id, yeniKisi: { ad: "A", soyad: "B" }, baslangic: "2026-12-20" }),
      await A.daireMalikCikar({ daireId: dh.id, kisiId: m2k!.id, bitis: "2026-12-20" }),
      await A.daireKisiDegistir({ daireId: dh.id, rol: "MALIK", yeniKisi: { ad: "A", soyad: "B" }, degisenKisiId: m2k!.id, baslangic: "2026-12-20" }),
    ]) assert.ok(!x.ok && /yetki|izin|değişiklik/i.test(x.hata), `${tel}: ${JSON.stringify(x)}`);
  }
  assert.equal(await db.daireKisi.count({ where: { siteId } }), oncekiH, "yetkisizde değişmedi");

  console.log("\nDA1-DUMAN TAMAM");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
