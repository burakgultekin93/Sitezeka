// PL-SIL (ONAY-56 A): deneme sitesini kalıcı silme. Yalnız Site.deneme=true; site adı birebir yazılmalı; silmeden ÖNCE veritabanı kopyası
// (VACUUM INTO, YEDEK_DIZIN); kopya başarısızsa silme yapılmaz. Tek transaction: siteId taşıyan tüm tablolar (Prisma şemasından taranır,
// FK sırasına göre), sonra Site. İz PlatformIzi'nde kalır (site izi silineceği için). Kullanici kaydı SİLİNMEZ: yalnız bu siteye ait rolleri
// kalkar; başka sitede rolü kalmayan (ve platform yöneticisi olmayan) kullanıcı pasifleştirilir.
import { Prisma } from "@prisma/client";
import { chmodSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { db, dbYolu } from "@/lib/db";
import { veriSurumunuArtir } from "@/lib/veri/surum-onbellek";
import { hata, iz } from "@/lib/platform/eylem";

const kucukIlk = (m: string) => m.charAt(0).toLowerCase() + m.slice(1);

/** Silme sırası: siteId taşıyan modeller, alt (FK ile bağlanan) tablo önce. Self-ilişki yok sayılır (tek deleteMany ifadesi yeter). */
export function siteSilmeSirasi(): string[] {
  const modeller = Prisma.dmmf.datamodel.models;
  const siteli = new Set(modeller.filter((m) => m.fields.some((f) => f.name === "siteId" && f.kind === "scalar")).map((m) => m.name));
  const cocuklar = new Map<string, Set<string>>(); // ebeveyn -> ona FK veren (silinecek) çocuklar
  for (const ad of siteli) cocuklar.set(ad, new Set());
  for (const m of modeller) {
    if (!siteli.has(m.name)) continue;
    for (const f of m.fields) if (f.kind === "object" && f.relationFromFields?.length && siteli.has(f.type) && f.type !== m.name) cocuklar.get(f.type)!.add(m.name);
  }
  const sira: string[] = [];
  const kalan = new Set(siteli);
  while (kalan.size) {
    // çocuğu kalmamış (çocukları zaten silinmiş) modeller bu turda silinir
    const hazir = [...kalan].filter((ad) => [...cocuklar.get(ad)!].every((c) => !kalan.has(c)));
    if (!hazir.length) throw new Error(`Silme sırası çözülemedi (döngüsel ilişki): ${[...kalan].join(", ")}`);
    for (const ad of hazir) { sira.push(ad); kalan.delete(ad); }
  }
  return sira;
}

export async function denemeIsaretle(adminId: string, g: { siteId: string; deneme: boolean }) {
  if (typeof g?.deneme !== "boolean") return hata("deneme true ya da false olmalı.");
  const s = await db.site.findUnique({ where: { id: String(g.siteId) }, select: { id: true, ad: true, deneme: true, pilot: true } });
  if (!s) return hata("Site bulunamadı.");
  if (g.deneme && s.pilot) return hata("Pilot site deneme olarak işaretlenemez.");
  if (s.deneme === g.deneme) return { degisti: false };
  await db.$transaction(async (tx) => {
    await tx.site.update({ where: { id: s.id }, data: { deneme: g.deneme } });
    await iz(tx, adminId, g.deneme ? "DENEME_ISARETLENDI" : "DENEME_ISARETI_KALDIRILDI", s.id, g.deneme ? "Deneme sitesi olarak işaretlendi (silinebilir)" : "Deneme işareti kaldırıldı (silinemez)");
  });
  return { degisti: true };
}

/** Silme öncesi veritabanı kopyası. Başarısızsa hata fırlatır (silme yapılmaz). SIL-1: kayıt düzeyinde kalıcı silme de `onek: "kayit-silme"` ile kullanır. */
export async function silmeOncesiYedek(siteId: string, onek = "site-silme"): Promise<string> {
  const dizin = resolve(process.env.YEDEK_DIZIN ?? join(dirname(dbYolu), "yedek"));
  mkdirSync(dizin, { recursive: true, mode: 0o700 });
  const hedef = join(dizin, `${onek}-${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z")}-${siteId}.db`);
  if (existsSync(hedef)) throw new Error("Yedek dosyası zaten var.");
  await db.$executeRawUnsafe(`VACUUM INTO '${hedef.replace(/'/g, "''")}'`);
  if (!existsSync(hedef) || statSync(hedef).size < 4096) throw new Error("Yedek dosyası oluşmadı.");
  chmodSync(hedef, 0o600);
  return hedef;
}

/** SIL-1: son `dakika` dakika içinde alınmış (aynı önekli) silme-öncesi yedek varsa yolunu döner (her kalıcı silmede diski şişirmemek için yeniden alınmaz). */
export function sonYedekDosyasi(siteId: string, onek: string, dakika = 10, simdi = Date.now()): string | null {
  const dizin = resolve(process.env.YEDEK_DIZIN ?? join(dirname(dbYolu), "yedek"));
  if (!existsSync(dizin)) return null;
  let en: { yol: string; t: number } | null = null;
  for (const ad of readdirSync(dizin)) {
    if (!ad.startsWith(`${onek}-`) || !ad.endsWith(`-${siteId}.db`)) continue;
    const yol = join(dizin, ad);
    const t = statSync(yol).mtimeMs;
    if (simdi - t <= dakika * 60_000 && statSync(yol).size >= 4096 && (!en || t > en.t)) en = { yol, t };
  }
  return en?.yol ?? null;
}

export async function denemeSiteSil(adminId: string, g: { siteId: string; onayAdi: unknown }) {
  const s = await db.site.findUnique({ where: { id: String(g?.siteId ?? "") }, select: { id: true, ad: true, deneme: true } });
  if (!s) return hata("Site bulunamadı.");
  if (!s.deneme) return hata("Bu site deneme sitesi olarak işaretli değil; kalıcı silinemez.");
  if (typeof g.onayAdi !== "string" || g.onayAdi !== s.ad) return hata("Onay için site adını birebir yazın.");

  let yedekDosya: string;
  try { yedekDosya = await silmeOncesiYedek(s.id); }
  catch (e) { console.error("[platform] site silme öncesi yedek başarısız", e instanceof Error ? e.message : e); return hata("Silme öncesi yedek alınamadı; site silinmedi."); }

  const sira = siteSilmeSirasi();
  const sayilar: Record<string, number> = {};
  await db.$transaction(async (tx) => {
    const guncel = await tx.site.findUnique({ where: { id: s.id }, select: { deneme: true, ad: true } });
    if (!guncel?.deneme || guncel.ad !== s.ad) return hata("Site durumu değişti; silinmedi.");
    const etkilenen = (await tx.kullaniciRol.findMany({ where: { siteId: s.id }, select: { kullaniciId: true } })).map((r) => r.kullaniciId);
    for (const model of sira) {
      // RizaKaydi: uygulama katmanında append-only (db.ts); site silme bilinçli tek istisna, ham SQL ile (tablo adı şemadan, sabit).
      const r = model === "RizaKaydi"
        ? { count: await tx.$executeRawUnsafe(`DELETE FROM "RizaKaydi" WHERE "siteId" = ?`, s.id) }
        : await (tx as unknown as Record<string, { deleteMany(a: { where: { siteId: string } }): Promise<{ count: number }> }>)[kucukIlk(model)]!.deleteMany({ where: { siteId: s.id } });
      if (r.count) sayilar[model] = r.count;
    }
    await tx.site.delete({ where: { id: s.id } });
    // Kullanici silinmez; başka sitede rolü kalmayan ve platform yöneticisi olmayan pasifleştirilir.
    let pasif = 0;
    for (const id of new Set(etkilenen)) {
      const k = await tx.kullanici.findUnique({ where: { id }, select: { aktif: true, platformYonetici: { select: { kullaniciId: true } }, roller: { select: { id: true }, take: 1 } } });
      if (k && k.aktif && !k.platformYonetici && k.roller.length === 0) { await tx.kullanici.update({ where: { id }, data: { aktif: false } }); pasif++; }
    }
    sayilar._kullaniciPasif = pasif;
    await tx.platformIzi.create({ data: { platformKullaniciId: adminId, eylem: "DENEME_SITE_SILINDI", hedefSiteId: s.id, neden: `Deneme sitesi kalıcı silindi: ${s.ad}`, onceki: JSON.stringify({ siteId: s.id, ad: s.ad, yedek: yedekDosya }), sonraki: JSON.stringify({ satirSayilari: sayilar }) } });
  }, { timeout: 120_000, maxWait: 30_000 });
  veriSurumunuArtir(); // RP-3b: ham SQL (RizaKaydi) sonrası önbellek sürümü açıkça artırılır (db genişletmesi ham SQL'i görmez)
  return { ad: s.ad, siteId: s.id, yedekDosya, satirSayilari: sayilar };
}
