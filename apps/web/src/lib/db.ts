import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { veriSurumunuArtir } from "@/lib/veri/surum-onbellek";

const g = globalThis as unknown as { __prisma?: PrismaClient };

// Veritabanı yolu: DATABASE_URL=file:<yol>. Mutlak yol aynen kullanılır (pilot: file:/data/sitezeka.db, kalıcı disk);
// göreli yol prisma/ klasörüne göredir (demo/test: file:./dev.db, e2e izole DB'ler).
// DEMO_MODE=false (pilot/gerçek): DATABASE_URL ZORUNLU; yoksa demo dev.db'ye sessizce düşülmez (gerçek veri yanlış dosyaya yazılmasın).
// Yalnızca sunucuda içe aktarın.
const env = process.env.DATABASE_URL;
export function dbYoluCoz(url: string | undefined, demo: boolean, cwd = process.cwd()): string {
  if (url?.startsWith("file:")) return path.resolve(cwd, "../../prisma", url.slice(5).split("?")[0]!);
  if (!demo) throw new Error("DATABASE_URL tanımlı değil (örn. file:/data/sitezeka.db). DEMO_MODE=false iken zorunlu.");
  return path.resolve(cwd, "../../prisma/dev.db");
}
export const dbYolu = dbYoluCoz(env, process.env.DEMO_MODE !== "false");

/**
 * V2-09: DenetimIzi'ne yazılırken oturumdaki kullanıcı (kullaniciId + kullanici adı) otomatik eklenir.
 * Oturum yoksa (demo/script) kayıt olduğu gibi yazılır. Interactive transaction içinde de geçerlidir.
 */
async function kullaniciEkle(veri: unknown): Promise<void> {
  const v = veri as Record<string, unknown> | undefined;
  if (!v || !("siteId" in v) || v.kullaniciId) return;
  const { denetimKullanicisi } = await import("./oturum");
  const k = await denetimKullanicisi().catch(() => null);
  if (k) { v.kullaniciId = k.id; v.kullanici = k.ad; }
}

const YAZMA = new Set(["create", "createMany", "createManyAndReturn", "update", "updateMany", "updateManyAndReturn", "upsert", "delete", "deleteMany"]);

/**
 * V3-D4: üretim derlemesinde (next start) server action + router.refresh() sonrası ekran bayat kalıyordu: action'ın kendi
 * yanıtı (yeniden doğrulama işareti yok) ile ardından gelen refresh GET'i istemci yönlendiricisinde çakışıyor, taze veri ekrana
 * yansımıyordu (sunucu yanıtı doğruydu). Çözüm: her yazma, action bağlamındaysa tüm sayfaları geçersiz kılar; böylece taze
 * ekran verisi action yanıtıyla birlikte gelir ve istemci Router Cache'i temizlenir. Action/route dışında (render, script) sessizce atlanır.
 */
function sayfalariYenile(): void {
  try { revalidatePath("/", "layout"); } catch { /* action/route bağlamı yok (script, render): önemsiz */ }
}

/**
 * SIL-1: izli silinen (silinmeZamani dolu) Kisi / DaireKisi / Duyuru kayıtları okumalardan otomatik elenir; böylece mevcut tüm
 * sorgular (liste, sakin portalı, bakiye bağlamı) silinmişi görmez. "Silinenleri göster" için where içinde `silinmeZamani`
 * açıkça yazılır (ör. { not: null }); bu durumda filtre eklenmez. Yalnız üst düzey okumalar; iç içe include'lar DaireKisi için
 * ayrıca `bitis` ile elenir (silme bitis = baslangic yapar).
 */
const SILINMEYE_DUYARLI = ["findMany", "findFirst", "findFirstOrThrow", "count", "aggregate", "groupBy"] as const;
function silinmisiGizle() {
  const op = Object.fromEntries(SILINMEYE_DUYARLI.map((ad) => [ad, async ({ args, query }: { args: { where?: Record<string, unknown> }; query: (a: unknown) => Promise<unknown> }) => {
    const w = args.where;
    if (w && "silinmeZamani" in w) return query(args);
    return query({ ...args, where: { ...(w ?? {}), silinmeZamani: null } });
  }]));
  return op as never;
}

function uret(): PrismaClient {
  const temel = new PrismaClient({ datasourceUrl: `file:${dbYolu}` });
  const genis = temel
    .$extends({
      query: {
        // V3-H2b: RizaKaydi append-only (rıza/geri alma yeni satırdır): güncelleme ve silme uygulama katmanında engellenir.
        kisi: silinmisiGizle(), daireKisi: silinmisiGizle(), duyuru: silinmisiGizle(),
        rizaKaydi: Object.fromEntries(["update", "updateMany", "upsert", "delete", "deleteMany"].map((op) => [op, async () => { throw new Error("RizaKaydi değiştirilemez/silinemez (append-only)."); }])),
        denetimIzi: {
          async create({ args, query }) { await kullaniciEkle(args.data); return query(args); },
          async createMany({ args, query }) {
            for (const s of Array.isArray(args.data) ? args.data : [args.data]) await kullaniciEkle(s);
            return query(args);
          },
        },
      },
    })
    .$extends({
      query: {
        // Her yazma, sunucu önbelleğinin (surum-onbellek) veri sürümünü artırır: raporlar/rozetler eski veri göstermez.
        $allModels: {
          async $allOperations({ operation, args, query }) {
            if (!YAZMA.has(operation)) return query(args);
            try { return await query(args); } finally { veriSurumunuArtir(); sayfalariYenile(); }
          },
        },
      },
    });
  // Etkileşimli işlem (transaction) commit'i son sorgudan sonra olur: bitişte sürümü bir kez daha artır.
  return new Proxy(genis, {
    get(hedef, ad, alici) {
      const v = Reflect.get(hedef, ad, alici);
      if (ad === "$transaction" && typeof v === "function") {
        return (...a: unknown[]) => (v as (...x: unknown[]) => Promise<unknown>).apply(hedef, a).finally(() => { veriSurumunuArtir(); sayfalariYenile(); });
      }
      return v;
    },
  }) as unknown as PrismaClient;
}

export const db: PrismaClient = g.__prisma ?? uret();
if (process.env.NODE_ENV !== "production") g.__prisma = db;
