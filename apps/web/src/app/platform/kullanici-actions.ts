"use server";
// PL-K1: platform kullanıcı yönetimi + destek modu server action'ları. Her biri platformGerekli() ile başlar (oturum yoksa "Oturum geçersiz").
// Son yönetici uyarısı: { ok:false, uyari:true } döner; UI onay alırsa aynı çağrıyı zorla=true ile tekrarlar.
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { PlatformIslemHatasi } from "@/lib/platform/eylem";
import { PlatformYetkiHatasi, platformGerekli } from "@/lib/platform/oturum";
import { DESTEK_COOKIE, destekJetonDogrula } from "@/lib/platform/cerez";
import { destekCerezSecenek, destekCikisKaydet, destekGirisiKaydet } from "@/lib/platform/destek";
import { SonYoneticiUyarisi, aktiflik, geciciSifreBelirle, kullaniciOlustur, rolDegistir, rolEkle, rolKaldir, siteyeTasi, type IslemSecenek } from "@/lib/platform/kullanici";
import { SITE_COOKIE } from "@/lib/oturum-imza";

export type KullaniciEylemSonuc = { ok: true; mesaj: string; yonlendir?: string } | { ok: false; hata: string; uyari?: true };

async function calistir(f: (adminId: string) => Promise<string>): Promise<KullaniciEylemSonuc> {
  try {
    const o = await platformGerekli();
    const mesaj = await f(o.kullaniciId);
    revalidatePath("/platform", "layout");
    return { ok: true, mesaj };
  } catch (e) {
    if (e instanceof SonYoneticiUyarisi) return { ok: false, hata: e.message, uyari: true };
    if (e instanceof PlatformIslemHatasi) return { ok: false, hata: e.message };
    if (e instanceof PlatformYetkiHatasi) return { ok: false, hata: "Oturum geçersiz." };
    console.error("[platform] kullanıcı eylemi hatası", e instanceof Error ? e.message : e);
    return { ok: false, hata: "İşlem tamamlanamadı." };
  }
}

export async function rolEkleAction(kullaniciId: string, siteId: string, rol: string, s: IslemSecenek = {}) {
  return calistir(async (a) => { await rolEkle(a, { kullaniciId, siteId, rol, ...s }); return "Rol eklendi."; });
}
export async function rolKaldirAction(rolId: string, s: IslemSecenek = {}) {
  return calistir(async (a) => { await rolKaldir(a, { rolId, ...s }); return "Rol kaldırıldı."; });
}
export async function rolDegistirAction(rolId: string, yeniRol: string, s: IslemSecenek = {}) {
  return calistir(async (a) => { await rolDegistir(a, { rolId, yeniRol, ...s }); return "Rol değiştirildi."; });
}
export async function siteyeTasiAction(rolId: string, hedefSiteId: string, s: IslemSecenek = {}) {
  return calistir(async (a) => { await siteyeTasi(a, { rolId, hedefSiteId, ...s }); return "Rol hedef siteye taşındı."; });
}
export async function geciciSifreAction(kullaniciId: string, sifre: string, s: IslemSecenek = {}) {
  return calistir(async (a) => { await geciciSifreBelirle(a, { kullaniciId, sifre, ...s }); return "Geçici şifre belirlendi (ilk girişte değiştirilecek)."; });
}
export async function aktiflikAction(kullaniciId: string, aktif: boolean, s: IslemSecenek = {}) {
  return calistir(async (a) => { await aktiflik(a, { kullaniciId, aktif, ...s }); return aktif ? "Kullanıcı aktif." : "Kullanıcı pasifleştirildi."; });
}
export async function kullaniciOlusturAction(g: { ad: string; telefon: string; eposta?: string; siteId: string; rol: string; geciciSifre: string } & IslemSecenek) {
  return calistir(async (a) => { const r = await kullaniciOlustur(a, g); return r.durum === "mevcut" ? "Telefon kayıtlıydı: mevcut kullanıcıya rol eklendi." : "Kullanıcı oluşturuldu."; });
}

// ---- Destek modu ----
/** Siteye YONETICI olarak gir: destek çerezi (8 saat, httpOnly) + site çerezi. Başarıda UI `yonlendir` adresine gider (/panel). */
export async function destekGirisiAction(siteId: string, neden?: string): Promise<KullaniciEylemSonuc> {
  try {
    const o = await platformGerekli();
    const { jeton, siteAd } = await destekGirisiKaydet(o.kullaniciId, siteId, neden);
    const c = await cookies();
    c.set(DESTEK_COOKIE, jeton, destekCerezSecenek());
    c.set(SITE_COOKIE, siteId, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 8 });
    return { ok: true, mesaj: `${siteAd} sitesine destek modunda girildi.`, yonlendir: "/panel" };
  } catch (e) {
    if (e instanceof PlatformYetkiHatasi) return { ok: false, hata: "Oturum geçersiz." };
    return { ok: false, hata: e instanceof Error && /bulunamadı/.test(e.message) ? e.message : "Destek girişi açılamadı." };
  }
}
/** Destek modundan çık: iz yazılır, çerez silinir. Platform oturumu açık kalır. */
export async function destekCikisAction(neden?: string): Promise<KullaniciEylemSonuc> {
  try {
    const c = await cookies();
    const j = await destekJetonDogrula(c.get(DESTEK_COOKIE)?.value);
    c.delete(DESTEK_COOKIE);
    if (j) await destekCikisKaydet(j.k, j.s, neden);
    return { ok: true, mesaj: "Destek modundan çıkıldı.", yonlendir: "/platform" };
  } catch { return { ok: false, hata: "Çıkış tamamlanamadı." }; }
}
