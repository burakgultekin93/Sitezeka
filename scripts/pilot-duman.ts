// PIL-A duman testi: boş (seed'siz) DB'de pilot kurulum + Pazartesi akışı. dev.db'ye DOKUNMAZ (geçici dizinde kendi DB'sini kurar).
// Çalıştırma: pnpm pilot:duman   (ya da apps/web test zincirinde)
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync, utimesSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// Next çalışma zamanı bağımlılıkları (bellekte çerez kavanozu).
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
const TEL = "05550009901"; // sahte
const TEL2 = "05550009902"; // sahte (kayıtsız)
const PAROLA = "yedek-parola-deneme-0123456789";

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "pilot-duman-"));
  const dbDosya = join(dizin, "sitezeka.db");
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "pilot-duman-gizli-anahtar-0123456789", ERISIM_SIFRE: "erisim-sifresi-1" });
  delete process.env.DEMO_BUGUN;
  try {
    adim("0. Boş DB: migrate deploy (seed YOK)");
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    assert.equal(m.status, 0, m.stdout + m.stderr);

    const { PrismaClient } = await import("@prisma/client");
    const { pilotOrtamHatalari } = await import("../apps/web/src/lib/pilot-ortam");
    const { istanbulTarihi, bugun } = await import("../apps/web/src/lib/bugun");
    const { dbYoluCoz } = await import("../apps/web/src/lib/db");
    const { pilotKur } = await import("./pilot-kur");
    const { pilotKodUret } = await import("./pilot-kod");
    const { yedekAl, eskileriSil } = await import("./pilot-yedek");
    const { geriYukle } = await import("./pilot-geri-yukle");
    const { yedekSifrele, yedekCoz } = await import("./pilot-ortak");

    const ham = new PrismaClient({ datasourceUrl: `file:${dbDosya}` });
    assert.equal(await ham.site.count(), 0, "seed'siz: site yok");
    assert.equal(await ham.kullanici.count(), 0, "seed'siz: kullanıcı yok");

    adim("1. Ortam doğrulama (OTURUM_GIZLI / ERISIM_SIFRE / DATABASE_URL zorunlu)");
    assert.deepEqual(pilotOrtamHatalari({ DEMO_MODE: "false", OTURUM_GIZLI: "x".repeat(20), ERISIM_SIFRE: "yeterli-sifre", DATABASE_URL: "file:/data/a.db" }), []);
    assert.equal(pilotOrtamHatalari({ DEMO_MODE: "false" }).length, 3, "üç zorunlu değişken de eksik");
    assert.equal(pilotOrtamHatalari({ DEMO_MODE: "false", OTURUM_GIZLI: "kisa", ERISIM_SIFRE: "yeterli-sifre", DATABASE_URL: "file:/a" }).length, 1);
    assert.deepEqual(pilotOrtamHatalari({}), [], "DEMO_MODE açıkken (demo) zorunluluk yok");
    assert.throws(() => dbYoluCoz(undefined, false), /DATABASE_URL/, "pilotta sabit dev.db'ye sessiz düşüş yok");
    assert.equal(dbYoluCoz("file:/data/sitezeka.db", false), "/data/sitezeka.db", "mutlak yol aynen");
    assert.ok(dbYoluCoz(undefined, true).endsWith("prisma/dev.db"), "demo varsayılanı korunur");

    adim("2. Gerçek tarih (İstanbul) — DEMO'da sabit");
    assert.equal(istanbulTarihi(new Date("2026-12-06T21:30:00Z")), "2026-12-07", "UTC 21:30 = İstanbul ertesi gün 00:30");
    assert.equal(istanbulTarihi(new Date("2026-12-06T20:59:00Z")), "2026-12-06");
    assert.equal(bugun(new Date("2027-03-01T10:00:00Z")), "2027-03-01", "DEMO_MODE=false: gerçek tarih");
    process.env.DEMO_MODE = "true";
    assert.equal(bugun(new Date("2027-03-01T10:00:00Z")), "2026-11-28", "DEMO_MODE=true: demo tarihi AYNEN");
    process.env.DEMO_MODE = "false";

    adim("3. pilot:kur — boş DB'ye site + YONETICI");
    await assert.rejects(() => pilotKur(ham, { siteAdi: "X Sitesi", il: "Ankara", ilce: "Çankaya", bloklar: [3], yoneticiAd: "Test", yoneticiTel: "123" }), /telefon/i);
    await assert.rejects(() => pilotKur(ham, { siteAdi: "X Sitesi", il: "Ankara", ilce: "Çankaya", bloklar: [3], aidatYontem: "arsa_payi", arsaPayi: "sonra", yoneticiAd: "Test", yoneticiTel: "0555 000 99 01" }), /arsa-payi esit/);
    assert.equal(await ham.site.count(), 0, "reddedilen kurulum hiçbir şey yazmadı");
    const k = await pilotKur(ham, { siteAdi: "Deneme Pilot Sitesi", il: "Ankara", ilce: "Çankaya", bloklar: [3, 2], aidatTL: "1.000,00", aidatYontem: "sabit", yoneticiAd: "Test Yönetici", yoneticiTel: "0555 000 99 01" });
    assert.equal(k.daireSayisi, 5);
    await assert.rejects(() => pilotKur(ham, { siteAdi: "Deneme Pilot Sitesi", il: "Ankara", ilce: "Çankaya", bloklar: [3, 2], aidatTL: "1250,00", aidatYontem: "sabit", yoneticiAd: "Test Yönetici", yoneticiTel: "0555 000 99 01" }), /zaten 1 site var/, "aynı parametrelerle tekrar çalıştırma REDDEDİLİR (idempotent değil, güvenli)");
    assert.equal(await ham.site.count(), 1); assert.equal(await ham.daire.count(), 5, "tekrar denemesi veri eklemedi");
    assert.equal(k.blokSayisi, 2);
    await assert.rejects(() => pilotKur(ham, { siteAdi: "Baska", il: "Ankara", ilce: "Çankaya", bloklar: [1], yoneticiAd: "Test", yoneticiTel: TEL }), /zaten 1 site var/);
    assert.equal(await ham.kalem.count({ where: { siteId: k.siteId } }), 9);
    assert.equal(await ham.hesap.count({ where: { siteId: k.siteId } }) > 20, true, "hesap planı yazıldı");
    assert.equal(await ham.kasaHesap.count({ where: { siteId: k.siteId } }), 1, "Nakit Kasa");
    assert.equal(await ham.cariHesap.count({ where: { siteId: k.siteId } }), 5);
    assert.equal((await ham.kullaniciRol.findMany({ where: { siteId: k.siteId } })).map((r) => r.rol).join(), "YONETICI");
    assert.equal(await ham.denetimIzi.count({ where: { siteId: k.siteId } }), 1);

    adim("4. Pilot giriş: SMS yok, kod pilot:kod ile");
    const O = await import("../apps/web/src/lib/oturum");
    const I = await import("../apps/web/src/lib/oturum-imza");
    const g1 = await O.kodGonder(TEL);
    assert.ok(g1.ok && !g1.demoKod, "kod ekranda dönmez");
    const g2 = await O.kodGonder(TEL2);
    assert.deepEqual(Object.keys(g2).sort(), Object.keys(g1).sort(), "kayıtlı/kayıtsız numara ayırt edilemez");
    await assert.rejects(() => O.aktifSiteId(), /Giriş yapmanız gerekiyor/, "oturumsuz demo yönetici YOK");
    assert.equal((await O.yetkiliSiteler()).length, 0);
    assert.equal((await O.kodDogrula(TEL, "123456")).ok, false, "kod üretilmeden giriş yok");
    await assert.rejects(() => pilotKodUret(ham, TEL2), /kayıtlı aktif bir kullanıcı yok/);
    const kod = await pilotKodUret(ham, TEL, 10);
    const satir = await ham.girisKodu.findFirstOrThrow({ where: { telefon: TEL }, orderBy: { olusturma: "desc" } });
    assert.ok(!JSON.stringify(satir).includes(kod.kod) && /^[0-9a-f]{64}$/.test(satir.kodHash), "kod düz metin saklanmaz (HMAC)");
    assert.ok(satir.sonGecerlilik.getTime() - Date.now() <= 10 * 60_000 && satir.sonGecerlilik.getTime() > Date.now(), "süreli");
    const yanlis = kod.kod === "000000" ? "111111" : "000000";
    assert.equal((await O.kodDogrula(TEL, yanlis)).ok, false);
    const d = await O.kodDogrula(TEL, kod.kod);
    assert.ok(d.ok, JSON.stringify(d));
    assert.equal((await O.kodDogrula(TEL, kod.kod)).ok, false, "tek kullanımlık");
    // süresi dolmuş kod
    await pilotKodUret(ham, TEL, 1);
    await ham.girisKodu.updateMany({ where: { telefon: TEL, kullanildi: false }, data: { sonGecerlilik: new Date(Date.now() - 1000) } });
    assert.equal((await O.kodDogrula(TEL, "000000")).ok, false);
    const ob = await O.aktifBaglam();
    assert.equal(ob.siteId, k.siteId);
    assert.deepEqual(ob.roller, ["YONETICI"]);
    assert.equal(ob.demoYonetici, false);
    const gost = await O.kullaniciGostergesi();
    assert.equal(gost.demo, false, "demo şeridi gizli");

    adim("5. Demo artıkları DEMO_MODE=false'ta KESİN kapalı");
    const BA = await import("../apps/web/src/app/(yonetici)/banka/actions");
    const FA = await import("../apps/web/src/app/(yonetici)/faturalar/actions");
    const TK = await import("../apps/web/src/app/(yonetici)/takvim/actions");
    const GK = await import("../apps/web/src/lib/veri/genel-kurul-actions");
    const DS = await import("../apps/web/src/lib/veri/demo-sifirla");
    const once = { site: await ham.site.count(), daire: await ham.daire.count() };
    for (const r of [await BA.demoSifirla(), await BA.ornekEkstreYukle(), await FA.faturaDemoSifirla(), await TK.takvimDemoSifirla()]) assert.equal(r.tamam, false, JSON.stringify(r));
    for (const r of [await GK.demoSifirla(), await GK.hizliDemoKatilim(), await GK.hizliDemoOylama()]) assert.equal(r.ok, false, JSON.stringify(r));
    await assert.rejects(() => DS.demoVerisiniSifirla(), /DEMO_MODE=false/);
    const sd = spawnSync("pnpm", ["exec", "tsx", "prisma/seed.ts"], { cwd: KOK, env: process.env, encoding: "utf8" });
    assert.notEqual(sd.status, 0, "seed.ts DEMO_MODE=false'ta çalışmaz");
    assert.deepEqual({ site: await ham.site.count(), daire: await ham.daire.count() }, once, "veri etkilenmedi");
    const KV = await import("../apps/web/src/lib/kvkk");
    const kd = await KV.kvkkDegerlerGetir();
    assert.equal(kd.site_adi, "Deneme Pilot Sitesi", "KVKK site adı gerçek siteden");
    assert.ok(!("site_adres" in kd) && !JSON.stringify(kd).includes("Kalevar"), "sahte adres/Kalevar yok");
    const TKV = await import("../apps/web/src/lib/veri/takvim");
    const ty = await TKV.yukumlulukleriYukle();
    assert.equal(ty.takipBasi, `${new Date().toISOString().slice(0, 7)}-01`, "TAKIP_BASI = site kuruluş ayı");

    adim("6. Pazartesi: elle daire/malik girişi (boş sitede)");
    const AK = await import("../apps/web/src/lib/veri/aktarim-actions");
    const csvFd = (satirlar: string[][], tur = "DAIRE_MALIK") => {
      const b = ["Blok", "Daire No", "Malik Adı", "Kiracı Adı", "Arsa Payı", "m²", "Kişi Sayısı", "Telefon"];
      const fd = new FormData();
      fd.set("dosya", new File(["﻿" + [b, ...satirlar].map((s) => s.join(";")).join("\n") + "\n"], "elle-giris.csv", { type: "text/csv" }));
      fd.set("tur", tur); fd.set("bicim", "SITEZEKA_SABLONU");
      fd.set("secenek", JSON.stringify({ hataliAtla: false, mod: "GUNCELLE", kesirOku: true }));
      return fd;
    };
    // Mevcut 5 daireye malik + arsa payı (toplam 1000'de pay), yeni daire (C-1) eklenir.
    const satirlar = [
      ["A", "1", "Deneme Malik Bir", "", "300/1000", "100", "3", "05550009911"],
      ["A", "2", "Deneme Malik Iki", "", "200/1000", "90", "2", "05550009912"],
      ["A", "3", "Deneme Malik Uc", "", "200/1000", "90", "2", ""],
      ["B", "1", "Deneme Malik Dort", "", "200/1000", "90", "4", ""],
      ["B", "2", "Deneme Malik Bes", "", "100/1000", "60", "1", ""],
    ];
    const on = await AK.aktarimOnizle(csvFd(satirlar));
    if (!on.ok) console.log(on);
    console.log("   önizleme:", on.ok ? on.sonuc.onizleme.ozet : "", on.ok ? JSON.stringify(on.sonuc.onizleme.hatalar.slice(0, 3)) : "");
    const uy = await AK.aktarimUygula(csvFd(satirlar));
    assert.ok(uy.ok, JSON.stringify(uy));
    const dA1 = await ham.daire.findFirstOrThrow({ where: { siteId: k.siteId, no: "1", blok: { ad: "A Blok" } } });
    const A1 = await ham.cariHesap.findFirstOrThrow({ where: { siteId: k.siteId, daireId: dA1.id, tur: "UYE_MALIK" } });
    assert.ok(A1.ad.includes("Deneme Malik Bir") && !A1.ad.includes("girilmedi"), "malik adı cariye yazıldı: " + A1.ad);
    const ekle = csvFd([["C", "1", "Deneme Malik Alti", "", "", "70", "2", ""]]);
    const ekleOn = await AK.aktarimOnizle(ekle);
    console.log("   yeni daire ekleme önizleme:", ekleOn.ok ? ekleOn.sonuc.onizleme.ozet : ekleOn.hata);

    adim("7. Kasa/banka: hesap ekle + AÇILIŞ bakiyesi");
    const KS = await import("../apps/web/src/lib/veri/kasa-actions");
    const kl = await KS.kasaHesaplari();
    assert.ok(kl.ok);
    const nakit = kl.kasalar.hesaplar[0]!;
    const bnk = await KS.kasaHesabiEkle({ ad: "Banka (aidat)", tur: "BANKA" });
    assert.ok(bnk.ok, JSON.stringify(bnk));
    const bugunTr = bugun();
    const ac = await KS.kasaAcilisBakiyesi({ kasaId: bnk.kasa.id, tutarKurus: 1_250_000, tarih: bugunTr, aciklama: "Devreden" });
    assert.ok(ac.ok, JSON.stringify(ac));
    assert.equal(ac.sonuc.bakiyeKurus, 1_250_000);
    assert.equal((await KS.kasaAcilisBakiyesi({ kasaId: bnk.kasa.id, tutarKurus: 5, tarih: bugunTr })).ok, false, "hesap başına tek açılış");
    assert.equal((await KS.kasaAcilisBakiyesi({ kasaId: nakit.id, tutarKurus: 100, tarih: "2999-01-01" })).ok, false, "ileri tarih yok");
    assert.equal((await KS.kasaAcilisBakiyesi({ kasaId: nakit.id, tutarKurus: 0, tarih: bugunTr })).ok, false, "sıfır tutar yok");
    const kl2 = await KS.kasaHesaplari();
    assert.ok(kl2.ok && kl2.kasalar.genelToplamKurus === 1_250_000);

    adim("8. Avans: tahakkuk YOKKEN 2 aylık tahsilat -> alacak; sonra tahakkukta otomatik mahsup");
    const TA = await import("../apps/web/src/lib/veri/tahsilat-actions");
    const BO = await import("../apps/web/src/lib/veri/borclandirma-actions");
    const DR = await import("../apps/web/src/lib/veri/daireler");
    assert.equal(DR.BUGUN, istanbulTarihi(), "BUGUN gerçek tarih");
    const tah = await TA.tahsilatKaydet({ daireKod: "A-1", tutarKurus: 200_000, tarih: bugunTr, kasaId: bnk.kasa.id, odeyenSifat: "MALIK", yontem: "HAVALE_EFT", aciklama: "2 aylık avans" });
    assert.ok(tah.ok, JSON.stringify(tah));
    assert.equal(tah.sonuc.avansKurus, 200_000, "tahakkuk yok -> tamamı avans");
    let a1 = (await DR.daireleriGetir()).find((x) => x.id === "A-1")!;
    console.log("   A-1 avans sonrası:", { borc: a1.borcKurus, alacak: a1.bakiye.alacakBakiyesiKurus });
    assert.equal(a1.borcKurus, 0);
    assert.equal(a1.bakiye.alacakBakiyesiKurus, 200_000, "alacak bakiyesi 2.000 TL");

    adim("9. Aidat tahakkuku: sabit tutar (aidat grubu) ve arsa payına göre");
    const donem = bugunTr.slice(0, 7);
    const vade = `${donem}-28`;
    const onz = await BO.borclandirmaOnizle({ tur: "AIDAT", donem, vade, yontem: "AIDAT_GRUBU", tutarKurus: 0, hedef: "TUMU", aciklama: "Aidat", sorumlu: "MALIK" } as never);
    assert.ok(onz.ok, JSON.stringify(onz));
    console.log("   önizleme: ", onz.onizleme.satirlar.length, "daire, toplam", onz.onizleme.satirlar.reduce((s, x) => s + x.tutarKurus, 0));
    const uyg = await BO.borclandirmaUygula(onz.onizleme);
    assert.ok(uyg.ok, JSON.stringify(uyg));
    const dl = await DR.daireleriGetir();
    const A1b = dl.find((x) => x.id === "A-1")!;
    const A2 = dl.find((x) => x.id === "A-2")!;
    console.log("   A-1:", { borc: A1b.borcKurus, alacak: A1b.bakiye.alacakBakiyesiKurus }, " A-2:", { borc: A2.borcKurus });
    assert.equal(A2.borcKurus, 100_000, "avansı olmayan daire: 1.000 TL borç");
    assert.equal(A2.gecikmis, false, "vadesi gelmemiş borç gecikmiş sayılmaz (gerçek tarih)");
    // H3: vadesi gelmiş borç yokken (vade ayın 28'i, bugün erken) panel oranı 100 ilan etmez: payda 0 -> kart "—" gösterir.
    const PN = await import("../apps/web/src/lib/veri/panel");
    const pv = await PN.panelVeri();
    if (vade > bugunTr) {
      assert.equal(pv.tahsilatVadesiGelenKurus, 0, "vadesi gelmiş anapara yok: payda 0 (panel '—' gösterir)");
      assert.ok(pv.grafik.every((g) => g.tahakkukKurus === 0), "YK-B: vadesi gelmemiş tahakkuk gelire girmez (muhasebe fişi vade tarihinde kesilir)");
      assert.equal(await ham.yevmiyeFis.count({ where: { tur: "BORCLANDIRMA" } }), 0, "YK-B: vadesi gelmemiş tahakkukta borçlandırma fişi yok");
    } else {
      assert.ok(pv.tahsilatVadesiGelenKurus > 0 && pv.tahsilatOrani < 100, "vadesi gelmiş borç ödenmemiş: oran 100'ün altında");
    }
    // 2. ay: avansın kalanı otomatik mahsup edilir (A-1 borç 0, alacak 0).
    const sonrakiAy = new Date(Date.UTC(+donem.slice(0, 4), +donem.slice(5, 7), 1)).toISOString().slice(0, 7);
    const on2 = await BO.borclandirmaOnizle({ tur: "AIDAT", donem: sonrakiAy, vade: `${sonrakiAy}-28`, yontem: "AIDAT_GRUBU", tutarKurus: 0, hedef: "TUMU", aciklama: "Aidat 2. ay", sorumlu: "MALIK" } as never);
    assert.ok(on2.ok, JSON.stringify(on2));
    assert.ok((await BO.borclandirmaUygula(on2.onizleme)).ok);
    const A1c = (await DR.daireleriGetir()).find((x) => x.id === "A-1")!;
    console.log("   A-1 2. ay sonrası:", { borc: A1c.borcKurus, alacak: A1c.bakiye.alacakBakiyesiKurus });
    if (vade > bugunTr) {
      // YK-B / ONAY-25 S-7: vadesi gelmemiş tahakkuka avans otomatik mahsup EDİLMEZ; alacak durur, Borç (vadesi gelmiş) 0, Yaklaşan 2.000
      assert.equal(A1c.bakiye.vadesiGelmisKurus, 0, "vadesi gelmiş borç yok");
      assert.equal(A1c.bakiye.yaklasanKurus, 200_000, "iki aylık tahakkuk Yaklaşan");
      assert.equal(A1c.bakiye.alacakBakiyesiKurus, 200_000, "2 aylık avans alacak olarak durur (vade gününde mahsup edilir)");
    } else {
      assert.equal(A1c.borcKurus, 0, "2 aylık avans iki tahakkuku da kapattı");
      assert.equal(A1c.bakiye.alacakBakiyesiKurus, 0);
    }
    assert.equal((await DR.daireleriGetir()).find((x) => x.id === "A-2")!.borcKurus, 200_000, "avanssız daire 2 aylık borçlu");
    // Arsa payına göre: YAKIT toplam 10.000,00 TL, paylar 300/200/200/200/100 (+C-1 yok -> 5 daire)
    // Arsa payı girilmemişken (kurulumda "sonra") ARSA_PAYI/M2 borçlandırma ENGELLENİR; kısmi girişte girilenlere fazla yazılmaz.
    const paylarOrj = await ham.daire.findMany({ select: { id: true, arsaPayi: true } });
    const arsaIstek = { tur: "YAKIT", donem, vade, yontem: "ARSA_PAYI", tutarKurus: 1_000_000, hedef: "TUMU", aciklama: "Yakıt", sorumlu: "MALIK" } as never;
    await ham.daire.updateMany({ data: { arsaPayi: 0 } });
    const hepsiBos = await BO.borclandirmaOnizle(arsaIstek);
    assert.ok(hepsiBos.ok && !hepsiBos.onizleme.uygulanabilir && hepsiBos.onizleme.engeller.some((e) => /Arsa payı girilmemiş daire/.test(e)), "hiç arsa payı yok: engel");
    await ham.daire.update({ where: { id: paylarOrj[0]!.id }, data: { arsaPayi: 300 } });
    const kismi = await BO.borclandirmaOnizle(arsaIstek);
    assert.ok(kismi.ok && !kismi.onizleme.uygulanabilir && kismi.onizleme.engeller.some((e) => /Arsa payı girilmemiş daire/.test(e)), "kısmi giriş: engel (girilenlere fazla borç yazılmaz)");
    for (const x of paylarOrj) await ham.daire.update({ where: { id: x.id }, data: { arsaPayi: x.arsaPayi } });
    const yak = await BO.borclandirmaOnizle({ tur: "YAKIT", donem, vade, yontem: "ARSA_PAYI", tutarKurus: 1_000_000, hedef: "TUMU", aciklama: "Yakıt", sorumlu: "MALIK" } as never);
    assert.ok(yak.ok, JSON.stringify(yak));
    const pay = Object.fromEntries(yak.onizleme.satirlar.map((s) => [s.daireKod, s.tutarKurus]));
    console.log("   pay:", pay, (await ham.daire.findMany({ select: { no: true, arsaPayi: true, arsaPayiPayda: true, m2: true } })).map((x) => `${x.no}:${x.arsaPayi}/${x.arsaPayiPayda}/${x.m2}`).join(" ")); assert.deepEqual(pay, { "A-1": 300_000, "A-2": 200_000, "A-3": 200_000, "B-1": 200_000, "B-2": 100_000 }, "arsa payına göre dağılım, toplam 10.000 TL");
    assert.equal(Object.values(pay).reduce((s, x) => s + x, 0), 1_000_000);

    adim("10. Yedek -> geri yükleme denemesi");
    const yedekDizin = join(dizin, "yedek");
    const y1 = await yedekAl({ dbYolu: dbDosya, dizin: yedekDizin, parola: PAROLA, saklaGun: 30 });
    const sifreli = readFileSync(y1.dosya);
    assert.ok(!sifreli.includes(Buffer.from("Deneme Malik Bir")) && !sifreli.includes(Buffer.from("SQLite format")), "yedek şifreli: düz metin yok");
    assert.throws(() => yedekCoz(sifreli, "baska-parola-0123456789"), /parola yanlış/);
    const boz = Buffer.from(sifreli); boz[boz.length - 40]! ^= 0xff;
    assert.throws(() => yedekCoz(boz, PAROLA), /bozulmuş/);
    assert.throws(() => yedekSifrele(Buffer.from("x"), "kisa"), /16 karakter/);
    const gy = join(dizin, "geri", "sitezeka.db");
    const r = await geriYukle({ dosya: y1.dosya, hedef: gy, parola: PAROLA, onayla: false });
    assert.equal(r.site, 1);
    const g = new PrismaClient({ datasourceUrl: `file:${gy}` });
    assert.equal(await g.daire.count(), 5);
    assert.equal(await g.odeme.count(), await ham.odeme.count(), "ödeme sayısı aynı");
    assert.equal((await g.yevmiyeSatir.aggregate({ _sum: { borcKurus: true } }))._sum.borcKurus, (await ham.yevmiyeSatir.aggregate({ _sum: { borcKurus: true } }))._sum.borcKurus, "defter toplamı aynı");
    assert.equal((await g.cariHesap.findFirstOrThrow({ where: { daireId: dA1.id, tur: "UYE_MALIK" } })).ad, A1.ad);
    await g.$disconnect();
    await assert.rejects(() => geriYukle({ dosya: y1.dosya, hedef: gy, parola: PAROLA, onayla: false }), /--onayla/, "mevcut DB izinsiz ezilmez");
    const r2 = await geriYukle({ dosya: y1.dosya, hedef: gy, parola: PAROLA, onayla: true });
    assert.ok(r2.onceki && readdirSync(join(dizin, "geri")).some((a) => a.includes(".onceki-")), "eski DB saklandı");
    // saklama: 40 günlük eski yedekler silinir, en yeni 7 korunur
    for (let i = 0; i < 10; i++) {
      const t = new Date(Date.now() - (40 + i) * 86_400_000);
      const ad = `sitezeka-${t.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z")}.db.gz.enc`;
      writeFileSync(join(yedekDizin, ad), "x"); utimesSync(join(yedekDizin, ad), t, t);
    }
    const sil = eskileriSil(yedekDizin, 30);
    assert.equal(sil.length, 4, "11 yedekten en yeni 7 kalır (hepsi 30 günden eski olanlar: 10 eskinin 4'ü)");
    assert.ok(readdirSync(yedekDizin).includes(y1.dosya.split("/").pop()!), "güncel yedek korunur");
    adim("11. Yedek doğrulama + yaş kontrolü + günlük özet");
    const { yedekDogrula } = await import("./pilot-yedek-dogrula");
    const { yedekYasi } = await import("./pilot-yedek-yas");
    const { ozetMetni, logOzetle } = await import("./pilot-gunluk-ozet");
    const dg = await yedekDogrula({ dizin: yedekDizin, parola: PAROLA, canliDb: dbDosya });
    assert.ok(dg.tamam, JSON.stringify(dg));
    assert.equal(dg.dosya, y1.dosya.split("/").pop(), "en yeni yedek doğrulandı (sahte 'x' dosyaları değil)");
    assert.ok(dg.tablo > 20 && dg.canliTablo === dg.tablo && dg.site === 1, JSON.stringify(dg));
    await assert.rejects(() => yedekDogrula({ dizin: yedekDizin, parola: "baska-parola-0123456789", canliDb: dbDosya }), /parola yanlış/, "yanlış parola doğrulamayı düşürür");
    const bozuk = join(dizin, "sitezeka-20300101T000000Z.db.gz.enc"); writeFileSync(bozuk, boz);
    await assert.rejects(() => yedekDogrula({ dizin: yedekDizin, parola: PAROLA, dosya: bozuk }), /bozulmuş/, "bozuk yedek reddedilir");
    assert.ok(!readdirSync(tmpdir()).some((a) => a.startsWith("yedek-dogrula-") && readdirSync(join(tmpdir(), a)).length > 0), "geçici açılmış yedek temizlendi");
    const t0 = new Date();
    assert.equal(yedekYasi(yedekDizin, new Date(t0.getTime() + 3_600_000)).eski, false, "1 saatlik yedek taze");
    const eski = yedekYasi(yedekDizin, new Date(t0.getTime() + 27 * 3_600_000));
    assert.ok(eski.eski && /UYARI: son yedek 2[67](\.\d)? saat/.test(eski.mesaj), eski.mesaj);
    assert.equal(yedekYasi(join(dizin, "bos-klasor"), t0).var, false, "yedek hiç yoksa uyarı");
    assert.ok(yedekYasi(join(dizin, "bos-klasor"), t0).eski);
    const logD = join(dizin, "log"); mkdirSync(logD);
    const lg = (dk: number, mesaj: string, seviye = "hata") => JSON.stringify({ zaman: new Date(t0.getTime() - dk * 60_000).toISOString(), seviye, yol: "/panel", mesaj });
    writeFileSync(join(logD, `sitezeka-${t0.toISOString().slice(0, 10)}.jsonl`), [lg(5, "Boom 12"), lg(6, "Boom 99"), lg(7, "Başka hata"), lg(60 * 30, "ESKİ (24 saatten eski)"), lg(1, "bilgi", "uyari"), "{bozuk"].join("\n") + "\n");
    const lo = logOzetle(logD, t0);
    assert.equal(lo.hata, 3, "24 saatten eski sayılmaz"); assert.equal(lo.uyari, 1); assert.equal(lo.bozuk, 1);
    assert.equal(lo.enSik[0]!.sayi, 2, "sayı farklı olsa da aynı hata gruplanır"); assert.equal(lo.enSik.length, 2);
    const oz = ozetMetni({ logDizin: logD, yedekDizin: yedekDizin, diskYolu: dizin, simdi: new Date(t0.getTime() + 27 * 3_600_000) });
    assert.ok(oz.kritik && /UYARI: son yedek/.test(oz.metin) && /Disk: %\d+ dolu/.test(oz.metin), oz.metin);
    const oz2 = ozetMetni({ logDizin: logD, yedekDizin: yedekDizin, diskYolu: dizin, simdi: new Date(t0.getTime() + 60_000) });
    assert.ok(/Hata sayısı: 3/.test(oz2.metin) && /\[2x\] Boom 12/.test(oz2.metin), oz2.metin);
    console.log(oz2.metin.split("\n").map((x) => "   " + x).join("\n"));
    adim("12. scripts/pilot.sh: konteyner içi yönlendirme (docker'sız yerel karşılık)");
    const sh = (...a: string[]) => spawnSync("sh", ["scripts/pilot.sh", ...a], { cwd: KOK, env: { ...process.env, PILOT_KONTEYNER: "1" }, encoding: "utf8" });
    const bil = sh("bilinmeyen");
    assert.equal(bil.status, 1, "bilinmeyen alt komut reddedilir"); assert.ok(/Kullanım/.test(bil.stderr));
    const bsl = sh("baslat");
    assert.equal(bsl.status, 1, "baslat konteyner içinde yok"); assert.ok(/Kullanım/.test(bsl.stderr));
    const ky = sh("yedek-yas");
    assert.ok(ky.status === 0 || ky.status === 1, "yedek-yas pilot-yedek-yas.ts'e ulaşır (hata değil, uyarı çıkışı)"); assert.ok(/yedek/i.test(ky.stdout + ky.stderr), ky.stdout + ky.stderr);
    await ham.$disconnect();
    console.log("\npilot-duman: TAMAM");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
