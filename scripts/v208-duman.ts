// V2-08 duman testi: sayaç okuma → dağıtım önizle → uygula → kontrol TAMAM → geri al. dev.db'ye dokunmaz (bkz. v207-duman.ts başlığı: ayrı DB + cwd hilesi).
import assert from "node:assert";
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import Module from "node:module";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ set() {}, delete() {}, get() { return undefined; } }) };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const OZET = resolve(KOK, "demo-dosyalar/demo-veri/borc-ozeti.md");
const temizEnv = () => { const e = { ...process.env }; delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH; return e; };
const adim = (s: string) => console.log(`\n== ${s}`);
const kontrol = (etiket: string) => {
  const c = execSync(`${KOK}/node_modules/.bin/tsx prisma/kontrol.ts`, { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.ok(c.includes("KONTROL TAMAM"), `kontrol (${etiket}) TAMAM değil:\n${c.slice(-800)}`);
  console.log(`   KONTROL TAMAM (${etiket})`);
  return c;
};

/** Uygulanmış dağıtımla kontrol.ts: K-F (B-3/B-7 kilit rakamı) BİLEREK değişir; K-A..K-E (fiş dengesi, mizan, cari uzlaşma, kasa, gelir=tahakkuk) OK olmalı. */
const kontrolKismi = (etiket: string) => {
  let c: string;
  try { c = execSync(`${KOK}/node_modules/.bin/tsx prisma/kontrol.ts`, { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
  catch (e) { c = String((e as { stdout?: string }).stdout ?? ""); }
  const hatalar = c.split("\n").filter((l) => l.startsWith("HATA"));
  assert.ok(hatalar.every((l) => l.includes("K-F B-3")), `beklenmeyen kontrol hatası (${etiket}): ${hatalar.join(" | ")}`);
  for (const k of ["K-A fişler dengeli", "K-B mizan", "K-C daire uzlaşma", "K-D Nakit", "K-E gelir hesapları", "Motor-DB karşılaştırma"]) assert.ok(c.includes(k) && !c.split("\n").some((l) => l.startsWith("HATA") && l.includes(k)), `${k} OK değil`);
  assert.ok(c.includes("fark sayısı 0"), "motor-DB fark 0");
  console.log(`   kontrol (${etiket}): K-A/K-B/K-C/K-D/K-E OK; K-F B-3/B-7 yakıt payı kadar değişti (beklenen)`);
};

async function main() {
  assert.ok(process.env.DATABASE_URL?.startsWith("file:"), "DATABASE_URL ayrı bir test DB'sine işaret etmeli");
  const oncekiOzet = readFileSync(OZET, "utf8");
  const { db } = await import("../apps/web/src/lib/db");
  const S = await import("../apps/web/src/lib/veri/sayac");
  const SA = await import("../apps/web/src/lib/veri/sayac-actions");
  const { daireleriGetir, siteGetir } = await import("../apps/web/src/lib/veri/daireler");
  const { okumaDegeri } = await import("../packages/hesap/src/index");

  try {
    adim("kontrol.ts (başlangıç) + kilit rakamlar");
    const c0 = kontrol("başlangıç");
    assert.ok(c0.includes("18241,33") && c0.includes("4589,78"));
    const site = await siteGetir();
    const siteId = site.id;
    const borc0 = new Map((await daireleriGetir()).map((d) => [d.id, d.borcKurus]));
    assert.equal(borc0.get("B-3"), 1824133);
    assert.equal(borc0.get("B-7"), 458978);
    assert.equal(site.ayar!.sayacOrtakYuzde, null, "kalorimetre oranı varsayılansız (ONAY-16)");

    adim("Seed: 48 sayaç, Ekim/Kasım okumaları, sapma uyarıları, Kasım taslağı");
    assert.equal(await db.sayac.count({ where: { siteId, tur: "ISI" } }), 48);
    const kasim = await S.okumalar("2026-11");
    assert.equal(kasim.satirlar.length, 48);
    assert.equal(kasim.ozet.okunan, 48);
    assert.ok(kasim.ozet.uyari >= 2, `en az 2 sapma uyarısı (${kasim.ozet.uyari})`);
    assert.deepEqual(new Set(kasim.satirlar.filter((s) => s.uyari).map((s) => s.uyari!.kod)), new Set(["YUKSEK", "DUSUK"]));
    console.log(`   uyarılar: ${kasim.satirlar.filter((s) => s.uyari).map((s) => `${s.daireKod}:${s.uyari!.kod}`).join(", ")}`);
    assert.equal(kasim.kilitli, false);
    const taslaklar = await S.dagitimlar("2026-11");
    assert.equal(taslaklar.length, 1);
    assert.equal(taslaklar[0]!.durum, "TASLAK");
    assert.equal(taslaklar[0]!.satirlar.length, 48);
    assert.equal(taslaklar[0]!.satirlar.reduce((t, x) => t + x.toplamKurus, 0), 9_600_000);
    // Taslak = yeniden önizleme (deterministik)
    const tOn = await S.dagitimOnizle({ donem: "2026-11", toplamKurus: 9_600_000, ortakYuzde: "20" });
    assert.ok(tOn.toplamEsit);
    assert.deepEqual(tOn.satirlar.map((s) => s.toplamKurus), taslaklar[0]!.satirlar.map((s) => s.toplamKurus));
    console.log(`   Kasım taslağı önizleme: uygulanabilir=${tOn.uygulanabilir}${tOn.engeller.length ? ", engel: " + tOn.engeller.join(" | ").slice(0, 160) : ""}; mevcut Kasım YAKIT tahakkuku: ${await db.tahakkuk.count({ where: { siteId, donem: "2026-11", kalem: { kod: "YAKIT" }, durum: "AKTIF" } })}`);

    adim("Aralık okumaları: önceki otomatik, toplu kayıt, hatalı satır hiçbirini yazmaz");
    const aralik0 = await S.okumalar("2026-12");
    assert.equal(aralik0.ozet.eksik, 48);
    const oncekiKasim = new Map(kasim.satirlar.map((s) => [s.daireKod, s.yeni!]));
    for (const s of aralik0.satirlar) assert.equal(s.onceki, oncekiKasim.get(s.daireKod), `${s.daireKod} önceki = Kasım yeni`);
    const girdi = aralik0.satirlar.map((s, i) => ({ daireKod: s.daireKod, yeni: okumaDegeri(s.onceki).plus(150 + (i % 9) * 11).plus(i === 11 ? 600 : 0).toFixed(3).replace(".", ",") }));
    const bozuk = girdi.map((x, i) => (i === 5 ? { ...x, yeni: "1,5" } : x));
    await assert.rejects(() => S.okumaKaydet("2026-12", bozuk), /Okumalar kaydedilmedi/);
    assert.equal(await db.sayacOkuma.count({ where: { siteId, donem: "2026-12" } }), 0, "hepsi ya da hiçbiri");
    const kayit = await S.okumaKaydet("2026-12", girdi);
    assert.equal(kayit.kaydedilen, 48);
    assert.ok(kayit.uyarilar.some((u) => u.daireKod === girdi[11]!.daireKod && u.uyari.kod === "YUKSEK"), "sapma uyarısı");
    assert.equal((await S.okumalar("2026-12")).ozet.eksik, 0);
    const tekrar = await S.okumaKaydet("2026-12", [{ daireKod: girdi[0]!.daireKod, yeni: girdi[0]!.yeni, notu: "tekrar" }]);
    assert.equal(tekrar.guncellenen, 1);
    assert.ok((await db.denetimIzi.count({ where: { siteId, tablo: "SayacOkuma", islem: "DUZELT" } })) >= 1, "düzeltme denetim izi");
    const sa = await SA.sayacOkumalar("2026-12");
    assert.equal(sa.ok, true);

    adim("Dağıtım önizle: oran varsayılansız → engel; oranla → HAZIR_TUTAR");
    const FATURA = 9_600_001; // kuruş artığı sınaması
    const oransiz = await S.dagitimOnizle({ donem: "2026-12", toplamKurus: FATURA });
    assert.equal(oransiz.uygulanabilir, false);
    assert.ok(oransiz.engeller.some((e) => e.includes("varsayılansız")));
    const on = await S.dagitimOnizle({ donem: "2026-12", toplamKurus: FATURA, ortakYuzde: "20", ortakAnahtar: "ARSA_PAYI", vade: "2027-01-10" });
    assert.deepEqual(on.engeller, []);
    assert.equal(on.uygulanabilir, true);
    assert.equal(on.satirlar.length, 48);
    assert.equal(on.toplamKurus, FATURA);
    assert.ok(on.toplamEsit);
    assert.equal(on.ortakToplamKurus + on.tuketimToplamKurus, FATURA);
    assert.equal(on.borclandirma!.girdi.yontem, "HAZIR_TUTAR");
    assert.equal(on.borclandirma!.toplamKurus, FATURA);
    assert.equal(on.borclandirma!.daireSayisi, 48);
    assert.ok(on.uyarilar.some((u) => u.includes("sapma")));
    assert.ok(on.satirlar[0]!.gerekce.includes("Ortak alan"));
    const eksikOkumali = await S.dagitimOnizle({ donem: "2027-01", toplamKurus: 1_000_00, ortakYuzde: "20" });
    assert.equal(eksikOkumali.uygulanabilir, false);
    assert.ok(eksikOkumali.engeller.some((e) => e.includes("okuması eksik")));
    const tah = await S.dagitimOnizle({ donem: "2027-01", toplamKurus: 1_000_00, ortakYuzde: "20", eksikTahmini: true });
    assert.ok(tah.satirlar.every((s) => s.tahmini), "tahmini etiketli");

    adim("Uygula → tahakkuk, fiş dengeli, kontrol TAMAM");
    const tahOnce = await db.tahakkuk.count({ where: { siteId } });
    const u = await S.dagitimUygula({ donem: "2026-12", toplamKurus: FATURA, ortakYuzde: "20", ortakAnahtar: "ARSA_PAYI", vade: "2027-01-10" });
    assert.equal(u.borclandirma.durum, "UYGULANDI");
    assert.equal(u.borclandirma.tahakkukSayisi, 48);
    assert.equal(await db.tahakkuk.count({ where: { siteId } }), tahOnce + 48);
    const yeniTah = await db.tahakkuk.findMany({ where: { siteId, islemId: u.borclandirma.islemId }, include: { daire: { include: { blok: true } }, kalem: true } });
    assert.ok(yeniTah.every((t) => t.kalem.kod === "YAKIT" && t.donem === "2026-12"));
    const hedefler = new Map(on.satirlar.map((s) => [s.daireKod, s.toplamKurus]));
    for (const t of yeniTah) assert.equal(t.tutarKurus, hedefler.get(`${t.daire.blok.ad.replace(" Blok", "")}-${t.daire.no}`), "tahakkuk = dağıtım satırı");
    assert.equal(yeniTah.reduce((t, x) => t + x.tutarKurus, 0), FATURA);
    const fis = await db.yevmiyeFis.findFirstOrThrow({ where: { siteId, kaynakId: u.borclandirma.islemId }, include: { satirlar: true } });
    const borcT = fis.satirlar.reduce((t, x) => t + x.borcKurus, 0), alacT = fis.satirlar.reduce((t, x) => t + x.alacakKurus, 0);
    assert.equal(borcT, alacT);
    assert.equal(borcT, FATURA);
    assert.ok(fis.satirlar.some((x) => x.hesapKod === "120" && x.kalemKodu === "YAKIT"));
    assert.equal((await db.sayacDagitim.findUniqueOrThrow({ where: { id: u.dagitimId } })).durum, "UYGULANDI");
    kontrolKismi("uygulandıktan sonra");
    // Kilit: okuma düzenleme + ikinci dağıtım engelli
    await assert.rejects(() => S.okumaKaydet("2026-12", [{ daireKod: girdi[1]!.daireKod, yeni: girdi[1]!.yeni }]), /geri alın/);
    assert.equal((await S.okumalar("2026-12")).kilitli, true);
    const ikinci = await S.dagitimOnizle({ donem: "2026-12", toplamKurus: FATURA, ortakYuzde: "20" });
    assert.equal(ikinci.uygulanabilir, false);
    assert.ok(ikinci.engeller.some((e) => e.includes("zaten borçlandırılmış")));
    await assert.rejects(() => S.dagitimUygula({ donem: "2026-12", toplamKurus: FATURA, ortakYuzde: "20" }), /uygulanamaz/);

    adim("Geri al → tahakkuklar iptal, okumalar korunur, yeniden dağıtılabilir, rakamlar eski");
    await assert.rejects(() => S.dagitimGeriAl(u.dagitimId, ""), /gerekçe|Gerekçe/i);
    const ga = await S.dagitimGeriAl(u.dagitimId, "duman testi geri alma");
    assert.equal(ga.geriAl.iptalTahakkukSayisi, 48);
    assert.equal((await db.sayacDagitim.findUniqueOrThrow({ where: { id: u.dagitimId } })).durum, "GERI_ALINDI");
    assert.equal(await db.tahakkuk.count({ where: { siteId, islemId: u.borclandirma.islemId, durum: "AKTIF" } }), 0);
    assert.equal(await db.sayacOkuma.count({ where: { siteId, donem: "2026-12" } }), 48, "okumalar korunur");
    assert.equal((await S.okumalar("2026-12")).kilitli, false);
    assert.equal((await S.dagitimOnizle({ donem: "2026-12", toplamKurus: FATURA, ortakYuzde: "20" })).uygulanabilir, true, "yeniden dağıtılabilir");
    const borc1 = new Map((await daireleriGetir()).map((d) => [d.id, d.borcKurus]));
    for (const [k, v] of borc0) assert.equal(borc1.get(k), v, `${k} borcu eski haline döndü`);

    adim("kontrol.ts (son) + kilit rakamlar");
    const cs = kontrol("geri aldıktan sonra");
    assert.ok(cs.includes("18241,33") && cs.includes("4589,78"));
    console.log("\nV2-08 DUMAN TAMAM");
  } finally {
    writeFileSync(OZET, oncekiOzet);
    await db.$disconnect();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
