// PL-K1 (2026-12-09): platform sahibi için TÜM kullanıcıları görme / rol / site taşıma / geçici şifre / aktiflik.
// KARAR (Burak, 2026-12-09): platform panelinde kişisel veri TAM görünür (eski "platform kişi verisi görmez" kısıtı bu alan için kalktı).
// İZ ZORUNLU: her eylem tek transaction içinde PlatformIzi + ilgili sitelerin DenetimIzi'ne yazılır. Neden isteğe bağlı (boşsa "Platform yönetimi").
// Şifre/özet ASLA ize yazılmaz. Silme yok. Oturum bilmez: server action'lar platformGerekli() çağırır, adminId'yi geçirir.
// Doğrulama/kayıt kuralları lib/kullanici-kurallari.ts (site içi ekran ve pilot-kullanici-ekle ile ORTAK).
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ATANABILIR_ROLLER, KullaniciHatasi, adDogrula, epostaDogrula, girisBilgisiDogrula, kullaniciKaydiYaz, rolDogrula, telefonDogrula } from "@/lib/kullanici-kurallari";
import { sifreKuraliHatasi, sifreOzetle } from "@/lib/sifre";
import { PlatformIslemHatasi, hata } from "@/lib/platform/eylem";

/** Son aktif YONETICI uyarısı: hata DEĞİL, `zorla: true` ile geçilir (UI onay sorar). `siteler` = etkilenen site adları. */
export class SonYoneticiUyarisi extends PlatformIslemHatasi {
  constructor(public siteler: string[]) { super(`Uyarı: ${siteler.join(", ")} sitesinde son aktif yönetici kalmayacak. Yine de devam için onaylayın (zorla).`); }
}

export interface IslemSecenek { neden?: string; zorla?: boolean }
const VARSAYILAN_NEDEN = "Platform yönetimi";
const nedenOpsiyonel = (v: unknown): string => {
  const n = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
  if (n.length > 300) hata("Neden en fazla 300 karakter olabilir.");
  return n || VARSAYILAN_NEDEN;
};
const sarmala = async <T>(f: () => Promise<T>): Promise<T> => { try { return await f(); } catch (e) { if (e instanceof KullaniciHatasi) throw new PlatformIslemHatasi(e.message); throw e; } };

// ------------------------------------------------------------------ okuma

export interface PlatformKullaniciRol { rolId: string; siteId: string; siteAd: string; rol: string; daireKodu?: string }
export interface PlatformKullaniciSatir {
  id: string; ad: string; telefon: string | null; eposta: string | null; girisEposta: string | null; aktif: boolean;
  sifreVar: boolean; sifreDegistirmeli: boolean; platformYonetici: boolean; sonGiris: string | null; olusturma: string; roller: PlatformKullaniciRol[];
}
export interface KullaniciFiltre { ara?: string; siteId?: string; rol?: string; durum?: "AKTIF" | "PASIF" }

const kucuk = (s: string) => s.toLocaleLowerCase("tr");
const rakam = (s: string) => s.replace(/\D/g, "");
const SATIR_SECIM = { include: { platformYonetici: { select: { id: true } }, roller: { include: { site: { select: { ad: true } }, daire: { select: { no: true, blok: { select: { ad: true } } } } } } } } satisfies Prisma.KullaniciFindManyArgs;
type HamKullanici = Prisma.KullaniciGetPayload<typeof SATIR_SECIM>;

function satirYap(k: HamKullanici): PlatformKullaniciSatir {
  return {
    id: k.id, ad: k.ad, telefon: k.telefon, eposta: k.eposta, girisEposta: k.girisEposta, aktif: k.aktif, sifreVar: !!k.sifreOzeti, sifreDegistirmeli: k.sifreDegistirmeli,
    platformYonetici: !!k.platformYonetici, sonGiris: k.sonGiris?.toISOString() ?? null, olusturma: k.olusturma.toISOString(),
    roller: k.roller.map((r) => ({ rolId: r.id, siteId: r.siteId, siteAd: r.site.ad, rol: r.rol, ...(r.daire ? { daireKodu: `${r.daire.blok.ad}-${r.daire.no}` } : {}) })),
  };
}

export async function platformKullaniciListesi(f: KullaniciFiltre = {}): Promise<PlatformKullaniciSatir[]> {
  const where: Prisma.KullaniciWhereInput = {};
  if (f.durum === "AKTIF") where.aktif = true;
  if (f.durum === "PASIF") where.aktif = false;
  if (f.siteId || f.rol) where.roller = { some: { ...(f.siteId ? { siteId: f.siteId } : {}), ...(f.rol ? { rol: f.rol as never } : {}) } };
  const l = await db.kullanici.findMany({ where, ...SATIR_SECIM, orderBy: [{ olusturma: "desc" }, { ad: "asc" }] });
  const a = (f.ara ?? "").trim();
  const ak = kucuk(a), ar = rakam(a);
  const sonuc = a ? l.filter((k) => kucuk(k.ad).includes(ak) || kucuk(k.eposta ?? "").includes(ak) || kucuk(k.girisEposta ?? "").includes(ak) || (ar.length >= 3 && rakam(k.telefon ?? "").includes(ar))) : l;
  return sonuc.map(satirYap);
}

export interface PlatformIzSatiri { zaman: string; kaynak: "PLATFORM" | "SITE"; eylem: string; siteId: string | null; kullanici: string | null; neden: string | null }
export interface PlatformKullaniciDetayi extends PlatformKullaniciSatir { izler: PlatformIzSatiri[] }

export async function platformKullaniciDetay(id: string): Promise<PlatformKullaniciDetayi | null> {
  const k = await db.kullanici.findUnique({ where: { id }, ...SATIR_SECIM });
  if (!k) return null;
  const [site, plat] = await Promise.all([
    db.denetimIzi.findMany({ where: { tablo: "Kullanici", kayitId: id }, orderBy: { zaman: "desc" }, take: 20 }),
    db.platformIzi.findMany({ where: { OR: [{ sonraki: { contains: id } }, { onceki: { contains: id } }] }, orderBy: { zaman: "desc" }, take: 20 }),
  ]);
  const izler: PlatformIzSatiri[] = [
    ...site.map((x) => ({ zaman: x.zaman.toISOString(), kaynak: "SITE" as const, eylem: x.islem, siteId: x.siteId, kullanici: x.kullanici, neden: x.neden })),
    ...plat.map((x) => ({ zaman: x.zaman.toISOString(), kaynak: "PLATFORM" as const, eylem: x.eylem, siteId: x.hedefSiteId, kullanici: null, neden: x.neden })),
  ].sort((a, b) => (a.zaman < b.zaman ? 1 : -1)).slice(0, 20);
  return { ...satirYap(k), izler };
}

// ------------------------------------------------------------------ iz + kurallar

async function adminAdi(tx: Prisma.TransactionClient, adminId: string): Promise<string> {
  const a = await tx.kullanici.findUnique({ where: { id: adminId }, select: { ad: true, platformYonetici: { select: { aktif: true } } } });
  if (!a?.platformYonetici?.aktif) hata("Platform yöneticisi bulunamadı.");
  return `Platform: ${a!.ad}`;
}

/** PlatformIzi + her ilgili siteye DenetimIzi (kullanıcı adı "Platform: <ad>", kullaniciId = admin). Şifre/özet YAZILMAZ. */
async function izYaz(tx: Prisma.TransactionClient, adminId: string, eylem: string, kullaniciId: string, siteIdler: string[], once: unknown, sonra: unknown, neden: string) {
  const etiket = await adminAdi(tx, adminId);
  const sonJson = JSON.stringify({ kullaniciId, ...(sonra as object) }), onceJson = once == null ? null : JSON.stringify({ kullaniciId, ...(once as object) });
  const siteler = [...new Set(siteIdler)];
  await tx.platformIzi.create({ data: { platformKullaniciId: adminId, eylem, hedefSiteId: siteler.length === 1 ? siteler[0]! : null, neden, onceki: onceJson, sonraki: sonJson } });
  for (const siteId of siteler) await tx.denetimIzi.create({ data: { siteId, tablo: "Kullanici", kayitId: kullaniciId, islem: eylem, kullanici: etiket, kullaniciId: adminId, onceki: onceJson, sonraki: sonJson, neden } });
}

/** Bu işlemle (kullanıcı, site) için YONETICI kalmıyorsa ve sitede başka aktif yönetici yoksa site adını döner. */
async function sonYoneticiSiteleri(tx: Prisma.TransactionClient, kullaniciId: string, siteIdler: string[]): Promise<string[]> {
  const sonuc: string[] = [];
  for (const siteId of new Set(siteIdler)) {
    const digerleri = await tx.kullanici.count({ where: { id: { not: kullaniciId }, aktif: true, roller: { some: { siteId, rol: "YONETICI" } } } });
    if (digerleri === 0) sonuc.push((await tx.site.findUnique({ where: { id: siteId }, select: { ad: true } }))?.ad ?? siteId);
  }
  return sonuc;
}
async function sonYoneticiKontrol(tx: Prisma.TransactionClient, kullaniciId: string, siteIdler: string[], zorla?: boolean) {
  if (zorla || !siteIdler.length) return;
  const s = await sonYoneticiSiteleri(tx, kullaniciId, siteIdler);
  if (s.length) throw new SonYoneticiUyarisi(s);
}

async function rolGetir(tx: Prisma.TransactionClient, rolId: string) {
  const r = await tx.kullaniciRol.findUnique({ where: { id: rolId }, include: { kullanici: { select: { id: true, aktif: true } } } });
  if (!r) return hata("Rol kaydı bulunamadı.");
  if (r!.rol === "SAKIN") hata("Sakin rolü buradan değiştirilemez (daireye bağlı; davet akışı).");
  return r!;
}
async function siteVarMi(tx: Prisma.TransactionClient, siteId: string) {
  if (!(await tx.site.findUnique({ where: { id: siteId }, select: { id: true } }))) hata("Site bulunamadı.");
}
async function kullaniciGetir(tx: Prisma.TransactionClient, id: string) {
  const k = await tx.kullanici.findUnique({ where: { id }, include: { roller: true, platformYonetici: { select: { id: true } } } });
  if (!k) return hata("Kullanıcı bulunamadı.");
  return k!;
}

// ------------------------------------------------------------------ eylemler

export async function rolEkle(adminId: string, g: { kullaniciId: string; siteId: string; rol: string } & IslemSecenek) {
  return sarmala(() => db.$transaction(async (tx) => {
    const rol = rolDogrula(g.rol), neden = nedenOpsiyonel(g.neden);
    const k = await kullaniciGetir(tx, g.kullaniciId); await siteVarMi(tx, g.siteId);
    if (k.roller.some((r) => r.siteId === g.siteId && r.rol === rol)) hata("Kullanıcının bu sitede zaten bu rolü var.");
    const y = await tx.kullaniciRol.create({ data: { kullaniciId: k.id, siteId: g.siteId, rol } });
    await izYaz(tx, adminId, "PLATFORM_ROL_EKLE", k.id, [g.siteId], null, { rolId: y.id, rol }, neden);
    return { rolId: y.id };
  }));
}

export async function rolKaldir(adminId: string, g: { rolId: string } & IslemSecenek) {
  return sarmala(() => db.$transaction(async (tx) => {
    const neden = nedenOpsiyonel(g.neden), r = await rolGetir(tx, g.rolId);
    if (r.rol === "YONETICI") await sonYoneticiKontrol(tx, r.kullaniciId, [r.siteId], g.zorla);
    await tx.kullaniciRol.delete({ where: { id: r.id } });
    await izYaz(tx, adminId, "PLATFORM_ROL_KALDIR", r.kullaniciId, [r.siteId], { rol: r.rol }, { rol: null }, neden);
  }));
}

export async function rolDegistir(adminId: string, g: { rolId: string; yeniRol: string } & IslemSecenek) {
  return sarmala(() => db.$transaction(async (tx) => {
    const yeni = rolDogrula(g.yeniRol), neden = nedenOpsiyonel(g.neden), r = await rolGetir(tx, g.rolId);
    if (r.rol === yeni) hata("Rol zaten bu.");
    if (await tx.kullaniciRol.findUnique({ where: { kullaniciId_siteId_rol: { kullaniciId: r.kullaniciId, siteId: r.siteId, rol: yeni } } })) hata("Kullanıcının bu sitede zaten bu rolü var.");
    if (r.rol === "YONETICI") await sonYoneticiKontrol(tx, r.kullaniciId, [r.siteId], g.zorla);
    await tx.kullaniciRol.update({ where: { id: r.id }, data: { rol: yeni } });
    await izYaz(tx, adminId, "PLATFORM_ROL_DEGISTIR", r.kullaniciId, [r.siteId], { rol: r.rol }, { rol: yeni }, neden);
  }));
}

/** Rolü hedef siteye taşır (aynı kayıt, siteId değişir). Hedef sitede kullanıcının herhangi bir rolü varsa HATA. Kaynak sitede son yönetici ise uyarı. */
export async function siteyeTasi(adminId: string, g: { rolId: string; hedefSiteId: string } & IslemSecenek) {
  return sarmala(() => db.$transaction(async (tx) => {
    const neden = nedenOpsiyonel(g.neden), r = await rolGetir(tx, g.rolId);
    await siteVarMi(tx, g.hedefSiteId);
    if (r.siteId === g.hedefSiteId) hata("Rol zaten bu sitede.");
    if ((await tx.kullaniciRol.count({ where: { kullaniciId: r.kullaniciId, siteId: g.hedefSiteId } })) > 0) hata("Kullanıcının hedef sitede zaten bir rolü var.");
    if (r.rol === "YONETICI") await sonYoneticiKontrol(tx, r.kullaniciId, [r.siteId], g.zorla);
    await tx.kullaniciRol.update({ where: { id: r.id }, data: { siteId: g.hedefSiteId } });
    // Kaynak sitedeki kişi bazlı izin kayıtları (KullaniciIzin) taşınmaz; kaynak sitede kalır (denetim geçmişi).
    await izYaz(tx, adminId, "PLATFORM_SITEYE_TASI", r.kullaniciId, [r.siteId, g.hedefSiteId], { siteId: r.siteId, rol: r.rol }, { siteId: g.hedefSiteId, rol: r.rol }, neden);
  }));
}

export async function geciciSifreBelirle(adminId: string, g: { kullaniciId: string; sifre: string } & IslemSecenek) {
  return sarmala(() => db.$transaction(async (tx) => {
    const neden = nedenOpsiyonel(g.neden), h = sifreKuraliHatasi(g.sifre ?? "", 8);
    if (h) hata(h);
    const k = await kullaniciGetir(tx, g.kullaniciId);
    if (k.platformYonetici) hata("Platform yöneticisi hesabının şifresi buradan değiştirilemez.");
    const o = await sifreOzetle(g.sifre);
    await tx.kullanici.update({ where: { id: k.id }, data: { sifreOzeti: o.ozet, sifreTuzu: o.tuz, sifreDegistirmeli: true } });
    await izYaz(tx, adminId, "PLATFORM_GECICI_SIFRE", k.id, k.roller.map((r) => r.siteId), { sifreVar: !!k.sifreOzeti }, { gecici: true }, neden); // şifre/özet YOK
  }));
}

export async function aktiflik(adminId: string, g: { kullaniciId: string; aktif: boolean } & IslemSecenek) {
  return sarmala(() => db.$transaction(async (tx) => {
    const neden = nedenOpsiyonel(g.neden), k = await kullaniciGetir(tx, g.kullaniciId);
    if (k.platformYonetici) hata("Platform yöneticisi hesabı buradan pasifleştirilemez.");
    if (k.aktif === g.aktif) return;
    if (!g.aktif) await sonYoneticiKontrol(tx, k.id, k.roller.filter((r) => r.rol === "YONETICI").map((r) => r.siteId), g.zorla);
    await tx.kullanici.update({ where: { id: k.id }, data: { aktif: g.aktif } });
    await izYaz(tx, adminId, g.aktif ? "PLATFORM_AKTIFLESTIR" : "PLATFORM_PASIFLESTIR", k.id, k.roller.map((r) => r.siteId), { aktif: k.aktif }, { aktif: g.aktif }, neden);
  }));
}

/** Telefon kayıtlıysa yeni kullanıcı AÇMAZ: mevcut kullanıcıya siteye rol ekler (şifre/ad değişmez; durum "mevcut"). Yoksa yeni açar (geçici şifre zorunlu). */
export async function kullaniciOlustur(adminId: string, g: { ad: string; telefon: string; eposta?: string; siteId: string; rol: string; geciciSifre: string } & IslemSecenek): Promise<{ kullaniciId: string; durum: "yeni" | "mevcut" }> {
  return sarmala(() => db.$transaction(async (tx) => {
    const rol = rolDogrula(g.rol), neden = nedenOpsiyonel(g.neden), tel = telefonDogrula(g.telefon);
    await siteVarMi(tx, g.siteId);
    const mevcut = await tx.kullanici.findUnique({ where: { telefon: tel }, include: { roller: true } });
    if (mevcut) {
      if (mevcut.roller.some((r) => r.siteId === g.siteId && r.rol === rol)) hata("Kullanıcının bu sitede zaten bu rolü var.");
      const y = await tx.kullaniciRol.create({ data: { kullaniciId: mevcut.id, siteId: g.siteId, rol } });
      await izYaz(tx, adminId, "PLATFORM_ROL_EKLE", mevcut.id, [g.siteId], null, { rolId: y.id, rol, mevcutKullanici: true }, neden);
      return { kullaniciId: mevcut.id, durum: "mevcut" as const };
    }
    const ad = adDogrula(g.ad), eposta = epostaDogrula(g.eposta);
    const gi = girisBilgisiDogrula(undefined, g.geciciSifre);
    if (!gi.geciciSifre) hata("Geçici şifre yazın (en az 8 karakter, harf ve rakam).");
    const k = await kullaniciKaydiYaz(tx, { siteId: g.siteId, ad, telefon: tel, eposta, rol, sifre: gi.geciciSifre, gecici: true });
    await izYaz(tx, adminId, "PLATFORM_KULLANICI_OLUSTUR", k.id, [g.siteId], null, { rol, gecici: true }, neden);
    return { kullaniciId: k.id, durum: "yeni" as const };
  }));
}

export { ATANABILIR_ROLLER };
