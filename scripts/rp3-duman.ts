// RP-3b mutabakat duman testi: her yazma türü (tahsilat, avans, tahsilat iptali (aynı ve sonraki ay), harici gelir (türlü + iptal), gider, gider ödemesi, virman,
// borçlandırma) sonrası panel / gelir-gider (nakit ve doğan) / tahsilat / işletme defteri / kasa defteri / kasa ekranı / mizan / bilanço / borçlu listesi /
// yaşlandırma / daire listesi / cari rakamlarının BEKLENEN KURALA uyduğunu doğrular. Geçici DB (dev.db'ye DOKUNMAZ); tüm veri sahte.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/rp3-duman.ts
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
  const dbDosya = join(mkdtempSync(join(tmpdir(), "sz-rp3-")), "rp3.db");
  execSync(`pnpm exec tsx scripts/test-db.ts ${dbDosya}`, { cwd: KOK, env: temizEnv({ ...process.env, DATABASE_URL: `file:${dbDosya}` }), stdio: "ignore" });
  process.env.DATABASE_URL = `file:${dbDosya}`;
  process.env.DEMO_MODE = "true"; // BUGUN = 2026-11-28 (sabit)
  Object.assign(process.env, { OTURUM_GIZLI: "rp3-duman-gizli-0123456789012345", ERISIM_SIFRE: "x" });
  const { db } = await import("../apps/web/src/lib/db");
  const { raporGetir } = await import("../apps/web/src/lib/veri/rapor");
  const { panelVeri } = await import("../apps/web/src/lib/veri/panel");
  const { daireleriGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");
  const { cariListesi } = await import("../apps/web/src/lib/veri/cari");
  const kasa = await import("../apps/web/src/lib/veri/kasa");
  const tahsilat = await import("../apps/web/src/lib/veri/tahsilat");
  const gider = await import("../apps/web/src/lib/veri/gider-yonetim");
  const B = await import("../apps/web/src/lib/veri/borclandirma");
  const { daireListesiGetir } = await import("../apps/web/src/lib/veri/liste-filtre");
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  kavanoz.clear();

  const AY = { baslangic: `${BUGUN.slice(0, 7)}-01`, bitis: BUGUN };
  const EKIM = { baslangic: "2026-10-01", bitis: "2026-10-31" };
  const TUMU = { baslangic: "2000-01-01", bitis: BUGUN };
  type Ozet = Record<string, number>;
  const R = async (tur: string, d: { baslangic: string; bitis: string }) => (await raporGetir(tur as never, d)) as { ozet: Ozet; satirlar: Record<string, unknown>[]; esas: string; veriZamani?: string; donemDisiSonKayit?: string };

  /** Tüm ekran/rapor rakamlarının anlık görüntüsü + her an geçerli değişmezler. */
  async function snap(etiket: string) {
    const [gg, gg_e, th, th_e, isl, kd, mz, bil, bor, yas] = await Promise.all([
      R("gelir-gider", AY), R("gelir-gider", EKIM), R("tahsilat", AY), R("tahsilat", EKIM), R("isletme-defteri", AY),
      R("kasa-defteri", TUMU), R("mizan", TUMU), R("bilanco", { baslangic: "2000-01-01", bitis: BUGUN }), R("borclu", AY), R("yaslandirma", AY),
    ]);
    const panel = await panelVeri();
    const daireler = await daireleriGetir();
    const cariler = await cariListesi();
    const kasalar = await kasa.kasaHesaplari();
    const liste = await daireListesiGetir();
    const net = (kod: string) => (mz.satirlar.find((x) => x.kod === kod) as { borcBakiye: number; alacakBakiye: number } | undefined) ?? { borcBakiye: 0, alacakBakiye: 0 };
    const borcNet = (k: string) => net(k).borcBakiye - net(k).alacakBakiye;
    const s = {
      gg, gg_e, th, th_e, isl, kd, mz, bil, bor, yas, panel,
      kasaEkran: kasalar.genelToplamKurus, mizanKasa: borcNet("100") + borcNet("102"),
      m120: borcNet("120"), m340: -borcNet("340"), m380: -borcNet("380"), m642: -borcNet("642"),
      vg: daireler.reduce((t, d) => t + d.bakiye.vadesiGelmisKurus, 0), yk: daireler.reduce((t, d) => t + d.bakiye.yaklasanKurus, 0),
      avans: daireler.reduce((t, d) => t + d.bakiye.alacakBakiyesiKurus, 0), acik: daireler.reduce((t, d) => t + d.bakiye.borcBakiyesiKurus, 0),
      tazKalan: daireler.reduce((t, d) => t + d.bakiye.tazminatKalanToplamKurus, 0), tazTah: daireler.reduce((t, d) => t + d.bakiye.toplamTazminatTahakkukKurus, 0),
      anapara: daireler.reduce((t, d) => t + d.bakiye.anaparaToplamKurus, 0), vgAnapara: daireler.reduce((t, d) => t + d.bakiye.vadesiGelmisAnaparaKurus, 0),
      cari120: cariler.filter((c) => c.tur === "MALIK" || c.tur === "KIRACI").reduce((t, c) => t + c.bakiyeKurus, 0),
      cari340: cariler.filter((c) => c.tur === "MALIK" || c.tur === "KIRACI").reduce((t, c) => t + c.avansKurus, 0),
      fissizYk: daireler.reduce((t, d) => t + (d.bakiye.borcBakiyesiKurus - d.defterBorcKurus), 0),
      listeBorc: liste.satirlar.reduce((t, x) => t + x.borcKurus, 0), listeYaklasan: liste.satirlar.reduce((t, x) => t + x.yaklasanKurus, 0), listeAlacak: liste.satirlar.reduce((t, x) => t + x.alacakKurus, 0),
    };

    // ---- her an geçerli değişmezler
    const m = `[${etiket}]`;
    // K4/K2: tahsilat ve nakit tek kaynak
    assert.equal(panel.buAyToplananKurus, th.ozet.toplam, `${m} panel bu ay toplanan = Tahsilat Raporu`);
    assert.equal(panel.grafik.at(-1)!.tahsilKurus, th.ozet.toplam, `${m} panel grafik tahsil = Tahsilat Raporu`);
    assert.equal(panel.grafik.at(-1)!.nakitGirenKurus, gg.ozet.nakitGelir, `${m} panel grafik nakit giren = Gelir-Gider nakit gelir`);
    assert.equal(panel.grafik.at(-1)!.tahakkukKurus, gg.ozet.doganGelir, `${m} panel grafik doğan = Gelir-Gider doğan gelir`);
    assert.equal(gg.ozet.nakitGelir, isl.ozet.donemGelir, `${m} Gelir-Gider nakit gelir = İşletme defteri`);
    assert.equal(gg.ozet.nakitGider, isl.ozet.donemGider, `${m} Gelir-Gider nakit gider = İşletme defteri`);
    assert.equal(gg.ozet.nakitFazla, gg.ozet.nakitGelir - gg.ozet.nakitGider, `${m} nakit fazla tek rakam`);
    assert.equal(gg.ozet.doganFazla, gg.ozet.doganGelir - gg.ozet.doganGider, `${m} doğan fazla tek rakam`);
    assert.equal(gg.esas, "NAKIT"); assert.equal(bil.esas, "ANLIK"); assert.ok(gg.veriZamani, `${m} veriZamani var`);
    // kasa
    assert.equal(s.kasaEkran, s.mizanKasa, `${m} kasa ekranı = mizan 100+102`);
    assert.equal(kd.ozet.kapanis, s.mizanKasa, `${m} kasa defteri kapanış = mizan`);
    assert.equal(bil.ozet.aktifToplam, bil.ozet.pasifToplam, `${m} bilanço aktif = pasif`);
    // K3 sakin borcu tek tanım
    assert.equal(panel.toplamAlacakKurus, s.vg, `${m} panel Borç = Σ vadesi gelmiş`);
    assert.equal(panel.yaklasanKurus, s.yk, `${m} panel Yaklaşan`);
    assert.equal(panel.toplamAcikKurus, s.acik, `${m} panel Borç+Yaklaşan = motor toplam`);
    assert.equal(s.vg + s.yk, s.acik, `${m} vadesi gelmiş + yaklaşan = borcBakiyesi`);
    assert.equal(bor.ozet.toplam, s.vg, `${m} borçlu listesi Borç = Σ vadesi gelmiş`);
    assert.equal(bor.ozet.tumYaklasan, s.yk, `${m} borçlu listesi yaklaşan`);
    assert.equal(bor.ozet.tumBorcToplam - bor.ozet.yaklasanFissiz!, s.m120, `${m} borçlu listesi Borç + fişli Yaklaşan = defter 120 (YK-B: fişi vade gününde kesilen yaklaşan defterde değil)`);
    assert.equal(bor.ozet.defter120, s.m120);
    assert.equal(yas.ozet.vadesiGelmisAnapara + bor.ozet.tazminat, bor.ozet.tumVadesiGelmis, `${m} yaşlandırma (vadesi gelmiş anapara) + tazminat = Borç`);
    assert.equal(yas.ozet.yaklasan, s.yk, `${m} yaşlandırma yaklaşan`);
    assert.equal(yas.ozet.toplam, s.anapara, `${m} yaşlandırma toplam = Σ açık anapara`);
    assert.equal(s.vgAnapara + s.tazKalan, s.vg, `${m} Borç = vadesi gelmiş anapara + tazminat`);
    assert.equal(s.cari120, s.m120, `${m} cari Σ 120 = mizan 120`);
    assert.equal(s.cari120, s.acik - s.fissizYk, `${m} cari Σ 120 = motor Borç + fişli Yaklaşan (YK-B)`);
    assert.equal(s.cari340, s.m340, `${m} cari avans = mizan 340`);
    assert.equal(s.avans, s.m340, `${m} motor avans = defter 340`);
    assert.equal(panel.avansKurus, s.avans);
    assert.equal(s.listeBorc, s.vg, `${m} daire listesi Borç`); assert.equal(s.listeYaklasan, s.yk); assert.equal(s.listeAlacak, s.avans);
    // ONAY-65: 380 = kalan tazminat, 642 = tahsil edilen tazminat
    assert.equal(s.m380, s.tazKalan, `${m} 380 = kalan tazminat`);
    assert.equal(s.m642, s.tazTah - s.tazKalan, `${m} 642 = tahsil edilen tazminat`);
    assert.equal(mz.ozet.toplamBorc, mz.ozet.toplamAlacak, `${m} mizan dengeli`);
    return s;
  }
  type Snap = Awaited<ReturnType<typeof snap>>;
  const fark = (a: Snap, b: Snap, f: (s: Snap) => number) => f(b) - f(a);
  const nakitGelirAy = (s: Snap) => s.gg.ozet.nakitGelir!;

  const kl = (await kasa.kasaHesaplari()).hesaplar;
  const kasaId = kl[0]!.id;
  const bankaId = kl[1]!.id;
  const daireler0 = await daireleriGetir();
  const borclu = daireler0.find((d) => d.bakiye.vadesiGelmisKurus > 100_000)!;
  const borcsuz = daireler0.find((d) => d.bakiye.vadesiGelmisKurus === 0 && d.bakiye.yaklasanKurus === 0 && d.bakiye.alacakBakiyesiKurus === 0)!;

  adim("0) başlangıç (seed): tüm değişmezler");
  const s0 = await snap("başlangıç");
  assert.equal(s0.yk, 0, "seed'de yaklaşan yok");
  assert.ok(s0.m642 > 0 && s0.m380 > 0);

  adim("1) tahsilat (bu ay, banka): nakit + kasa + panel; borç azalır");
  const X = 50_000;
  const t1 = await tahsilat.tahsilatKaydet({ daireKod: borclu.id, tutarKurus: X, tarih: "2026-11-27", kasaId: bankaId, odeyenSifat: "MALIK", yontem: "HAVALE_EFT" });
  const s1 = await snap("tahsilat");
  assert.equal(fark(s0, s1, nakitGelirAy), X, "nakit gelir +X");
  assert.equal(fark(s0, s1, (s) => s.kasaEkran), X, "kasa +X");
  assert.equal(fark(s0, s1, (s) => s.panel.buAyToplananKurus), X, "panel bu ay toplanan +X");
  assert.equal(fark(s0, s1, (s) => s.acik - s.avans) + X, fark(s0, s1, (s) => s.tazTah), "ΔN = Δtazminat tahakkuku − X (net pozisyon)");
  const dogan642 = fark(s0, s1, (s) => s.m642);
  assert.ok(dogan642 >= 0, "642 yalnız tahsilde artar");
  assert.equal(fark(s0, s1, (s) => (s.gg.satirlar.find((x) => x.kod === "642")?.donem as number) ?? 0), dogan642, "gelir-gider 642 doğan = tahsil edilen tazminat");
  assert.equal(fark(s0, s1, (s) => s.gg.ozet.doganGelir!), dogan642, "doğan gelir yalnız tahsil edilen tazminat kadar artar (ONAY-65); aidat gelirine dokunmaz");

  adim("2) harici gelir türleri: ayrı 602 alt hesapları, nakit = doğan");
  const h1 = await kasa.hariciGelir({ tur: "KIRA", tutarKurus: 120_000, kasaId, tarih: "2026-11-28", aciklama: "RP3 kira" });
  const sK = await snap("harici KIRA");
  await kasa.hariciGelir({ tur: "REKLAM", tutarKurus: 30_000, kasaId, tarih: "2026-11-28", aciklama: "RP3 reklam" });
  await kasa.hariciGelir({ tur: "FAIZ", tutarKurus: 700, kasaId: bankaId, tarih: "2026-11-28", aciklama: "RP3 faiz" });
  await kasa.hariciGelir({ tutarKurus: 1_000, kasaId, tarih: "2026-11-28", aciklama: "RP3 türsüz (varsayılan DIGER)" });
  const s2 = await snap("harici gelir (4 tür)");
  assert.equal(fark(s1, sK, nakitGelirAy), 120_000);
  assert.equal(fark(s1, s2, nakitGelirAy), 151_700, "nakit +151.700");
  assert.equal(fark(s1, s2, (s) => s.gg.ozet.doganGelir!), 151_700, "doğan gelir +151.700");
  assert.equal(fark(s1, s2, (s) => s.kasaEkran), 151_700);
  const row = (s: Snap, kod: string) => s.gg.satirlar.find((x) => x.kod === kod) as { nakit: number; donem: number } | undefined;
  assert.equal((row(s2, "6021")?.nakit ?? 0) - (row(s1, "6021")?.nakit ?? 0), 120_000);
  assert.equal((row(s2, "6022")?.nakit ?? 0) - (row(s1, "6022")?.nakit ?? 0), 30_000);
  assert.equal((row(s2, "6023")?.nakit ?? 0) - (row(s1, "6023")?.nakit ?? 0), 700);
  assert.equal((row(s2, "602")?.donem ?? 0) - (row(s1, "602")?.donem ?? 0), 1_000, "türsüz = DIGER = 602");
  const gelirK = await db.hariciGelir.count({ where: { siteId, durum: "AKTIF" } });
  assert.equal(gelirK, 4);

  adim("3) gider (ödenmedi) ve kısmi ödeme");
  const ted = (await db.tedarikci.findFirstOrThrow({ where: { siteId } })).id;
  const grp = (await db.giderGrubu.findFirstOrThrow({ where: { siteId, ustGrupId: { not: null }, aktif: true } })).id;
  const g1 = await gider.giderKaydet({ tedarikciId: ted, giderGrubuId: grp, tutarKurus: 80_000, tarih: "2026-11-20", vade: "2026-12-10", belgeNo: "RP3-1", aciklama: "RP3 deneme gider" });
  const s3 = await snap("gider");
  assert.equal(fark(s2, s3, (s) => s.gg.ozet.doganGider!), 80_000, "doğan gider +800");
  assert.equal(fark(s2, s3, (s) => s.gg.ozet.nakitGider!), 0, "nakit gider değişmez");
  assert.equal(fark(s2, s3, (s) => s.kasaEkran), 0, "kasa değişmez");
  await gider.giderOde({ giderId: g1.giderId, tutarKurus: 30_000, kasaId, tarih: "2026-11-28" });
  const s3b = await snap("gider ödemesi");
  assert.equal(fark(s3, s3b, (s) => s.gg.ozet.nakitGider!), 30_000);
  assert.equal(fark(s3, s3b, (s) => s.kasaEkran), -30_000);
  assert.equal(fark(s3, s3b, (s) => s.gg.ozet.doganGider!), 0);
  assert.equal(fark(s3, s3b, (s) => s.gg.ozet.nakitFazla!), -30_000);

  adim("4) virman: kasa toplamı ve nakit değişmez; kasa defterinde ayrı satır");
  const V = 40_000;
  await kasa.virman({ kaynak: kasaId, hedef: bankaId, tutarKurus: V, tarih: "2026-11-28" });
  const s4 = await snap("virman");
  assert.equal(fark(s3b, s4, (s) => s.kasaEkran), 0, "kasa toplamı değişmez");
  assert.equal(fark(s3b, s4, nakitGelirAy), 0, "nakit gelir değişmez");
  assert.equal(fark(s3b, s4, (s) => s.gg.ozet.nakitGider!), 0, "nakit gider değişmez");
  assert.equal(fark(s3b, s4, (s) => s.kd.ozet.toplamGiris), V, "brüt kasa girişi +V");
  assert.equal(fark(s3b, s4, (s) => s.kd.ozet.virmanGiris), V, "virman girişi ayrı");
  assert.equal(fark(s3b, s4, (s) => s.kd.ozet.gercekGiris), 0, "gerçek giriş değişmez");

  adim("5) tahsilat iptali (aynı ay): ters fiş bugünün tarihinde, net sıfırlanır");
  await tahsilat.tahsilatIptal(t1.odemeId, "RP3 deneme iptal");
  const s5 = await snap("tahsilat iptali");
  assert.equal(fark(s4, s5, nakitGelirAy), -X, "nakit gelir −X");
  assert.equal(fark(s4, s5, (s) => s.panel.buAyToplananKurus), -X, "panel bu ay toplanan −X");
  assert.equal(fark(s4, s5, (s) => s.kasaEkran), -X);
  assert.equal(fark(s4, s5, (s) => s.th.ozet.toplam), -X, "tahsilat raporu net −X");
  assert.equal(fark(s4, s5, (s) => s.m642), -dogan642, "iptalde tahsil edilen tazminat geliri de geri döner");

  adim("6) geçmiş ay tarihli tahsilat + SONRAKİ AYDA iptal: eski ay raporu değişmez, bu ay eksi");
  const Y = 70_000;
  const t6 = await tahsilat.tahsilatKaydet({ daireKod: borclu.id, tutarKurus: Y, tarih: "2026-10-15", kasaId, odeyenSifat: "MALIK" });
  const s6 = await snap("geriye dönük tahsilat");
  assert.equal(fark(s5, s6, (s) => s.th_e.ozet.toplam), Y, "Ekim tahsilat +Y");
  assert.equal(fark(s5, s6, nakitGelirAy), 0, "bu ayın nakit geliri değişmez (kayıt Ekim tarihli)");
  assert.equal(fark(s5, s6, (s) => s.panel.buAyToplananKurus), 0, "panel bu ay değişmez");
  assert.ok(s6.gg.donemDisiSonKayit === undefined || s6.gg.donemDisiSonKayit > AY.bitis, "dönem dışı kayıt uyarısı alanı tutarlı");
  await tahsilat.tahsilatIptal(t6.odemeId, "RP3 sonraki ay iptal");
  const s6b = await snap("sonraki ayda iptal");
  assert.equal(fark(s6, s6b, (s) => s.th_e.ozet.toplam), 0, "Ekim raporu iptalle değişmez (ters fiş bugünün tarihinde)");
  assert.equal(fark(s6, s6b, nakitGelirAy), -Y, "bu ay −Y (iptal ters fiş tarihinde net)");
  assert.equal(fark(s6, s6b, (s) => s.panel.buAyToplananKurus), -Y, "panel de aynı");

  adim("7) fazla ödeme (avans): borçsuz daireye; nakit + avans satırı, doğan değişmez");
  const A = 200_000;
  const t7 = await tahsilat.tahsilatKaydet({ daireKod: borcsuz.id, tutarKurus: A, tarih: "2026-11-28", kasaId: bankaId, odeyenSifat: "MALIK" });
  const s7 = await snap("avans");
  assert.equal(fark(s6b, s7, (s) => s.avans), A, "avans +A (motor = defter 340)");
  assert.equal(fark(s6b, s7, nakitGelirAy), A, "nakit +A");
  assert.equal(fark(s6b, s7, (s) => s.gg.ozet.doganGelir!), 0, "doğan gelir değişmez");
  assert.equal((row(s7, "340")?.nakit ?? 0) - (row(s6b, "340")?.nakit ?? 0), A, "gelir dışı giriş satırı: alınan avans");
  assert.equal(fark(s6b, s7, (s) => s.gg.ozet.avansAlinan!), A);

  adim("8) borçlandırma (vadesi gelmiş + yaklaşan): Borç / Yaklaşan ayrımı ve doğan gelir");
  const o1 = await B.borclandirmaOnizle({ tur: "DIGER", donem: "2026-11", vade: "2026-11-20", yontem: "ESIT", tutarKurus: 480_000, hedef: "TUMU", aciklama: "RP3 vadesi gelmiş", sorumlu: "MALIK" });
  const u1 = await B.borclandirmaUygula(o1);
  const s8 = await snap("borçlandırma (vadesi gelmiş)");
  // Borçlandırma gelir doğurur; avans (tahsil edilmiş para) yeni borca mahsup olunca tazminat payı da tahsil sayılır (642, ONAY-65) — fark yalnız o kadar.
  assert.equal(fark(s7, s8, (s) => s.gg.ozet.doganGelir!), 480_000 + fark(s7, s8, (s) => s.m642), "doğan gelir +4.800 (+ avansla kapanan tazminat)");
  assert.equal(fark(s7, s8, (s) => s.gg.ozet.nakitGelir!), 0);
  assert.equal(fark(s7, s8, (s) => s.acik - s.avans), 480_000 + fark(s7, s8, (s) => s.tazTah), "net pozisyon = yeni borç + tazminat tahakkuku");
  assert.ok(u1.tahakkukSayisi > 0);
  const o2 = await B.borclandirmaOnizle({ tur: "EK_BUTCE", donem: "2026-12", vade: "2026-12-20", yontem: "ESIT", tutarKurus: 480_000, hedef: "TUMU", aciklama: "RP3 yaklaşan", sorumlu: "MALIK" });
  await B.borclandirmaUygula(o2);
  const s9 = await snap("borçlandırma (yaklaşan)");
  assert.ok(s9.yk > s8.yk, "yaklaşan arttı");
  assert.equal(fark(s8, s9, (s) => s.vg), 0, "vadesi gelmiş Borç değişmez (yaklaşan Borç'a girmez)");
  assert.equal(fark(s8, s9, (s) => s.panel.toplamAlacakKurus), 0, "panel Borç değişmez");
  assert.equal(fark(s8, s9, (s) => s.panel.yaklasanKurus), s9.yk - s8.yk);

  adim("9) harici gelir iptali: ters fiş, nakit ve doğan geri");
  await kasa.hariciGelirIptal(h1.hariciGelirId, "RP3 deneme iptal");
  const s10 = await snap("harici gelir iptali");
  assert.equal(fark(s9, s10, nakitGelirAy), -120_000);
  assert.equal(fark(s9, s10, (s) => s.gg.ozet.doganGelir!), -120_000);
  assert.equal(fark(s9, s10, (s) => s.kasaEkran), -120_000);

  adim("10) bilanço 590 etiketi ve yıl sonucu");
  const bil = await R("bilanco", { baslangic: "2000-01-01", bitis: BUGUN });
  const r590 = bil.satirlar.find((x) => x.kod === "590") as { ad: string } | undefined;
  assert.ok(r590 && /Birikmiş sonuç \(kuruluştan/.test(r590.ad), "590 etiketi");
  assert.ok(bil.ozet.yilSonucu !== undefined && bil.ozet.birikmisSonuc !== undefined);

  adim("11) sürümlü önbellek: yazma sonrası rakamlar anında yeni (bayat değil)");
  const once = (await panelVeri()).buAyToplananKurus;
  await tahsilat.tahsilatKaydet({ daireKod: borclu.id, tutarKurus: 1_000, tarih: "2026-11-28", kasaId, odeyenSifat: "MALIK" });
  assert.equal((await panelVeri()).buAyToplananKurus, once + 1_000);
  assert.equal((await R("tahsilat", AY)).ozet.toplam, once + 1_000);

  adim("12) ONAY-65 geçişi: eski tip (tazminat 642'ye tahakkukta yazılmış) defter -> ilk yazmada bir kez, yalnız ileriye dönük düzeltme fişleriyle");
  // Eski sistemi taklit (YALNIZ bu geçici DB'de): 380 satırları 642'ye çevrilir, tahsilat fişlerindeki 380/642 çifti ile gelir-eşitleme fişleri kaldırılır.
  const gecisNo = await db.yevmiyeFis.count({ where: { siteId } });
  await db.$executeRawUnsafe(`DELETE FROM "YevmiyeSatir" WHERE "fisId" IN (SELECT id FROM "YevmiyeFis" WHERE "kaynakTur" = 'TazminatGelir')`);
  await db.$executeRawUnsafe(`DELETE FROM "YevmiyeFis" WHERE "kaynakTur" = 'TazminatGelir'`);
  await db.$executeRawUnsafe(`DELETE FROM "YevmiyeSatir" WHERE "aciklama" = 'tazminat tahsil'`);
  await db.$executeRawUnsafe(`UPDATE "YevmiyeSatir" SET "hesapKod" = '642' WHERE "hesapKod" = '380'`);
  (await import("../apps/web/src/lib/veri/surum-onbellek")).veriSurumunuArtir(); // ham SQL önbellek sürümünü artırmaz (dış süreç yazmaları gibi)
  const eski = await snap("eski tip defter (taklit)").catch((e: Error) => e);
  assert.ok(eski instanceof Error, "eski tip defter ONAY-65 değişmezlerini bozar (380 yok)");
  const fisOnce = await db.yevmiyeFis.count({ where: { siteId } });
  const eskiSatir = await db.yevmiyeSatir.count({ where: { siteId } });
  await tahsilat.tahsilatKaydet({ daireKod: borclu.id, tutarKurus: 2_500, tarih: "2026-11-28", kasaId, odeyenSifat: "MALIK" });
  const s12 = await snap("geçiş sonrası");
  assert.equal(await db.denetimIzi.count({ where: { siteId, tablo: "Onay65Gecis" } }), 1, "geçiş işareti tek");
  const gecisFis = await db.yevmiyeFis.count({ where: { siteId, kaynakTur: "Onay65Gecis" } });
  assert.ok(gecisFis > 0, "geçiş düzeltme fişleri var");
  assert.ok((await db.yevmiyeFis.count({ where: { siteId } })) > fisOnce, "yalnız fiş eklendi, hiçbiri silinmedi");
  assert.ok((await db.yevmiyeSatir.count({ where: { siteId } })) > eskiSatir);
  assert.ok(gecisNo > 0);
  assert.ok(s12.m380 > 0, "tahsil edilmemiş tazminat ertelendi (380)");
  await tahsilat.tahsilatKaydet({ daireKod: borclu.id, tutarKurus: 1_500, tarih: "2026-11-28", kasaId, odeyenSifat: "MALIK" });
  await snap("geçiş sonrası 2. yazma");
  assert.equal(await db.yevmiyeFis.count({ where: { siteId, kaynakTur: "Onay65Gecis" } }), gecisFis, "geçiş ikinci kez uygulanmadı");
  const gg = await R("gelir-gider", AY);
  assert.ok(gg.ozet.nakitGelir !== undefined);

  console.log("\nRP-3b mutabakat duman testi TAMAM");
  void t7;
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
