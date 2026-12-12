// KY-B: sunucu tarafı izin kontrolü. TÜM yazma action'ları `izinGerekli(izin)` ile sarılır (UI gizleme yetki değildir).
// Etkin izin = rol paketi (yetki-paket.ts) + kişi başı VER/KALDIR (KullaniciIzin, son kayıt). Oturumsuz DEMO = demo yönetici (tüm izinler).
// Mevcut mesajlar korunur: denetçi -> "Denetçi rolü değişiklik yapamaz"; diğer roller -> "Bu işlem için yetkiniz yok."
import { db } from "@/lib/db";
import { DENETCI_MESAJI, OturumHatasi, YetkiHatasi, aktifBaglam, yazmaKilidiKontrol, type AktifBaglam } from "@/lib/oturum";
import { IZINLER, etkinIzinler, type Izin } from "@/lib/yetki-paket";

export { IZINLER, ROL_PAKETI, YALNIZ_YONETICI, IZIN_ACIKLAMA, etkinIzinler, paketSapmasi } from "@/lib/yetki-paket";
export type { Izin } from "@/lib/yetki-paket";

/** Bir kullanıcının bu sitedeki etkin izinleri (paket + VER/KALDIR). */
export async function kullaniciEtkinIzinleri(siteId: string, kullaniciId: string, roller: AktifBaglam["roller"]): Promise<Set<Izin>> {
  if (roller.includes("YONETICI")) return new Set(IZINLER);
  const kayitlar = await db.kullaniciIzin.findMany({ where: { siteId, kullaniciId }, select: { id: true, izin: true, islem: true, tarih: true } });
  return etkinIzinler(roller, kayitlar);
}

/** Aktif bağlamın bu izne sahip olup olmadığı (hata fırlatmaz). */
export async function izinKontrol(baglam: AktifBaglam, izin: Izin): Promise<boolean> {
  if (baglam.roller.includes("YONETICI")) return true; // demo yönetici dahil; kapatılamaz
  if (!baglam.oturum) return false;
  return (await kullaniciEtkinIzinleri(baglam.siteId, baglam.oturum.kullaniciId, baglam.roller)).has(izin);
}

/** Yoksa YetkiHatasi fırlatır; varsa aktif bağlamı döner. Her yazma action'ının ilk satırı. */
export async function izinGerekli(izin: Izin): Promise<AktifBaglam> {
  let b: AktifBaglam;
  try { b = await aktifBaglam(); } catch (e) {
    if (e instanceof OturumHatasi) throw new YetkiHatasi(e.message);
    throw e;
  }
  if (await izinKontrol(b, izin)) {
    if (!izin.startsWith("okuma.") && !izin.startsWith("rapor.")) await yazmaKilidiKontrol(b); // B3: "okuma.*" dışındaki tüm izinler yazmadır -> salt-okunur abonelikte reddedilir
    return b;
  }
  if (b.roller.includes("DENETCI")) throw new YetkiHatasi(DENETCI_MESAJI);
  if (b.roller.includes("KULLANICI")) throw new YetkiHatasi(`Bu işlem için izniniz yok (${izin}). Yöneticiden izin isteyin ya da “Düzeltme talep et” kullanın.`);
  throw new YetkiHatasi("Bu işlem için yetkiniz yok.");
}

/** Hata fırlatmayan biçim: yetki yoksa mesaj, varsa null (sonuç nesnesi döndüren action'lar için). */
export async function izinMesaji(izin: Izin): Promise<string | null> {
  try { await izinGerekli(izin); return null; } catch (e) {
    if (e instanceof YetkiHatasi) return e.message;
    throw e;
  }
}
