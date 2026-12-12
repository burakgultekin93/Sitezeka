// SG-1: giriş kimliği e-posta ya da telefon (kimlikGiris). Ticari sürüm B2: e-posta + şifre ile kayıt ve giriş (iş mantığı; çerez route'ta oturumAc ile yazılır). Yalnız sunucu.
// Pilot telefon+kod girişi (lib/oturum.ts kodDogrula) DEĞİŞMEDİ. E-posta doğrulaması F2'de (servis yok): hesap kayıt anında aktif, epostaDogrulandi=false.
// Güvenlik: scrypt (lib/sifre.ts) · DB hız sınırı + kilit (kayit-siniri.ts) · honeypot · genel hata mesajları (kullanıcı varlığı sızdırılmaz) · loglarda e-posta maskeli.
import { db } from "@/lib/db";
import { epostaMaske, epostaNormallestir } from "@/lib/dogrulama";
import { logYaz } from "@/lib/log";
import { SINIR, denemeYaz, eskiDenemeleriSil, girisKilidi, gunlukTavanAsildi, ipSiniriAsildi } from "@/lib/kayit-siniri";
import { sahteSifreDogrula, sifreDogrula, sifreKuraliHatasi, sifreOzetle } from "@/lib/sifre";
import { KOSUL_SURUMU, gunlukKayitTavani } from "@/lib/ticari-ayar";
import { telefonNormallestir } from "@/lib/telefon";

export const HONEYPOT_ALANI = "web_sitesi"; // formda gizli; insan doldurmaz

export interface KayitGirdi {
  ad?: unknown; eposta?: unknown; telefon?: unknown; sifre?: unknown; sifreTekrar?: unknown;
  kvkkOnay?: unknown; kosulOnay?: unknown; [HONEYPOT_ALANI]?: unknown;
}
export type KimlikSonuc =
  | { ok: true; kullanici: { id: string; ad: string }; yeni?: boolean; sahte?: boolean }
  | { ok: false; durum: 400 | 401 | 403 | 409 | 429; hata: string; alanlar?: Record<string, string>; beklemeSn?: number };

const metin = (v: unknown, azami: number): string => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, azami + 1) : "");
const log = (mesaj: string, seviye: "bilgi" | "uyari" = "bilgi") => logYaz({ seviye, tur: "kimlik", mesaj });

export async function kayitOl(g: KayitGirdi, ip: string, simdi = new Date()): Promise<KimlikSonuc> {
  const epostaHam = typeof g.eposta === "string" ? g.eposta : "";
  const eposta = epostaNormallestir(epostaHam);
  const ozetEposta = eposta ?? epostaHam.trim().toLowerCase().slice(0, 254);

  if (await ipSiniriAsildi("KAYIT", ip, simdi)) {
    await denemeYaz("KAYIT", ozetEposta, ip, "ENGELLENDI", simdi);
    return { ok: false, durum: 429, hata: "Bu ağdan çok fazla kayıt denemesi yapıldı. Lütfen daha sonra tekrar deneyin.", beklemeSn: 3600 };
  }
  if (await gunlukTavanAsildi(gunlukKayitTavani(), simdi)) {
    await denemeYaz("KAYIT", ozetEposta, ip, "ENGELLENDI", simdi);
    log("günlük kayıt tavanı aşıldı", "uyari");
    return { ok: false, durum: 429, hata: "Kayıt şu an yoğun. Lütfen daha sonra tekrar deneyin." };
  }
  // Honeypot: insan görmez; dolduysa bottur. Başarılıymış gibi yanıt veririz (yön bulmasın), hesap AÇILMAZ, oturum AÇILMAZ.
  if (metin(g[HONEYPOT_ALANI], 50) !== "") {
    await denemeYaz("KAYIT", ozetEposta, ip, "HONEYPOT", simdi);
    log("honeypot dolu kayıt reddedildi", "uyari");
    return { ok: true, kullanici: { id: "", ad: "" }, sahte: true };
  }

  const alanlar: Record<string, string> = {};
  const ad = metin(g.ad, 80);
  if (ad.length < 2 || ad.length > 80) alanlar.ad = "Adınızı yazın (2-80 karakter).";
  if (!eposta) alanlar.eposta = "Geçerli bir e-posta adresi yazın.";
  const sifre = typeof g.sifre === "string" ? g.sifre : "";
  const sifreHata = sifreKuraliHatasi(sifre);
  if (sifreHata) alanlar.sifre = sifreHata;
  else if (g.sifreTekrar !== undefined && g.sifreTekrar !== sifre) alanlar.sifreTekrar = "Şifreler aynı değil.";
  let iletisimTelefon: string | null = null;
  if (typeof g.telefon === "string" && g.telefon.trim() !== "") {
    iletisimTelefon = telefonNormallestir(g.telefon);
    if (!iletisimTelefon) alanlar.telefon = "Telefon numarası geçersiz (örn. 0555 000 00 00) ya da boş bırakın.";
  }
  if (g.kvkkOnay !== true) alanlar.kvkkOnay = "KVKK aydınlatma metnini okuyup onaylamanız gerekir.";
  if (g.kosulOnay !== true) alanlar.kosulOnay = "Kullanım koşullarını onaylamanız gerekir.";
  if (Object.keys(alanlar).length) return { ok: false, durum: 400, hata: Object.values(alanlar)[0]!, alanlar };

  const { ozet, tuz } = await sifreOzetle(sifre);
  try {
    const k = await db.kullanici.create({
      data: {
        ad, girisEposta: eposta!, epostaDogrulandi: false, sifreOzeti: ozet, sifreTuzu: tuz, iletisimTelefon,
        kvkkOnayTarihi: simdi, kosulOnayTarihi: simdi, kosulSurumu: KOSUL_SURUMU, sonGiris: simdi,
        // telefon (kod ile giriş kimliği) BİLİNÇLİ null: doğrulanmamış telefon başkasının giriş kimliğini ele geçirmesin.
      },
      select: { id: true, ad: true },
    });
    await denemeYaz("KAYIT", eposta!, ip, "BASARILI", simdi);
    await eskiDenemeleriSil(simdi).catch(() => 0);
    log(`kayıt tamam ${epostaMaske(eposta!)}`);
    return { ok: true, kullanici: k, yeni: true };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      await denemeYaz("KAYIT", eposta!, ip, "BASARISIZ", simdi);
      // Kayıtlı e-posta bilgisi sızdırılmaz: genel ifade.
      return { ok: false, durum: 409, hata: "Bu e-posta ile kayıt tamamlanamadı. Zaten hesabınız varsa giriş yapın." };
    }
    throw e;
  }
}

// Mevcut testler bu metne bağlı; telefonla girişte de AYNI metin (kullanıcı var/yok sızmaz).
const GENEL_GIRIS_HATASI = "E-posta veya şifre hatalı.";

/** SG-1: kimlik = e-posta ("@" içerir) ya da telefon. Hız sınırı/kilit kimlik başınadır ("t:" önekli normalize telefon ya da e-posta). */
export function girisKimligi(ham: unknown): { tur: "eposta" | "telefon"; anahtar: string } | null {
  const s = typeof ham === "string" ? ham.trim() : "";
  if (!s) return null;
  if (s.includes("@")) { const e = epostaNormallestir(s); return e ? { tur: "eposta", anahtar: e } : null; }
  const t = telefonNormallestir(s);
  return t ? { tur: "telefon", anahtar: t } : null;
}

export async function kimlikGiris(kimlikHam: unknown, sifreHam: unknown, ip: string, simdi = new Date()): Promise<KimlikSonuc> {
  const kim = girisKimligi(kimlikHam);
  const sifre = typeof sifreHam === "string" ? sifreHam.slice(0, 256) : "";
  if (!kim || !sifre) { await sahteSifreDogrula(sifre || "x"); return { ok: false, durum: 401, hata: GENEL_GIRIS_HATASI }; }
  const kilitAnahtari = kim.tur === "eposta" ? kim.anahtar : `t:${kim.anahtar}`;

  const kilit = await girisKilidi(kilitAnahtari, simdi);
  if (kilit.kilitli) {
    await denemeYaz("GIRIS", kilitAnahtari, ip, "ENGELLENDI", simdi);
    const sn = Math.max(1, Math.ceil((kilit.bitis!.getTime() - simdi.getTime()) / 1000));
    return { ok: false, durum: 429, hata: `Çok fazla hatalı deneme. Güvenliğiniz için giriş geçici olarak kapatıldı; yaklaşık ${Math.ceil(sn / 60)} dakika sonra tekrar deneyin.`, beklemeSn: sn };
  }
  if (await ipSiniriAsildi("GIRIS", ip, simdi)) {
    await denemeYaz("GIRIS", kilitAnahtari, ip, "ENGELLENDI", simdi);
    return { ok: false, durum: 429, hata: "Bu ağdan çok fazla hatalı giriş denemesi yapıldı. Lütfen daha sonra tekrar deneyin.", beklemeSn: SINIR.saatMs / 1000 };
  }

  const sec = { id: true, ad: true, aktif: true, sifreOzeti: true, sifreTuzu: true } as const;
  const k = kim.tur === "eposta" ? await db.kullanici.findUnique({ where: { girisEposta: kim.anahtar }, select: sec }) : await db.kullanici.findUnique({ where: { telefon: kim.anahtar }, select: sec });
  const dogru = k?.sifreOzeti && k.sifreTuzu ? await sifreDogrula(sifre, k.sifreOzeti, k.sifreTuzu) : await sahteSifreDogrula(sifre); // kullanıcı/şifre yoksa da aynı maliyet
  if (!k || !k.aktif || !dogru) {
    await denemeYaz("GIRIS", kilitAnahtari, ip, "BASARISIZ", simdi);
    log(`hatalı giriş ${kim.tur === "eposta" ? epostaMaske(kim.anahtar) : "telefon ***" + kim.anahtar.slice(-2)}`, "uyari");
    return { ok: false, durum: 401, hata: GENEL_GIRIS_HATASI };
  }
  await denemeYaz("GIRIS", kilitAnahtari, ip, "BASARILI", simdi);
  await db.kullanici.update({ where: { id: k.id }, data: { sonGiris: simdi } });
  return { ok: true, kullanici: { id: k.id, ad: k.ad } };
}

/** Geriye uyum: eski e-posta+şifre girişi (kimlikGiris e-postayı da kabul eder). */
export const epostaGiris = kimlikGiris;
