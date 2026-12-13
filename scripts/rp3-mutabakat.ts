// RP-3a: rapor mutabakat betiği (SALT OKUMA analiz; test zincirine EKLENMEZ).
// dev.db'yi geçici dizine KOPYALAR (dev.db'ye yazmaz), kopyada birkaç kayıt ekler (tahsilat, harici gelir, gider, iptal)
// ve aynı kavramın farklı ekran/raporlardaki rakamlarını yan yana basar.
// Çalıştırma: pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/rp3-mutabakat.ts
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {}, unstable_cache: (f: unknown) => f };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const tl = (k: number | null | undefined) => (k == null ? "-" : (k / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 }));

async function main() {
  const dizin = mkdtempSync(join(tmpdir(), "rp3-"));
  const dbDosya = join(dizin, "kopya.db");
  copyFileSync(join(KOK, "prisma/dev.db"), dbDosya);
  Object.assign(process.env, { DATABASE_URL: `file:${dbDosya}`, DEMO_MODE: "true", OTURUM_GIZLI: "rp3-gizli-0123456789012345", ERISIM_SIFRE: "x" });
  try {
    // dev.db çalışma ağacındaki şemadan geride olabilir: yalnız KOPYADA migrate deploy.
    const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
    if (m.status !== 0) throw new Error(m.stdout + m.stderr);
    const { db } = await import("../apps/web/src/lib/db");
    const { raporGetir, raporBaglamiKur } = await import("../apps/web/src/lib/veri/rapor");
    const { panelVeri } = await import("../apps/web/src/lib/veri/panel");
    const { daireleriGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");
    const { cariListesi } = await import("../apps/web/src/lib/veri/cari");
    const kasa = await import("../apps/web/src/lib/veri/kasa");
    const tahsilat = await import("../apps/web/src/lib/veri/tahsilat");
    const gider = await import("../apps/web/src/lib/veri/gider-yonetim");
    const { onbellegiTemizle, veriSurumu } = await import("../apps/web/src/lib/veri/surum-onbellek");

    const siteId = (await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } })).id;
    const ay = { baslangic: `${BUGUN.slice(0, 7)}-01`, bitis: BUGUN };
    const yil = { baslangic: `${BUGUN.slice(0, 4)}-01-01`, bitis: BUGUN };

    async function olc(etiket: string) {
      onbellegiTemizle();
      const out: Record<string, Record<string, number | null>> = {};
      for (const [ad, d] of [["AY", ay], ["YIL", yil]] as const) {
        const o: Record<string, number | null> = {};
        const R = async (t: string) => (await raporGetir(t as never, d)) as { ozet: Record<string, number>; toplamlar?: Record<string, unknown> };
        const th = await R("tahsilat"), gd = await R("gelir-gider"), gi = await R("gider"), id = await R("isletme-defteri");
        const kd = await R("kasa-defteri"), mz = await R("mizan");
        o["tahsilat.toplam"] = th.ozet.toplam;
        o["gelirgider.toplamGelir(6xx tahakkuk)"] = gd.ozet.toplamGelir;
        o["gelirgider.tahsilEdilen"] = gd.ozet.tahsilEdilen;
        o["gelirgider.nakitGelir"] = gd.ozet.nakitGelir;
        o["isletme.donemGelir"] = id.ozet.donemGelirToplam ?? Object.entries(id.ozet).find(([k]) => /gelir/i.test(k))?.[1] ?? null;
        o["gelirgider.toplamGider(7xx)"] = gd.ozet.toplamGider;
        o["gelirgider.odenen"] = gd.ozet.odenen;
        o["gelirgider.nakitGider"] = gd.ozet.nakitGider;
        o["gider.toplam"] = gi.ozet.toplam;
        o["gider.odenen"] = gi.ozet.odenen;
        o["kasa.toplamGiris"] = kd.ozet.toplamGiris;
        o["kasa.toplamCikis"] = kd.ozet.toplamCikis;
        o["kasa.kapanis"] = kd.ozet.kapanis;
        o["gelirgider.fazla(tahakkuk)"] = gd.ozet.fazla;
        o["gelirgider.nakitFazla"] = gd.ozet.nakitFazla;
        o["mizan.toplamBorc"] = mz.ozet.toplamBorc;
        out[ad] = o;
      }
      // Dönemden bağımsız (anlık) değerler
      const k = await raporBaglamiKur();
      const bil = (await raporGetir("bilanco", { baslangic: yil.baslangic, bitis: BUGUN })) as { ozet: Record<string, number> };
      const bor = (await raporGetir("borclu", ay)) as { ozet: Record<string, number>; toplamlar?: Record<string, unknown> };
      const yas = (await raporGetir("yaslandirma", ay)) as { ozet: Record<string, number>; toplamlar?: Record<string, unknown> };
      const mz = (await raporGetir("mizan", { baslangic: "2000-01-01", bitis: BUGUN })) as { satirlar: Record<string, number | string>[] };
      const mizanNet = (kod: string) => { const s = mz.satirlar.find((x) => x.kod === kod); return s ? (s.borcBakiye as number) - (s.alacakBakiye as number) : 0; };
      const panel = await panelVeri();
      const daireler = await daireleriGetir();
      const cariler = await cariListesi();
      const odeme = await db.odeme.aggregate({ where: { siteId, durum: "AKTIF", kaynak: { not: "DEVIR" } }, _sum: { tutarKurus: true } });
      const odemeIptalDahil = await db.odeme.aggregate({ where: { siteId, kaynak: { not: "DEVIR" } }, _sum: { tutarKurus: true } });
      const odemeAy = (await db.odeme.findMany({ where: { siteId, durum: "AKTIF", kaynak: { not: "DEVIR" }, tarih: { gte: new Date(`${ay.baslangic}T00:00:00Z`), lte: new Date(`${ay.bitis}T23:59:59Z`) } }, select: { tutarKurus: true } })).reduce((s, x) => s + x.tutarKurus, 0);
      const giderT = await db.gider.aggregate({ where: { siteId }, _sum: { tutarKurus: true } });
      const giderAktif = await db.gider.findMany({ where: { siteId }, select: { tutarKurus: true, durum: true } });
      const hg = await db.hariciGelir.aggregate({ where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } });
      const kasalar = await kasa.kasaHesaplari();
      const tahak = await db.tahakkuk.aggregate({ where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } });
      const tahakVadeGelen = (await db.tahakkuk.findMany({ where: { siteId, durum: "AKTIF" }, select: { tutarKurus: true, vade: true } })).filter((t) => t.vade.toISOString().slice(0, 10) <= BUGUN).reduce((s, t) => s + t.tutarKurus, 0);
      const anlik: Record<string, number | null> = {
        "[Odeme tablosu] AKTIF toplam (tüm zaman)": odeme._sum.tutarKurus ?? 0,
        "[Odeme tablosu] iptaller DAHİL toplam": odemeIptalDahil._sum.tutarKurus ?? 0,
        "[Odeme tablosu] bu ay AKTIF": odemeAy,
        "[Panel] buAyToplanan": panel.buAyToplananKurus,
        "[Panel] grafik bu ay tahsil": panel.grafik.at(-1)?.tahsilKurus ?? null,
        "[Gider tablosu] tutar toplamı (iptal dahil)": giderT._sum.tutarKurus ?? 0,
        "[Gider tablosu] iptal olmayan toplam": giderAktif.filter((g) => String(g.durum) !== "IPTAL").reduce((s, g) => s + g.tutarKurus, 0),
        "[HariciGelir tablosu] AKTIF toplam": hg._sum.tutarKurus ?? 0,
        "[Kasa ekranı] kasa+banka bakiye toplamı": kasalar.genelToplamKurus,
        "[Mizan] 100+102 net (kümülatif)": mizanNet("100") + mizanNet("102"),
        "[Bilanço] ozet": null,
        "[Tahakkuk tablosu] AKTIF toplam (tüm vade)": tahak._sum.tutarKurus ?? 0,
        "[Tahakkuk tablosu] vadesi gelmiş toplam": tahakVadeGelen,
        "[Panel] toplamAlacak (Σ daire borcBakiyesi)": panel.toplamAlacakKurus,
        "[Panel] toplamAnapara": panel.toplamAnaparaKurus,
        "[Daire listesi] Σ borcKurus": daireler.reduce((s, d) => s + d.borcKurus, 0),
        "[Daire listesi] Σ alacakBakiyesi (avans)": daireler.reduce((s, d) => s + d.bakiye.alacakBakiyesiKurus, 0),
        "[Cari listesi] Σ üye 120 bakiye (+borç)": cariler.filter((c) => c.tur === "MALIK" || c.tur === "KIRACI").reduce((s, c) => s + c.bakiyeKurus, 0),
        "[Cari listesi] Σ üye 340 avans": cariler.filter((c) => c.tur === "MALIK" || c.tur === "KIRACI").reduce((s, c) => s + c.avansKurus, 0),
        "[Mizan] 120 net": mizanNet("120"),
        "[Mizan] 340 net (-=alacak)": mizanNet("340"),
        "[Borçlu listesi] toplamlar": Number(Object.values(bor.toplamlar ?? {}).find((v) => typeof v === "number") ?? NaN),
        "[Yaşlandırma] toplam": Number(yas.ozet.toplam ?? Object.values(yas.toplamlar ?? {}).find((v) => typeof v === "number") ?? NaN),
        "[veriSurumu]": veriSurumu(),
      };
      void k; void bil;
      console.log(`\n##### ${etiket}  (BUGUN=${BUGUN})`);
      for (const ad of ["AY", "YIL"]) { console.log(`-- ${ad} dönemi`); for (const [k2, v] of Object.entries(out[ad]!)) console.log(`  ${k2.padEnd(42)} ${tl(v).padStart(16)}`); }
      console.log("-- anlık");
      for (const [k2, v] of Object.entries(anlik)) console.log(`  ${k2.padEnd(52)} ${k2.startsWith("[veri") ? String(v) : tl(v).padStart(16)}`);
      console.log("  bilanço ozet:", JSON.stringify(bil.ozet));
      console.log("  borçlu ozet:", JSON.stringify(bor.ozet), "yaşlandırma ozet:", JSON.stringify(yas.ozet));
    }

    await olc("0. BASLANGIC (demo)");

    const kl = (await kasa.kasaHesaplari()).hesaplar;
    const kasaId = kl[0]!.id;
    const bankaId = kl[1]?.id ?? kasaId;
    console.log("kasalar:", kl.map((x) => x.ad).join(", "));
    const daire = (await daireleriGetir()).find((d) => d.borcKurus > 0)!;
    console.log("seçilen daire:", daire.id, "borç", tl(daire.borcKurus));

    // 1) tahsilat (bu ay), 2) harici gelir, 3) gider + kısmi ödeme, 4) tahsilat iptali, 5) geçen ay tarihli tahsilat
    const t1 = await tahsilat.tahsilatKaydet({ daireKod: daire.id, tutarKurus: 50_000, tarih: "2026-11-27", kasaId: bankaId, odeyenSifat: "MALIK", yontem: "HAVALE_EFT" });
    await olc("1. +tahsilat 500,00 (27.11, banka)");
    const h1 = await kasa.hariciGelir({ tur: "KIRA", tutarKurus: 120_000, kasaId, tarih: "2026-11-28", aciklama: "RP3 deneme" });
    await olc("2. +harici gelir KIRA 1.200,00 (28.11)");
    const ted = (await db.tedarikci.findFirstOrThrow({ where: { siteId } })).id;
    const grp = (await db.giderGrubu.findFirstOrThrow({ where: { siteId, ustGrupId: { not: null }, aktif: true } })).id;
    const g1 = await gider.giderKaydet({ tedarikciId: ted, giderGrubuId: grp, tutarKurus: 80_000, tarih: "2026-11-20", vade: "2026-12-10", belgeNo: "RP3-1", aciklama: "RP3 deneme gider" });
    await olc("3a. +gider 800,00 (belge 20.11, vade 10.12; ödenmedi)");
    await gider.giderOde({ giderId: g1.giderId, tutarKurus: 30_000, kasaId, tarih: "2026-11-28" });
    await olc("3b. +gider ödemesi 300,00 (kısmi)");
    await tahsilat.tahsilatIptal(t1.odemeId, "RP3 deneme iptal");
    await olc("4. tahsilat 500,00 İPTAL (ters fiş bugün)");
    await tahsilat.tahsilatKaydet({ daireKod: daire.id, tutarKurus: 70_000, tarih: "2026-10-15", kasaId, odeyenSifat: "MALIK" });
    await olc("5. +geriye dönük tahsilat 700,00 (15.10)");
    await kasa.hariciGelirIptal(h1.hariciGelirId, "RP3 deneme iptal");
    await olc("6. harici gelir İPTAL");
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
