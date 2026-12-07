// KY-B kullanıcı ve izin yönetimi (yalnız kullanici.yonet = YONETICI; kontrol action katmanında). Her sorgu siteId ile süzülür:
// başka sitenin kullanıcısı listede görünmez ve değiştirilemez. Silme yok: pasifleştirme (aktif=false). Her adım DenetimIzi.
import { db } from "@/lib/db";
import { aktifBaglam, telefonNormallestir } from "@/lib/oturum";
import { IZINLER, IZIN_ACIKLAMA, ROL_PAKETI, YALNIZ_YONETICI, etkinIzinler, paketSapmasi, type Izin } from "@/lib/yetki-paket";
import type { Rol } from "@/lib/oturum-imza";
import { telefonMaskeleDavet } from "./sakin-davet";
import { epostaNormallestir } from "@/lib/dogrulama";
import { smsAktif } from "@/lib/sms-durum";
import { sifreKuraliHatasi, sifreOzetle } from "@/lib/sifre";

export class KullaniciHatasi extends Error {}

/** Yöneticinin atayabileceği roller. P6-B: YONETICI (ikinci yönetici) yalnız BU sitede (KullaniciRol.siteId) atanır. SAKIN davet akışıyla eklenir, buradan atanamaz. */
export const ATANABILIR_ROLLER: readonly Rol[] = ["YONETICI", "KULLANICI", "DENETCI", "KURUL_UYESI"];

export interface KullaniciOzet {
  id: string; ad: string; telefonMaskeli: string; eposta: string | null; roller: Rol[]; aktif: boolean; olusturma: string; kendisi: boolean;
  /** Paketten sapma ("özel" rozeti). */
  /** SG-1: şifreyle giriş durumu (şifrenin kendisi/özeti asla dönmez). */
  girisEpostaMaskeli: string | null; sifreVar: boolean; sifreDegistirmeli: boolean;
  ozelIzinler: { izin: Izin; islem: "VER" | "KALDIR" }[];
  etkinIzinler: Izin[];
}
export interface IzinSatiri { izin: Izin; aciklama: string; pakette: boolean; etkin: boolean; ozel: "VER" | "KALDIR" | null; degistirilebilir: boolean }

const epostaMaske = (e: string | null) => (e ? e.replace(/^(.).*(@.*)$/, "$1***$2") : null);
const epostaGecerli = (e: string) => e.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

async function baglam() {
  const b = await aktifBaglam();
  return { siteId: b.siteId, aktorId: b.oturum?.kullaniciId ?? "demo", aktorAd: b.oturum?.ad ?? "Demo yönetici" };
}

/** Bu sitede rolü olan kullanıcı (başka site = bulunamadı). */
async function siteKullanicisi(siteId: string, kullaniciId: string) {
  const k = await db.kullanici.findFirst({ where: { id: kullaniciId, roller: { some: { siteId } } }, include: { roller: { where: { siteId } } } });
  if (!k) throw new KullaniciHatasi("Kullanıcı bulunamadı.");
  return k;
}

async function ozetle(siteId: string, k: { id: string; ad: string; telefon: string | null; eposta: string | null; girisEposta?: string | null; sifreOzeti?: string | null; sifreDegistirmeli?: boolean; aktif: boolean; olusturma: Date; roller: { rol: string }[] }, aktorId: string): Promise<KullaniciOzet> {
  const roller = k.roller.map((r) => r.rol as Rol);
  const kayitlar = await db.kullaniciIzin.findMany({ where: { siteId, kullaniciId: k.id }, select: { id: true, izin: true, islem: true, tarih: true } });
  return {
    id: k.id, ad: k.ad, telefonMaskeli: k.telefon ? telefonMaskeleDavet(k.telefon) : "—", eposta: epostaMaske(k.eposta), girisEpostaMaskeli: epostaMaske(k.girisEposta ?? null), sifreVar: !!k.sifreOzeti, sifreDegistirmeli: !!k.sifreDegistirmeli, roller, aktif: k.aktif, olusturma: k.olusturma.toISOString(), kendisi: k.id === aktorId,
    ozelIzinler: paketSapmasi(roller, kayitlar), etkinIzinler: [...etkinIzinler(roller, kayitlar)],
  };
}

/** SAKIN rolündekiler (davet akışı) listeye girmez; yönetim kadrosu: YONETICI, KULLANICI, DENETCI, KURUL_UYESI. */
export async function kullaniciListele(): Promise<KullaniciOzet[]> {
  const { siteId, aktorId } = await baglam();
  const l = await db.kullanici.findMany({
    where: { roller: { some: { siteId, rol: { in: ["YONETICI", "KULLANICI", "DENETCI", "KURUL_UYESI"] } } } },
    include: { roller: { where: { siteId } } }, orderBy: [{ olusturma: "asc" }, { ad: "asc" }],
  });
  return Promise.all(l.map((k) => ozetle(siteId, k, aktorId)));
}

export async function kullaniciIzinleri(kullaniciId: string): Promise<{ kullanici: KullaniciOzet; izinler: IzinSatiri[] }> {
  const { siteId, aktorId } = await baglam();
  const k = await siteKullanicisi(siteId, kullaniciId);
  const o = await ozetle(siteId, k, aktorId);
  const yonetici = o.roller.includes("YONETICI");
  const paket = new Set<Izin>(o.roller.flatMap((r) => [...ROL_PAKETI[r]]));
  return {
    kullanici: o,
    izinler: IZINLER.map((izin) => ({
      izin, aciklama: IZIN_ACIKLAMA[izin], pakette: paket.has(izin), etkin: o.etkinIzinler.includes(izin),
      ozel: o.ozelIzinler.find((x) => x.izin === izin)?.islem ?? null,
      degistirilebilir: !yonetici && !YALNIZ_YONETICI.includes(izin),
    })),
  };
}

export async function kullaniciEkle(g: { ad: string; telefon: string; eposta?: string; rol: Rol; girisEposta?: string; geciciSifre?: string }): Promise<{ kullanici: KullaniciOzet; davetKodu: string }> {
  const ad = (g?.ad ?? "").trim();
  if (ad.length < 2 || ad.length > 100) throw new KullaniciHatasi("Ad 2-100 karakter olmalı.");
  const tel = telefonNormallestir(g.telefon);
  if (!tel) throw new KullaniciHatasi("Telefon geçersiz (örn. 0555 000 00 01).");
  const eposta = (g.eposta ?? "").trim();
  if (eposta && !epostaGecerli(eposta)) throw new KullaniciHatasi("E-posta geçersiz.");
  if (!ATANABILIR_ROLLER.includes(g.rol)) throw new KullaniciHatasi("Bu rol atanamaz (sakin davet akışıyla eklenir).");
  const sifreGirdi = girisBilgisiDogrula(g.girisEposta, g.geciciSifre);
  const { siteId, aktorId, aktorAd } = await baglam();
  const mevcut = await db.kullanici.findUnique({ where: { telefon: tel }, include: { roller: true } });
  if (mevcut) throw new KullaniciHatasi("Bu telefon zaten kayıtlı bir kullanıcıya ait.");
  if (sifreGirdi.girisEposta && (await db.kullanici.findUnique({ where: { girisEposta: sifreGirdi.girisEposta }, select: { id: true } }))) throw new KullaniciHatasi("Bu giriş e-postası başka bir kullanıcıya ait.");
  const ozet = sifreGirdi.geciciSifre ? await sifreOzetle(sifreGirdi.geciciSifre) : null;
  if (!smsAktif() && !(g.geciciSifre ?? "")) throw new KullaniciHatasi("Geçici şifre yazın: SMS henüz bağlı değil, kişi geçici şifreyle girecek (en az 8 karakter, harf ve rakam).");
  const u = await db.$transaction(async (tx) => {
    const k = await tx.kullanici.create({ data: { telefon: tel, ad, eposta: eposta || null, ...(sifreGirdi.girisEposta ? { girisEposta: sifreGirdi.girisEposta } : {}), ...(ozet ? { sifreOzeti: ozet.ozet, sifreTuzu: ozet.tuz, sifreDegistirmeli: true } : {}) } });
    await tx.kullaniciRol.create({ data: { kullaniciId: k.id, siteId, rol: g.rol } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Kullanici", kayitId: k.id, islem: "KULLANICI_EKLENDI", kullanici: aktorAd, sonraki: JSON.stringify({ ad, rol: g.rol, telefon: telefonMaskeleDavet(tel) }), neden: "Kullanıcı eklendi" } });
    if (ozet) await tx.denetimIzi.create({ data: { siteId, tablo: "Kullanici", kayitId: k.id, islem: "SIFRE_BELIRLENDI", kullanici: aktorAd, sonraki: JSON.stringify({ gecici: true, girisEposta: !!sifreGirdi.girisEposta }), neden: "Geçici şifre belirlendi (ilk girişte değiştirilecek)" } });
    return tx.kullanici.findFirstOrThrow({ where: { id: k.id }, include: { roller: { where: { siteId } } } });
  });
  // DEMO: SMS gönderilmez; kullanıcı telefonla girer (giriş kodu giriş ekranında DEMO_MODE'da gösterilir).
  return { kullanici: await ozetle(siteId, u, aktorId), davetKodu: "DEMO: giriş ekranında bu telefonla kod isteyin (SMS gönderilmez)" };
}

/** SG-1: giriş e-postası ve/veya geçici şifre doğrulaması (ikisi de isteğe bağlı). Şifre kuralı: en az 8 karakter. */
function girisBilgisiDogrula(girisEposta?: string, geciciSifre?: string): { girisEposta: string | null; geciciSifre: string | null } {
  const ge = (girisEposta ?? "").trim();
  let e: string | null = null;
  if (ge) { e = epostaNormallestir(ge); if (!e) throw new KullaniciHatasi("Giriş e-postası geçersiz; örnek: ad@ornek.com. İsterseniz boş bırakın, kişi telefonuyla girer."); }
  const sf = geciciSifre ?? "";
  if (sf) { const h = sifreKuraliHatasi(sf, 8); if (h) throw new KullaniciHatasi(h); }
  return { girisEposta: e, geciciSifre: sf || null };
}

/** SG-1: mevcut kullanıcı için giriş e-postası ve/ya geçici şifre belirler (geçici şifre => ilk girişte değiştirmeli). Şifre/özet ASLA ize yazılmaz. Kendi hesabınız için /hesap/sifre kullanılır. */
export async function kullaniciSifreBelirle(kullaniciId: string, g: { girisEposta?: string; geciciSifre?: string }): Promise<{ kullanici: KullaniciOzet }> {
  const girdi = girisBilgisiDogrula(g?.girisEposta, g?.geciciSifre);
  if (!girdi.girisEposta && !girdi.geciciSifre) throw new KullaniciHatasi("Giriş e-postası ya da geçici şifre yazın.");
  const { siteId, aktorId, aktorAd } = await baglam();
  const k = await siteKullanicisi(siteId, kullaniciId);
  if (k.id === aktorId) throw new KullaniciHatasi("Kendi şifrenizi “Şifremi değiştir” sayfasından değiştirin.");
  if (girdi.girisEposta && girdi.girisEposta !== k.girisEposta && (await db.kullanici.findUnique({ where: { girisEposta: girdi.girisEposta }, select: { id: true } }))) throw new KullaniciHatasi("Bu giriş e-postası başka bir kullanıcıya ait.");
  if (!girdi.geciciSifre && !k.sifreOzeti) throw new KullaniciHatasi("Bu kullanıcının şifresi yok; e-posta ile birlikte geçici şifre de verin.");
  const ozet = girdi.geciciSifre ? await sifreOzetle(girdi.geciciSifre) : null;
  await db.$transaction(async (tx) => {
    await tx.kullanici.update({ where: { id: k.id }, data: { ...(girdi.girisEposta ? { girisEposta: girdi.girisEposta } : {}), ...(ozet ? { sifreOzeti: ozet.ozet, sifreTuzu: ozet.tuz, sifreDegistirmeli: true } : {}) } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Kullanici", kayitId: k.id, islem: ozet ? "SIFRE_BELIRLENDI" : "GIRIS_EPOSTASI_BELIRLENDI", kullanici: aktorAd, sonraki: JSON.stringify({ gecici: !!ozet, girisEposta: !!girdi.girisEposta }), neden: ozet ? "Geçici şifre belirlendi (ilk girişte değiştirilecek)" : "Giriş e-postası belirlendi" } });
  });
  return { kullanici: await ozetle(siteId, await siteKullanicisi(siteId, kullaniciId), aktorId) };
}

export async function kullaniciRolAta(kullaniciId: string, rol: Rol): Promise<{ kullanici: KullaniciOzet }> {
  if (!ATANABILIR_ROLLER.includes(rol)) throw new KullaniciHatasi("Bu rol atanamaz (sakin davet akışıyla eklenir).");
  const { siteId, aktorId, aktorAd } = await baglam();
  const k = await siteKullanicisi(siteId, kullaniciId);
  if (k.id === aktorId) throw new KullaniciHatasi("Kendi rolünüzü değiştiremezsiniz; yöneticilikten çıkmak için başka bir yönetici sizi değiştirmelidir.");
  const eski = k.roller.map((r) => r.rol as Rol);
  if (eski.includes("YONETICI") && rol !== "YONETICI") {
    // Sitede en az 1 aktif YONETICI kalmalı (hedef hariç, yalnız bu site).
    const kalan = await db.kullanici.count({ where: { id: { not: k.id }, aktif: true, roller: { some: { siteId, rol: "YONETICI" } } } });
    if (kalan === 0) throw new KullaniciHatasi("Sitede en az bir aktif yönetici kalmalı.");
  }
  if (eski.includes("SAKIN")) throw new KullaniciHatasi("Sakin kullanıcıların rolü bu ekrandan değiştirilemez.");
  await db.$transaction(async (tx) => {
    await tx.kullaniciRol.deleteMany({ where: { kullaniciId: k.id, siteId } }); // rol kaydı yeniden yazılır (izin geçmişi KullaniciIzin'de kalır)
    await tx.kullaniciRol.create({ data: { kullaniciId: k.id, siteId, rol } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Kullanici", kayitId: k.id, islem: "ROL_DEGISTI", kullanici: aktorAd, onceki: JSON.stringify({ roller: eski }), sonraki: JSON.stringify({ roller: [rol] }), neden: rol === "YONETICI" ? "Yönetici rolü verildi (yalnız bu site)" : eski.includes("YONETICI") ? "Yöneticilikten alındı" : "Rol atandı" } });
  });
  return { kullanici: await ozetle(siteId, await siteKullanicisi(siteId, kullaniciId), aktorId) };
}

/** İzin VER/KALDIR (yalnız ekleme; son kayıt geçerli). Yönetici kapatılamaz; kullanici.yonet/donem.kilitle/duzeltme.karar verilemez. */
export async function kullaniciIzinDegistir(kullaniciId: string, izin: string, islem: "VER" | "KALDIR"): Promise<{ kullanici: KullaniciOzet }> {
  if (!(IZINLER as readonly string[]).includes(izin)) throw new KullaniciHatasi("Bilinmeyen izin.");
  if (islem !== "VER" && islem !== "KALDIR") throw new KullaniciHatasi("İşlem VER ya da KALDIR olmalı.");
  const { siteId, aktorId, aktorAd } = await baglam();
  const k = await siteKullanicisi(siteId, kullaniciId);
  const roller = k.roller.map((r) => r.rol as Rol);
  if (roller.includes("YONETICI")) throw new KullaniciHatasi("Yöneticinin izinleri kapatılamaz.");
  if (islem === "VER" && YALNIZ_YONETICI.includes(izin as Izin)) throw new KullaniciHatasi(`“${izin}” yalnız yöneticide kalır; verilemez.`);
  const once = await db.kullaniciIzin.findMany({ where: { siteId, kullaniciId: k.id }, select: { id: true, izin: true, islem: true, tarih: true } });
  const eskiEtkin = etkinIzinler(roller, once);
  await db.$transaction(async (tx) => {
    await tx.kullaniciIzin.create({ data: { siteId, kullaniciId: k.id, izin, islem, veren: aktorAd } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "KullaniciIzin", kayitId: k.id, islem: "IZIN_DEGISTI", kullanici: aktorAd, onceki: JSON.stringify({ izin, etkin: eskiEtkin.has(izin as Izin) }), sonraki: JSON.stringify({ izin, islem, etkin: islem === "VER" }), neden: `${izin} ${islem === "VER" ? "verildi" : "kaldırıldı"}: ${k.ad}` } });
  });
  return { kullanici: await ozetle(siteId, await siteKullanicisi(siteId, kullaniciId), aktorId) };
}

/** Silme yok. Kendini ve son aktif yöneticiyi pasifleştirmek engelli. aktif=false: açık oturum bir sonraki istekte düşer (oturumGetir). */
export async function kullaniciAktiflikDegistir(kullaniciId: string, aktif: boolean): Promise<{ kullanici: KullaniciOzet }> {
  const { siteId, aktorId, aktorAd } = await baglam();
  const k = await siteKullanicisi(siteId, kullaniciId);
  if (!aktif) {
    if (k.id === aktorId) throw new KullaniciHatasi("Kendinizi pasifleştiremezsiniz.");
    if (k.roller.some((r) => r.rol === "YONETICI")) {
      const digerleri = await db.kullanici.count({ where: { id: { not: k.id }, aktif: true, roller: { some: { siteId, rol: "YONETICI" } } } });
      if (digerleri === 0) throw new KullaniciHatasi("Son aktif yönetici pasifleştirilemez.");
    }
  }
  if (k.aktif === aktif) return { kullanici: await ozetle(siteId, k, aktorId) };
  await db.$transaction(async (tx) => {
    await tx.kullanici.update({ where: { id: k.id }, data: { aktif } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "Kullanici", kayitId: k.id, islem: aktif ? "AKTIFLESTIRILDI" : "PASIFLESTIRILDI", kullanici: aktorAd, onceki: JSON.stringify({ aktif: k.aktif }), sonraki: JSON.stringify({ aktif }), neden: aktif ? "Kullanıcı yeniden aktif" : "Kullanıcı pasifleştirildi (silinmez)" } });
  });
  return { kullanici: await ozetle(siteId, await siteKullanicisi(siteId, kullaniciId), aktorId) };
}
