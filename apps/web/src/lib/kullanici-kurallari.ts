// PL-K1: kullanıcı oluşturma/doğrulama kurallarının TEK kaynağı. Site içi ekran (veri/kullanici-yonetim.ts), platform paneli
// (platform/kullanici.ts) ve sunucu komutu (scripts/pilot-kullanici-ekle.ts) bunu kullanır. oturum/next bağımlılığı YOK (script'te çalışır).
import type { Prisma } from "@prisma/client";
import { epostaNormallestir } from "@/lib/dogrulama";
import type { Rol } from "@/lib/oturum-imza";
import { sifreKuraliHatasi, sifreOzetle } from "@/lib/sifre";
import { telefonNormallestir } from "@/lib/telefon";

export class KullaniciHatasi extends Error {}

/** Atanabilecek roller. YONETICI yalnız ilgili sitede (KullaniciRol.siteId) geçerlidir. SAKIN davet akışıyla eklenir. */
export const ATANABILIR_ROLLER: readonly Rol[] = ["YONETICI", "KULLANICI", "DENETCI", "KURUL_UYESI"];

export const epostaGecerli = (e: string) => e.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export function adDogrula(ham: unknown): string {
  const ad = (typeof ham === "string" ? ham : "").trim();
  if (ad.length < 2 || ad.length > 100) throw new KullaniciHatasi("Ad 2-100 karakter olmalı.");
  return ad;
}
export function telefonDogrula(ham: unknown): string {
  const t = telefonNormallestir(typeof ham === "string" ? ham : "");
  if (!t) throw new KullaniciHatasi("Telefon geçersiz (örn. 0555 000 00 01).");
  return t;
}
export function epostaDogrula(ham: unknown): string | null {
  const e = (typeof ham === "string" ? ham : "").trim();
  if (e && !epostaGecerli(e)) throw new KullaniciHatasi("E-posta geçersiz.");
  return e || null;
}
export function rolDogrula(rol: unknown): Rol {
  if (!(ATANABILIR_ROLLER as readonly unknown[]).includes(rol)) throw new KullaniciHatasi("Rol atanamaz (SAKIN davet akışıyla eklenir; geçerli: YONETICI, KULLANICI, DENETCI, KURUL_UYESI).");
  return rol as Rol;
}

/** Giriş e-postası ve/veya geçici şifre doğrulaması (ikisi de isteğe bağlı). Şifre kuralı: en az 8 karakter. */
export function girisBilgisiDogrula(girisEposta?: string, geciciSifre?: string): { girisEposta: string | null; geciciSifre: string | null } {
  const ge = (girisEposta ?? "").trim();
  let e: string | null = null;
  if (ge) { e = epostaNormallestir(ge); if (!e) throw new KullaniciHatasi("Giriş e-postası geçersiz; örnek: ad@ornek.com. İsterseniz boş bırakın, kişi telefonuyla girer."); }
  const sf = geciciSifre ?? "";
  if (sf) { const h = sifreKuraliHatasi(sf, 8); if (h) throw new KullaniciHatasi(h); }
  return { girisEposta: e, geciciSifre: sf || null };
}

/** Kullanıcı + ilk rol kaydı (tx içinde; iz yazmaz, çağıran yazar). Şifre verilirse sifreDegistirmeli=true (geçici). */
export async function kullaniciKaydiYaz(tx: Prisma.TransactionClient, g: { siteId: string; ad: string; telefon: string; eposta?: string | null; girisEposta?: string | null; rol: Rol; sifre?: string | null; gecici?: boolean }): Promise<{ id: string }> {
  const o = g.sifre ? await sifreOzetle(g.sifre) : null;
  const k = await tx.kullanici.create({ data: { telefon: g.telefon, ad: g.ad, eposta: g.eposta || null, ...(g.girisEposta ? { girisEposta: g.girisEposta } : {}), ...(o ? { sifreOzeti: o.ozet, sifreTuzu: o.tuz, sifreDegistirmeli: g.gecici ?? true } : {}) } });
  await tx.kullaniciRol.create({ data: { kullaniciId: k.id, siteId: g.siteId, rol: g.rol } });
  return { id: k.id };
}
