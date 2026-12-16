// RP-5 / YK-B: mevcut verinin ONARIMI. Vadesi gelmemiş tahakkukların ERKEN kesilmiş muhasebe fişleri TERS fişle iptal edilir (kayıt silinmez),
// vadesi gelmemiş borca yapılmış mahsuplar geri alınıp avansa (340) çevrilir (yeni kayıt + ters kayıt), tahsilat fişleri buna göre yeniden kurulur.
// İDEMPOTENT: ikinci çalıştırmada hiçbir şey yazmaz. Her işlem DenetimIzi'ne yazılır.
//
// VARSAYILAN = KURU ÇALIŞTIRMA: yalnız SAYI yazar (isim/telefon/açıklama/tutar sahibi YOK). Yazmak için --uygula.
//   pilot konteyneri:  node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/yk-onarim.ts [--uygula] [--site <ad|id>]
//   pilot sunucu:      ./scripts/pilot.sh yk-onarim [--uygula]      (öncesinde ./scripts/pilot.sh yedek)
// Seçenekler: --uygula · --site <site adı ya da id> (varsayılan: tüm siteler) · --bugun YYYY-MM-DD (yalnız test; varsayılan İstanbul bugünü)
// Çıkış kodu: 0 = başarı (kuru çalıştırmada iş varsa da 0), 1 = hata.
import Module from "node:module";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {}, unstable_cache: (f: unknown) => f };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const tl = (k: number) => (k / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const arg = (ad: string): string | undefined => { const i = process.argv.indexOf(`--${ad}`); return i >= 0 ? process.argv[i + 1] : undefined; };

export interface OnarimSonuc {
  erkenFis: number;
  erkenTahakkuk: number;
  erkenToplamKurus: number;
  elleIncelenecekTahakkuk: number;
  mahsupDegisecekOdeme: number;
  etkilenenDaire: number;
  /** --uygula: gerçekten yazılanlar */
  tersFis: number;
  tahsilatFisiYenilenen: number;
  ekFis: number;
  vadesiGelmisFissiz: number;
}

/** Bir site için onarım. `uygula=false` iken HİÇBİR ŞEY YAZMAZ. Dışarıdan (rp5-duman) da çağrılabilir. */
export async function siteOnar(siteId: string, bugun: string, uygula: boolean): Promise<OnarimSonuc> {
  const { db } = await import("../apps/web/src/lib/db");
  const { fisDonustur } = await import("../apps/web/src/lib/veri/cari");
  const { defterEsitle } = await import("../apps/web/src/lib/veri/borclandirma");
  const { fisYaz, gun, iso, yeniTx } = await import("../apps/web/src/lib/veri/finans-ortak");
  const { mahsupFarkliOdemeler, mahsupYenile, tahsilatFisiYenileTx } = await import("../apps/web/src/lib/veri/tahsilat");
  const { tersFis } = await import("../packages/muhasebe/src/index");

  const sonuc: OnarimSonuc = { erkenFis: 0, erkenTahakkuk: 0, erkenToplamKurus: 0, elleIncelenecekTahakkuk: 0, mahsupDegisecekOdeme: 0, etkilenenDaire: 0, tersFis: 0, tahsilatFisiYenilenen: 0, ekFis: 0, vadesiGelmisFissiz: 0 };
  sonuc.vadesiGelmisFissiz = await db.tahakkuk.count({ where: { siteId, durum: "AKTIF", fisId: null, vade: { lte: gun(bugun) }, OR: [{ islemId: { not: null } }, { giderId: { not: null } }] } });

  // ---- tespit: vadesi gelmemiş ama fişi kesilmiş borçlandırma/fatura tahakkuku (cezai şart hariç: kesinleşme akışı ayrıdır)
  const erkenAday = await db.tahakkuk.findMany({
    where: { siteId, durum: "AKTIF", fisId: { not: null }, vade: { gt: gun(bugun) }, OR: [{ islemId: { not: null } }, { giderId: { not: null } }], ceza: null },
    select: { id: true, daireId: true, tutarKurus: true, fisId: true, islemId: true },
  });
  const gruplar = new Map<string, typeof erkenAday>();
  for (const t of erkenAday) (gruplar.get(t.fisId!) ?? gruplar.set(t.fisId!, []).get(t.fisId!)!).push(t);
  const temizGruplar: { fisId: string; tah: typeof erkenAday }[] = [];
  for (const [fisId, tah] of gruplar) {
    const fis = await db.yevmiyeFis.findFirst({ where: { id: fisId, siteId }, select: { durum: true, tur: true } });
    const hepsi = await db.tahakkuk.findMany({ where: { siteId, fisId }, select: { id: true, durum: true, vade: true } });
    const adaySet = new Set(tah.map((t) => t.id));
    // aynı fişte başka (vadesi gelmiş / iptal edilmiş) tahakkuk varsa fiş bütünüyle ters edilemez -> elle inceleme
    const temiz = !!fis && fis.durum === "AKTIF" && fis.tur === "BORCLANDIRMA" && hepsi.every((h) => adaySet.has(h.id));
    if (temiz) temizGruplar.push({ fisId, tah });
    else sonuc.elleIncelenecekTahakkuk += tah.length;
  }
  sonuc.erkenFis = temizGruplar.length;
  sonuc.erkenTahakkuk = temizGruplar.reduce((s, g) => s + g.tah.length, 0);
  sonuc.erkenToplamKurus = temizGruplar.reduce((s, g) => s + g.tah.reduce((t, x) => t + x.tutarKurus, 0), 0);

  const ayarSatiri = await db.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const tumDaireler = (await db.daire.findMany({ where: { siteId }, select: { id: true } })).map((d) => d.id);
  const farkliOdemeler = await mahsupFarkliOdemeler(db, siteId, tumDaireler, ayarSatiri, bugun);
  sonuc.mahsupDegisecekOdeme = farkliOdemeler.length;
  const erkenDaireler = new Set(temizGruplar.flatMap((g) => g.tah.map((t) => t.daireId)));
  const odemeDaire = farkliOdemeler.length ? new Map((await db.odeme.findMany({ where: { id: { in: farkliOdemeler } }, select: { id: true, daireId: true } })).map((o) => [o.id, o.daireId])) : new Map<string, string>();
  const etkilenen = new Set([...erkenDaireler, ...odemeDaire.values()]);
  sonuc.etkilenenDaire = etkilenen.size;
  if (!uygula || (sonuc.erkenFis === 0 && farkliOdemeler.length === 0)) return sonuc;

  // ---- uygula (tek transaction: ya hepsi ya hiçbiri)
  await db.$transaction(async (tx) => {
    const kilit = ayarSatiri.kilitTarihi ? iso(ayarSatiri.kilitTarihi) : null;
    const gerekce = "YK-B onarımı: vadesi gelmemiş tahakkukun erken fişi vade tarihine bırakıldı (ONAY-24 2-A)";
    // 1) erken fişleri ters et; tahakkuk/işlem fiş bağını çöz (fiş vade günü yeniden kesilir)
    for (const g of temizGruplar) {
      const fisRow = await tx.yevmiyeFis.findFirstOrThrow({ where: { id: g.fisId, siteId }, include: { satirlar: true } });
      // ters fiş tarihi: asıl fiş gelecek tarihliyse AYNI tarih (hiçbir dönem raporunda kalıntı bırakmaz); geçmiş/bugünse bugün (açık dönem, ONAY-25 S-6)
      const tersTarih = iso(fisRow.tarih) > bugun ? iso(fisRow.tarih) : bugun;
      const ters = tersFis(fisDonustur(fisRow), gerekce, tersTarih, { kilitTarihi: kilit }).ters;
      ters.siteId = siteId;
      const tf = await fisYaz(tx, siteId, ters, kilit);
      await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
      await tx.tahakkuk.updateMany({ where: { id: { in: g.tah.map((t) => t.id) }, fisId: g.fisId }, data: { fisId: null } });
      await tx.borclandirmaIslem.updateMany({ where: { siteId, fisId: g.fisId }, data: { fisId: null } });
      await tx.denetimIzi.createMany({
        data: [
          { siteId, tablo: "YevmiyeFis", kayitId: fisRow.id, islem: "IPTAL", kullanici: "sistem (yk-onarim)", onceki: JSON.stringify({ durum: "AKTIF", fisNo: fisRow.no }), sonraki: JSON.stringify({ durum: "TERS_EDILDI", tersFisNo: tf.no }), neden: gerekce },
          ...g.tah.map((t) => ({ siteId, tablo: "Tahakkuk", kayitId: t.id, islem: "DUZELT", kullanici: "sistem (yk-onarim)", onceki: JSON.stringify({ fisNo: fisRow.no }), sonraki: JSON.stringify({ fisId: null, tersFisNo: tf.no }), neden: gerekce })),
        ],
      });
      sonuc.tersFis++;
    }
    // 2) mahsup dağılımını motorla eşitle (vadesi gelmemişe giden mahsup IPTAL, fazlası avans) ve etkilenen tahsilat fişlerini yeniden kur
    if (etkilenen.size) await mahsupYenile(tx, siteId, [...etkilenen], ayarSatiri, bugun);
    for (const odemeId of farkliOdemeler) {
      const r = await tahsilatFisiYenileTx(tx, siteId, odemeId, bugun, "YK-B onarımı: ödeme vadesi gelmemiş borca mahsup edilemez; fazlası avansa alındı (ONAY-25 S-7)");
      if (r.yenilendi) sonuc.tahsilatFisiYenilenen++;
    }
    // 3) defter = motor (tazminat, avans, 380/642)
    if (etkilenen.size) sonuc.ekFis += await defterEsitle(tx, siteId, [...etkilenen], bugun, siteId, ayarSatiri, kilit, "YkOnarim");
  }, { ...yeniTx, timeout: 120_000 });
  return sonuc;
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL tanımlı değil.");
  const uygula = process.argv.includes("--uygula");
  const { istanbulTarihi } = await import("../apps/web/src/lib/bugun");
  const bugun = arg("bugun") ?? istanbulTarihi();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bugun)) throw new Error("--bugun YYYY-MM-DD olmalı.");
  const { db } = await import("../apps/web/src/lib/db");
  const hedef = arg("site");
  const siteler = await db.site.findMany({ orderBy: { id: "asc" }, select: { id: true, ad: true } });
  const secilen = hedef ? siteler.filter((s) => s.id === hedef || s.ad === hedef) : siteler;
  if (!secilen.length) throw new Error("Site bulunamadı.");
  console.log(`yk-onarim: ${uygula ? "UYGULA" : "KURU ÇALIŞTIRMA (yazmaz)"} · bugün ${bugun} · ${secilen.length} site`);
  let sira = 0;
  for (const s of secilen) {
    sira++;
    const r = await siteOnar(s.id, bugun, uygula);
    console.log(`site ${sira}/${secilen.length}:`);
    console.log(`  vadesi gelmemiş ama fişi kesilmiş tahakkuk: ${r.erkenTahakkuk} adet, ${tl(r.erkenToplamKurus)} ₺, ${r.erkenFis} fiş`);
    console.log(`  elle incelenecek (fişte vadesi gelmiş/iptal satır var, dokunulmadı): ${r.elleIncelenecekTahakkuk} adet`);
    console.log(`  mahsup dağılımı değişecek ödeme: ${r.mahsupDegisecekOdeme} (etkilenen daire ${r.etkilenenDaire})`);
    console.log(`  vadesi gelmiş ama fişi kesilmemiş tahakkuk (uygulama istek anında fişler): ${r.vadesiGelmisFissiz} adet`);
    if (uygula) console.log(`  YAZILDI: ters fiş ${r.tersFis}, yenilenen tahsilat fişi ${r.tahsilatFisiYenilenen}, defter eşitleme fişi ${r.ekFis}`);
    else if (r.erkenFis || r.mahsupDegisecekOdeme) console.log("  (kuru çalıştırma: hiçbir şey yazılmadı; yazmak için --uygula)");
    else console.log("  yapılacak iş yok");
  }
}

if (require.main === module || process.argv[1]?.endsWith("yk-onarim.ts")) {
  main().then(() => process.exit(0), (e) => { console.error("HATA:", (e as Error).message); process.exit(1); });
}
