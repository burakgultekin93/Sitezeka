// RP-8 (ONAY-80 A) duman testi (test zincirinde): malik devir alacağı kiracı dönemi borcuna OTOMATİK mahsup edilmez; yönetici onayıyla uygulanır, geri alınır.
// Geçici BOŞ DB, DEMO_MODE=false. dev.db'ye dokunmaz. Tüm veri sahte.
//  A. Malik devir alacağı + kiracı borcu: mahsup yok, alacak bekler (bekleyen/uygulanabilir); malik kalemi borcu: mahsup var.
//  B. Onaylı uygulama: bölünme (toplam açılış fişiyle aynı), cariler arası fiş, DenetimIzi, defter = motor, bütünlük yeşil.
//  C. Sınır: uygulanabilirden fazla / sıfır reddedilir; izinsiz kullanıcı reddedilir.
//  D. Geri al: ters fiş, avans malik hesabında beklemeye döner; tekrar uygulanabilir; ikinci geri al reddedilir.
//  A. Devirli kurulum: Tahakkuk(DEVIR)/Odeme(kaynak DEVIR) açılış fişine bağlı, YENİ FİŞ YOK; motor borcu = devir; defter = motor (K-C/K-J1, kanıt rozeti).
//  B. İlk ödeme önce devire düşer (ESKI_BORC_ONCE); tahsilat fişi 120 DEVIR'i alacaklandırır; defter = motor.
//  C. devirTazminat kapalı: tazminat yok; açık: açılış tarihinden itibaren gün bazlı; kapatılınca geri.
//  D. DEVIR kayıtları tek tek iptal edilemez (tahsilat iptal / borç silme engeli); makbuz/panel/banka listelerinde tahsilat gibi görünmez.
//  E. devir-onarim: eski kurulumun (yalnız fiş) eksik motor kaydı KURU çalıştırmada yazılmaz, --uygula yazar, ikinci çalıştırma sıfır; DenetimIzi var.
// Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/rp7-duman.ts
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
const gunEkle = (t: string, n: number) => new Date(Date.parse(`${t}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "rp8-"));
  Object.assign(process.env, { DATABASE_URL: `file:${join(dizin, "rp8.db")}`, DEMO_MODE: "false", OTURUM_GIZLI: "rp8-gizli-anahtar-0123456789012345", ACIK_KAYIT: "true" });
  delete process.env.NODE_OPTIONS;
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    if (m.status !== 0) throw new Error(m.stdout + m.stderr);
    const { db } = await import("../apps/web/src/lib/db");
    const IM = await import("../apps/web/src/lib/oturum-imza");
    const KA = await import("../apps/web/src/lib/veri/kurulum-actions");
    const { BUGUN, daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
    const B = await import("../apps/web/src/lib/veri/borclandirma");
    const { butunlukKontrol } = await import("../apps/web/src/lib/veri/butunluk");
    const { raporGetir } = await import("../apps/web/src/lib/veri/rapor");
    const { devirEksikleriBul } = await import("../apps/web/src/lib/veri/devir");
    const AK = await import("../apps/web/src/lib/veri/devir-avans-actions");

    const k1 = await db.kullanici.create({ data: { ad: "Kurucu (sahte)", girisEposta: "rp8@ornek.test" } });
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k1.id, a: k1.ad, e: Date.now() + 3_600_000, r: [], m: "E" }));
    const ACILIS = gunEkle(BUGUN, -40);
    const VADE = gunEkle(BUGUN, -10);
    const S = (o: Record<string, unknown>) => ({ blok: "A Blok", no: "1", ...o });
    const kur = await KA.siteKurV2({
      site: { ad: "Malik Avansi Sitesi (sahte)", il: "Ankara", ilce: "Çankaya", acilisTarihi: ACILIS, payda: 1000 },
      bloklar: [{ ad: "A Blok" }],
      satirlar: [
        S({ no: "1", m2: "85", pay: "300", malikAd: "Ali Deneme", malikTel: "5551112233", malikAcilis: "1.000,00 A", kiraciAd: "Kira Cı", kiraciTel: "5554445566" }),
        S({ no: "2", m2: "90", pay: "200", malikAd: "Veli Deneme", malikAcilis: "300,00 A" }),
      ],
      aidat: { kural: "SABIT", tutarKurus: 125000, vadeGunu: 10 },
    } as never);
    if (!kur.tamam) throw new Error(JSON.stringify(kur));
    const siteId = (kur as { siteId: string }).siteId;
    const daire = async (no: string) => (await daireleriGetir()).find((d) => d.no === no)!;
    const bozuk = async () => (await butunlukKontrol(db as never, siteId, BUGUN)).filter((x) => !x.ok).map((x) => `${x.kod}: ${x.ayrinti}`);
    const borcla = async (tur: "AIDAT" | "DEMIRBAS", kod: string, tutar: number, sorumlu: "MALIK" | "KIRACI") => {
      const g = { tur, donem: VADE.slice(0, 7), vade: VADE, yontem: "ESIT", tutarKurus: tutar, hedef: "DAIRELER", dairelerIds: [kod], aciklama: `${tur} (sahte)`, sorumlu } as never;
      const on = await B.borclandirmaOnizle(g, BUGUN);
      return B.borclandirmaUygula(on, BUGUN);
    };

    adim("A. Malik devir alacağı + kiracı dönem borcu: otomatik mahsup yok; malik kalemi borcu: mahsup var");
    assert.equal((await daire("1")).bakiye.alacakBakiyesiKurus, 100000, "devir alacağı avans");
    await borcla("AIDAT", "A-1", 80000, "KIRACI");
    const a1 = await daire("1");
    const kiraciCari = await db.cariHesap.findFirstOrThrow({ where: { siteId, tur: "UYE_KIRACI" } });
    const kTah = await db.tahakkuk.findMany({ where: { siteId, daire: { no: "1" }, kalem: { kod: "AIDAT" } } });
    assert.equal(kTah.length, 1); assert.equal(kTah[0]!.cariId, kiraciCari.id, "borç kiracı carisinde");
    const taz = Math.round(80000 * 0.05 / 30 * 10);
    assert.equal(a1.bakiye.alacakBakiyesiKurus, 100000, "avans kiracı borcuna KENDİLİĞİNDEN düşmedi");
    assert.equal(a1.bakiye.malikAvansiBekleyenKurus, 100000);
    assert.equal(a1.bakiye.borcBakiyesiKurus, 80000 + taz);
    assert.equal(a1.bakiye.malikAvansiUygulanabilirKurus, 80000 + taz);
    assert.equal(await db.mahsup.count({ where: { siteId, durum: "AKTIF", tahakkukId: kTah[0]!.id } }), 0, "DB mahsup de yok");
    // A-2: malik kalemi (demirbaş, kiracı yok) borcu avanstan düşer
    await borcla("DEMIRBAS", "A-2", 20000, "MALIK");
    const a2Id = (await daire("2")).dbId;
    // Geçmiş vadeli borçlandırma DB mahsubunu kendisi eşitlemez (mevcut davranış; vade günü akışında vade-fis mahsupYenile çağırır) -> aynı çağrıyı elle yap.
    const TA = await import("../apps/web/src/lib/veri/tahsilat");
    const ayarSatiri = await db.siteAyar.findUniqueOrThrow({ where: { siteId } });
    await db.$transaction((tx) => TA.mahsupYenile(tx as never, siteId, [a2Id], ayarSatiri, BUGUN));
    const a2 = await daire("2");
    assert.equal(a2.bakiye.borcBakiyesiKurus, 0); assert.equal(a2.bakiye.alacakBakiyesiKurus, 10000);
    assert.equal(a2.bakiye.malikAvansiBekleyenKurus, 10000);
    assert.equal(await db.mahsup.count({ where: { siteId, durum: "AKTIF", tahakkuk: { daire: { no: "2" } } } }), 1, "malik borcuna DB mahsup yazıldı");
    assert.deepEqual(await bozuk(), [], "bütünlük yeşil (uygulama öncesi)");
    const yeniDurum = await AK.malikAvansiDurum("A-1");
    assert.ok(yeniDurum.ok && yeniDurum.durum.bekleyenKurus === 100000 && yeniDurum.durum.uygulanabilirKurus === 80000 + taz);

    adim("B. Onaylı uygulama (500,00)");
    const acilisFisId = (await db.yevmiyeFis.findFirstOrThrow({ where: { siteId, tur: "ACILIS" } })).id;
    const r1 = await AK.malikAvansiUygula({ daireKod: "A-1", tutarKurus: 50000, neden: "Yönetici onayı (sahte)" });
    assert.ok(r1.ok, JSON.stringify(r1));
    if (!r1.ok) return;
    assert.equal(r1.sonuc.uygulananKurus, 50000); assert.equal(r1.sonuc.fisNolari.length, 1);
    const od = await db.odeme.findMany({ where: { siteId, daire: { no: "1" }, kaynak: "DEVIR" }, orderBy: { olusturma: "asc" } });
    const aktif = od.filter((o) => o.durum === "AKTIF");
    assert.equal(od.filter((o) => o.durum === "IPTAL").length, 1, "kaynak devir ödemesi silinmedi, İPTAL");
    assert.deepEqual(aktif.map((o) => o.tutarKurus).sort(), [50000, 50000]);
    assert.ok(aktif.every((o) => o.fisId === acilisFisId), "iki parça da açılış fişine bağlı");
    assert.deepEqual(await devirEksikleriBul(db as never, siteId), [], "devir toplamı açılış fişiyle uyumlu (eksik yok)");
    const fis = await db.yevmiyeFis.findFirstOrThrow({ where: { siteId, tur: "AVANS_MAHSUP", kaynakTur: "Odeme", kaynakId: r1.sonuc.odemeIdleri[0]! }, include: { satirlar: true } });
    assert.equal(fis.durum, "AKTIF");
    const s340 = fis.satirlar.filter((s) => s.hesapKod === "340"); const s120 = fis.satirlar.filter((s) => s.hesapKod === "120");
    assert.equal(s340.reduce((t, s) => t + s.borcKurus, 0), 50000); assert.equal(s340[0]!.cariId, od[0]!.cariId, "340 malik carisi");
    assert.equal(s120.reduce((t, s) => t + s.alacakKurus, 0), 50000); assert.ok(s120.every((s) => s.cariId === kiraciCari.id), "120 kiracı carisi");
    assert.ok(s120.some((s) => s.aciklama === "tazminat" && s.alacakKurus === taz), "önce tazminat (TAZMINAT_ONCE)");
    assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "Odeme", kayitId: r1.sonuc.odemeIdleri[0]!, islem: "AVANS_UYGULA" } }) === 1, "DenetimIzi");
    const d1 = await daire("1");
    assert.equal(d1.bakiye.borcBakiyesiKurus, 80000 + taz - 50000);
    assert.equal(d1.bakiye.alacakBakiyesiKurus, 50000); assert.equal(d1.bakiye.malikAvansiBekleyenKurus, 50000);
    assert.deepEqual(await bozuk(), [], "uygulama sonrası bütünlük (defter = motor) yeşil");
    const rap = (await raporGetir("mizan", { baslangic: "2000-01-01", bitis: BUGUN })) as { kanit: { mizanDengeli: boolean; defterMotorEsit: boolean } };
    assert.equal(rap.kanit.defterMotorEsit, true); assert.equal(rap.kanit.mizanDengeli, true);

    adim("C. Sınırlar");
    const fazla = await AK.malikAvansiUygula({ daireKod: "A-1", tutarKurus: 80000 + taz, neden: "Fazla (sahte)" });
    assert.ok(!fazla.ok && /En çok/.test(fazla.hata), JSON.stringify(fazla));
    const sifir = await AK.malikAvansiUygula({ daireKod: "A-1", tutarKurus: 0, neden: "Sıfır (sahte)" });
    assert.ok(!sifir.ok);
    const nedensiz = await AK.malikAvansiUygula({ daireKod: "A-1", tutarKurus: 100, neden: "x" });
    assert.ok(!nedensiz.ok && /Neden/.test(nedensiz.hata));
    const kiracisiz = await AK.malikAvansiUygula({ daireKod: "A-2", tutarKurus: 100, neden: "Kiracı borcu yok (sahte)" });
    assert.ok(!kiracisiz.ok, "kiracı borcu olmayan dairede uygulanamaz");
    assert.deepEqual(await bozuk(), [], "reddedilen işlemler iz bırakmadı; bütünlük yeşil");
    const denetci = await db.kullanici.create({ data: { ad: "Denetçi (sahte)", girisEposta: "rp8-d@ornek.test" } });
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: denetci.id, a: denetci.ad, e: Date.now() + 3_600_000, r: [{ s: siteId, r: "DENETCI" }], m: "E" }));
    const izinsiz = await AK.malikAvansiUygula({ daireKod: "A-1", tutarKurus: 100, neden: "İzinsiz (sahte)" });
    assert.ok(!izinsiz.ok, "denetçi uygulayamaz");
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k1.id, a: k1.ad, e: Date.now() + 3_600_000, r: [], m: "E" }));

    adim("D. Geri al ve tekrar uygula");
    const g1 = await AK.malikAvansiGeriAl(r1.sonuc.odemeIdleri[0]!, "Yanlış uygulama (sahte)");
    assert.ok(g1.ok, JSON.stringify(g1));
    const dg = await daire("1");
    assert.equal(dg.bakiye.alacakBakiyesiKurus, 100000, "avans malik hesabında beklemeye döndü");
    assert.equal(dg.bakiye.borcBakiyesiKurus, 80000 + taz);
    assert.equal((await db.yevmiyeFis.findUniqueOrThrow({ where: { id: fis.id } })).durum, "TERS_EDILDI");
    assert.deepEqual(await devirEksikleriBul(db as never, siteId), [], "geri alma sonrası devir toplamı tutarlı");
    assert.deepEqual(await bozuk(), [], "geri alma sonrası bütünlük yeşil");
    const g2 = await AK.malikAvansiGeriAl(r1.sonuc.odemeIdleri[0]!, "İkinci (sahte)");
    assert.ok(!g2.ok, "ikinci geri al reddedilir");
    const tam = await AK.malikAvansiUygula({ daireKod: "A-1", tutarKurus: 80000 + taz, neden: "Tam uygulama (sahte)" });
    assert.ok(tam.ok, JSON.stringify(tam));
    const dt = await daire("1");
    assert.equal(dt.bakiye.borcBakiyesiKurus, 0); assert.equal(dt.bakiye.alacakBakiyesiKurus, 100000 - 80000 - taz);
    assert.deepEqual(await bozuk(), [], "tam uygulama sonrası bütünlük yeşil");
    assert.equal((await AK.malikAvansiDurum("A-1")) .ok, true);
    assert.equal(await db.mahsup.count({ where: { siteId, durum: "AKTIF", tahakkuk: { cariId: kiraciCari.id } } }) > 0, true);

    console.log("\nrp8-duman: TAMAM");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
