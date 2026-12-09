// V2-09: giriş (telefon + tek kullanımlık kod), imzalı httpOnly cookie oturumu, aktif site, rol yetkileri.
// SMS YOK: DEMO_MODE açıkken kod ekranda gösterilmek üzere döner; kapalıyken (pilot) kodu yönetici `pnpm pilot:kod` ile üretir ve elle iletir.
// Yalnızca sunucuda içe aktarın. Oturum yoksa ve DEMO_MODE açıksa istek "demo yönetici" (Kalevar) sayılır.
import { randomInt } from "node:crypto";
import { daireKodu, kodNorm } from "@/lib/daire-kod";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { telefonNormallestir } from "@/lib/telefon";
import { yazmaKilidiMesaji } from "@/lib/abonelik-kilit";
import { ODEME_YOLU } from "@/lib/abonelik";
import { DESTEK_COOKIE, destekCerezleriGecerli, PLATFORM_COOKIE } from "@/lib/platform/cerez";
import { destekBaglami, type DestekBaglami } from "@/lib/platform/destek";
import {
  OTURUM_COOKIE, OTURUM_EPOSTA_SURESI_MS, OTURUM_SURESI_MS, ROL_ADI, SITE_COOKIE, aktifRolSec, demoModuAcik, hmacHex, jetonDogrula, jetonImzala,
  type Jeton, type Rol, type RolKaydi,
} from "@/lib/oturum-imza";

export { OTURUM_COOKIE, SITE_COOKIE, ROL_ADI, demoModuAcik };
export type { Rol };

export const DEMO_SITE_ADI = "Kalevar Demo Sitesi";
const KOD_OMRU_MS = 5 * 60 * 1000;
const KOD_LIMIT_10DK = 5; // aynı telefona 10 dk'da en çok 5 kod
const DENEME_SINIRI = 5;

export class YetkiHatasi extends Error {}
export class OturumHatasi extends Error {}

export interface OturumRol { siteId: string; siteAd: string; rol: Rol; daireId: string | null; daireKod: string | null }
export interface Oturum { kullaniciId: string; ad: string; telefon: string | null; roller: OturumRol[]; /** SG-1: geçici şifre verildi; /hesap/sifre'ye zorlanır. */ sifreDegistirmeli: boolean }
export interface AktifBaglam { oturum: Oturum | null; siteId: string; roller: Rol[]; daireKod: string | null; demoYonetici: boolean; /** PL-K1: platform yöneticisi destek modunda (UI şerit gösterir). Normal oturumda false. */ destekModu: boolean }

export { telefonNormallestir };

/** SK-1: istek, sakin sayfasının "?onizleme=1" önizlemesinden mi geliyor (server action Referer başlığı). */
async function onizlemeIstegiMi(): Promise<boolean> {
  try { const r = (await headers()).get("referer"); return !!r && /[?&]onizleme=1(&|#|$)/.test(r); } catch { return false; }
}

async function cerezler() {
  try { return await cookies(); } catch { return null; } // istek dışı (script/test) -> çerez yok
}

// ---------------------------------------------------------------- giriş kodu

export type KodGonderSonuc = { ok: true; demoKod?: string; sonGecerlilik: string } | { ok: false; hata: string };

/** DEMO: kod yanıtta (ekranda gösterilmek üzere) döner; gerçek SMS gönderilmez. */
export async function kodGonder(telefon: string): Promise<KodGonderSonuc> {
  const t = telefonNormallestir(telefon);
  if (!t) return { ok: false, hata: "Telefon numarası geçersiz (örn. 0555 000 00 01)." };
  if (!demoModuAcik()) {
    // PIL-A pilot girişi: SMS YOK. Kod yönetici tarafından `pnpm pilot:kod <telefon>` ile üretilip elle iletilir.
    // Numaranın kayıtlı olup olmadığı sızdırılmaz (hep aynı yanıt); kod adımında doğrulanır.
    return { ok: true, sonGecerlilik: new Date(Date.now() + KOD_OMRU_MS).toISOString() };
  }
  const k = await db.kullanici.findUnique({ where: { telefon: t } });
  if (!k || !k.aktif) return { ok: false, hata: "Bu telefona kayıtlı aktif bir kullanıcı yok." };
  const simdi = new Date();
  const son10 = await db.girisKodu.count({ where: { telefon: t, olusturma: { gt: new Date(simdi.getTime() - 10 * 60_000) } } });
  if (son10 >= KOD_LIMIT_10DK) return { ok: false, hata: "Çok fazla kod istendi. Birkaç dakika sonra yeniden deneyin." };
  await db.girisKodu.updateMany({ where: { telefon: t, kullanildi: false }, data: { kullanildi: true } }); // eski kodlar düşer
  const kod = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const sonGecerlilik = new Date(simdi.getTime() + KOD_OMRU_MS);
  await db.girisKodu.create({ data: { telefon: t, kodHash: await hmacHex(`kod:${t}:${kod}`), sonGecerlilik } });
  return { ok: true, demoKod: kod, sonGecerlilik: sonGecerlilik.toISOString() };
}

export type KodDogrulaSonuc = { ok: true; kullanici: { id: string; ad: string }; yonlendir: string } | { ok: false; hata: string };

async function jetonUret(kullaniciId: string, eposta = false): Promise<{ jeton: Jeton; ad: string } | null> {
  const k = await db.kullanici.findUnique({
    where: { id: kullaniciId },
    include: { roller: { include: { site: { select: { ad: true } }, daire: { include: { blok: true } } } } },
  });
  if (!k || !k.aktif) return null;
  const r: RolKaydi[] = k.roller.map((x) => ({ s: x.siteId, r: x.rol as Rol, d: x.daire ? `${daireKodu(x.daire.blok.ad, x.daire.no)}` : null }));
  return { jeton: { k: k.id, a: k.ad, e: Date.now() + (eposta ? OTURUM_EPOSTA_SURESI_MS : OTURUM_SURESI_MS), r, ...(eposta ? { m: "E" as const } : {}) }, ad: k.ad };
}

async function cerezYaz(jeton: Jeton): Promise<void> {
  const c = await cerezler();
  if (!c) return;
  c.set(OTURUM_COOKIE, await jetonImzala(jeton), { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: Math.floor((jeton.m === "E" ? OTURUM_EPOSTA_SURESI_MS : OTURUM_SURESI_MS) / 1000) });
  const sec = aktifRolSec(jeton.r, c.get(SITE_COOKIE)?.value);
  if (sec && c.get(SITE_COOKIE)?.value !== sec.siteId) c.set(SITE_COOKIE, sec.siteId, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
}

export async function kodDogrula(telefon: string, kod: string): Promise<KodDogrulaSonuc> {
  const t = telefonNormallestir(telefon);
  const hataMsg = "Kod hatalı ya da süresi dolmuş.";
  if (!t || !/^\d{6}$/.test(String(kod ?? "").trim())) return { ok: false, hata: hataMsg };
  const kayit = await db.girisKodu.findFirst({ where: { telefon: t, kullanildi: false }, orderBy: { olusturma: "desc" } });
  if (!kayit || kayit.sonGecerlilik.getTime() < Date.now()) return { ok: false, hata: hataMsg };
  if (kayit.deneme >= DENEME_SINIRI) {
    await db.girisKodu.update({ where: { id: kayit.id }, data: { kullanildi: true } });
    return { ok: false, hata: "Çok fazla hatalı deneme. Yeni kod isteyin." };
  }
  const dogru = (await hmacHex(`kod:${t}:${String(kod).trim()}`)) === kayit.kodHash; // özetler sabit uzunlukta; kaba kuvvet deneme sayacıyla sınırlı
  if (!dogru) {
    await db.girisKodu.update({ where: { id: kayit.id }, data: { deneme: { increment: 1 } } });
    return { ok: false, hata: hataMsg };
  }
  await db.girisKodu.update({ where: { id: kayit.id }, data: { kullanildi: true } });
  const k = await db.kullanici.findUnique({ where: { telefon: t } });
  const j = k ? await jetonUret(k.id) : null;
  if (!k || !j) return { ok: false, hata: "Kullanıcı pasif ya da bulunamadı." };
  await cerezYaz(j.jeton);
  const ilk = j.jeton.r[0];
  const { ilkSayfa } = await import("@/lib/oturum-imza");
  return { ok: true, kullanici: { id: k.id, ad: k.ad }, yonlendir: ilk ? ilkSayfa(ilk.r, ilk.d) : "/panel" };
}

/**
 * Ticari sürüm B2: kimliği (e-posta+şifre) doğrulanmış kullanıcı için oturum çerezini yazar (kayit/giris route'ları çağırır).
 * Sitesi yoksa (yeni kayıt) yonlendir = "/kurulum" (siteVar=false); varsa ilk rolün ilk sayfası.
 */
export async function oturumAc(kullaniciId: string): Promise<{ yonlendir: string; siteVar: boolean } | null> {
  const j = await jetonUret(kullaniciId, true); // B5: e-posta oturumu 12 saat kayan
  if (!j) return null;
  await cerezYaz(j.jeton);
  const { ilkSayfa } = await import("@/lib/oturum-imza");
  const ilk = j.jeton.r[0];
  return ilk ? { yonlendir: ilkSayfa(ilk.r, ilk.d), siteVar: true } : { yonlendir: "/kurulum", siteVar: false };
}

/** Rol/site değişince (örn. yeni site kurulumu) çerezdeki rol listesini tazeler. */
export async function oturumYenile(): Promise<void> {
  const c = await cerezler();
  const j = await jetonDogrula(c?.get(OTURUM_COOKIE)?.value);
  if (!j) return;
  const y = await jetonUret(j.k, j.m === "E"); // oturum türü (süre) korunur
  if (y) await cerezYaz(y.jeton);
}

export async function cikis(): Promise<void> {
  const c = await cerezler();
  c?.delete(OTURUM_COOKIE);
}

// ---------------------------------------------------------------- oturum + aktif site

/** Geçerli oturum (imza + DB'de aktif kullanıcı + güncel roller). Yoksa null. */
/** PL-K1: destek modu için sentetik oturum (kimlik = platform yöneticisi, etiket "Platform: <ad>", yalnız hedef sitede YONETICI). */
const destekOturumu = (d: DestekBaglami): Oturum => ({ kullaniciId: d.adminId, ad: d.etiket, telefon: null, sifreDegistirmeli: false, roller: [{ siteId: d.siteId, siteAd: d.siteAd, rol: "YONETICI", daireId: null, daireKod: null }] });

export async function oturumGetir(): Promise<Oturum | null> {
  const destek = await destekBaglami(); // PL-K1: geçerli platform + destek çerezi birlikte yoksa null (normal akış değişmez)
  if (destek) return destekOturumu(destek);
  const c = await cerezler();
  const j = await jetonDogrula(c?.get(OTURUM_COOKIE)?.value);
  if (!j) return null;
  const k = await db.kullanici.findUnique({
    where: { id: j.k },
    include: { roller: { include: { site: { select: { ad: true } }, daire: { include: { blok: true } } } } },
  });
  if (!k || !k.aktif) return null;
  return {
    kullaniciId: k.id, ad: k.ad, telefon: k.telefon, sifreDegistirmeli: k.sifreDegistirmeli,
    roller: k.roller.map((x) => ({ siteId: x.siteId, siteAd: x.site.ad, rol: x.rol as Rol, daireId: x.daireId, daireKod: x.daire ? `${daireKodu(x.daire.blok.ad, x.daire.no)}` : null })),
  };
}

async function demoSiteId(): Promise<string> {
  const s = (await db.site.findFirst({ where: { ad: DEMO_SITE_ADI }, select: { id: true } })) ?? (await db.site.findFirst({ orderBy: { olusturma: "asc" }, select: { id: true } }));
  if (!s) throw new OturumHatasi("Site bulunamadı (seed çalıştırın).");
  return s.id;
}

/** Aktif site + bu sitedeki roller. Oturum yoksa: DEMO_MODE açıkken Kalevar (ya da geçerli site çerezi) + demo yönetici; kapalıyken OturumHatasi. */
export async function aktifBaglam(): Promise<AktifBaglam> {
  const destek = await destekBaglami();
  if (destek) return { oturum: destekOturumu(destek), siteId: destek.siteId, roller: ["YONETICI"], daireKod: null, demoYonetici: false, destekModu: true };
  const c = await cerezler();
  const sc = c?.get(SITE_COOKIE)?.value;
  const o = await oturumGetir();
  if (o) {
    const sec = aktifRolSec(o.roller.map((r) => ({ s: r.siteId, r: r.rol })), sc);
    if (!sec) throw new YetkiHatasi("Hiçbir siteye yetkiniz yok.");
    const mine = o.roller.filter((r) => r.siteId === sec.siteId);
    return { oturum: o, siteId: sec.siteId, roller: mine.map((r) => r.rol), daireKod: mine.find((r) => r.rol === "SAKIN")?.daireKod ?? null, demoYonetici: false, destekModu: false };
  }
  if (!demoModuAcik()) throw new OturumHatasi("Giriş yapmanız gerekiyor.");
  const cookieSite = sc ? await db.site.findUnique({ where: { id: sc }, select: { id: true } }) : null;
  return { oturum: null, siteId: cookieSite?.id ?? (await demoSiteId()), roller: ["YONETICI"], daireKod: null, demoYonetici: true, destekModu: false };
}

/** Tüm lib/veri dosyalarının kullandığı TEK siteId kaynağı. */
export async function aktifSiteId(): Promise<string> {
  return (await aktifBaglam()).siteId;
}

/** Aktif kullanıcının yetkili olduğu siteler (oturum yoksa + DEMO: tüm siteler). */
export async function yetkiliSiteler(): Promise<{ id: string; ad: string; rol: Rol | null }[]> {
  const o = await oturumGetir();
  if (o) {
    const gor = new Map<string, { id: string; ad: string; rol: Rol | null }>();
    for (const r of o.roller) if (!gor.has(r.siteId)) gor.set(r.siteId, { id: r.siteId, ad: r.siteAd, rol: r.rol });
    return [...gor.values()];
  }
  if (!demoModuAcik()) return [];
  return (await db.site.findMany({ select: { id: true, ad: true }, orderBy: { olusturma: "asc" } })).map((s) => ({ ...s, rol: "YONETICI" as Rol }));
}

// ---------------------------------------------------------------- yetki

export const DENETCI_MESAJI = "Denetçi rolü değişiklik yapamaz";

/** İzin verilen rollerden birine sahip değilse YetkiHatasi fırlatır. Başarıda aktif bağlamı döner. */
export async function yetkiKontrol(izinli: Rol[]): Promise<AktifBaglam> {
  let b: AktifBaglam;
  try { b = await aktifBaglam(); } catch (e) {
    if (e instanceof OturumHatasi) throw new YetkiHatasi(e.message);
    throw e;
  }
  if (b.roller.some((r) => izinli.includes(r))) return b;
  if (b.roller.includes("DENETCI") && !izinli.includes("DENETCI") && izinli.includes("YONETICI")) throw new YetkiHatasi(DENETCI_MESAJI);
  throw new YetkiHatasi("Bu işlem için yetkiniz yok.");
}

/**
 * Ticari sürüm B3: YAZMA KİLİDİ (tek merkez). Aktif sitenin aboneliği salt-okunursa (SURESI_DOLDU / ASKIDA / IPTAL / ödemesi beklenen ek site)
 * YetkiHatasi (Türkçe mesaj) fırlatır; PILOT/AKTIF/DENEME(süresi içinde) geçer. Yazma kapıları (izinGerekli, yazmaYetkisi, sakinErisimi(yazma))
 * çağırır. Okuma ve dışa aktarım uçları ÇAĞIRMAZ (açık kalır).
 */
export async function yazmaKilidiKontrol(b: AktifBaglam): Promise<void> {
  const m = await yazmaKilidiMesaji(b.siteId);
  if (m) throw new YetkiHatasi(`Aboneliğiniz salt okunur; ödeme için ${ODEME_YOLU} sayfasına gidin. ${m}`);
}

/** Her yazma action'ının ilk satırı: yalnız YONETICI yazabilir (denetçi/kurul/sakin reddedilir). Abonelik salt-okunursa reddedilir (B3). */
export const yazmaYetkisi = async () => { const b = await yetkiKontrol(["YONETICI"]); await yazmaKilidiKontrol(b); return b; };
/** Okuma: yönetici + denetçi (kurul üyesi yalnız rapor/genel kurul, sakin yalnız kendi portalı). */
export const okumaYetkisi = () => yetkiKontrol(["YONETICI", "DENETCI", "KULLANICI"]);

/** Sakin portalı: sakin yalnız kendi dairesine; yönetici/denetçi (ve demo) her daireye bakabilir; kurul üyesi bakamaz. */
export async function sakinErisimi(daireKod: string, yazma = false): Promise<AktifBaglam> {
  const b = await yetkiKontrol(["YONETICI", "DENETCI", "SAKIN", "KULLANICI"]);
  if (yazma) { // SK-1: yönetici önizlemesi salt okunurdur; sakin yazması yalnız sakinin kendi dairesi (demo hariç: "sakin gibi gör" demosu)
    const kendi = !!b.daireKod && kodNorm(b.daireKod) === kodNorm(daireKod);
    if (await onizlemeIstegiMi() || (!kendi && !demoModuAcik())) {
      if (b.roller.includes("YONETICI") || kendi) await yazmaKilidiKontrol(b); // salt-okunur abonelik mesajı önceliklidir
      throw new YetkiHatasi("Önizleme salt okunurdur: sakin adına işlem yapılamaz.");
    }
  }
  if (b.roller.includes("YONETICI")) { if (yazma) await yazmaKilidiKontrol(b); return b; }
  if (b.roller.includes("DENETCI") || b.roller.includes("KULLANICI")) { // KULLANICI: okur, yazamaz (yazma izinle action'larda)
    if (yazma) throw new YetkiHatasi(DENETCI_MESAJI);
    return b;
  }
  if (!b.daireKod || kodNorm(b.daireKod) !== kodNorm(daireKod)) throw new YetkiHatasi("Yalnızca kendi dairenizin bilgilerine erişebilirsiniz.");
  if (yazma) await yazmaKilidiKontrol(b);
  return b;
}

/** Denetim izi için (db uzantısı kullanır): oturum yoksa null. DB'ye gitmez; yalnız imzalı jeton. */
export async function denetimKullanicisi(): Promise<{ id: string; ad: string } | null> {
  const c = await cerezler();
  const d = await destekCerezleriGecerli(c?.get(PLATFORM_COOKIE)?.value, c?.get(DESTEK_COOKIE)?.value); // PL-K1: destek modunda yazan = "Platform: <ad>"
  if (d) return { id: d.k, ad: `Platform: ${d.a}` };
  const j = await jetonDogrula(c?.get(OTURUM_COOKIE)?.value);
  return j ? { id: j.k, ad: j.a } : null;
}

/** Hata fırlatmayan biçim: yetki yoksa kullanıcıya gösterilecek mesaj, varsa null (sonuç nesnesi döndüren action'lar için). */
export async function yetkiMesaji(izinli: Rol[] = ["YONETICI"]): Promise<string | null> {
  try { await yetkiKontrol(izinli); return null; } catch (e) {
    if (e instanceof YetkiHatasi) return e.message;
    throw e;
  }
}

/** rol: menü rolü (MenuRol; KULLANICI için geçici olarak DENETCI menüsü — frontend KULLANICI menüsünü ekleyince gercekRol kullanılır). gercekRol: oturumdaki gerçek rol. */
export interface KullaniciGostergesi { giris: boolean; demo: boolean; ad: string; rol: Exclude<Rol, "KULLANICI">; gercekRol: Rol; rolAdi: string; siteId: string; siteAd: string; telefon: string | null; /** PL-K1 */ destekModu: boolean }

/** Sağ üst kullanıcı/rol göstergesi için tek çağrı. Oturum yoksa (DEMO): "Demo yönetici" olarak giris=false döner. */
export async function kullaniciGostergesi(): Promise<KullaniciGostergesi> {
  const b = await aktifBaglam();
  const site = await db.site.findUnique({ where: { id: b.siteId }, select: { ad: true } });
  const rol = (["YONETICI", "KULLANICI", "KURUL_UYESI", "DENETCI", "SAKIN"] as Rol[]).find((r) => b.roller.includes(r)) ?? "YONETICI";
  return { giris: !!b.oturum, demo: demoModuAcik(), ad: b.oturum?.ad ?? "Demo yönetici", rol: rol === "KULLANICI" ? "DENETCI" : rol, gercekRol: rol, rolAdi: ROL_ADI[rol], siteId: b.siteId, siteAd: site?.ad ?? "", telefon: b.oturum?.telefon ?? null, destekModu: b.destekModu };
}
