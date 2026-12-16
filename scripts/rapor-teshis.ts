// RP-4: SALT OKUR rapor teşhis betiği (pilot sunucuda koşulur). ÇIKTI YALNIZ SAYI ve OK/FARK satırlarıdır.
// KVKK: isim, telefon, daire sahibi, açıklama metni, tedarikçi adı, belge no ASLA okunmaz/yazdırılmaz (yalnız count/sum/enum adı).
// Güvenlik: kaynak DB'ye YAZMAZ. Önce `VACUUM INTO` ile geçici (0700 dizin) tek dosyalık anlık kopya alınır, bütün okumalar kopyada yapılır,
//   kopya bitince silinir. Uygulamanın kendi rapor/panel/cari fonksiyonları kopya üzerinde çağrılır; böylece ekranda görünen rakamla aynı kod yolu ölçülür.
// Çalıştırma:
//   yerel (dev.db, demo):  pnpm exec tsx --tsconfig apps/web/tsconfig.json scripts/rapor-teshis.ts --migrate-kopya
//   pilot sunucu:          ./scripts/pilot.sh compose exec -T web node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/rapor-teshis.ts
//   seçenekler:            --db <dosya>   (varsayılan DATABASE_URL, yoksa prisma/dev.db)      --site <sıra no>   (yalnız o site)
//                          --migrate-kopya   (yalnız YEREL eski dev.db için: bekleyen migration KOPYAYA uygulanır; pilotta gerekmez)
// Çıkış kodu: 0 = hiç [FARK] yok, 2 = en az bir [FARK] var, 1 = betik hatası.
import { PrismaClient } from "@prisma/client";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";

const kavanoz = new Map<string, string>();
const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") {
    return { cookies: async () => ({ get: (ad: string) => (kavanoz.has(ad) ? { name: ad, value: kavanoz.get(ad)! } : undefined), set() {}, delete() {} }), headers: async () => new Headers() };
  }
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {}, unstable_cache: (f: unknown) => f };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const KOK = resolve(__dirname, "..");
const tl = (k: number | null | undefined) => (k == null || Number.isNaN(k) ? "-" : (k / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 }));
let farkSayisi = 0;
const yaz = (s: string) => console.log(s);
function esit(ad: string, a: number | null | undefined, b: number | null | undefined, not = "") {
  const ok = a === b;
  if (!ok) farkSayisi++;
  yaz(`  [${ok ? "OK  " : "FARK"}] ${ad}: ${tl(a)} ${ok ? "=" : "<>"} ${tl(b)}${ok ? "" : `  (fark ${tl((a ?? 0) - (b ?? 0))})`}${not && !ok ? `  -- ${not}` : ""}`);
}
function bilgi(ad: string, ...d: (number | string | null | undefined)[]) { yaz(`  [bilgi] ${ad}: ${d.map((x) => (typeof x === "number" ? (Math.abs(x) >= 1000 ? tl(x) : String(x)) : String(x ?? "-"))).join(" | ")}`); }

function arg(ad: string): string | undefined {
  const i = process.argv.indexOf(`--${ad}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  // ---- kaynak DB yolu (Prisma kuralı: göreli yol prisma/ klasörüne göre)
  const url = arg("db") ? `file:${arg("db")}` : process.env.DATABASE_URL;
  const kaynak = url?.startsWith("file:") ? (() => { const y = url.slice(5).split("?")[0]!; return isAbsolute(y) ? y : resolve(KOK, "prisma", y); })() : resolve(KOK, "prisma/dev.db");
  const dizin = mkdtempSync(join(tmpdir(), "rapor-teshis-"));
  chmodSync(dizin, 0o700);
  const kopya = join(dizin, "kopya.db");
  try {
    const src = new PrismaClient({ datasourceUrl: `file:${kaynak}` });
    await src.$executeRawUnsafe(`VACUUM INTO '${kopya.replace(/'/g, "''")}'`);
    await src.$disconnect();
    process.env.DATABASE_URL = `file:${kopya}`;
    if (process.argv.includes("--migrate-kopya")) { // yalnız yerel dev.db eskiyse: migration KOPYAYA uygulanır, kaynak değişmez
      const m = spawnSync("pnpm", ["exec", "prisma", "migrate", "deploy"], { cwd: KOK, env: process.env, encoding: "utf8" });
      if (m.status !== 0) throw new Error("migrate deploy (kopya) başarısız");
    }
    if (!process.env.OTURUM_GIZLI || process.env.OTURUM_GIZLI.length < 16) process.env.OTURUM_GIZLI = "teshis-gecici-anahtar-0123456789abcdef"; // yalnız bu süreçte imza için
    const demo = process.env.DEMO_MODE !== "false";
    const BUGUN_T = (await import("../apps/web/src/lib/veri/daireler")).BUGUN;

    const { db } = await import("../apps/web/src/lib/db");
    const IM = await import("../apps/web/src/lib/oturum-imza");
    const { raporGetir, raporBaglamiKur } = await import("../apps/web/src/lib/veri/rapor");
    const { panelVeri } = await import("../apps/web/src/lib/veri/panel");
    const { daireleriGetir, BUGUN } = await import("../apps/web/src/lib/veri/daireler");
    const { cariListesi } = await import("../apps/web/src/lib/veri/cari");
    const { kasaHesaplari } = await import("../apps/web/src/lib/veri/kasa");
    const { istanbulTarihi } = await import("../apps/web/src/lib/bugun");
    const { uzlastirma } = await import("../packages/muhasebe/src/index");

    yaz("=== RAPOR TEŞHİS (salt okur; sayılar) ===");
    yaz(`DEMO_MODE=${demo ? "açık" : "kapalı"} · BUGUN=${BUGUN} · istanbulTarihi=${istanbulTarihi()} · UTC tarihi=${new Date().toISOString().slice(0, 10)} · TZ=${process.env.TZ ?? "(yok)"} · node=${process.version}`);
    const siteler = await db.site.findMany({ select: { id: true }, orderBy: { olusturma: "asc" } });
    yaz(`site sayısı: ${siteler.length}`);
    const sadece = arg("site") ? Number(arg("site")) : null;

    for (let i = 0; i < siteler.length; i++) {
      if (sadece && sadece !== i + 1) continue;
      const siteId = siteler[i]!.id;
      yaz(`\n##### site#${i + 1} (id ...${siteId.slice(-6)})`);
      const W = { siteId };
      const say = (p: Promise<number>) => p;
      const top = async (p: Promise<{ _sum: { tutarKurus: number | null } }>) => (await p)._sum.tutarKurus ?? 0;

      // ---------------------------------------------------------------- A. kayıt sayıları
      yaz("A. KAYIT SAYILARI");
      const [daire, blok, kisi, daireKisiAktif, malikYokDaire] = await Promise.all([
        say(db.daire.count({ where: W })), say(db.blok.count({ where: W })), say(db.kisi.count({ where: W })),
        say(db.daireKisi.count({ where: { ...W, bitis: null } })),
        say(db.daire.count({ where: { ...W, kisiler: { none: { bitis: null, rol: "MALIK" } } } })),
      ]);
      bilgi("blok | daire | kişi | aktif daire-kişi | aktif maliki olmayan daire", blok, daire, kisi, daireKisiAktif, malikYokDaire);
      const [thA, thI, odA, odI, giA, giI, goA, hgA, kHnakit, kHbanka] = await Promise.all([
        say(db.tahakkuk.count({ where: { ...W, durum: "AKTIF" } })), say(db.tahakkuk.count({ where: { ...W, durum: "IPTAL" } })),
        say(db.odeme.count({ where: { ...W, durum: "AKTIF" } })), say(db.odeme.count({ where: { ...W, durum: "IPTAL" } })),
        say(db.gider.count({ where: { ...W, durum: { not: "IPTAL" } } })), say(db.gider.count({ where: { ...W, durum: "IPTAL" } })),
        say(db.giderOdeme.count({ where: { ...W, durum: "AKTIF" } })), say(db.hariciGelir.count({ where: { ...W, durum: "AKTIF" } })),
        say(db.kasaHesap.count({ where: { ...W, tur: { not: "BANKA" } } })), say(db.kasaHesap.count({ where: { ...W, tur: "BANKA" } })),
      ]);
      bilgi("tahakkuk aktif | iptal", thA, thI); bilgi("tahsilat(Odeme) aktif | iptal", odA, odI); bilgi("gider aktif | iptal", giA, giI);
      bilgi("gider ödemesi aktif | harici gelir aktif", goA, hgA); bilgi("kasa (nakit/diğer) | banka hesabı", kHnakit, kHbanka);
      const bankaDurum = await db.bankaHareket.groupBy({ by: ["durum"], where: W, _count: { _all: true } });
      bilgi("banka hareketi (durum:adet)", bankaDurum.map((x) => `${x.durum}:${x._count._all}`).join(" ") || "yok");
      const fisDurum = await db.yevmiyeFis.groupBy({ by: ["durum"], where: W, _count: { _all: true } });
      const fisTur = await db.yevmiyeFis.groupBy({ by: ["tur"], where: W, _count: { _all: true } });
      bilgi("fiş (durum:adet)", fisDurum.map((x) => `${x.durum}:${x._count._all}`).join(" ") || "yok");
      bilgi("fiş (tür:adet)", fisTur.map((x) => `${x.tur}:${x._count._all}`).join(" ") || "yok");
      const devirB = (await db.yevmiyeSatir.aggregate({ where: { ...W, hesapKod: "120", kalemKodu: "DEVIR", fis: { tur: "ACILIS", durum: "AKTIF" } }, _sum: { borcKurus: true, alacakKurus: true } }))._sum;
      const devirA = (await db.yevmiyeSatir.aggregate({ where: { ...W, hesapKod: "340", kalemKodu: "DEVIR", fis: { tur: "ACILIS", durum: "AKTIF" } }, _sum: { borcKurus: true, alacakKurus: true } }))._sum;
      const devirBorc = (devirB.borcKurus ?? 0) - (devirB.alacakKurus ?? 0), devirAlacak = (devirA.alacakKurus ?? 0) - (devirA.borcKurus ?? 0);
      bilgi("açılış (devir) fişinde üye borcu (120) | üye alacağı (340)", devirBorc, devirAlacak);
      const kasaAcilis = await db.yevmiyeSatir.count({ where: { ...W, kasaHesapId: { not: null }, fis: { tur: "ACILIS", durum: "AKTIF" } } });
      bilgi("kasa/banka açılış satırı", kasaAcilis);

      // ---------------------------------------------------------------- B. fişsiz kayıtlar
      yaz("B. FİŞSİZ KAYIT (motor görür, muhasebe raporu görmez) — beklenen hepsi 0");
      const fissiz = async (ad: string, adet: Promise<number>, tutar: Promise<number>) => { const a = await adet, t = await tutar; if (a) farkSayisi++; yaz(`  [${a ? "FARK" : "OK  "}] ${ad}: ${a} adet, ${tl(t)}`); };
      // YK-B: vadesi gelmemiş tahakkukun fişi vade gününde kesilir (fişsiz olması NORMAL, "yaklaşan"); yalnız vadesi gelmiş fişsiz tahakkuk FARK'tır.
      const vadeGelmisW = { ...W, durum: "AKTIF" as const, fisId: null, vade: { lte: new Date(`${BUGUN_T}T00:00:00.000Z`) } };
      await fissiz("tahakkuk (aktif, vadesi gelmiş, fisId yok)", db.tahakkuk.count({ where: vadeGelmisW }), top(db.tahakkuk.aggregate({ where: vadeGelmisW, _sum: { tutarKurus: true } })));
      bilgi("tahakkuk (aktif, vadesi gelmemiş, fiş vade gününde kesilecek)", await db.tahakkuk.count({ where: { ...W, durum: "AKTIF", fisId: null, vade: { gt: new Date(`${BUGUN_T}T00:00:00.000Z`) } } }));
      await fissiz("tahsilat/Odeme (aktif, fisId yok)", db.odeme.count({ where: { ...W, durum: "AKTIF", fisId: null } }), top(db.odeme.aggregate({ where: { ...W, durum: "AKTIF", fisId: null }, _sum: { tutarKurus: true } })));
      await fissiz("gider (iptal değil, fisId yok)", db.gider.count({ where: { ...W, durum: { not: "IPTAL" }, fisId: null } }), top(db.gider.aggregate({ where: { ...W, durum: { not: "IPTAL" }, fisId: null }, _sum: { tutarKurus: true } })));
      await fissiz("gider ödemesi (aktif, fisId yok)", db.giderOdeme.count({ where: { ...W, durum: "AKTIF", fisId: null } }), top(db.giderOdeme.aggregate({ where: { ...W, durum: "AKTIF", fisId: null }, _sum: { tutarKurus: true } })));
      await fissiz("harici gelir (aktif, fisId yok)", db.hariciGelir.count({ where: { ...W, durum: "AKTIF", fisId: null } }), top(db.hariciGelir.aggregate({ where: { ...W, durum: "AKTIF", fisId: null }, _sum: { tutarKurus: true } })));

      // ---------------------------------------------------------------- C. siteId çapraz kontrolü
      yaz("C. siteId ÇAPRAZ KONTROL — beklenen hepsi 0");
      const capraz = async (ad: string, sql: string) => { const r = (await db.$queryRawUnsafe<{ n: bigint | number }[]>(sql, siteId))[0]; const n = Number(r?.n ?? 0); if (n) farkSayisi++; yaz(`  [${n ? "FARK" : "OK  "}] ${ad}: ${n}`); };
      await capraz("tahakkuk.siteId <> daire.siteId", `SELECT COUNT(*) n FROM "Tahakkuk" t JOIN "Daire" d ON d.id=t.daireId WHERE t.siteId=? AND d.siteId<>t.siteId`);
      await capraz("odeme.siteId <> daire.siteId", `SELECT COUNT(*) n FROM "Odeme" t JOIN "Daire" d ON d.id=t.daireId WHERE t.siteId=? AND d.siteId<>t.siteId`);
      await capraz("fis satırı.siteId <> fiş.siteId", `SELECT COUNT(*) n FROM "YevmiyeSatir" s JOIN "YevmiyeFis" f ON f.id=s.fisId WHERE s.siteId=? AND f.siteId<>s.siteId`);
      await capraz("gider ödemesi.siteId <> gider.siteId", `SELECT COUNT(*) n FROM "GiderOdeme" o JOIN "Gider" g ON g.id=o.giderId WHERE o.siteId=? AND g.siteId<>o.siteId`);
      await capraz("fiş satırı: cari başka siteye ait", `SELECT COUNT(*) n FROM "YevmiyeSatir" s JOIN "CariHesap" c ON c.id=s.cariId WHERE s.siteId=? AND c.siteId<>s.siteId`);

      // ---------------------------------------------------------------- oturum bağlamı (raporlar aktif siteyi çerezden okur)
      kavanoz.clear();
      kavanoz.set(IM.SITE_COOKIE, siteId);
      if (!demo) {
        const u = await db.kullanici.findFirst({ where: { aktif: true, roller: { some: { siteId, rol: "YONETICI" } } }, select: { id: true } });
        if (!u) { yaz("  (bu sitede aktif YONETICI kullanıcı yok: rapor adımları atlandı)"); continue; }
        kavanoz.set(IM.OTURUM_COOKIE, await IM.jetonImzala({ k: u.id, a: "teshis", e: Date.now() + 600_000, r: [{ s: siteId, r: "YONETICI", d: null }] }));
      }

      // ---------------------------------------------------------------- D. tarih / dönem
      yaz("D. TARİH VE DÖNEM");
      const fisler = await db.yevmiyeFis.findMany({ where: W, select: { tarih: true } });
      const iso = (d: Date) => d.toISOString().slice(0, 10);
      const gelecek = fisler.filter((f) => iso(f.tarih) > BUGUN).length;
      const buAy = fisler.filter((f) => iso(f.tarih).slice(0, 7) === BUGUN.slice(0, 7)).length;
      bilgi("fiş toplam | bugünden ileri tarihli (hiçbir rapora girmez) | bu ay", fisler.length, gelecek, buAy);
      bilgi("en eski fiş yılı | en yeni fiş ayı", fisler.length ? String(Math.min(...fisler.map((f) => Number(iso(f.tarih).slice(0, 4))))) : "-", fisler.length ? fisler.map((f) => iso(f.tarih)).sort().at(-1)!.slice(0, 7) : "-");
      const thGel = await db.tahakkuk.findMany({ where: { ...W, durum: "AKTIF", fisId: { not: null } }, select: { vade: true, tutarKurus: true } });
      const erkenGelir = thGel.filter((t) => iso(t.vade) > BUGUN);
      if (erkenGelir.length) farkSayisi++;
      yaz(`  [${erkenGelir.length ? "FARK" : "OK  "}] vadesi gelmemiş ama fişi kesilmiş tahakkuk (gelir/120 bugünkü döneme girmiş; YK-B): ${erkenGelir.length} adet, ${tl(erkenGelir.reduce((s, t) => s + t.tutarKurus, 0))}`);

      // B4 (YK-B): ödeme vadesi gelmemiş borca mahsup edilmemeli; fazlası avans (340) olarak durur (açık beyan S-5 hariç, ayrıca ödeme-borç eşleşmesi gerekir).
      {
        const mh = await db.mahsup.findMany({ where: { siteId, durum: "AKTIF", tur: "ANAPARA", tahakkuk: { vade: { gt: new Date(`${BUGUN}T00:00:00.000Z`) } } }, select: { tutarKurus: true } });
        if (mh.length) farkSayisi++;
        yaz(`  [${mh.length ? "FARK" : "OK  "}] vadesi gelmemiş borca mahsup edilmiş ödeme (YK-B: avans olmalı): ${mh.length} satır, ${tl(mh.reduce((t, m) => t + m.tutarKurus, 0))}`);
      }

      // ---------------------------------------------------------------- E. motor ↔ defter
      yaz("E. MOTOR (bakiyeHesapla) ↔ DEFTER (120/340)");
      const daireler = await daireleriGetir();
      const motorBorcTum = daireler.reduce((s, d) => s + d.borcKurus, 0);
      const motorYaklasan = daireler.reduce((s, d) => s + d.bakiye.yaklasanKurus, 0);
      const motorAvans = daireler.reduce((s, d) => s + d.bakiye.alacakBakiyesiKurus, 0);
      const k0 = await raporBaglamiKur();
      const uz = uzlastirma(k0.baglam.uzlastirmaFisleri ?? k0.baglam.fisler, k0.baglam.motorBakiyeleri ?? []);
      const f120 = uz.farklar.filter((f) => f.hesap === "120"), f340 = uz.farklar.filter((f) => f.hesap === "340");
      const s120 = f120.reduce((s, f) => s + f.farkKurus, 0), s340 = f340.reduce((s, f) => s + f.farkKurus, 0);
      bilgi("motor: Σ borç (yaklaşan dahil) | Σ yaklaşan | Σ avans", motorBorcTum, motorYaklasan, motorAvans);
      bilgi("uzlaştırma: kontrol edilen cari | farklı cari (120/340)", uz.kontrolEdilenCari, `${new Set(f120.map((f) => f.cariId)).size}/${new Set(f340.map((f) => f.cariId)).size}`);
      bilgi("Σ(defter − motor) 120 | 340", s120, s340);
      esit("devir dışı kalan net fark = (Σ120fark − Σ340fark) − (devir borcu − devir alacağı)", s120 - s340, devirBorc - devirAlacak, "fark devirle açıklanmıyor: başka kaynaklı motor/defter ayrışması");
      if (!uz.tamam && (s120 !== 0 || s340 !== 0)) bilgi("YORUM", devirBorc || devirAlacak ? "devir (açılış) bakiyesi yalnız defterde; motor göremiyor" : "devir yok; ayrışma başka nedenli");

      // ---------------------------------------------------------------- F. rapor toplamları (AY / YIL / TÜM)
      const donemler = [
        { ad: "AY (bu ay)", d: { baslangic: `${BUGUN.slice(0, 7)}-01`, bitis: BUGUN } },
        { ad: "YIL (bu yıl)", d: { baslangic: `${BUGUN.slice(0, 4)}-01-01`, bitis: BUGUN } },
        { ad: "TÜM (2000-01-01..bugün)", d: { baslangic: "2000-01-01", bitis: BUGUN } },
      ];
      type R = { ozet: Record<string, number>; satirlar: Record<string, unknown>[]; toplamlar?: Record<string, unknown>; kanit?: { mizanDengeli: boolean; defterMotorEsit: boolean } };
      const rg = async (t: string, d: { baslangic: string; bitis: string }) => (await raporGetir(t as never, d)) as unknown as R;
      const panel = await panelVeri();
      const cariler = await cariListesi();
      const uyeCari = cariler.filter((c) => c.tur === "MALIK" || c.tur === "KIRACI");
      let tumR: { mz: R; bil: R; kd: R; id: R; th: R; gg: R; gi: R; bor: R; yas: R } | null = null;
      for (const { ad, d } of donemler) {
        yaz(`F. RAPOR TOPLAMLARI — ${ad}`);
        const [th, gg, gi, id, kd, mz, bil, bor, yas] = await Promise.all(["tahsilat", "gelir-gider", "gider", "isletme-defteri", "kasa-defteri", "mizan", "bilanco", "borclu", "yaslandirma"].map((t) => rg(t, d)));
        esit("işletme defteri dönem geliri = gelir-gider nakit gelir", id!.ozet.donemGelir, gg!.ozet.nakitGelir);
        esit("işletme defteri dönem gideri = gelir-gider nakit gider", id!.ozet.donemGider, gg!.ozet.nakitGider);
        esit("gelir-gider toplam gider (7xx) = gider raporu toplam", gg!.ozet.toplamGider, gi!.ozet.toplam, "255 demirbaş gideri ya da dönem/belge tarihi ayrımı");
        esit("gelir-gider nakit gelir = tahsil edilen (gelir) + gelir dışı + avans + harici gelir", gg!.ozet.nakitGelir, (gg!.ozet.tahsilEdilen ?? 0) + (gg!.ozet.gelirDisiTahsil ?? 0) + (gg!.ozet.avansAlinan ?? 0));
        esit("gelir-gider kasaya giren üye tahsilatı = tahsilat raporu", gg!.ozet.uyeTahsilatToplam, th!.ozet.toplam);
        bilgi("tahsilat raporu toplam | gelir-gider tahakkuk geliri | tahsil edilen (gelir) | gelir dışı | avans", th!.ozet.toplam, gg!.ozet.toplamGelir, gg!.ozet.tahsilEdilen, gg!.ozet.gelirDisiTahsil, gg!.ozet.avansAlinan);
        esit("bilanço aktif = pasif", bil!.ozet.aktifToplam, bil!.ozet.pasifToplam);
        if (d.bitis === BUGUN && d.baslangic === `${BUGUN.slice(0, 7)}-01`) esit("panel 'bu ay toplanan' = tahsilat raporu (bu ay)", panel.buAyToplananKurus, th!.ozet.toplam);
        if (ad.startsWith("TÜM")) tumR = { mz: mz!, bil: bil!, kd: kd!, id: id!, th: th!, gg: gg!, gi: gi!, bor: bor!, yas: yas! };
      }

      // ---------------------------------------------------------------- G. kümülatif tutarlılık (TÜM) ve ham tablolarla
      if (tumR) {
        yaz("G. KÜMÜLATİF (TÜM) — raporlar arası ve ham tablo ile");
        const { mz, bil, kd, id, th, gg, gi, bor, yas } = tumR;
        const net = (kod: string) => { const s = mz.satirlar.find((x) => x.kod === kod); return s ? (s.borcBakiye as number) - (s.alacakBakiye as number) : 0; };
        const kasaEkran = (await kasaHesaplari()).genelToplamKurus;
        esit("kasa defteri kapanış = mizan 100+102", kd.ozet.kapanis, net("100") + net("102"));
        esit("kasa ekranı toplamı = mizan 100+102", kasaEkran, net("100") + net("102"));
        esit("işletme defteri kapanış = mizan 100+102", id.ozet.kapanis, net("100") + net("102"));
        const odemeTop = await top(db.odeme.aggregate({ where: { siteId, durum: "AKTIF", kaynak: { not: "DEVIR" } }, _sum: { tutarKurus: true } }));
        esit("tahsilat raporu (tüm zaman) = Odeme tablosu aktif toplamı", th.ozet.toplam, odemeTop, "fişsiz tahsilat ya da iptal/ters tarih farkı (bölüm B)");
        const goTop = await top(db.giderOdeme.aggregate({ where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } }));
        esit("gider raporu ödenen = GiderOdeme tablosu aktif toplamı", gi.ozet.odenen, goTop, "fişsiz gider ödemesi");
        esit("gelir-gider ödenen (tüm zaman) = gider raporu ödenen", gg.ozet.odenen, gi.ozet.odenen);
        const hgTop = await top(db.hariciGelir.aggregate({ where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } }));
        const n602 = -(net("602") + net("6021") + net("6022") + net("6023"));
        esit("mizan 602/6021-6023 (harici gelir) = HariciGelir tablosu aktif toplamı", n602, hgTop, "fişsiz harici gelir ya da 602'ye başka kayıt");
        bilgi("tahakkuk tablosu aktif toplam | vadesi gelmiş", await top(db.tahakkuk.aggregate({ where: { siteId, durum: "AKTIF" }, _sum: { tutarKurus: true } })), (await db.tahakkuk.findMany({ where: { siteId, durum: "AKTIF" }, select: { tutarKurus: true, vade: true } })).filter((t) => iso(t.vade) <= BUGUN).reduce((s, t) => s + t.tutarKurus, 0));
        yaz("  -- sakin borcu: aynı kavram, ekran ekran");
        const borcluTop = Number((bor.toplamlar as { toplam?: number } | undefined)?.toplam ?? NaN);
        const vadesiGelmisMotor = motorBorcTum - motorYaklasan;
        esit("panel toplam alacak (vadesi gelmiş) = borçlu listesi toplamı", panel.toplamAlacakKurus, borcluTop);
        esit("panel toplam alacak = motor Σ(borç − yaklaşan)", panel.toplamAlacakKurus, vadesiGelmisMotor);
        esit("motor Σ borç (vadesi gelmiş + fişli yaklaşan; YK-B) = cari listesi Σ üye 120", daireler.reduce((t, d) => t + d.defterBorcKurus, 0), uyeCari.reduce((s, c) => s + c.bakiyeKurus, 0), "defter/cari ile motor ayrışması (devir bölümü E'ye bak)");
        esit("cari listesi Σ üye 120 = mizan 120 net", uyeCari.reduce((s, c) => s + c.bakiyeKurus, 0), net("120"), "kiracı/eski malik carisi ya da tedarikçi dışı 120 hareketi");
        esit("motor Σ avans = cari listesi Σ üye 340", motorAvans, uyeCari.reduce((s, c) => s + c.avansKurus, 0));
        bilgi("yaşlandırma: toplam | vadesi gelmiş anapara | yaklaşan", yas.ozet.toplam, yas.ozet.vadesiGelmisAnapara, yas.ozet.yaklasan);
        esit("yaşlandırma vadesi gelmiş+yaklaşan anapara = Σ motor anapara", (yas.ozet.vadesiGelmisAnapara ?? 0) + (yas.ozet.yaklasan ?? 0), daireler.reduce((s, d) => s + d.bakiye.borclar.reduce((x, b) => x + b.anaparaKurus, 0), 0));
        if (!bil.ozet.aktifToplam && !bil.ozet.pasifToplam) bilgi("bilanço boş", 0);
        yaz(`  [bilgi] kanıt rozeti: mizan dengeli=${bor.kanit?.mizanDengeli} · defter=motor=${bor.kanit?.defterMotorEsit}`);
      }
    }
    await db.$disconnect();
    yaz(`\n=== BİTTİ: ${farkSayisi} [FARK] satırı ===`);
    process.exitCode = farkSayisi ? 2 : 0;
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}
main().then(() => process.exit(process.exitCode ?? 0), (e) => { console.error("HATA:", e instanceof Error ? `${e.name}: ${e.message.split("\n").filter(Boolean).slice(-3).join(" / ").slice(0, 300)}` : "bilinmeyen"); process.exit(1); });
