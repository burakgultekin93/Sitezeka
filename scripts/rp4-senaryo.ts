// RP-4: uçtan uca rapor senaryosu (SALT ANALİZ; test zincirine EKLENMEZ). Geçici BOŞ DB (yalnız migrate deploy, seed YOK),
// DEMO_MODE=false (gerçek bugün). dev.db'ye dokunmaz. Tüm veri sahte.
// Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/rp4-senaryo.ts
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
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
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {}, unstable_cache: (f: unknown) => f };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const tl = (k: number | null | undefined) => (k == null || Number.isNaN(k) ? "-" : (k / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 }));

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
    const { raporGetir } = await import("../apps/web/src/lib/veri/rapor");
    const { panelVeri } = await import("../apps/web/src/lib/veri/panel");
    const { daireleriGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");
    const { cariListesi } = await import("../apps/web/src/lib/veri/cari");
    const kasa = await import("../apps/web/src/lib/veri/kasa");
    const tahsilat = await import("../apps/web/src/lib/veri/tahsilat");
    const gider = await import("../apps/web/src/lib/veri/gider-yonetim");
    const borc = await import("../apps/web/src/lib/veri/borclandirma");
    console.log("BUGUN =", BUGUN);

    const k1 = await db.kullanici.create({ data: { ad: "Kurucu (sahte)", girisEposta: "rp4@ornek.test" } });
    kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: k1.id, a: k1.ad, e: Date.now() + 3_600_000, r: [], m: "E" }));
    const ay0 = BUGUN.slice(0, 7);
    const acilis = `${ay0}-01`;
    const S = (o: Record<string, unknown>) => ({ blok: "A Blok", no: "1", ...o });
    const durum = {
      site: { ad: "Test Sitesi (sahte)", il: "Ankara", ilce: "Çankaya", acilisTarihi: acilis, payda: 300 },
      bloklar: [{ ad: "A Blok" }],
      satirlar: [
        S({ no: "1", m2: "100", pay: "100", malikAd: "Ali Deneme", malikTel: "5551112233", malikAcilis: "1.250,00 B" }),
        S({ no: "2", m2: "100", pay: "100", malikAd: "Veli Deneme", malikTel: "5551112244", malikAcilis: "75,25 A" }),
        S({ no: "3", m2: "100", pay: "100", malikAd: "Ayse Deneme", malikTel: "5551112255" }),
      ],
      aidat: { kural: "SABIT", tutarKurus: 100000, vadeGunu: 10 },
    };
    const kur = await KA.siteKurV2(durum as never);
    if (!kur.tamam) throw new Error(JSON.stringify(kur));
    const siteId = (kur as { siteId: string }).siteId;
    console.log("site kuruldu; açılış fişi no:", (kur as { acilisFisNo: number | null }).acilisFisNo);

    const ay = { baslangic: `${ay0}-01`, bitis: BUGUN };
    const tum = { baslangic: "2000-01-01", bitis: BUGUN };
    type R = { ozet: Record<string, number>; satirlar: Record<string, unknown>[]; toplamlar?: Record<string, unknown> };
    const R = async (t: string, d = ay) => (await raporGetir(t as never, d)) as unknown as R;

    async function olc(etiket: string) {
      const kd = await daireleriGetir();
      const panel = await panelVeri();
      const cariler = await cariListesi();
      const [th, gg, gi, id, kdf, mz, bil, bor, yas, ce] = await Promise.all([R("tahsilat"), R("gelir-gider"), R("gider"), R("isletme-defteri"), R("kasa-defteri"), R("mizan", tum), R("bilanco"), R("borclu"), R("yaslandirma"), R("cari-ekstre", tum)]);
      const net = (kod: string) => { const s = mz.satirlar.find((x) => x.kod === kod); return s ? ((s.borcBakiye as number) - (s.alacakBakiye as number)) : 0; };
      const sat = (r: R, k: string) => r.ozet[k];
      const hamBor = bor.toplamlar ? JSON.stringify(bor.toplamlar) : JSON.stringify(bor.ozet);
      const say = {
        fis: await db.yevmiyeFis.count({ where: { siteId } }),
        tahakkuk: await db.tahakkuk.count({ where: { siteId, durum: "AKTIF" } }),
        tahakkukFissiz: await db.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: null } }),
        odeme: await db.odeme.count({ where: { siteId, durum: "AKTIF" } }),
        odemeFissiz: await db.odeme.count({ where: { siteId, durum: "AKTIF", fisId: null } }),
      };
      console.log(`\n##### ${etiket}`);
      console.log("  kayıt:", JSON.stringify(say));
      console.log(`  MOTOR  Σ borç ${tl(kd.reduce((s, d) => s + d.borcKurus, 0))} · Σ yaklaşan ${tl(kd.reduce((s, d) => s + d.bakiye.yaklasanKurus, 0))} · Σ avans ${tl(kd.reduce((s, d) => s + d.bakiye.alacakBakiyesiKurus, 0))}`);
      console.log(`  PANEL  toplamAlacak ${tl(panel.toplamAlacakKurus)} · toplamAnapara ${tl(panel.toplamAnaparaKurus)} · buAyToplanan ${tl(panel.buAyToplananKurus)}`);
      console.log(`  CARİ   Σ üye 120 ${tl(cariler.filter((c) => c.tur === "MALIK" || c.tur === "KIRACI").reduce((s, c) => s + c.bakiyeKurus, 0))} · Σ avans 340 ${tl(cariler.filter((c) => c.tur === "MALIK" || c.tur === "KIRACI").reduce((s, c) => s + c.avansKurus, 0))}`);
      console.log(`  MİZAN  120 ${tl(net("120"))} · 340 ${tl(net("340"))} · 100+102 ${tl(net("100") + net("102"))} · 500 ${tl(net("500"))} · satır sayısı ${mz.satirlar.length}`);
      console.log(`  BORÇLU ${hamBor}`);
      console.log(`  YAŞL.  ${JSON.stringify(yas.ozet)}`);
      console.log(`  TAHS.R ${JSON.stringify(th.ozet)}`);
      console.log(`  GELİR-GİDER ${JSON.stringify(gg.ozet)}`);
      console.log(`  GİDER.R ${JSON.stringify(gi.ozet)}`);
      console.log(`  İŞLETME ${JSON.stringify(id.ozet)}`);
      console.log(`  KASA.D ${JSON.stringify(kdf.ozet)}`);
      console.log(`  BİLANÇO ${JSON.stringify(bil.ozet)}`);
      console.log(`  KANIT mizanDengeli/defterMotorEsit: ${JSON.stringify((bor as unknown as { kanit: unknown }).kanit)}`);
      console.log(`  CARİ-EKSTRE satır ${ce.satirlar.length} ozet ${JSON.stringify(ce.ozet)}`);
      void sat;
    }

    await olc("1. KURULUM (devir: A-1 1.250,00 borç, A-2 75,25 alacak; kasa açılışı YOK)");

    const kl = (await kasa.kasaHesaplari()).hesaplar;
    console.log("kasalar:", kl.map((x) => x.ad).join(", "));
    const kasaId = kl[0]!.id;
    const bankaId = kl.find((x) => /banka/i.test(x.ad))?.id ?? kasaId;

    await kasa.kasaAcilisBakiyesi({ kasaId: bankaId, tutarKurus: 1_000_000, tarih: acilis });
    await olc("2. kasa/banka AÇILIŞ 10.000,00");

    const donem1 = ay0;
    const o1 = await borc.borclandirmaOnizle({ tur: "AIDAT", donem: donem1, vade: `${ay0}-10`, yontem: "AIDAT_GRUBU", tutarKurus: 0, hedef: "TUMU", aciklama: "Aidat test", sorumlu: "MALIK" } as never);
    console.log("önizleme engeller:", JSON.stringify(o1.engeller), "toplam", tl(o1.toplamKurus));
    const u1 = await borc.borclandirmaUygula(o1);
    console.log("uygulandı:", u1.durum, "tahakkuk", u1.tahakkukSayisi, "fis", u1.fisNo);
    await olc(`3. AİDAT TAHAKKUK ${donem1} vade ${ay0}-10 (geçmiş)`);

    // gelecek ay aidat (vade gelmemiş)
    const [y, mm] = ay0.split("-").map(Number) as [number, number];
    const sonraki = mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, "0")}`;
    const o2 = await borc.borclandirmaOnizle({ tur: "AIDAT", donem: sonraki, vade: `${sonraki}-10`, yontem: "AIDAT_GRUBU", tutarKurus: 0, hedef: "TUMU", aciklama: "Aidat test sonraki", sorumlu: "MALIK" } as never);
    const u2 = await borc.borclandirmaUygula(o2);
    console.log("ileri tarihli uygulandı:", u2.durum, "tahakkuk", u2.tahakkukSayisi, "fis", u2.fisNo);
    { const fl = await db.yevmiyeFis.findMany({ where: { siteId }, select: { no: true, tur: true, tarih: true }, orderBy: { no: "asc" } }); console.log("FİŞ TARİHLERİ:", fl.map((f) => `${f.no}/${f.tur}/${f.tarih.toISOString().slice(0, 10)}`).join(" ")); }
    await olc(`4. İLERİ TARİHLİ AİDAT ${sonraki} (vade ${sonraki}-10)`);

    const t1 = await tahsilat.tahsilatKaydet({ daireKod: "A-1", tutarKurus: 50_000, tarih: BUGUN, kasaId: bankaId, odeyenSifat: "MALIK", yontem: "NAKIT" });
    console.log("tahsilat A-1 500,00; fis", t1.fisNo);
    await olc("5. TAHSİLAT A-1 500,00 (devir borcuna mı aidata mı?)");
    await tahsilat.tahsilatKaydet({ daireKod: "A-3", tutarKurus: 130_000, tarih: BUGUN, kasaId, odeyenSifat: "MALIK" });
    await olc("6. TAHSİLAT A-3 1.300,00 (1.000 borç + 300 fazla)");

    const grp = await db.giderGrubu.findFirst({ where: { siteId, ustGrupId: { not: null }, aktif: true } });
    await gider.tedarikciEkle({ ad: "Deneme Hizmet Firması (sahte)", tur: "FIRMA", giderGrubuId: grp?.id });
    const ted = await db.tedarikci.findFirst({ where: { siteId } });
    console.log("tedarikçi var:", !!ted, "alt gider grubu var:", !!grp);
    if (ted && grp) {
      const g1 = await gider.giderKaydet({ tedarikciId: ted.id, giderGrubuId: grp.id, tutarKurus: 80_000, tarih: BUGUN, vade: BUGUN, belgeNo: "RP4-1", aciklama: "RP4 deneme gider" });
      await olc("7a. GİDER 800,00 (ödenmedi)");
      await gider.giderOde({ giderId: g1.giderId, tutarKurus: 30_000, kasaId, tarih: BUGUN });
      await olc("7b. GİDER ÖDEMESİ 300,00");
    }
    await kasa.hariciGelir({ tur: "KIRA", tutarKurus: 20_000, kasaId, tarih: BUGUN, aciklama: "RP4 deneme" });
    await olc("8. HARİCİ GELİR 200,00");

    // --- Banka eşleştirme onayı (pilot sitede yalnız "Nakit Kasa" var; banka KasaHesap yok)
    const BA = await import("../apps/web/src/app/(yonetici)/banka/actions");
    const el = await BA.hareketElleEkle({ tarih: BUGUN, aciklama: "RP4 gelen havale A-2", tutar: "400,00", yon: "GELEN" });
    console.log("\nbanka hareketi elle ekle:", JSON.stringify(el));
    const hid = (await db.bankaHareket.findFirst({ where: { siteId, dosyaHash: "ELLE" } }))?.id;
    if (hid) {
      try { const so = await BA.tekOnayla(hid, "A-2"); console.log("tekOnayla sonucu:", JSON.stringify(so)); }
      catch (e) { console.log("tekOnayla ATTI:", (e as Error).message); }
      // banka/actions odemeleriKaydet'in 1. transaction'ı birebir (Odeme + hareket ONAYLI), sonra 2. adım (fiş)
      const daire2 = await db.daire.findFirstOrThrow({ where: { siteId, no: "2" } });
      const hh = await db.bankaHareket.findUniqueOrThrow({ where: { id: hid } });
      const od = await db.$transaction(async (tx) => {
        const o = await tx.odeme.create({ data: { siteId, daireId: daire2.id, tutarKurus: hh.tutarKurus, tarih: hh.tarih, kaynak: "BANKA", bankaHareketId: hh.id } });
        await tx.bankaHareket.update({ where: { id: hh.id }, data: { durum: "ONAYLI" } });
        return o;
      });
      try { await tahsilat.bankaOnayiFisle([od.id]); console.log("bankaOnayiFisle OK"); }
      catch (e) { console.log("bankaOnayiFisle ATTI:", (e as Error).message); }
      console.log("Odeme(BANKA) fişsiz sayısı:", await db.odeme.count({ where: { siteId, kaynak: "BANKA", fisId: null, durum: "AKTIF" } }), "· hareket durum:", (await db.bankaHareket.findUnique({ where: { id: hid } }))?.durum);
    }
    await olc("8b. BANKA HAREKETİ ONAYI A-2 400,00 (banka kasası yok)");

    // --- Çok siteli: ikinci site, aktif site değişince
    const durum2 = { ...durum, site: { ...durum.site, ad: "Ikinci Site (sahte)" }, satirlar: [S({ no: "1", m2: "50", pay: "100", malikAd: "Zeynep Deneme", malikAcilis: "999,00 B" })], aidat: { kural: "SABIT", tutarKurus: 50000, vadeGunu: 10 } };
    const kur2 = await KA.siteKurV2(durum2 as never);
    console.log("\n2. site kuruldu:", kur2.tamam);
    await olc("9. ÇOK SİTELİ: aktif site = 2. site (yeni kurulan)");
    kavanoz.set(IM.SITE_COOKIE, siteId);
    // 3. site: DEVİRSİZ kurulum (kanıt rozeti devirden mi bozuluyor?)
    const durum3 = { ...durum, site: { ...durum.site, ad: "Ucuncu Site (sahte)" }, satirlar: [S({ no: "1", m2: "50", pay: "100", malikAd: "Mehmet Deneme" }), S({ no: "2", m2: "50", pay: "100", malikAd: "Hasan Deneme" })], aidat: { kural: "SABIT", tutarKurus: 50000, vadeGunu: 10 } };
    const kur3 = await KA.siteKurV2(durum3 as never);
    console.log("3. site (devirsiz) kuruldu:", kur3.tamam);
    const o3 = await borc.borclandirmaOnizle({ tur: "AIDAT", donem: ay0, vade: `${ay0}-10`, yontem: "AIDAT_GRUBU", tutarKurus: 0, hedef: "TUMU", aciklama: "Aidat test 3", sorumlu: "MALIK" } as never);
    await borc.borclandirmaUygula(o3);
    const k3 = (await kasa.kasaHesaplari()).hesaplar[0]!.id;
    await tahsilat.tahsilatKaydet({ daireKod: "A-1", tutarKurus: 20_000, tarih: BUGUN, kasaId: k3, odeyenSifat: "MALIK", yontem: "NAKIT" });
    await olc("9b. DEVİRSİZ 3. site: aidat + tahsilat 200");
    kavanoz.set(IM.SITE_COOKIE, siteId);
    if (process.env.RP4_DB_KOPYA) { const { copyFileSync } = await import("node:fs"); copyFileSync(dbDosya, process.env.RP4_DB_KOPYA); }
    await olc("10. ÇOK SİTELİ: aktif site geri = 1. site (önbellek sızıntısı var mı)");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
