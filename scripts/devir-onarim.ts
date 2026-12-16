// RP-7 / RP4-1: mevcut verinin ONARIMI. Açılış (devir) fişinde olup hesap motorunda (Tahakkuk DEVIR / Odeme kaynak DEVIR) olmayan devir
// bakiyelerini yazar; etkilenen dairelerde mahsup dağılımı motorla eşitlenir, değişen tahsilat fişleri yeniden kurulur, defter = motor.
// Yeni fiş KESİLMEZ (devir kayıtları açılış fişine bağlanır). İDEMPOTENT: ikinci çalıştırmada hiçbir şey yazmaz. Fişi ters edilmiş açılış atlanır.
// Her yazım DenetimIzi'ne düşer; kayıt silinmez.
//
// VARSAYILAN = KURU ÇALIŞTIRMA: yalnız SAYI yazar (isim/telefon/tutar sahibi YOK). Yazmak için --uygula.
//   pilot konteyneri:  node_modules/.bin/tsx --tsconfig apps/web/tsconfig.json scripts/devir-onarim.ts [--uygula] [--site <ad|id>]
//   pilot sunucu:      ./scripts/pilot.sh devir-onarim [--uygula]      (öncesinde ./scripts/pilot.sh yedek)
// Kuru çalıştırma da işlemi bir transaction içinde GERÇEKTEN yapıp GERİ ALIR; böylece sayılar (değişecek mahsup, defter eşitleme fişi) kesindir.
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

const tl = (k: number) => (k / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const arg = (ad: string): string | undefined => { const i = process.argv.indexOf(`--${ad}`); return i >= 0 ? process.argv[i + 1] : undefined; };

export interface DevirOnarimSonuc {
  eksikBorcAdet: number; eksikBorcKurus: number; eksikAlacakAdet: number; eksikAlacakKurus: number;
  etkilenenDaire: number; mahsupDegisecekOdeme: number; tahsilatFisiYenilenen: number; ekFis: number;
  yazilanTahakkuk: number; yazilanOdeme: number;
  /** butunlukKontrol: önce/sonra bozuk kontrol kodları */
  bozukOnce: string[]; bozukSonra: string[];
}

class GeriAl extends Error {}

/** Bir site için onarım. `uygula=false` iken işlem yapılır ve GERİ ALINIR (kalıcı yazma yok). Dışarıdan (rp4-duman) da çağrılabilir. */
export async function siteDevirOnar(siteId: string, bugun: string, uygula: boolean): Promise<DevirOnarimSonuc> {
  const { db } = await import("../apps/web/src/lib/db");
  const { devirMotoraIsle } = await import("../apps/web/src/lib/veri/devir");
  const { butunlukKontrol } = await import("../apps/web/src/lib/veri/butunluk");
  const { yeniTx } = await import("../apps/web/src/lib/veri/finans-ortak");
  const bozuk = (l: { kod: string; ok: boolean }[]) => l.filter((x) => !x.ok).map((x) => x.kod);
  let sonuc!: DevirOnarimSonuc;
  const is = async (tx: Parameters<Parameters<typeof db.$transaction>[0]>[0]) => {
    const once = bozuk(await butunlukKontrol(tx, siteId, bugun));
    const r = await devirMotoraIsle(tx, siteId, bugun, { kullanici: "sistem (devir-onarim)", zorlaTam: true });
    const sonra = bozuk(await butunlukKontrol(tx, siteId, bugun));
    sonuc = { ...r, bozukOnce: once, bozukSonra: sonra };
    if (!uygula) throw new GeriAl();
  };
  try {
    await db.$transaction(is, { ...yeniTx, timeout: 120_000 });
  } catch (e) {
    if (!(e instanceof GeriAl)) throw e;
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
  console.log(`devir-onarim: ${uygula ? "UYGULA" : "KURU ÇALIŞTIRMA (yazmaz; işlem denenir ve geri alınır)"} · bugün ${bugun} · ${secilen.length} site`);
  let sira = 0;
  for (const s of secilen) {
    sira++;
    const r = await siteDevirOnar(s.id, bugun, uygula);
    console.log(`site ${sira}/${secilen.length}:`);
    console.log(`  motora işlenecek devir borcu: ${r.eksikBorcAdet} kayıt, ${tl(r.eksikBorcKurus)} ₺ · devir alacağı (avans): ${r.eksikAlacakAdet} kayıt, ${tl(r.eksikAlacakKurus)} ₺ · etkilenen daire ${r.etkilenenDaire}`);
    if (r.eksikBorcAdet + r.eksikAlacakAdet === 0) { console.log("  yapılacak iş yok"); continue; }
    console.log(`  mahsup dağılımı değişecek ödeme: ${r.mahsupDegisecekOdeme} · yenilenecek tahsilat fişi: ${r.tahsilatFisiYenilenen} · defter eşitleme fişi: ${r.ekFis}`);
    console.log(`  bütünlük kontrolü bozuk (önce → sonra): [${r.bozukOnce.join(" | ")}] → [${r.bozukSonra.join(" | ")}]`);
    if (uygula) console.log(`  YAZILDI: devir Tahakkuk ${r.yazilanTahakkuk}, devir Odeme ${r.yazilanOdeme}`);
    else console.log("  (kuru çalıştırma: hiçbir şey yazılmadı; yazmak için --uygula)");
  }
}

if (require.main === module || process.argv[1]?.endsWith("devir-onarim.ts")) {
  main().then(() => process.exit(0), (e) => { console.error("HATA:", (e as Error).message); process.exit(1); });
}
