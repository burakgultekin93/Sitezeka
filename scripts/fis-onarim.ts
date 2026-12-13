// RP4-2: FİŞSİZ KALMIŞ Odeme / Gider kayıtlarının ONARIMI (eski iki aşamalı banka onayı / fatura dağıtımı artıkları).
//  - Odeme (AKTIF, fisId yok, kaynak BANKA): bankaOnayiFisleTx ile TAHSILAT fişi + mahsup (aynı kural, aynı fonksiyon).
//  - Gider (ONAYLI, fisId yok): faturaDagitimiFisleTx ile gider/dağıtım fişleri.
//  - Diğer fişsiz Odeme (kaynak MANUEL) ve banka kasası olmayan siteler: DOKUNULMAZ, "elle incelenecek" olarak sayılır.
// İDEMPOTENT: ikinci çalıştırmada yazacak bir şey kalmaz. Kayıt silinmez; her onarım DenetimIzi'ne yazılır (kullanıcı "sistem (fis-onarim)").
// Her kayıt kendi transaction'ında: biri başarısız olursa o kayıt yarım kalmaz, diğerleri etkilenmez.
//
// VARSAYILAN = KURU ÇALIŞTIRMA: yalnız SAYI yazar (isim/telefon/açıklama/tutar sahibi YOK). Yazmak için --uygula.
//   pilot konteyneri:  node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/fis-onarim.ts [--uygula] [--site <ad|id>]
//   pilot sunucu:      ./scripts/pilot.sh fis-onarim [--uygula]      (öncesinde ./scripts/pilot.sh yedek)
// Seçenekler: --uygula · --site <site adı ya da id> · --bugun YYYY-MM-DD (yalnız test; varsayılan İstanbul bugünü)
// Çıkış kodu: 0 = başarı, 1 = hata.
import Module from "node:module";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {}, unstable_cache: (f: unknown) => f };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

const arg = (ad: string): string | undefined => { const i = process.argv.indexOf(`--${ad}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const KULLANICI = "sistem (fis-onarim)";

export interface FisOnarimSonuc {
  /** Tespit (kuru ve uygula aynı sayıyı verir) */
  fissizBankaOdeme: number;
  fissizDigerOdeme: number;
  fissizGider: number;
  bankaKasasiYok: boolean;
  /** --uygula */
  onarilanOdeme: number;
  onarilanGider: number;
  onarilamayan: number;
}

/** Bir site için onarım. `uygula=false` iken HİÇBİR ŞEY YAZMAZ. Dışarıdan (rp4-duman) da çağrılabilir. */
export async function siteFisOnar(siteId: string, bugun: string, uygula: boolean): Promise<FisOnarimSonuc> {
  const { db } = await import("../apps/web/src/lib/db");
  const { bankaKasasiVarMi, bankaOnayiFisleTx } = await import("../apps/web/src/lib/veri/tahsilat");
  const { faturaDagitimiFisleTx } = await import("../apps/web/src/lib/veri/gider-yonetim");

  const sonuc: FisOnarimSonuc = { fissizBankaOdeme: 0, fissizDigerOdeme: 0, fissizGider: 0, bankaKasasiYok: false, onarilanOdeme: 0, onarilanGider: 0, onarilamayan: 0 };
  const bankaOdemeler = await db.odeme.findMany({ where: { siteId, durum: "AKTIF", fisId: null, kaynak: "BANKA" }, select: { id: true, bankaHareket: { select: { kasaHesapId: true } } }, orderBy: [{ tarih: "asc" }, { id: "asc" }] });
  sonuc.fissizBankaOdeme = bankaOdemeler.length;
  sonuc.fissizDigerOdeme = await db.odeme.count({ where: { siteId, durum: "AKTIF", fisId: null, kaynak: { not: "BANKA" } } });
  const giderler = await db.gider.findMany({ where: { siteId, durum: "ONAYLI", fisId: null }, select: { id: true }, orderBy: { id: "asc" } });
  sonuc.fissizGider = giderler.length;
  const bankaKasaVar = await bankaKasasiVarMi(db, siteId);
  sonuc.bankaKasasiYok = bankaOdemeler.some((o) => !o.bankaHareket?.kasaHesapId) && !bankaKasaVar;
  if (!uygula) return sonuc;

  for (const o of bankaOdemeler) {
    if (!o.bankaHareket?.kasaHesapId && !bankaKasaVar) { sonuc.onarilamayan++; continue; }
    try {
      await db.$transaction(async (tx) => {
        const r = await bankaOnayiFisleTx(tx, siteId, [o.id], bugun);
        if (r.islenen !== 1) throw new Error("ödeme işlenemedi");
        await tx.denetimIzi.create({ data: { siteId, tablo: "Odeme", kayitId: o.id, islem: "DUZELT", kullanici: KULLANICI, sonraki: JSON.stringify({ fisNo: r.fisNolari[0] }), neden: "Fişsiz kalmış banka tahsilatı onarıldı (RP4-2 fis-onarim)" } });
      }, { timeout: 60_000, maxWait: 20_000 });
      sonuc.onarilanOdeme++;
    } catch { sonuc.onarilamayan++; }
  }
  for (const g of giderler) {
    try {
      await db.$transaction(async (tx) => {
        const r = await faturaDagitimiFisleTx(tx, siteId, g.id, bugun);
        await tx.denetimIzi.create({ data: { siteId, tablo: "Gider", kayitId: g.id, islem: "DUZELT", kullanici: KULLANICI, sonraki: JSON.stringify({ giderFisNo: r.giderFisNo, tahakkukSayisi: r.tahakkukSayisi }), neden: "Fişsiz kalmış gider/fatura dağıtımı onarıldı (RP4-2 fis-onarim)" } });
      }, { timeout: 60_000, maxWait: 20_000 });
      sonuc.onarilanGider++;
    } catch { sonuc.onarilamayan++; }
  }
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
  console.log(`fis-onarim: ${uygula ? "UYGULA" : "KURU ÇALIŞTIRMA (yazmaz)"} · bugün ${bugun} · ${secilen.length} site`);
  let sira = 0;
  for (const s of secilen) {
    sira++;
    const r = await siteFisOnar(s.id, bugun, uygula);
    console.log(`site ${sira}/${secilen.length}:`);
    console.log(`  fişsiz banka tahsilatı (onarılabilir): ${r.fissizBankaOdeme} adet`);
    console.log(`  fişsiz gider/fatura (onarılabilir): ${r.fissizGider} adet`);
    console.log(`  fişsiz diğer ödeme (elle incelenecek, dokunulmaz): ${r.fissizDigerOdeme} adet`);
    if (r.bankaKasasiYok) console.log("  UYARI: bu sitede aktif banka kasası yok; banka tahsilatları onarılamaz (önce Kasa ve Banka ekranından banka hesabı ekleyin).");
    if (uygula) console.log(`  YAZILDI: onarılan tahsilat ${r.onarilanOdeme}, onarılan gider ${r.onarilanGider}, onarılamayan ${r.onarilamayan}`);
    else if (r.fissizBankaOdeme || r.fissizGider) console.log("  (kuru çalıştırma: hiçbir şey yazılmadı; yazmak için --uygula)");
    else console.log("  yapılacak iş yok");
  }
}

if (require.main === module || process.argv[1]?.endsWith("fis-onarim.ts")) {
  main().then(() => process.exit(0), (e) => { console.error("HATA:", (e as Error).message); process.exit(1); });
}
