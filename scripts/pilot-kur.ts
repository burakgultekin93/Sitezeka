// pnpm pilot:kur — seed'siz BOŞ DB'de ilk kurulum: migration + site + bloklar/daireler + kalemler + hesap planı + Nakit Kasa + ilk YONETICI.
// Kişisel veri koda yazılmaz: hepsi parametre/etkileşimli. Örnek (24 daireli tek blok):
//   DATABASE_URL=file:/data/sitezeka.db pnpm pilot:kur --site "Örnek Sitesi" --il Ankara --ilce Çankaya \
//     --bloklar 24 --aidat 1250,00 --aidat-yontem sabit --yonetici-ad "Ad Soyad" --yonetici-tel 05xx...
// Çok blok: --bloklar 24,18,30 (blok başına daire sayısı; A, B, C...). Diğer: --adlandirma harf|sayi, --tip apartman|site,
//   --arsa-payi esit|sonra, --tip is_merkezi (= işyeri: tüm bölümler ISYERI, birim adı "İşyeri"; ya da --bolum-turu isyeri), --aidat-yontem sabit|arsa_payi, --migration-atla, --ek-site (YALNIZ bilerek ikinci site; pilotta kullanılmaz).
// Eksik parametre varsa terminalde sorulur. TEKRAR ÇALIŞTIRMA: veritabanında zaten site varsa REDDEDER ('--zorla' yok; hiçbir şey yazılmaz). Kurulum tek transaction'dır: yarım kalmaz.
// Aidat: tutar '1.250,00' ya da '1250,00' (Türk biçimi). Arsa payına göre aidat isteniyorsa: --aidat vermeyin, --arsa-payi sonra; payları Daireler ekranından girip
//   Borçlandır'da 'Arsa payı' yöntemini seçin (paylar girilmeden borçlandırma ENGELLENİR). '--aidat-yontem arsa_payi' yalnız '--arsa-payi esit' ile kabul edilir.
import { PrismaClient } from "@prisma/client";
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { resolve } from "node:path";
import { existsSync, readdirSync } from "node:fs";
import { KOK, argumanlar, dbUrl, dbYoluOku } from "./pilot-ortak";
import { siteKurCekirdek } from "../apps/web/src/lib/veri/kurulum-cekirdek";
import { tumunuDogrula, type KurulumGirdi } from "../apps/web/src/lib/veri/kurulum-tipler";
import { telefonNormallestir } from "../apps/web/src/lib/telefon";

export const AIDAT_YONTEMLERI: string[] = ["sabit", "arsa_payi"];

export interface PilotKurGirdi {
  siteAdi: string; il: string; ilce: string; tip?: "apartman" | "site"; bloklar: number[]; adlandirma?: "harf" | "sayi";
  arsaPayi?: "esit" | "sonra"; aidatYontem?: "sabit" | "arsa_payi"; aidatTL?: string; yoneticiAd: string; yoneticiTel: string; ekSite?: boolean;
  /** BT-1: "isyeri" → tüm bölümler tur=ISYERI, Site.birimAdi="İşyeri". Verilmezse konut (mevcut davranış). */
  bolumTuru?: "konut" | "isyeri";
}

/** BT-1: --tip is_merkezi  ya da  --bolum-turu isyeri  (ikisi de aynı etkiyi verir). tip is_merkezi -> yönetim tipi "site" + işyeri. */
export function tipCoz(tip?: string, bolumTuru?: string): { tip?: "apartman" | "site"; bolumTuru?: "konut" | "isyeri" } {
  const bt = bolumTuru?.replace(/İ/g, "i").toLowerCase().replace(/ş/g, "s");
  if (bt !== undefined && bt !== "konut" && bt !== "isyeri") throw new Error(`Geçersiz --bolum-turu "${bolumTuru}": yalnız konut | isyeri.`);
  if (tip === "is_merkezi" && bt === "konut") throw new Error("--tip is_merkezi ile --bolum-turu konut birlikte kullanılamaz.");
  if (tip === "is_merkezi") return { tip: "site", bolumTuru: "isyeri" };
  if (tip !== undefined && tip !== "apartman" && tip !== "site") throw new Error(`Geçersiz --tip "${tip}": yalnız apartman | site | is_merkezi.`);
  return { tip: tip as "apartman" | "site" | undefined, bolumTuru: bt as "konut" | "isyeri" | undefined };
}

export function kurulumGirdisi(g: PilotKurGirdi): KurulumGirdi {
  return {
    siteAdi: g.siteAdi, il: g.il, ilce: g.ilce, tip: g.tip ?? (g.bloklar.length > 1 ? "site" : "apartman"),
    blokSayisi: g.bloklar.length, adlandirma: g.adlandirma ?? "harf", ayni: false,
    bloklar: g.bloklar.map((n) => ({ mod: "toplam" as const, kat: 0, katDaire: 0, toplam: n })),
    arsaPayi: g.arsaPayi ?? "sonra", aidatYontem: g.aidatYontem ?? "sabit", aidatTL: g.aidatTL ?? "",
    ...(g.bolumTuru === "isyeri" ? { bolumTuru: "ISYERI" as const, birimAdi: "İşyeri" as const } : {}),
  };
}

/** Boş (migrate edilmiş) DB'ye siteyi ve ilk yöneticiyi yazar. Dönen: siteId, daire sayısı. */
export async function pilotKur(p: PrismaClient, g: PilotKurGirdi): Promise<{ siteId: string; daireSayisi: number; blokSayisi: number; yoneticiId: string }> {
  const tel = telefonNormallestir(g.yoneticiTel);
  if (!tel) throw new Error("Yönetici telefonu geçersiz (örn. 0555 000 00 00).");
  if (!g.yoneticiAd.trim()) throw new Error("Yönetici adı boş olamaz.");
  const girdi = kurulumGirdisi(g);
  if (girdi.aidatYontem === "arsa_payi" && girdi.arsaPayi !== "esit") {
    throw new Error("--aidat-yontem arsa_payi için --arsa-payi esit gerekir. Gerçek arsa payları sonra girilecekse: --aidat-yontem sabit ve --arsa-payi sonra kullanın (aidat tutarını boş bırakıp Borçlandır ekranında 'Arsa payı' yöntemini seçin).");
  }
  const hata = Object.values(tumunuDogrula(girdi))[0];
  if (hata) throw new Error(hata);
  const mevcut = await p.site.count();
  if (mevcut > 0 && !g.ekSite) throw new Error(`Bu veritabanında zaten ${mevcut} site var; pilot:kur yalnız boş DB'ye kurar (bilerek yeni site için --ek-site).`);
  return p.$transaction(async (tx) => {
    const y = (await tx.kullanici.findUnique({ where: { telefon: tel } })) ?? (await tx.kullanici.create({ data: { telefon: tel, ad: g.yoneticiAd.trim() } }));
    const s = await siteKurCekirdek(tx, girdi, y.id, y.ad, "pilot:kur (bootstrap)", { abonelik: "PILOT" }); // B1: Site.pilot=true + Abonelik(PILOT)
    return { ...s, yoneticiId: y.id };
  }, { timeout: 120_000, maxWait: 10_000 });
}

async function sor(rl: ReturnType<typeof createInterface>, soru: string, varsayilan?: string): Promise<string> {
  const c = (await rl.question(varsayilan ? `${soru} [${varsayilan}]: ` : `${soru}: `)).trim();
  return c || varsayilan || "";
}

/** Diskteki migration klasörleri ile _prisma_migrations (bitmiş) farkı. Tablo/DB yoksa hepsi bekleyen sayılır. */
export async function bekleyenMigrationlar(yol: string): Promise<string[]> {
  const klasorler = readdirSync(resolve(KOK, "prisma/migrations"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  if (!existsSync(yol)) return klasorler;
  const p = new PrismaClient({ datasourceUrl: dbUrl(yol) });
  try {
    const sat = await p.$queryRawUnsafe<{ migration_name: string }[]>("SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL");
    const bitti = new Set(sat.map((x) => x.migration_name));
    return klasorler.filter((k) => !bitti.has(k));
  } catch { return klasorler; } finally { await p.$disconnect(); }
}

async function main() {
  const { secenek: o } = argumanlar();
  const yol = dbYoluOku();
  if (!o["migration-atla"]) {
    // KÖK NEDEN (HATA-KUR1): konteynerde web süreci DB'yi (WAL) açık tutar; `prisma migrate deploy` bu durumda bekleyen migration olmasa bile "database is locked" verir.
    // Açılışta (pilot-baslat.sh) migration zaten uygulandığı için önce bekleyen var mı bakılır; yoksa atlanır, varsa AYNI komut (node_modules/.bin/prisma migrate deploy, cwd=KOK) çalışır.
    const bekleyen = await bekleyenMigrationlar(yol);
    if (bekleyen.length === 0) console.log("[kur] migration güncel (bekleyen yok), atlandı.");
    else {
      console.log(`[kur] migration uygulanıyor (${bekleyen.length} bekleyen): ${yol}`);
      const r = spawnSync(resolve(KOK, "node_modules/.bin/prisma"), ["migrate", "deploy"], { cwd: KOK, stdio: "inherit", env: { ...process.env, DATABASE_URL: dbUrl(yol) } });
      if (r.status !== 0) throw new Error(`prisma migrate deploy başarısız (çıkış=${r.status}, sinyal=${r.signal ?? "-"}${r.error ? `, hata=${r.error.message}` : ""}). Web süreci DB'yi kilitliyorsa: ./scripts/pilot.sh compose stop web, sonra tekrar.`);
    }
  }
  const str = (k: string) => (typeof o[k] === "string" ? (o[k] as string) : undefined);
  const rl = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null;
  const al = async (k: string, soru: string, varsayilan?: string) => str(k) ?? (rl ? await sor(rl, soru, varsayilan) : varsayilan ?? "");
  const siteAdi = await al("site", "Site/apartman adı");
  const il = await al("il", "İl");
  const ilce = await al("ilce", "İlçe");
  const bloklarMetin = await al("bloklar", "Blok başına daire sayısı (virgülle; örn. 24 ya da 24,18)", "24");
  const aidatTL = await al("aidat", "Aylık aidat (TL, örn. 1.250,00; boşsa sonra girilir)", "");
  // KUR-FIX: yöntem doğrulanır. Terminalde geçersizse yeniden sorulur; parametre (--aidat-yontem) ya da terminalsiz geçersizse hata verip HİÇBİR ŞEY yazmadan çıkılır.
  let aidatYontem = await al("aidat-yontem", "Aidat yöntemi: sabit | arsa_payi", "sabit");
  while (!AIDAT_YONTEMLERI.includes(aidatYontem)) {
    if (!rl || str("aidat-yontem") !== undefined) throw new Error(`Geçersiz --aidat-yontem "${aidatYontem}": yalnız sabit | arsa_payi.`);
    console.log(`Geçersiz yöntem "${aidatYontem}". Yalnız: sabit | arsa_payi`);
    aidatYontem = await sor(rl, "Aidat yöntemi: sabit | arsa_payi", "sabit");
  }
  const yoneticiAd = await al("yonetici-ad", "İlk yönetici adı soyadı");
  const yoneticiTel = await al("yonetici-tel", "İlk yönetici telefonu");
  rl?.close();
  const p = new PrismaClient({ datasourceUrl: dbUrl(yol) });
  try {
    await p.$queryRawUnsafe("PRAGMA journal_mode=WAL"); // eşzamanlı okuma + güvenli çevrimiçi yedek
    const r = await pilotKur(p, {
      siteAdi, il, ilce, bloklar: bloklarMetin.split(",").map((x) => Number(x.trim())), aidatTL, aidatYontem: aidatYontem as "sabit" | "arsa_payi",
      ...tipCoz(str("tip"), str("bolum-turu")), adlandirma: str("adlandirma") as never, arsaPayi: str("arsa-payi") as never, yoneticiAd, yoneticiTel, ekSite: o["ek-site"] === true,
    });
    console.log(`[kur] tamam: site ${r.siteId} · ${r.blokSayisi} blok · ${r.daireSayisi} daire · yönetici telefonu kayıtlı.`);
    console.log("[kur] Sıradaki: pnpm pilot:kod <telefon>  (giriş kodu üretir)");
  } finally { await p.$disconnect(); }
}
if (require.main === module) main().catch((e) => { console.error("[pilot:kur] HATA:", e instanceof Error ? e.message : e); process.exit(1); });
