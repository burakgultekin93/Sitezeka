// B6: platform yöneticisi girişi (e-posta + şifre + TOTP) ve oturum okuma. Yalnız sunucu.
// Hız sınırı/kilit: lib/kayit-siniri.ts (KayitDenemesi) AYNEN; e-posta anahtarı "platform:" önekli (site girişinin sayacıyla karışmaz).
// Her başarısızlık TEK genel mesaj (hangi faktörün yanlış olduğu sızdırılmaz); şifre doğru olsa da TOTP yanlışsa BASARISIZ sayılır.
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { epostaNormallestir } from "@/lib/dogrulama";
import { SINIR, denemeYaz, girisKilidi, ipSiniriAsildi } from "@/lib/kayit-siniri";
import { sahteSifreDogrula, sifreDogrula } from "@/lib/sifre";
import { PLATFORM_COOKIE, PLATFORM_OTURUM_MS, platformJetonDogrula, platformJetonImzala } from "@/lib/platform/cerez";
import { sirCoz } from "@/lib/platform/sir";
import { totpDogrula } from "@/lib/platform/totp";

export const PLATFORM_GENEL_HATA = "Giriş bilgileri hatalı.";
export type PlatformGirisSonuc =
  | { ok: true; kullaniciId: string; ad: string; jeton: string }
  | { ok: false; durum: 401 | 429; hata: string; beklemeSn?: number };

const anahtarEposta = (e: string) => `platform:${e}`;

export async function platformGiris(epostaHam: unknown, sifreHam: unknown, kodHam: unknown, ip: string, simdi = new Date()): Promise<PlatformGirisSonuc> {
  const eposta = epostaNormallestir(typeof epostaHam === "string" ? epostaHam : "");
  const sifre = typeof sifreHam === "string" ? sifreHam.slice(0, 256) : "";
  const kod = typeof kodHam === "string" ? kodHam : "";
  if (!eposta || !sifre) return { ok: false, durum: 401, hata: PLATFORM_GENEL_HATA };
  const ek = anahtarEposta(eposta);

  const kilit = await girisKilidi(ek, simdi);
  if (kilit.kilitli) {
    await denemeYaz("GIRIS", ek, ip, "ENGELLENDI", simdi);
    const sn = Math.max(1, Math.ceil((kilit.bitis!.getTime() - simdi.getTime()) / 1000));
    return { ok: false, durum: 429, hata: `Çok fazla hatalı deneme. Yaklaşık ${Math.ceil(sn / 60)} dakika sonra tekrar deneyin.`, beklemeSn: sn };
  }
  if (await ipSiniriAsildi("GIRIS", ip, simdi)) {
    await denemeYaz("GIRIS", ek, ip, "ENGELLENDI", simdi);
    return { ok: false, durum: 429, hata: "Bu ağdan çok fazla hatalı deneme yapıldı. Daha sonra tekrar deneyin.", beklemeSn: SINIR.saatMs / 1000 };
  }

  const k = await db.kullanici.findUnique({
    where: { girisEposta: eposta },
    select: { id: true, ad: true, aktif: true, sifreOzeti: true, sifreTuzu: true, platformYonetici: { select: { aktif: true, totpSir: true } } },
  });
  // Şifre maliyeti her durumda aynı (kullanıcı/yönetici varlığı zamanlamayla sızmasın).
  const sifreDogruMu = k?.sifreOzeti && k.sifreTuzu ? await sifreDogrula(sifre, k.sifreOzeti, k.sifreTuzu) : await sahteSifreDogrula(sifre);
  let sir: string | null = null;
  try { sir = sirCoz(k?.platformYonetici?.totpSir); } catch { sir = null; }
  const totpDogruMu = sir ? totpDogrula(sir, kod, simdi.getTime()) : false;
  const yetkili = !!k && k.aktif && !!k.platformYonetici?.aktif;
  if (!k || !yetkili || !sifreDogruMu || !totpDogruMu) {
    await denemeYaz("GIRIS", ek, ip, "BASARISIZ", simdi);
    return { ok: false, durum: 401, hata: PLATFORM_GENEL_HATA };
  }
  const jeton = await platformJetonImzala(k.id, simdi.getTime());
  if (!jeton) return { ok: false, durum: 401, hata: PLATFORM_GENEL_HATA };
  await denemeYaz("GIRIS", ek, ip, "BASARILI", simdi);
  await db.platformIzi.create({ data: { platformKullaniciId: k.id, eylem: "PLATFORM_GIRIS", neden: "Oturum açıldı" } });
  return { ok: true, kullaniciId: k.id, ad: k.ad, jeton };
}

export const platformCerezSecenek = () => ({
  httpOnly: true, sameSite: "strict" as const, path: "/", secure: process.env.NODE_ENV === "production", maxAge: Math.floor(PLATFORM_OTURUM_MS / 1000),
});

export interface PlatformOturum { kullaniciId: string; ad: string }

/** Geçerli platform oturumu (imza + süre + DB'de aktif PlatformYonetici). Yoksa null. */
export async function platformOturum(): Promise<PlatformOturum | null> {
  let ham: string | undefined;
  try { ham = (await cookies()).get(PLATFORM_COOKIE)?.value; } catch { return null; }
  const j = await platformJetonDogrula(ham);
  if (!j) return null;
  const k = await db.kullanici.findUnique({ where: { id: j.k }, select: { id: true, ad: true, aktif: true, platformYonetici: { select: { aktif: true } } } });
  return k && k.aktif && k.platformYonetici?.aktif ? { kullaniciId: k.id, ad: k.ad } : null;
}

export class PlatformYetkiHatasi extends Error {}
/** Server action / sayfa kapısı: oturum yoksa fırlatır (çağıran 404 verir). */
export async function platformGerekli(): Promise<PlatformOturum> {
  const o = await platformOturum();
  if (!o) throw new PlatformYetkiHatasi("Yetkisiz.");
  return o;
}
