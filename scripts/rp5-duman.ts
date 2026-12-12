// RP-5 / YK-B duman testi (ONAY-24 2-A, ONAY-25 S-1…S-7): ileri vadeli aidat + erken ödeme + vade geçişi + raporlar + onarım betiği (iki kez).
// Geçici DB'ler (yalnız migrate deploy). Zaman yolculuğu: her FAZ ayrı süreç (DEMO_MODE açık + DEMO_BUGUN). Tüm veri sahte.
// Çalıştırma (kökten): pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/rp5-duman.ts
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
const D0 = "2026-12-05", D1 = "2026-12-10", D2 = "2027-01-10", SON = "2027-03-31";
const AIDAT = 100_000;

// ------------------------------------------------------------------ FAZ (çocuk süreç)
async function faz(ad: string) {
  const { db } = await import("../apps/web/src/lib/db");
  const IM = await import("../apps/web/src/lib/oturum-imza");
  const { raporGetir } = await import("../apps/web/src/lib/veri/rapor");
  const { panelVeri } = await import("../apps/web/src/lib/veri/panel");
  const { daireleriGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");
  const { cariListesi } = await import("../apps/web/src/lib/veri/cari");
  const kasa = await import("../apps/web/src/lib/veri/kasa");
  const tahsilat = await import("../apps/web/src/lib/veri/tahsilat");
  const borc = await import("../apps/web/src/lib/veri/borclandirma");
  const VF = await import("../apps/web/src/lib/veri/vade-fis");
  const siteBul = async () => (await db.site.findFirstOrThrow({ orderBy: { olusturma: "asc" } })).id;

  type R = { ozet: Record<string, number>; satirlar: Record<string, unknown>[]; kanit?: { mizanDengeli: boolean; defterMotorEsit: boolean } };
  const tum = { baslangic: "2000-01-01", bitis: "2100-01-01" };
  const R = async (t: string, d = tum) => (await raporGetir(t as never, d)) as unknown as R;

  /** Tüm değişmezler + sayılar. */
  async function snap(etiket: string) {
    const siteId = await siteBul();
    const m = `[${etiket}]`;
    const dl = await daireleriGetir();
    const panel = await panelVeri();
    const cariler = (await cariListesi()).filter((c) => c.tur === "MALIK" || c.tur === "KIRACI");
    const [gg, th, mz, bor, yas, bil] = await Promise.all([R("gelir-gider"), R("tahsilat"), R("mizan"), R("borclu"), R("yaslandirma"), R("bilanco")]);
    const net = (kod: string) => { const s = mz.satirlar.find((x) => x.kod === kod); return (s ? ((s.borcBakiye as number) - (s.alacakBakiye as number)) : 0) + 0; };
    const gelirNet = 0 - mz.satirlar.filter((x) => /^60[0-3]/.test(String(x.kod))).reduce((t, x) => t + ((x.borcBakiye as number) - (x.alacakBakiye as number)), 0) + 0;
    const toplam = (f: (d: (typeof dl)[number]) => number) => dl.reduce((t, d) => t + f(d), 0);
    const s = {
      vg: toplam((d) => d.bakiye.vadesiGelmisKurus), yk: toplam((d) => d.bakiye.yaklasanKurus), avans: toplam((d) => d.bakiye.alacakBakiyesiKurus),
      acik: toplam((d) => d.bakiye.borcBakiyesiKurus), defterBorc: toplam((d) => d.defterBorcKurus),
      m120: net("120"), m340: 0 - net("340") + 0, gelirNet, gg, th, bor, yas, panel,
      fisliAktif: await db.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: { not: null } } }),
      fissizAktif: await db.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: null } }),
      mahsupGelecek: await db.mahsup.count({ where: { siteId, durum: "AKTIF", tur: "ANAPARA", tahakkuk: { vade: { gt: new Date(`${BUGUN}T00:00:00.000Z`) } } } }),
      iz: await db.denetimIzi.count({ where: { siteId } }),
      fis: await db.yevmiyeFis.count({ where: { siteId } }),
    };
    assert.equal(mz.ozet.toplamBorc, mz.ozet.toplamAlacak, `${m} mizan dengeli`);
    assert.equal(bil.ozet.aktifToplam, bil.ozet.pasifToplam, `${m} bilanço aktif = pasif`);
    assert.equal(s.vg + s.yk, s.acik, `${m} Borç + Yaklaşan = motor toplam`);
    assert.equal(panel.toplamAlacakKurus, s.vg, `${m} panel Borç = vadesi gelmiş`);
    assert.equal(panel.yaklasanKurus, s.yk, `${m} panel Yaklaşan`);
    assert.equal(panel.avansKurus, s.avans, `${m} panel avans`);
    assert.equal(bor.ozet.toplam, s.vg, `${m} borçlu listesi Borç = Σ vadesi gelmiş`);
    assert.equal(bor.ozet.tumYaklasan, s.yk, `${m} borçlu listesi yaklaşan`);
    assert.equal(bor.ozet.tumBorcToplam - bor.ozet.yaklasanFissiz!, s.m120, `${m} borçlu: Borç + fişli Yaklaşan = defter 120`);
    assert.equal(s.m120, s.defterBorc, `${m} defter 120 = motor (vadesi gelmiş + fişli yaklaşan)`);
    assert.equal(bor.kanit?.defterMotorEsit, true, `${m} rozet defter = motor`);
    assert.equal(yas.ozet.yaklasan, s.yk, `${m} yaşlandırma yaklaşan`);
    assert.equal(cariler.reduce((t, c) => t + c.bakiyeKurus, 0), s.m120, `${m} cari Σ 120 = mizan 120`);
    assert.equal(cariler.reduce((t, c) => t + c.avansKurus, 0), s.m340, `${m} cari avans = mizan 340`);
    assert.equal(s.avans, s.m340, `${m} motor avans = defter 340`);
    assert.equal(gg.ozet.uyeTahsilatToplam, th.ozet.toplam, `${m} gelir-gider üye tahsilatı = tahsilat raporu`);
    assert.equal(gg.ozet.nakitGelir, gg.ozet.tahsilEdilen + gg.ozet.gelirDisiTahsil + gg.ozet.avansAlinan, `${m} nakit gelir = tahsil edilen + gelir dışı + avans`);
    assert.equal(s.mahsupGelecek, 0, `${m} vadesi gelmemiş borca mahsup yok (S-5 varsayılan kapalı)`);
    return s;
  }

  if (ad === "kur") {
    const KA = await import("../apps/web/src/lib/veri/kurulum-actions");
    const k = await db.kullanici.create({ data: { ad: "Kurucu (sahte)", girisEposta: "rp5@ornek.test" } });
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k.id, a: k.ad, e: Date.now() + 3_600_000, r: [], m: "E" }));
    const S = (no: string, ad2: string) => ({ blok: "A Blok", no, m2: "100", pay: "100", malikAd: ad2 });
    const kur = await KA.siteKurV2({
      site: { ad: "RP5 Test Sitesi (sahte)", il: "Ankara", ilce: "Çankaya", acilisTarihi: "2026-11-01", payda: 300 },
      bloklar: [{ ad: "A Blok" }],
      satirlar: [S("1", "Ali Deneme"), S("2", "Veli Deneme"), S("3", "Ayse Deneme")],
      aidat: { kural: "SABIT", tutarKurus: AIDAT, vadeGunu: 10 },
    } as never);
    if (!kur.tamam) throw new Error(JSON.stringify(kur));
    const siteId = await siteBul();
    // ileri vadeli üç aidat dönemi (12/01/02), vadeler 10'u
    for (const [donem, vade] of [["2026-12", "2026-12-10"], ["2027-01", "2027-01-10"], ["2027-02", "2027-02-10"]] as const) {
      const o = await borc.borclandirmaOnizle({ tur: "AIDAT", donem, vade, yontem: "AIDAT_GRUBU", tutarKurus: 0, hedef: "TUMU", aciklama: `RP5 ${donem}`, sorumlu: "MALIK" } as never);
      assert.deepEqual(o.engeller, [], "önizleme engeli yok");
      const u = await borc.borclandirmaUygula(o);
      assert.equal(u.tahakkukSayisi, 3);
    }
    assert.equal(await db.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: null } }), 9, "9 ileri vadeli tahakkuk fişsiz");
    assert.equal(await db.yevmiyeFis.count({ where: { siteId, tur: "BORCLANDIRMA" } }), 0, "vadesi gelmemiş tahakkuk için BORCLANDIRMA fişi yok");
    console.log("kur: TAMAM");
    return;
  }

  if (ad === "ileri-vadeli") { // bugün = D0; hiçbir vade gelmedi
    const kasaId = (await kasa.kasaHesaplari()).hesaplar[0]!.id;
    const s0 = await snap("ileri vadeli aidat");
    assert.equal(s0.vg, 0, "Borç (vadesi gelmiş) 0"); assert.equal(s0.yk, 9 * AIDAT, "Yaklaşan 9 aidat");
    assert.equal(s0.m120, 0, "defter 120 = 0 (vadesi gelmemiş 120'ye girmez)"); assert.equal(s0.gelirNet, 0, "gelir (600-603) = 0");
    assert.equal(s0.gg.ozet.doganGelir, 0); assert.equal(s0.fisliAktif, 0);
    // S-7: 2 aylık erken ödeme (A-1), vadesi gelmemiş borca mahsup edilmez, avans (340) olarak durur
    await tahsilat.tahsilatKaydet({ daireKod: "A-1", tutarKurus: 2 * AIDAT, tarih: D0, kasaId, odeyenSifat: "MALIK" }, D0);
    const s1 = await snap("erken ödeme");
    assert.equal(s1.avans, 2 * AIDAT, "avans = 2 aylık ödeme"); assert.equal(s1.m340, 2 * AIDAT, "340 = 2.000");
    assert.equal(s1.vg, 0); assert.equal(s1.yk, 9 * AIDAT, "yaklaşan değişmez (ödeme yaklaşana mahsup edilmedi)");
    assert.equal(s1.gelirNet, 0, "ödeme gelir değildir (avans)");
    assert.equal(s1.gg.ozet.uyeTahsilatToplam, 2 * AIDAT, "kasaya giren üye tahsilatı"); assert.equal(s1.gg.ozet.avansAlinan, 2 * AIDAT, "avans ayrı görünür");
    assert.equal(s1.gg.ozet.tahsilEdilen, 0, "tahsil edilen (gelir kalemlerine) 0");
    assert.equal(s1.gg.ozet.nakitGelir, 2 * AIDAT, "nakit gelir = kasaya giren");
    assert.equal(s1.th.ozet.toplam, 2 * AIDAT);
    console.log("ileri-vadeli: TAMAM"); return;
  }

  if (ad === "vade-gunu") { // bugün = D1: 1. dönem vadesi tam bugün (S-2: bugün Borç); S-7 avans otomatik mahsup
    const siteId = await siteBul();
    const once = await db.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: null, vade: { lte: new Date(`${D1}T00:00:00.000Z`) } } });
    assert.equal(once, 3);
    const k1 = await VF.vadesiGelenleriFisle(siteId, D1);
    assert.equal(k1.tahakkukSayisi, 3, "vade günü 3 tahakkuk fişlendi");
    const k2 = await VF.vadesiGelenleriFisle(siteId, D1);
    assert.equal(k2.tahakkukSayisi, 0, "ikinci çalıştırma idempotent");
    const fisSayisi = await db.yevmiyeFis.count({ where: { siteId } });
    await VF.vadesiGelenleriFisle(siteId, D1);
    assert.equal(await db.yevmiyeFis.count({ where: { siteId } }), fisSayisi, "yeni fiş yok");
    const s = await snap("vade günü");
    assert.equal(s.vg, 2 * AIDAT, "A-2, A-3 vade günü Borç (S-2); A-1 avansla kapandı");
    assert.equal(s.yk, 6 * AIDAT, "Yaklaşan 6 aidat"); assert.equal(s.avans, AIDAT, "avans 1 aylık kaldı");
    assert.equal(s.m120, 2 * AIDAT); assert.equal(s.m340, AIDAT); assert.equal(s.gelirNet, 3 * AIDAT, "gelir yalnız vadesi gelen 3 tahakkuk");
    assert.equal(s.gg.ozet.doganGelir, 3 * AIDAT);
    assert.equal(s.gg.ozet.avansMahsup, AIDAT, "avans mahsubu ayrı satır (nakit değil)");
    assert.equal(await db.mahsup.count({ where: { siteId, durum: "AKTIF" } }), 1, "tek mahsup satırı");
    console.log("vade-gunu: TAMAM"); return;
  }

  if (ad === "ikinci-vade") { // bugün = D2: avans bitti
    const siteId = await siteBul();
    const k = await VF.vadesiGelenleriFisle(siteId, D2);
    assert.equal(k.tahakkukSayisi, 3);
    const s = await snap("ikinci vade");
    assert.equal(s.avans, 0, "avans tükendi (S-7: 2 aylık avans iki vadede mahsup)"); assert.equal(s.m340, 0);
    assert.equal(s.vg - s.bor.ozet.tazminat!, 4 * AIDAT, "A-2, A-3: 2'şer aidat Borç (+ gecikme tazminatı ayrı)"); assert.equal(s.yk, 3 * AIDAT);
    assert.equal(s.gelirNet, 6 * AIDAT);
    assert.equal(s.gg.ozet.tahsilEdilen, 0, "nakit avans olarak girdi; mahsup ayrı satır");
    assert.equal(s.gg.ozet.avansMahsup, 2 * AIDAT, "iki vadede 2 aylık avans mahsup (S-7)");
    console.log("ikinci-vade: TAMAM"); return;
  }

  // ------------------------------------------------------------ onarım senaryosu
  if (ad === "eski-durum") { // bugün = D0: eski kodun ürettiği hatalı durumu taklit et (erken fiş + vadesi gelmemiş borca mahsup)
    const siteId = await siteBul();
    const kasaId = (await kasa.kasaHesaplari()).hesaplar[0]!.id;
    await tahsilat.tahsilatKaydet({ daireKod: "A-1", tutarKurus: 2 * AIDAT, tarih: D0, kasaId, odeyenSifat: "MALIK" }, D0);
    const ayar = await db.siteAyar.findUniqueOrThrow({ where: { siteId } });
    const dA1 = await db.daire.findFirstOrThrow({ where: { siteId, no: "1" } });
    const od = await db.odeme.findFirstOrThrow({ where: { siteId, daireId: dA1.id, durum: "AKTIF" } });
    await db.$transaction(async (tx) => {
      await VF.vadeFisleTx(tx as never, siteId, SON, "eski-kod-taklidi"); // tüm ileri vadeli tahakkuklar erkenden fişlenir + mahsup eski mantıkla
      await tahsilat.mahsupYenile(tx as never, siteId, [dA1.id], ayar as never, SON);
      await tahsilat.tahsilatFisiYenileTx(tx as never, siteId, od.id, SON, "eski kod taklidi");
    }, { timeout: 60_000, maxWait: 60_000 });
    const fisli = await db.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: { not: null } } });
    const gMahsup = await db.mahsup.count({ where: { siteId, durum: "AKTIF" } });
    assert.equal(fisli, 9, "taklit: 9 erken fişli tahakkuk"); assert.ok(gMahsup > 0, "taklit: vadesi gelmemiş borca mahsup var");
    console.log("eski-durum: TAMAM"); return;
  }

  if (ad === "onar-kuru" || ad === "onar-uygula" || ad === "onar-tekrar") {
    const siteId = await siteBul();
    const { siteOnar } = await import("./yk-onarim");
    const oncesi = { fis: await db.yevmiyeFis.count({ where: { siteId } }), iz: await db.denetimIzi.count({ where: { siteId } }), mh: await db.mahsup.count({ where: { siteId } }), th: await db.tahakkuk.count({ where: { siteId, fisId: null } }) };
    const r = await siteOnar(siteId, D0, ad === "onar-uygula");
    console.log(ad, JSON.stringify(r));
    const sonrasi = { fis: await db.yevmiyeFis.count({ where: { siteId } }), iz: await db.denetimIzi.count({ where: { siteId } }), mh: await db.mahsup.count({ where: { siteId } }), th: await db.tahakkuk.count({ where: { siteId, fisId: null } }) };
    if (ad === "onar-kuru") {
      assert.equal(r.erkenTahakkuk, 9); assert.equal(r.erkenFis, 3); assert.equal(r.erkenToplamKurus, 9 * AIDAT); assert.equal(r.mahsupDegisecekOdeme, 1); assert.equal(r.tersFis, 0);
      assert.deepEqual(sonrasi, oncesi, "kuru çalıştırma HİÇBİR ŞEY yazmaz");
    } else if (ad === "onar-uygula") {
      assert.equal(r.tersFis, 3, "3 erken fiş TERS fişle iptal"); assert.equal(r.tahsilatFisiYenilenen, 1);
      assert.equal(sonrasi.th, 9, "9 tahakkuk yeniden fişsiz (vade gününü bekler)");
      assert.ok(sonrasi.iz > oncesi.iz, "DenetimIzi yazıldı"); assert.ok(sonrasi.fis > oncesi.fis, "yeni (ters) fişler eklendi, eskiler silinmedi");
      assert.equal(await db.yevmiyeFis.count({ where: { siteId, durum: "TERS_EDILDI" } }) >= 3, true, "erken fişler TERS_EDILDI olarak duruyor (silinmedi)");
      assert.ok(await db.mahsup.count({ where: { siteId, durum: "IPTAL" } }) >= 1, "eski mahsup satırı IPTAL (silinmedi)");
      const s = await snap("onarım sonrası");
      assert.equal(s.yk, 9 * AIDAT, "hepsi yeniden Yaklaşan"); assert.equal(s.vg, 0); assert.equal(s.m120, 0, "120 = 0"); assert.equal(s.gelirNet, 0, "gelir = 0 (erken gelir geri alındı)");
      assert.equal(s.avans, 2 * AIDAT, "ödeme avansa çevrildi"); assert.equal(s.m340, 2 * AIDAT, "340 = avans");
      assert.equal(s.gg.ozet.uyeTahsilatToplam, 2 * AIDAT); assert.equal(s.gg.ozet.avansAlinan, 2 * AIDAT); assert.equal(s.gg.ozet.tahsilEdilen, 0);
    } else {
      assert.equal(r.erkenTahakkuk, 0); assert.equal(r.erkenFis, 0); assert.equal(r.mahsupDegisecekOdeme, 0);
      assert.equal(r.tersFis, 0); assert.equal(r.tahsilatFisiYenilenen, 0); assert.equal(r.ekFis, 0);
      assert.deepEqual(sonrasi, oncesi, "ikinci çalıştırma hiçbir şey yazmaz");
    }
    console.log(ad + ": TAMAM"); return;
  }

  if (ad === "onar-sonrasi-vade") { // bugün = D1: onarımdan sonra mekanizma yine doğru çalışır
    const siteId = await siteBul();
    assert.equal((await VF.vadesiGelenleriFisle(siteId, D1)).tahakkukSayisi, 3);
    const s = await snap("onarım + vade günü");
    assert.equal(s.vg, 2 * AIDAT); assert.equal(s.avans, AIDAT); assert.equal(s.gelirNet, 3 * AIDAT);
    console.log("onar-sonrasi-vade: TAMAM"); return;
  }
  throw new Error(`bilinmeyen faz: ${ad}`);
}

// ------------------------------------------------------------------ ana süreç
function calistir(etiket: string, dbDosya: string, bugun: string, f: string) {
  const r = spawnSync("pnpm", ["exec", "tsx", "--tsconfig", "apps/web/tsconfig.json", "scripts/rp5-duman.ts"], {
    cwd: KOK, encoding: "utf8", timeout: 280_000,
    env: { ...process.env, DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "true", DEMO_BUGUN: bugun, RP5_FAZ: f, OTURUM_GIZLI: "rp5-gizli-anahtar-0123456789012345", ACIK_KAYIT: "true", NODE_OPTIONS: "" },
  });
  const cikti = ((r.stdout ?? "") + (r.stderr ?? "")).trim();
  if (r.status !== 0) { console.error(cikti.split("\n").slice(-25).join("\n")); throw new Error(`${etiket} (${f}) BAŞARISIZ`); }
  console.log(`  ok ${etiket}/${f} (${bugun}): ${cikti.split("\n").filter((x) => /TAMAM|onar-|\{/.test(x)).slice(-2).join(" | ")}`);
}

async function ana() {
  const dizin = mkdtempSync(join(tmpdir(), "rp5-"));
  try {
    const yeniDb = (ad: string) => {
      const dosya = join(dizin, `${ad}.db`);
      const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, encoding: "utf8", env: { ...process.env, DATABASE_URL: `file:${dosya}` } });
      if (m.status !== 0) throw new Error("migrate deploy başarısız: " + (m.stdout + m.stderr).slice(-300));
      return dosya;
    };
    console.log("== A) ileri vadeli aidat + erken ödeme + vade geçişleri (S-1, S-2, S-7)");
    const a = yeniDb("a");
    calistir("A", a, D0, "kur"); calistir("A", a, D0, "ileri-vadeli"); calistir("A", a, D1, "vade-gunu"); calistir("A", a, D2, "ikinci-vade");
    console.log("== B) onarım betiği: eski hatalı durum -> kuru -> uygula -> tekrar (idempotent)");
    const b = yeniDb("b");
    calistir("B", b, D0, "kur"); calistir("B", b, D0, "eski-durum");
    calistir("B", b, D0, "onar-kuru"); calistir("B", b, D0, "onar-kuru");
    calistir("B", b, D0, "onar-uygula"); calistir("B", b, D0, "onar-tekrar");
    calistir("B", b, D1, "onar-sonrasi-vade");
    console.log("== C) teşhis betiği: senaryo DB'sinde (A, bugün = ikinci vade günü) FARK yok; B3 (erken fiş) ve B4 (vadesi gelmemiş mahsup) dahil");
    const t = spawnSync("pnpm", ["exec", "tsx", "--tsconfig", "apps/web/tsconfig.json", "scripts/rapor-teshis.ts", "--db", a], {
      cwd: KOK, encoding: "utf8", timeout: 280_000, env: { ...process.env, DEMO_MODE: "true", DEMO_BUGUN: D2, OTURUM_GIZLI: "rp5-gizli-anahtar-0123456789012345", NODE_OPTIONS: "" },
    });
    const tc = (t.stdout ?? "") + (t.stderr ?? "");
    const farklar = tc.split("\n").filter((x) => /^\s+\[FARK\]/.test(x));
    assert.equal(farklar.length, 0, "teşhis FARK vermemeli:\n" + farklar.join("\n"));
    assert.equal(t.status, 0, "teşhis çıkış kodu 0: " + tc.split("\n").slice(-6).join(" / "));
    console.log("\nRP-5 duman testi TAMAM");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}

const f = process.env.RP5_FAZ;
(f ? faz(f) : ana()).then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
