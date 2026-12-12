"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { SITE_ADI } from "@/lib/veri/daireler";
import { demoModuAcik, oturumGetir, oturumYenile, yetkiliSiteler } from "@/lib/oturum";
import { SITE_COOKIE } from "@/lib/veri/site-secim";
import { tumunuDogrula, type KurulumGirdi, type KurulumSonuc } from "@/lib/veri/kurulum-tipler";
import { siteKurCekirdek } from "@/lib/veri/kurulum-cekirdek";
import { bugun } from "@/lib/bugun";
import { kurulumDogrula as kurulumDogrulaSaf, type KurulumDogrulamaSonucu, type KurulumDurumu, type KurulumV2Sonuc, type TaslakKaydetSonuc, type TaslakOkuSonuc, type TaslakSilSonuc } from "@/lib/veri/kurulum-v2-tipler";
import { taslakKaydetCekirdek, taslakOkuCekirdek, taslakSilCekirdek } from "@/lib/veri/kurulum-taslak";
import { siteKurV2Cekirdek } from "@/lib/veri/kurulum-v2";
import { dosyaDoldurCekirdek, type DosyaDoldurSonuc } from "@/lib/veri/kurulum-dosya";
import { FinansHatasi } from "@/lib/veri/finans-ortak";

/** Yeni site kurar. Kalevar Demo Sitesi'ne dokunmaz. Girdi sunucuda yeniden doğrulanır. */
export async function siteKur(g: KurulumGirdi): Promise<KurulumSonuc> {
  try {
    // V2-09: oturum varsa yalnız YONETICI (ya da henüz hiç rolü olmayan) kullanıcı site kurabilir; denetçi/kurul/sakin kuramaz.
    const o = await oturumGetir();
    if (o && o.roller.length && !o.roller.some((r) => r.rol === "YONETICI")) return { tamam: false, mesaj: "Bu rol yeni site kuramaz." };
    const hatalar = tumunuDogrula(g);
    const ilk = Object.values(hatalar)[0];
    if (ilk) return { tamam: false, mesaj: ilk };

    const ad = g.siteAdi.trim();
    if (ad.toLocaleLowerCase("tr") === SITE_ADI.toLocaleLowerCase("tr")) return { tamam: false, mesaj: "Bu ad demo siteye ait. Kendi sitenizin adını yazın." };
    // B5: yalnız KENDİ siteleri içinde aynı ad reddedilir (başka müşterinin aynı adlı sitesi engel değildir; ad benzersiz anahtar değil).
    // Oturumsuz DEMO yolunda kurucu yoksa eski davranış: demo ortamında aynı ad tekrar kurulmaz.
    const kendiSiteIdleri = o ? o.roller.filter((r) => r.rol === "YONETICI").map((r) => r.siteId) : null;
    const var_ = await db.site.findFirst({ where: kendiSiteIdleri ? { ad, id: { in: kendiSiteIdleri } } : { ad }, select: { id: true } });
    if (var_) return { tamam: false, mesaj: `“${ad}” adında bir siteniz zaten var. Başka bir ad yazın ya da site seçiciden onu seçin.` };
    // ONAY-44: kullanıcının zaten bir sitesi varsa bu EK sitedir: denemesiz, ödeme bekler (salt-okunur) açılır.
    const ekSite = !!o && o.roller.some((r) => r.rol === "YONETICI");

    const sonuc = await db.$transaction(async (tx) => {
      // Kurucu kullanıcı = YONETICI. Oturum yoksa (DEMO) demo yöneticiye bağlanır; böylece giriş yapınca site görünür.
      const kurucu = o ? { id: o.kullaniciId } : demoModuAcik() ? await tx.kullanici.findUnique({ where: { telefon: "05550000001" }, select: { id: true } }) : null;
      return siteKurCekirdek(tx, g, kurucu?.id ?? null, o?.ad ?? "Demo yönetici", ekSite ? "Kurulum sihirbazı (ek site)" : "Kurulum sihirbazı", ekSite ? { abonelik: "EK_SITE" } : {});
    }, { timeout: 60_000, maxWait: 10_000 });

    (await cookies()).set(SITE_COOKIE, sonuc.siteId, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
    await oturumYenile(); // jetondaki rol listesine yeni site girsin
    revalidatePath("/", "layout");
    return { tamam: true, ...sonuc, ekSite };
  } catch {
    return { tamam: false, mesaj: "Site oluşturulamadı; hiçbir kayıt eklenmedi. Lütfen bilgileri kontrol edip yeniden deneyin." };
  }
}

/** Site seçici: id = yeni site; null = demo siteye dön. */
export async function siteSec(id: string | null): Promise<void> {
  const c = await cookies();
  const izinli = new Set((await yetkiliSiteler()).map((x) => x.id));
  if (id && izinli.has(id) && (await db.site.findUnique({ where: { id }, select: { id: true } }))) c.set(SITE_COOKIE, id, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  else c.delete(SITE_COOKIE);
  revalidatePath("/", "layout");
}


// =====================================================================================================================
// KR-2: Kurulum v2 (tek tablo). Tüm eylemler oturumlu kullanıcı içindir; taslak yalnız KENDİ kullanıcısının taslağıdır.
// =====================================================================================================================

/** Taslak/dosya eylemleri için kimlik: oturum zorunlu; rolü olup YONETICI olmayan kullanıcı kurulum yapamaz. */
async function kurucuKimligi(): Promise<{ kullaniciId: string } | { mesaj: string }> {
  const o = await oturumGetir();
  if (!o) return { mesaj: "Oturum gerekli: lütfen giriş yapın." };
  if (o.roller.length && !o.roller.some((r) => r.rol === "YONETICI")) return { mesaj: "Bu rol yeni site kuramaz." };
  return { kullaniciId: o.kullaniciId };
}

/** Kayıtlı taslağı getirir. 30 günden eski ya da sürümü uyumsuz taslak burada silinir ({var:false, silindi}). Oturum yoksa {var:false}. */
export async function taslakGetir(): Promise<TaslakOkuSonuc> {
  const k = await kurucuKimligi();
  if ("mesaj" in k) return { var: false };
  return taslakOkuCekirdek(k.kullaniciId);
}

/** Taslağı kaydeder (istemci debounce eder: ~800 ms + hücre çıkışı). en çok 1 MB / 2.000 satır. beklenenGuncellendi verilirse çakışma denetlenir. */
export async function taslakKaydet(girdi: { adim: number; veri: KurulumDurumu | Record<string, unknown>; beklenenGuncellendi?: string; zorla?: boolean }): Promise<TaslakKaydetSonuc> {
  const k = await kurucuKimligi();
  if ("mesaj" in k) return { tamam: false, mesaj: k.mesaj };
  try { return await taslakKaydetCekirdek(k.kullaniciId, girdi); } catch (e) { console.error("[taslakKaydet]", e); return { tamam: false, mesaj: "Taslak kaydedilemedi; tekrar denenecek." }; }
}

/** Taslağı fiziksel siler ("Taslağı sil, baştan başla"). */
export async function taslakSil(): Promise<TaslakSilSonuc> {
  const k = await kurucuKimligi();
  if ("mesaj" in k) return { tamam: false, mesaj: k.mesaj };
  try { return await taslakSilCekirdek(k.kullaniciId); } catch (e) { console.error("[taslakSil]", e); return { tamam: false, mesaj: "Taslak silinemedi." }; }
}

/** Sunucu tarafı tam doğrulama (istemci ile aynı saf fonksiyon). Kayıt yazmaz. */
export async function kurulumDogrula(durum: KurulumDurumu): Promise<KurulumDogrulamaSonucu> {
  return kurulumDogrulaSaf(durum, bugun());
}

/**
 * "Excel dosyasından doldur": FormData alanları  dosya (File, .xlsx/.csv ≤5 MB) · blokAdlari (JSON string[], isteğe bağlı) · sayfa (0 tabanlı, isteğe bağlı).
 * Site KURMAZ, DB'ye YAZMAZ, dosyayı SAKLAMAZ; yalnız tablo satırlarını + uyarı/hata metinlerini döner.
 */
export async function kurulumDosyaDoldur(fd: FormData): Promise<({ tamam: true } & DosyaDoldurSonuc) | { tamam: false; mesaj: string }> {
  const k = await kurucuKimligi();
  if ("mesaj" in k) return { tamam: false, mesaj: k.mesaj };
  try {
    const dosya = fd.get("dosya");
    if (!(dosya instanceof File)) return { tamam: false, mesaj: "Dosya seçilmedi." };
    let blokAdlari: string[] | undefined;
    const ham = fd.get("blokAdlari");
    if (typeof ham === "string" && ham) {
      try { const j = JSON.parse(ham); if (Array.isArray(j)) blokAdlari = j.filter((x): x is string => typeof x === "string"); } catch { return { tamam: false, mesaj: "Blok listesi okunamadı." }; }
    }
    const sayfa = fd.get("sayfa") ? Number(fd.get("sayfa")) : undefined;
    return { tamam: true, ...(await dosyaDoldurCekirdek(Buffer.from(await dosya.arrayBuffer()), dosya.name, { blokAdlari, sayfa })) };
  } catch (e) {
    if (e instanceof FinansHatasi || e instanceof Error) return { tamam: false, mesaj: e.message };
    return { tamam: false, mesaj: "Dosya okunamadı." };
  }
}

const kuruluyor = new Set<string>(); // çift tıklama koruması (aynı kullanıcı için tek işlem)

/**
 * Tek $transaction: Site + bloklar + daireler + kişiler + aidat ayarı + TEK açılış fişi + yönetici rolü + denetim izi; başarıda taslak silinir.
 * Herhangi bir hata = hiçbir kayıt (taslak durur). Sunucu her zaman yeniden doğrular (UI atlatılsa da reddeder).
 */
export async function siteKurV2(durum: KurulumDurumu): Promise<KurulumV2Sonuc> {
  const o = await oturumGetir();
  const anahtar = o?.kullaniciId ?? "demo";
  if (kuruluyor.has(anahtar)) return { tamam: false, mesaj: "Kurulum zaten sürüyor; lütfen bekleyin." };
  kuruluyor.add(anahtar);
  try {
    if (o && o.roller.length && !o.roller.some((r) => r.rol === "YONETICI")) return { tamam: false, mesaj: "Bu rol yeni site kuramaz." };
    const dogrulama = kurulumDogrulaSaf(durum, bugun());
    if (!dogrulama.gecerli) return { tamam: false, mesaj: dogrulama.ilkHata ?? "Kurulum bilgileri geçersiz.", dogrulama };

    const ad = durum.site.ad.trim();
    if (ad.toLocaleLowerCase("tr") === SITE_ADI.toLocaleLowerCase("tr")) return { tamam: false, mesaj: "Bu ad demo siteye ait. Kendi sitenizin adını yazın." };
    const kendiSiteIdleri = o ? o.roller.filter((r) => r.rol === "YONETICI").map((r) => r.siteId) : null;
    const var_ = await db.site.findFirst({ where: kendiSiteIdleri ? { ad, id: { in: kendiSiteIdleri } } : { ad }, select: { id: true } });
    if (var_) return { tamam: false, mesaj: `“${ad}” adında bir siteniz zaten var. Başka bir ad yazın ya da site seçiciden onu seçin.` };
    const ekSite = !!o && o.roller.some((r) => r.rol === "YONETICI");

    const ozet = await db.$transaction(async (tx) => {
      const kurucu = o ? { id: o.kullaniciId } : demoModuAcik() ? await tx.kullanici.findUnique({ where: { telefon: "05550000001" }, select: { id: true } }) : null;
      const r = await siteKurV2Cekirdek(tx, durum, bugun(), kurucu?.id ?? null, o?.ad ?? "Demo yönetici", ekSite ? "Kurulum tablosu (ek site)" : "Kurulum tablosu", ekSite ? { abonelik: "EK_SITE" } : {});
      if (o) await tx.kurulumTaslagi.deleteMany({ where: { kullaniciId: o.kullaniciId } }); // başarıda taslak HEMEN silinir; hata olursa tx geri alınır, taslak durur
      return r;
    }, { timeout: 60_000, maxWait: 10_000 });

    (await cookies()).set(SITE_COOKIE, ozet.siteId, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
    await oturumYenile();
    revalidatePath("/", "layout");
    return { tamam: true, ekSite, ...ozet };
  } catch (e) {
    console.error("[siteKurV2]", e instanceof Error ? e.message : e);
    return { tamam: false, mesaj: "Site oluşturulamadı; hiçbir kayıt eklenmedi. Lütfen bilgileri kontrol edip yeniden deneyin." };
  } finally {
    kuruluyor.delete(anahtar);
  }
}
