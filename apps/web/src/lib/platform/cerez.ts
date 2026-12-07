// B6: platform oturum çerezi — EDGE-GÜVENLİ (yalnız Web Crypto; middleware de kullanır). Site oturumundan (sz_oturum) BAĞIMSIZ:
// ayrı çerez adı + ayrı imza etki alanı ("sz-platform-v1|" öneki). 8 saat MUTLAK süre. OTURUM_GIZLI yoksa (demo sabiti DAHİL) platform oturumu açılmaz/doğrulanmaz.
export const PLATFORM_COOKIE = "sz_platform";
export const PLATFORM_OTURUM_MS = 8 * 60 * 60 * 1000;

export interface PlatformJeton { k: string; e: number }

const enc = new TextEncoder();
const b64u = (u: Uint8Array): string => { let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const b64uBayt = (s: string): Uint8Array => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function gizli(): string | null {
  const g = process.env.OTURUM_GIZLI;
  return g && g.length >= 16 ? g : null;
}
const anahtar = (g: string, k: "sign" | "verify") => crypto.subtle.importKey("raw", enc.encode(g), { name: "HMAC", hash: "SHA-256" }, false, [k]);

export async function platformJetonImzala(kullaniciId: string, simdi = Date.now()): Promise<string | null> {
  const g = gizli();
  if (!g) return null;
  const yuk = b64u(enc.encode(JSON.stringify({ k: kullaniciId, e: simdi + PLATFORM_OTURUM_MS } satisfies PlatformJeton)));
  const imza = await crypto.subtle.sign("HMAC", await anahtar(g, "sign"), enc.encode(`sz-platform-v1|${yuk}`));
  return `${yuk}.${b64u(new Uint8Array(imza))}`;
}

export async function platformJetonDogrula(t: string | undefined | null, simdi = Date.now()): Promise<PlatformJeton | null> {
  const g = gizli();
  if (!g || !t) return null;
  const [yuk, imza, fazla] = t.split(".");
  if (!yuk || !imza || fazla !== undefined) return null;
  try {
    if (!(await crypto.subtle.verify("HMAC", await anahtar(g, "verify"), b64uBayt(imza) as BufferSource, enc.encode(`sz-platform-v1|${yuk}`)))) return null;
    const j = JSON.parse(new TextDecoder().decode(b64uBayt(yuk))) as PlatformJeton;
    return typeof j.k === "string" && typeof j.e === "number" && j.e > simdi ? j : null;
  } catch { return null; }
}

/** Platform yolu mu (sayfa ya da API)? Giriş yolları ayrıdır. */
export const platformYolu = (yol: string): boolean => yol === "/platform" || yol.startsWith("/platform/") || yol === "/api/platform" || yol.startsWith("/api/platform/");
export const platformGirisYolu = (yol: string): boolean => yol === "/platform/giris" || yol === "/api/platform/giris";
/** Çıkış uç noktası: oturum olsun olmasın erişilir (çerezi silip girişe yönlendirir). */
export const platformCikisYolu = (yol: string): boolean => yol === "/api/platform/cikis";
