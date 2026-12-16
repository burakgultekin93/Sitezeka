// RP-4 / RP4-2 / RP4-6 / RP4-7 duman testi (test zincirinde). Geçici BOŞ DB (yalnız migrate deploy, seed YOK), DEMO_MODE=false. dev.db'ye dokunmaz. Tüm veri sahte.
//  A. Banka kasası yokken banka onayı BAŞTAN engellenir (mesaj gerçeği söyler), hiçbir kayıt yazılmaz.
//  B. Banka kasası varken onay: Odeme + hareket ONAYLI + TAHSILAT fişi birlikte (fişli).
//  C. Fiş yazılamazsa (kilitli dönem) banka onayı da fatura onayı da HİÇBİR kayıt bırakmaz (yarım kayıt yok).
//  D. Fatura dağıtımı: Gider + dağıtım + tahakkuk + fişler birlikte.
//  E. fis-onarim: fişsiz kalmış Odeme/Gider -> kuru yazmaz, --uygula fişler, ikinci çalıştırma sıfır; DenetimIzi var.
//  F. RP4-7: rapor önbelleği TTL 10 sn; AI istemcisi yokken banka eşleştirme hata vermez.
// Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/rp4-duman.ts
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";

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
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {}, unstable_cache: (f: unknown) => f };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const adim = (m: string) => console.log(`\n== ${m}`);

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "rp4-"));
  const dbDosya = join(dizin, "rp4.db");
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "false", OTURUM_GIZLI: "rp4-gizli-anahtar-0123456789012345", ACIK_KAYIT: "true" });
  delete process.env.NODE_OPTIONS;
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    if (m.status !== 0) throw new Error(m.stdout + m.stderr);
    const { db } = await import("../apps/web/src/lib/db");
    const IM = await import("../apps/web/src/lib/oturum-imza");
    const KA = await import("../apps/web/src/lib/veri/kurulum-actions");
    const { BUGUN } = await import("../apps/web/src/lib/veri/daireler");
    const kasa = await import("../apps/web/src/lib/veri/kasa");
    const borc = await import("../apps/web/src/lib/veri/borclandirma");
    const BA = await import("../apps/web/src/app/(yonetici)/banka/actions");
    const FA = await import("../apps/web/src/app/(yonetici)/faturalar/actions");
    const { siteFisOnar } = await import("./fis-onarim");
    const { BANKA_KASASI_YOK_MESAJI } = await import("../apps/web/src/lib/veri/tahsilat");

    const k1 = await db.kullanici.create({ data: { ad: "Kurucu (sahte)", girisEposta: "rp4@ornek.test" } });
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k1.id, a: k1.ad, e: Date.now() + 3_600_000, r: [], m: "E" }));
    const ay0 = BUGUN.slice(0, 7);
    const S = (o: Record<string, unknown>) => ({ blok: "A Blok", no: "1", ...o });
    const kur = await KA.siteKurV2({
      site: { ad: "Test Sitesi (sahte)", il: "Ankara", ilce: "Çankaya", acilisTarihi: `${ay0}-01`, payda: 300 },
      bloklar: [{ ad: "A Blok" }],
      satirlar: [
        S({ no: "1", m2: "100", pay: "100", malikAd: "Ali Deneme", malikTel: "5551112233" }),
        S({ no: "2", m2: "100", pay: "100", malikAd: "Veli Deneme", malikTel: "5551112244" }),
        S({ no: "3", m2: "100", pay: "100", malikAd: "Ayse Deneme", malikTel: "5551112255" }),
      ],
      aidat: { kural: "SABIT", tutarKurus: 100000, vadeGunu: 10 },
    } as never);
    if (!kur.tamam) throw new Error(JSON.stringify(kur));
    const siteId = (kur as { siteId: string }).siteId;
    const sayim = async () => ({
      odeme: await db.odeme.count({ where: { siteId } }),
      gider: await db.gider.count({ where: { siteId } }),
      tahakkuk: await db.tahakkuk.count({ where: { siteId } }),
      fis: await db.yevmiyeFis.count({ where: { siteId } }),
      mahsup: await db.mahsup.count({ where: { siteId } }),
    });
    const fissiz = async () => ({
      odeme: await db.odeme.count({ where: { siteId, durum: "AKTIF", fisId: null } }),
      gider: await db.gider.count({ where: { siteId, durum: "ONAYLI", fisId: null } }),
    });
    const kilitle = async (t: string | null) => { await db.siteAyar.update({ where: { siteId }, data: { kilitTarihi: t ? new Date(`${t}T00:00:00Z`) : null } }); };
    const hareketEkle = async (aciklama: string, tutar: string) => {
      const r = await BA.hareketElleEkle({ tarih: BUGUN, aciklama, tutar, yon: "GELEN" });
      assert.ok(r.tamam, JSON.stringify(r));
      return (await db.bankaHareket.findFirstOrThrow({ where: { siteId, dosyaHash: "ELLE", aciklama } })).id;
    };

    // aidat tahakkuku (borç oluşsun)
    const o1 = await borc.borclandirmaOnizle({ tur: "AIDAT", donem: ay0, vade: `${ay0}-10`, yontem: "AIDAT_GRUBU", tutarKurus: 0, hedef: "TUMU", aciklama: "Aidat test", sorumlu: "MALIK" } as never);
    await borc.borclandirmaUygula(o1);
    assert.equal((await kasa.kasaHesaplari()).hesaplar.some((x) => /banka/i.test(x.ad)), false, "kurulum yalnız nakit kasa açar");

    adim("A. Banka kasası YOK: onay baştan engellenir, hiçbir kayıt yazılmaz (RP4-2, B2)");
    const h1 = await hareketEkle("RP4 gelen havale A-2 birinci", "400,00");
    const once = await sayim();
    const a1 = await BA.tekOnayla(h1, "A-2");
    assert.equal(a1.tamam, false);
    assert.equal(a1.mesaj, "Önce Kasa ve Banka ekranından banka hesabı ekleyin.");
    assert.equal(BANKA_KASASI_YOK_MESAJI, a1.mesaj);
    assert.deepEqual(await sayim(), once, "hiçbir kayıt yazılmadı");
    assert.equal((await db.bankaHareket.findUniqueOrThrow({ where: { id: h1 } })).durum, "YENI", "hareket YENI kaldı: yeniden deneme yolu açık");
    assert.deepEqual(await fissiz(), { odeme: 0, gider: 0 });

    adim("F1. RP4-7: AI istemcisi yok (DEMO_MODE=false) -> eşleştirme hata vermedi (yukarıdaki onay denemesi bankaVeriGetir'den geçti)");
    const { bankaVeriGetir } = await import("../apps/web/src/lib/veri/banka");
    const veri = await bankaVeriGetir();
    assert.ok(veri.satirlar.some((s) => s.id === h1), "satır listede, kural tabanlı");

    adim("B. Banka kasası eklenince onay: Odeme + ONAYLI + TAHSILAT fişi birlikte");
    await kasa.kasaHesabiEkle({ ad: "Banka Hesabı (sahte)", tur: "BANKA" });
    const fisOnce = await db.yevmiyeFis.count({ where: { siteId } });
    const b1 = await BA.tekOnayla(h1, "A-2");
    assert.ok(b1.tamam, JSON.stringify(b1));
    const od1 = await db.odeme.findFirstOrThrow({ where: { siteId, bankaHareketId: h1 } });
    assert.ok(od1.fisId, "Odeme fişli");
    assert.equal((await db.bankaHareket.findUniqueOrThrow({ where: { id: h1 } })).durum, "ONAYLI");
    assert.equal(await db.yevmiyeFis.count({ where: { siteId } }), fisOnce + 1, "tek TAHSILAT fişi");
    const banka = await db.kasaHesap.findFirstOrThrow({ where: { siteId, tur: "BANKA" } });
    assert.equal(od1.kasaHesapId, banka.id);
    assert.deepEqual(await fissiz(), { odeme: 0, gider: 0 });
    assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "Odeme", kayitId: od1.id } }) >= 2, "denetim izi: oluştur + muhasebeye bağla");

    adim("C1. Fiş yazılamazsa (kilitli dönem) banka onayı da yazılmaz");
    const h2 = await hareketEkle("RP4 gelen havale A-3 ikinci", "250,00");
    await kilitle("2100-01-01");
    const once2 = await sayim();
    const c1 = await BA.tekOnayla(h2, "A-3");
    assert.equal(c1.tamam, false);
    assert.match(c1.mesaj, /hiçbir kayıt yazılmadı/);
    assert.deepEqual(await sayim(), once2, "yarım kayıt yok (Odeme/fiş/mahsup değişmedi)");
    assert.equal((await db.bankaHareket.findUniqueOrThrow({ where: { id: h2 } })).durum, "YENI");
    assert.deepEqual(await fissiz(), { odeme: 0, gider: 0 });

    adim("C2. Fiş yazılamazsa fatura onayı da hiçbir kayıt bırakmaz");
    const form = (ad: string) => ({ tedarikci: ad, faturaTuru: "ELEKTRIK", donemBaslangic: "2026-11-01", donemBitis: "2026-11-30", sonOdemeTarihi: "2100-12-28", tutar: "1.200,00", aboneNo: "AB-1" });
    const once3 = await sayim();
    const c2 = await FA.faturaOnayla(form("RP4 Fatura Kilitli"), "ESIT", "Elle girildi", {});
    assert.equal(c2.tamam, false, JSON.stringify(c2));
    assert.deepEqual(await sayim(), once3, "Gider/Tahakkuk/fiş yazılmadı");
    assert.deepEqual(await fissiz(), { odeme: 0, gider: 0 });
    await kilitle(null);

    adim("D. Fatura dağıtımı: Gider + dağıtım + tahakkuk + fiş birlikte");
    const d1 = await FA.faturaOnayla(form("RP4 Fatura Normal"), "ESIT", "Elle girildi", {});
    assert.ok(d1.tamam, JSON.stringify(d1));
    const g1 = await db.gider.findFirstOrThrow({ where: { siteId, tedarikci: "RP4 Fatura Normal" } });
    assert.ok(g1.fisId, "gider fişli");
    assert.equal(await db.giderDagitim.count({ where: { siteId, giderId: g1.id } }), 3);
    assert.equal(await db.tahakkuk.count({ where: { siteId, giderId: g1.id } }), 3);
    assert.deepEqual(await fissiz(), { odeme: 0, gider: 0 });

    // onay sonrası aynı hareket tekrar onaylanamaz (çift ödeme yok)
    const b2 = await BA.tekOnayla(h1, "A-2");
    assert.equal(b2.tamam, false);
    assert.equal(await db.odeme.count({ where: { siteId, bankaHareketId: h1 } }), 1);

    adim("E. fis-onarim: eski iki aşamalı yazmanın bıraktığı fişsiz kayıtlar");
    // Eski davranışın artığı taklit edilir: Odeme+hareket ONAYLI yazılmış, fiş yok; ONAYLI gider fişsiz.
    const h3 = await hareketEkle("RP4 eski artık A-1", "300,00");
    const daire1 = await db.daire.findFirstOrThrow({ where: { siteId, no: "1" } });
    const hr3 = await db.bankaHareket.findUniqueOrThrow({ where: { id: h3 } });
    const artik = await db.$transaction(async (tx) => {
      const o = await tx.odeme.create({ data: { siteId, daireId: daire1.id, tutarKurus: hr3.tutarKurus, tarih: hr3.tarih, kaynak: "BANKA", bankaHareketId: h3 } });
      await tx.bankaHareket.update({ where: { id: h3 }, data: { durum: "ONAYLI" } });
      return o;
    });
    const kalemD = await db.kalem.findFirstOrThrow({ where: { siteId, kod: "DIGER" } });
    const artikGider = await db.gider.create({ data: { siteId, kalemId: kalemD.id, tedarikci: "RP4 Artık Gider", donem: ay0, tutarKurus: 50_000, sonOdeme: new Date(`${BUGUN}T00:00:00Z`), durum: "ONAYLI", aciklama: "RP4 artık gider (sahte)" } });
    assert.deepEqual(await fissiz(), { odeme: 1, gider: 1 });
    const kuru = await siteFisOnar(siteId, BUGUN, false);
    assert.equal(kuru.fissizBankaOdeme, 1); assert.equal(kuru.fissizGider, 1); assert.equal(kuru.fissizDigerOdeme, 0);
    assert.deepEqual(await fissiz(), { odeme: 1, gider: 1 }, "kuru çalıştırma yazmaz");
    const uyg = await siteFisOnar(siteId, BUGUN, true);
    assert.equal(uyg.onarilanOdeme, 1); assert.equal(uyg.onarilanGider, 1); assert.equal(uyg.onarilamayan, 0);
    assert.deepEqual(await fissiz(), { odeme: 0, gider: 0 });
    assert.ok((await db.odeme.findUniqueOrThrow({ where: { id: artik.id } })).fisId);
    assert.ok((await db.gider.findUniqueOrThrow({ where: { id: artikGider.id } })).fisId);
    assert.ok(await db.denetimIzi.count({ where: { siteId, neden: { contains: "fis-onarim" } } }) >= 2, "onarım DenetimIzi'ne yazıldı");
    const fisSayisi = await db.yevmiyeFis.count({ where: { siteId } });
    const tekrar = await siteFisOnar(siteId, BUGUN, true);
    assert.deepEqual([tekrar.fissizBankaOdeme, tekrar.fissizGider, tekrar.onarilanOdeme, tekrar.onarilanGider], [0, 0, 0, 0], "idempotent");
    assert.equal(await db.yevmiyeFis.count({ where: { siteId } }), fisSayisi);
    // banka kasası olmayan site: onarım dokunmaz, sayıyı bildirir
    await db.kasaHesap.update({ where: { id: banka.id }, data: { aktif: false } });
    const h4 = await hareketEkle("RP4 kasasız artık A-2", "100,00");
    const hr4 = await db.bankaHareket.findUniqueOrThrow({ where: { id: h4 } });
    await db.odeme.create({ data: { siteId, daireId: daire1.id, tutarKurus: hr4.tutarKurus, tarih: hr4.tarih, kaynak: "BANKA", bankaHareketId: h4 } });
    const kasasiz = await siteFisOnar(siteId, BUGUN, true);
    assert.equal(kasasiz.bankaKasasiYok, true); assert.equal(kasasiz.onarilanOdeme, 0); assert.equal(kasasiz.onarilamayan, 1);
    await db.odeme.updateMany({ where: { bankaHareketId: h4 }, data: { durum: "IPTAL" } });

    adim("F2. RP4-7: rapor önbelleği TTL = 10 sn");
    const { surumluOnbellek } = await import("../apps/web/src/lib/veri/surum-onbellek");
    let hesap = 0;
    const gercekNow = Date.now;
    const t0 = gercekNow();
    Date.now = () => t0;
    await surumluOnbellek("rp4-ttl", async () => ++hesap);
    Date.now = () => t0 + 9_000; await surumluOnbellek("rp4-ttl", async () => ++hesap);
    assert.equal(hesap, 1, "9 sn: önbellekten");
    Date.now = () => t0 + 11_000; await surumluOnbellek("rp4-ttl", async () => ++hesap);
    assert.equal(hesap, 2, "11 sn: yeniden hesaplandı");
    Date.now = gercekNow;

    console.log("\nrp4-duman: TAMAM");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
