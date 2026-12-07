// V2-09: oturum jetonu imzası + yol/rol kuralları. EDGE-GÜVENLİ: yalnız Web Crypto; veritabanı / next/headers YOK
// (middleware.ts de bunu kullanır). Jeton = base64url(JSON) + "." + HMAC-SHA256.
export const OTURUM_COOKIE = "sz_oturum";
export const SITE_COOKIE = "sz_site";
export const OTURUM_SURESI_MS = 7 * 24 * 60 * 60 * 1000; // telefon+kod (pilot) oturumu: değişmedi
/** Ticari sürüm B5: e-posta+şifre oturumu 12 saat KAYAN süre (her etkin istekte middleware yeniler; 12 saat hareketsizlikte biter). */
export const OTURUM_EPOSTA_SURESI_MS = 12 * 60 * 60 * 1000;
/** Kayan yenileme eşiği: kalan süre bundan azsa (yani son yenilemeden >=5 dk geçtiyse) jeton yeniden imzalanır. */
export const OTURUM_YENILEME_ESIGI_MS = OTURUM_EPOSTA_SURESI_MS - 5 * 60 * 1000;

export type Rol = "YONETICI" | "KURUL_UYESI" | "DENETCI" | "SAKIN" | "KULLANICI";
export const ROLLER: readonly Rol[] = ["YONETICI", "KURUL_UYESI", "DENETCI", "SAKIN", "KULLANICI"];
export const ROL_ADI: Record<Rol, string> = { YONETICI: "Yönetici", KURUL_UYESI: "Kurul üyesi", DENETCI: "Denetçi", SAKIN: "Sakin", KULLANICI: "Kullanıcı (personel)" };

/** Jetondaki rol kaydı (kısa anahtarlar: s=siteId, r=rol, d=sakin için daire kodu "B-7"). */
export interface RolKaydi { s: string; r: Rol; d?: string | null }
/** k=kullaniciId, a=ad (denetim izi için), e=bitiş (ms), r=roller, m="E" -> e-posta+şifre oturumu (12 saat kayan; yoksa telefon+kod, 7 gün). */
export interface Jeton { k: string; a: string; e: number; r: RolKaydi[]; m?: "E" }

export const demoModuAcik = () => process.env.DEMO_MODE !== "false";

const DEMO_GIZLI = "sitezeka-demo-gizli-anahtar-GERCEK-DEGIL";
let uyarildi = false;
function gizli(): string {
  const g = process.env.OTURUM_GIZLI;
  if (g && g.length >= 16) return g;
  if (!demoModuAcik()) throw new Error("OTURUM_GIZLI tanımlı değil (en az 16 karakter). DEMO_MODE kapalıyken zorunlu.");
  if (!uyarildi) { uyarildi = true; console.warn("[oturum] UYARI: OTURUM_GIZLI tanımlı değil; demo sabiti kullanılıyor (yalnız DEMO)."); }
  return DEMO_GIZLI;
}

const enc = new TextEncoder();
const b64u = (b: ArrayBuffer | Uint8Array): string => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = "";
  for (const x of u) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const b64uBayt = (s: string): Uint8Array => {
  const t = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(t, (c) => c.charCodeAt(0));
};
const anahtar = (kullanim: "sign" | "verify") => crypto.subtle.importKey("raw", enc.encode(gizli()), { name: "HMAC", hash: "SHA-256" }, false, [kullanim]);

/** Genel amaçlı HMAC (giriş kodu özeti için de). */
export async function hmacHex(mesaj: string): Promise<string> {
  const imza = await crypto.subtle.sign("HMAC", await anahtar("sign"), enc.encode(mesaj));
  return [...new Uint8Array(imza)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export async function jetonImzala(j: Jeton): Promise<string> {
  const yuk = b64u(enc.encode(JSON.stringify(j)));
  const imza = await crypto.subtle.sign("HMAC", await anahtar("sign"), enc.encode(yuk));
  return `${yuk}.${b64u(imza)}`;
}

/** İmza + süre doğrular; geçersizse null. (verify: sabit zamanlı karşılaştırma) */
export async function jetonDogrula(t: string | undefined | null, simdi = Date.now()): Promise<Jeton | null> {
  if (!t) return null;
  const [yuk, imza, fazla] = t.split(".");
  if (!yuk || !imza || fazla !== undefined) return null;
  try {
    const gecerli = await crypto.subtle.verify("HMAC", await anahtar("verify"), b64uBayt(imza) as BufferSource, enc.encode(yuk));
    if (!gecerli) return null;
    const j = JSON.parse(new TextDecoder().decode(b64uBayt(yuk))) as Jeton;
    if (typeof j.k !== "string" || typeof j.a !== "string" || typeof j.e !== "number" || !Array.isArray(j.r) || j.e < simdi) return null;
    return j;
  } catch {
    return null;
  }
}

/** Aktif site: cookie'deki site kullanıcının yetkili olduğu sitelerden biriyse o; değilse ilk yetkili site. */
export function aktifRolSec(roller: RolKaydi[], siteCookie?: string | null): { siteId: string; roller: RolKaydi[] } | null {
  if (!roller.length) return null;
  const siteId = roller.some((r) => r.s === siteCookie) ? (siteCookie as string) : roller[0]!.s;
  return { siteId, roller: roller.filter((r) => r.s === siteId) };
}

export const ilkSayfa = (rol: Rol, daireKod?: string | null): string =>
  rol === "SAKIN" ? (daireKod ? `/sakin/${encodeURIComponent(daireKod)}` : "/giris") : rol === "KURUL_UYESI" ? "/raporlar" : "/panel";

/** Rol için yol izni (sunucu tarafı; menü gizlemek yetmez). izin=false ise yonlendir hedefi verilir. */
export function yolIzni(roller: Rol[], daireKod: string | null | undefined, yol: string): { izin: boolean; yonlendir?: string } {
  const bas = (p: string) => yol === p || yol.startsWith(p + "/");
  if (bas("/hesap")) return { izin: true }; // SG-1: her oturumlu kullanıcı kendi şifresini değiştirebilir
  if (roller.includes("YONETICI")) return { izin: true };
  if (roller.includes("DENETCI") || roller.includes("KULLANICI")) {
    // salt okunur/sınırlı: veri aktarımı, kurulum ve kullanıcı yönetimi ekranları kapalı (action'lar ayrıca reddeder; KY-B: KULLANICI aynı okuma ekranları)
    return bas("/aktarim") || bas("/kurulum") || bas("/ayarlar/kullanicilar") ? { izin: false, yonlendir: "/panel" } : { izin: true };
  }
  if (roller.includes("KURUL_UYESI")) {
    return bas("/raporlar") || bas("/genel-kurul") || bas("/api/rapor") ? { izin: true } : { izin: false, yonlendir: "/raporlar" };
  }
  if (roller.includes("SAKIN")) {
    if (daireKod && (yol === `/sakin/${daireKod}` || yol.startsWith(`/sakin/${daireKod}/`) || yol === `/sakin/${encodeURIComponent(daireKod)}` || yol.startsWith(`/sakin/${encodeURIComponent(daireKod)}/`))) return { izin: true };
    return { izin: false, yonlendir: ilkSayfa("SAKIN", daireKod) };
  }
  return { izin: false, yonlendir: "/giris" };
}
