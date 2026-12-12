// ./scripts/pilot.sh aktar --site <siteId|ad> --tur daireler|kisiler --dosya <yol> [--uygula] [--mod guncelle|atla] [--hatali-atla]
// Excel/CSV içe aktarımının komut satırı yüzü. VARSAYILAN = KURU ÇALIŞMA (hiçbir şey yazılmaz): önizleme özeti basılır.
// --uygula: web'deki AYNI uygula() fonksiyonu (aynı doğrulama, tek transaction, aynı DenetimIzi; kaynak "pilot:aktar (CLI)").
// KİŞİSEL VERİ EKRANA BASILMAZ: yalnız sayılar ve satır numaraları (+ hata kodu/alanı). Hücre değerleri hiçbir koşulda yazdırılmaz.
//   --tur daireler : yalnız bölüm sütunları (daire no, blok, tür, m², arsa payı, kişi sayısı); kişi sütunları yok sayılır.
//   --tur kisiler  : yalnız kişi sütunları (malik/kiracı adı, telefon, e-posta); bölüm özellikleri yok sayılır. Daire no/blok gerekir.
// Dosya, komutun çalıştığı yerde (konteyner içinde) okunabilir olmalıdır (örn. /data/aktar/daireler.xlsx).
// Ortam: DATABASE_URL (örn. file:/data/sitezeka.db). Demo sitesine aktarım reddedilir (web ile aynı kural).
import { readFileSync } from "node:fs";
import Module from "node:module";
import { basename, join, resolve } from "node:path";
import { KOK, argumanlar } from "./pilot-ortak";

export type CliTur = "daireler" | "kisiler";
const KISI_ALANLARI = ["malikAdi", "kiraciAdi", "adSoyad", "rol", "telefon", "eposta"];
const BOLUM_ALANLARI = ["tur", "m2", "arsaPayi", "arsaPayiPayda", "kisiSayisi"];

/** Eşlemeden, seçilen CLI türüne uymayan alanları çıkarır. */
export function eslemeSuz<T extends Record<string, number>>(esleme: T, tur: CliTur): Record<string, number> {
  const at = new Set(tur === "daireler" ? KISI_ALANLARI : BOLUM_ALANLARI);
  return Object.fromEntries(Object.entries(esleme).filter(([a]) => !at.has(a)));
}

/** Hata/uyarı mesajından yalnız satır numarası ve kod/alan: mesaj metni hücre değeri içerebilir, ASLA basılmaz. */
export function guvenliSatirlar(liste: { mesaj: string; kod: string; alan: string }[], en = 30): string[] {
  return liste.slice(0, en).map((x) => `satır ${/^Satır (\d+):/.exec(x.mesaj)?.[1] ?? "?"} · ${x.kod} · alan: ${x.alan}`);
}

function nextKavanozu() {
  const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
  const orijinal = M._load;
  M._load = function (this: unknown, ...a: unknown[]) {
    if (a[0] === "next/headers") return { cookies: async () => { throw new Error("istek yok"); }, headers: async () => { throw new Error("istek yok"); } };
    if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {} };
    return orijinal.apply(this, a);
  } as typeof M._load;
}

async function main() {
  const { secenek: o } = argumanlar();
  const str = (k: string) => (typeof o[k] === "string" ? (o[k] as string) : undefined);
  const siteArg = str("site"), turArg = str("tur"), dosyaArg = str("dosya");
  if (!siteArg || !turArg || !dosyaArg) throw new Error("Kullanım: aktar --site <siteId|ad> --tur daireler|kisiler --dosya <yol> [--uygula] [--mod guncelle|atla] [--hatali-atla]");
  if (turArg !== "daireler" && turArg !== "kisiler") throw new Error(`Geçersiz --tur "${turArg}": yalnız daireler | kisiler.`);
  const mod = str("mod") ?? "guncelle";
  if (mod !== "guncelle" && mod !== "atla") throw new Error(`Geçersiz --mod "${mod}": yalnız guncelle | atla.`);
  const dosyaYol = resolve(dosyaArg); // chdir'den ÖNCE çöz
  const dosya = readFileSync(dosyaYol);
  const uygula = o["uygula"] === true;
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL tanımlı değil (örn. file:/data/sitezeka.db).");
  process.env.DEMO_MODE ??= "false";
  process.chdir(join(KOK, "apps/web")); // lib/db göreli DATABASE_URL'yi uygulamayla aynı kökten çözer
  nextKavanozu();
  const { db } = await import("../apps/web/src/lib/db");
  const A = await import("../apps/web/src/lib/veri/aktarim");
  const { SITE_ADI } = await import("../apps/web/src/lib/veri/daireler");
  try {
    const adaylar = await db.site.findMany({ where: { OR: [{ id: siteArg }, { ad: siteArg }] }, select: { id: true, ad: true } });
    if (adaylar.length === 0) throw new Error("Site bulunamadı (id ya da tam ad verin).");
    if (adaylar.length > 1) throw new Error(`"${siteArg}" birden çok siteyle eşleşti; siteId kullanın.`);
    const site = adaylar[0]!;
    if (site.ad === SITE_ADI) throw new Error("Demo sitesine aktarım kapalı: demo verisi korunur.");
    const secenekler = { mod: mod === "atla" ? "ATLA" as const : "GUNCELLE" as const, hataliAtla: o["hatali-atla"] === true };
    const girdi = { siteId: site.id, dosya, dosyaAdi: basename(dosyaYol), tur: "DAIRE_MALIK" as const, secenek: secenekler, kaynak: "pilot:aktar (CLI)" };
    const ilk = await A.onizle(girdi);
    const esleme = eslemeSuz(ilk.esleme, turArg);
    const g = { ...girdi, esleme };
    const { onizleme: z } = await A.onizle(g);
    console.log(`[aktar] site: ${site.ad} (${site.id}) · tür: ${turArg} · ${uygula ? "UYGULA" : "KURU ÇALIŞMA (yazılmaz)"}`);
    console.log(`[aktar] eşlenen alanlar: ${Object.keys(esleme).join(", ") || "(yok)"}`);
    console.log(`[aktar] satır: ${z.satirSayisi} · eklenecek: ${z.eklenecek} · güncellenecek: ${z.guncellenecek} · atlanan: ${z.atlanan} · hata: ${z.hatali} · uyarı: ${z.uyarilar.length + z.genelUyarilar.length} · yeni kişi: ${z.kisiEklenecek}`);
    for (const s of guvenliSatirlar(z.hatalar, 30)) console.log(`[aktar] HATA ${s}`);
    if (z.hatalar.length > 30) console.log(`[aktar] ... ${z.hatalar.length - 30} hata daha`);
    if (z.engel) console.log(`[aktar] ENGEL: ${z.engel}`);
    if (!uygula) { console.log(`[aktar] ${z.uygulanabilir ? "Uygulanabilir. Yazmak için --uygula ekleyin." : "Uygulanamaz (yukarıdaki engeli giderin)."}`); process.exitCode = z.uygulanabilir ? 0 : 2; return; }
    const r = await A.uygula(g); // uygulanamazsa FinansHatasi: hiçbir şey yazılmaz
    console.log(`[aktar] TAMAM: eklenen ${r.sayilar.eklenen} · güncellenen ${r.sayilar.guncellenen} · atlanan ${r.sayilar.atlanan} · islemId ${r.islemId}`);
  } finally { await db.$disconnect(); }
}
if (require.main === module) main().catch((e) => { console.error("[pilot:aktar] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
