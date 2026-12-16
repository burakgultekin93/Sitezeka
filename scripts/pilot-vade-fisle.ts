// YK-B: günlük "vadesi gelenleri fişle" (idempotent). Vadesi gelmiş ama muhasebe fişi henüz kesilmemiş tahakkukların fişini vade tarihinde keser,
// avansı ESKI_BORC_ONCE ile mahsup eder. İstek anında da aynı iş (daireleriGetir/baglamHesapla/tahsilat) yapılır; bu betik yalnız emniyet kemeridir.
// Çıktı: yalnız SAYI (isim/tutar sahibi yok). Çıkış kodu 0 = başarı, 1 = en az bir site hata verdi.
//   ./scripts/pilot.sh vade-fisle      Cron örneği (root, her gün 00:10 İstanbul): 10 0 * * * /opt/sitezeka/scripts/pilot.sh vade-fisle >> /var/log/sitezeka-vade-fisle.log 2>&1
import Module from "node:module";

const M = Module as unknown as { _load: (...a: unknown[]) => unknown };
const orijinal = M._load;
M._load = function (this: unknown, ...a: unknown[]) {
  if (a[0] === "next/headers") return { cookies: async () => ({ get: () => undefined, set() {}, delete() {} }), headers: async () => new Headers() };
  if (a[0] === "next/cache") return { revalidatePath() {}, revalidateTag() {}, unstable_cache: (f: unknown) => f };
  if (a[0] === "server-only") return {};
  return orijinal.apply(this, a);
} as typeof M._load;

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL tanımlı değil.");
  const { istanbulTarihi } = await import("../apps/web/src/lib/bugun");
  const { vadesiGelenleriTumSitelerdeFisle } = await import("../apps/web/src/lib/veri/vade-fis");
  const bugun = istanbulTarihi();
  const sonuc = await vadesiGelenleriTumSitelerdeFisle(bugun);
  let hata = 0;
  sonuc.forEach((r, i) => {
    if (r.hata) { hata++; console.log(`site ${i + 1}/${sonuc.length}: HATA (${r.hata.slice(0, 120)})`); }
    else console.log(`site ${i + 1}/${sonuc.length}: ${JSON.stringify(r.sonuc)}`);
  });
  console.log(`vade-fisle: ${bugun} · ${sonuc.length} site · ${hata} hata`);
  process.exit(hata ? 1 : 0);
}
main().catch((e) => { console.error("HATA:", (e as Error).message); process.exit(1); });
