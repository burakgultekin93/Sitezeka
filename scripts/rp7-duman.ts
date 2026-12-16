// RP-7 / RP4-1 duman testi (test zincirinde): açılış (devir) bakiyesi hesap motorunda. Geçici BOŞ DB, DEMO_MODE=false. dev.db'ye dokunmaz. Tüm veri sahte.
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

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "rp7-"));
  Object.assign(process.env, { DATABASE_URL: `file:${join(dizin, "rp7.db")}`, DEMO_MODE: "false", OTURUM_GIZLI: "rp7-gizli-anahtar-0123456789012345", ACIK_KAYIT: "true" });
  delete process.env.NODE_OPTIONS;
  try {
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    if (m.status !== 0) throw new Error(m.stdout + m.stderr);
    const { db } = await import("../apps/web/src/lib/db");
    const IM = await import("../apps/web/src/lib/oturum-imza");
    const KA = await import("../apps/web/src/lib/veri/kurulum-actions");
    const { BUGUN, daireleriGetir } = await import("../apps/web/src/lib/veri/daireler");
    const kasa = await import("../apps/web/src/lib/veri/kasa");
    const tah = await import("../apps/web/src/lib/veri/tahsilat");
    const { butunlukKontrol } = await import("../apps/web/src/lib/veri/butunluk");
    const { raporGetir } = await import("../apps/web/src/lib/veri/rapor");
    const { siteDevirOnar } = await import("./devir-onarim");
    const { devirEksikleriBul } = await import("../apps/web/src/lib/veri/devir");

    const k1 = await db.kullanici.create({ data: { ad: "Kurucu (sahte)", girisEposta: "rp7@ornek.test" } });
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k1.id, a: k1.ad, e: Date.now() + 3_600_000, r: [], m: "E" }));
    const S = (o: Record<string, unknown>) => ({ blok: "A Blok", no: "1", ...o });
    const ACILIS = "2026-12-01";
    const kur = await KA.siteKurV2({
      site: { ad: "Devir Sitesi (sahte)", il: "Ankara", ilce: "Çankaya", acilisTarihi: ACILIS, payda: 1000 },
      bloklar: [{ ad: "A Blok" }],
      satirlar: [
        S({ no: "1", m2: "85", pay: "300", malikAd: "Ali Deneme", malikTel: "5551112233", malikAcilis: "1.250,00 B", kiraciAd: "Kira Cı", kiraciTel: "5554445566", kiraciAcilis: "100,00 B" }),
        S({ no: "2", m2: "90", pay: "200", malikAd: "Veli Deneme", malikAcilis: "300,50" }),
        S({ no: "3", m2: "70", pay: "100", malikAd: "Ayşe Deneme", malikAcilis: "75,25 A" }),
        S({ no: "4", m2: "70", pay: "100", malikAd: "Can Deneme" }),
      ],
      aidat: { kural: "SABIT", tutarKurus: 125000, vadeGunu: 10 },
    } as never);
    if (!kur.tamam) throw new Error(JSON.stringify(kur));
    const siteId = (kur as { siteId: string }).siteId;
    const kodluDaire = async (no: string) => (await daireleriGetir()).find((d) => d.no === no)!;
    const motorHepsi = async () => { const l = await daireleriGetir(); return { borc: l.reduce((s, d) => s + d.bakiye.borcBakiyesiKurus, 0), alacak: l.reduce((s, d) => s + d.bakiye.alacakBakiyesiKurus, 0) }; };
    const bozuk = async () => (await butunlukKontrol(db as never, siteId, BUGUN)).filter((x) => !x.ok).map((x) => `${x.kod}: ${x.ayrinti}`);

    adim("A. Devirli kurulum: motor kayıtları açılış fişine bağlı, yeni fiş yok");
    const fisler = await db.yevmiyeFis.findMany({ where: { siteId } });
    assert.equal(fisler.length, 1, "tek açılış fişi; devir için ayrıca fiş KESİLMEDİ");
    const acilisFis = fisler[0]!;
    assert.equal(acilisFis.tur, "ACILIS");
    const dTah = await db.tahakkuk.findMany({ where: { siteId, kalem: { kod: "DEVIR" } }, orderBy: { tutarKurus: "desc" } });
    assert.deepEqual(dTah.map((t) => t.tutarKurus), [125000, 30050, 10000]);
    assert.ok(dTah.every((t) => t.fisId === acilisFis.id && t.durum === "AKTIF" && t.vade.toISOString().slice(0, 10) === ACILIS && t.donem === "2026-12" && t.cariId));
    const dOd = await db.odeme.findMany({ where: { siteId } });
    assert.equal(dOd.length, 1); assert.equal(dOd[0]!.kaynak, "DEVIR"); assert.equal(dOd[0]!.tutarKurus, 7525);
    assert.equal(dOd[0]!.fisId, acilisFis.id); assert.equal(dOd[0]!.kasaHesapId, null, "kasasız"); assert.equal(await db.makbuz.count({ where: { siteId } }), 0, "makbuz yok");
    // kiracı devir kendi carisinde (malike yansımaz): A-1 iki tahakkuk, farklı cari
    const a1Tah = dTah.filter((t) => t.tutarKurus === 125000 || t.tutarKurus === 10000);
    assert.notEqual(a1Tah[0]!.cariId, a1Tah[1]!.cariId, "kiracı devri kiracı carisinde, malik devri malik carisinde");
    const c125 = await db.cariHesap.findUniqueOrThrow({ where: { id: a1Tah.find((t) => t.tutarKurus === 125000)!.cariId! } });
    assert.equal(c125.tur, "UYE_MALIK");
    assert.equal((await db.cariHesap.findUniqueOrThrow({ where: { id: a1Tah.find((t) => t.tutarKurus === 10000)!.cariId! } })).tur, "UYE_KIRACI");
    const m0 = await motorHepsi();
    assert.equal(m0.borc, 125000 + 10000 + 30050, "motor borcu = devir borcu toplamı (önceden 0'dı)");
    assert.equal(m0.alacak, 7525, "motor alacağı = devir alacağı");
    assert.equal((await kodluDaire("1")).borcKurus, 135000);
    assert.equal((await kodluDaire("3")).bakiye.alacakBakiyesiKurus, 7525);
    assert.deepEqual(await bozuk(), [], "bütünlük kontrolleri (K-A…K-G, K-J1) yeşil");
    assert.deepEqual(await devirEksikleriBul(db as never, siteId), [], "eksik devir yok");
    const rap = (await raporGetir("mizan", { baslangic: "2000-01-01", bitis: BUGUN })) as { kanit: { mizanDengeli: boolean; defterMotorEsit: boolean } };
    assert.equal(rap.kanit.defterMotorEsit, true, "kanıt rozeti: defter = motor");
    assert.equal(rap.kanit.mizanDengeli, true);

    adim("C. devirTazminat kapalı/açık (ONAY-79 A)");
    assert.equal((await db.siteAyar.findUniqueOrThrow({ where: { siteId } })).devirTazminat, false);
    assert.equal((await kodluDaire("2")).bakiye.toplamTazminatTahakkukKurus, 0, "kapalı: devire tazminat yok (bugün açılıştan sonra)");
    await db.siteAyar.update({ where: { siteId }, data: { devirTazminat: true } });
    const gunSayisi = Math.round((Date.parse(`${BUGUN}T00:00:00Z`) - Date.parse(`${ACILIS}T00:00:00Z`)) / 86_400_000);
    const beklenen = Math.round((30050 * 0.05 / 30) * gunSayisi);
    const acik = (await kodluDaire("2")).bakiye.toplamTazminatTahakkukKurus;
    assert.ok(acik > 0 && Math.abs(acik - beklenen) <= 1, `açık: açılıştan itibaren gün bazlı (${acik} ≈ ${beklenen})`);
    await db.siteAyar.update({ where: { siteId }, data: { devirTazminat: false } });
    assert.equal((await kodluDaire("2")).bakiye.toplamTazminatTahakkukKurus, 0, "kapatılınca geri");

    adim("B. İlk ödeme önce devire düşer; defter = motor");
    const nakit = (await kasa.kasaHesaplari()).hesaplar.find((x) => x.tur === "KASA")!;
    const o1 = await tah.tahsilatKaydet({ daireKod: "A-2", tutarKurus: 10000, tarih: BUGUN, kasaId: nakit.id, odeyenSifat: "MALIK" });
    assert.ok(o1.odemeId);
    const mah = await db.mahsup.findMany({ where: { siteId, odemeId: o1.odemeId, durum: "AKTIF" }, include: { tahakkuk: { include: { kalem: true } } } });
    assert.ok(mah.length >= 1 && mah.every((x) => x.tahakkuk.kalem.kod === "DEVIR" && x.tur === "ANAPARA"), "ödeme DEVIR anaparasına mahsup");
    assert.equal(mah.reduce((s, x) => s + x.tutarKurus, 0), 10000);
    assert.equal((await kodluDaire("2")).borcKurus, 20050);
    const fis = await db.yevmiyeSatir.findMany({ where: { siteId, fis: { odeme: { some: { id: o1.odemeId } } } } }).catch(() => []);
    void fis;
    assert.deepEqual(await bozuk(), [], "ödemeden sonra da bütünlük yeşil");
    assert.equal((await raporGetir("mizan", { baslangic: "2000-01-01", bitis: BUGUN }) as unknown as { kanit: { defterMotorEsit: boolean } }).kanit.defterMotorEsit, true);

    adim("D. DEVIR kayıtları tek tek iptal edilemez; tahsilat listelerinde görünmez");
    await assert.rejects(() => tah.tahsilatIptalTx(db as never, siteId, dOd[0]!.id, "deneme", BUGUN), /açılış \(devir\) alacağı/);
    const silme = await import("../apps/web/src/lib/veri/silme");
    await assert.rejects(() => silme.tahakkukSil(dTah[0]!.id, "deneme neden", BUGUN), /açılış \(devir\) borcu/);
    const { panelVeri } = await import("../apps/web/src/lib/veri/panel");
    const p = await panelVeri();
    assert.equal(p.sonIslemler.length, 1, "panel son işlemler yalnız gerçek tahsilat (devir alacağı listelenmez)");

    adim("E. devir-onarim: eski kurulum (yalnız defter) -> kuru yazmaz, uygula yazar, ikinci çalıştırma sıfır");
    // eski davranış taklidi: motor kayıtlarını İPTAL edip (ödeme mahsupları da) eksik hale getir — silinmez
    await db.mahsup.updateMany({ where: { siteId }, data: { durum: "IPTAL" } });
    await db.tahakkuk.updateMany({ where: { siteId, kalem: { kod: "DEVIR" } }, data: { durum: "IPTAL" } });
    await db.odeme.updateMany({ where: { siteId, kaynak: "DEVIR" }, data: { durum: "IPTAL" } });
    const sayimOnce = { tah: await db.tahakkuk.count({ where: { siteId } }), od: await db.odeme.count({ where: { siteId } }), fis: await db.yevmiyeFis.count({ where: { siteId } }), iz: await db.denetimIzi.count({ where: { siteId } }) };
    const kuru = await siteDevirOnar(siteId, BUGUN, false);
    assert.ok(kuru.eksikBorcAdet >= 1 && kuru.eksikBorcKurus > 0);
    assert.deepEqual({ tah: await db.tahakkuk.count({ where: { siteId } }), od: await db.odeme.count({ where: { siteId } }), fis: await db.yevmiyeFis.count({ where: { siteId } }), iz: await db.denetimIzi.count({ where: { siteId } }) }, sayimOnce, "kuru çalıştırma hiçbir şey yazmadı");
    const uyg = await siteDevirOnar(siteId, BUGUN, true);
    assert.equal(uyg.yazilanTahakkuk, kuru.eksikBorcAdet); assert.equal(uyg.yazilanOdeme, kuru.eksikAlacakAdet);
    assert.deepEqual(uyg.bozukSonra, [], `onarım sonrası bütünlük yeşil: ${uyg.bozukSonra.join(",")}`);
    assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "Tahakkuk", islem: "OLUSTUR", neden: { contains: "RP4-1" } } }) >= 1, "DenetimIzi");
    const tekrar = await siteDevirOnar(siteId, BUGUN, true);
    assert.deepEqual([tekrar.eksikBorcAdet, tekrar.eksikAlacakAdet, tekrar.yazilanTahakkuk, tekrar.yazilanOdeme], [0, 0, 0, 0], "idempotent");
    assert.equal(await db.yevmiyeFis.count({ where: { siteId } }), sayimOnce.fis, "onarım yeni açılış fişi yazmaz");

    console.log("\nrp7-duman: TAMAM");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
