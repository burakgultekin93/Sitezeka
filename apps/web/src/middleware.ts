// V2-09: oturum + rol bazlı yol koruması. EDGE: yalnız imza doğrulama (Web Crypto); veritabanı yok.
//  - DEMO_MODE açık (varsayılan) + oturum yok  -> yönetici sayfaları serbest (demo bozulmaz); sağ üstte "Demo yönetici" gösterilir.
//  - DEMO_MODE=false + oturum yok              -> /giris
//  - Oturum var                                 -> rol/yol kuralı (oturum-imza.ts yolIzni): sakin yalnız kendi dairesi, kurul yalnız rapor+genel kurul...
import { NextResponse, type NextRequest } from "next/server";
import { erisimKapisi } from "@/lib/erisim";
import { acikKayit, erisimKapisiUygulanir, sitesizYolu, ziyaretciYolu } from "@/lib/yol-kapi";
import { kokAlanMi, kokAlanYolu, uygulamaUrl } from "@/lib/alan";
import { cspUret, nonceUret } from "@/lib/csp";
import { DESTEK_COOKIE, destekCerezleriGecerli, PLATFORM_COOKIE, platformCikisYolu, platformGirisYolu, platformJetonDogrula, platformYolu } from "@/lib/platform/cerez";
import { OTURUM_COOKIE, OTURUM_EPOSTA_SURESI_MS, OTURUM_YENILEME_ESIGI_MS, SITE_COOKIE, aktifRolSec, demoModuAcik, jetonDogrula, jetonImzala, yolIzni } from "@/lib/oturum-imza";

export async function middleware(istek: NextRequest) {
  // CSP: istek başına nonce. Next, istek başlığındaki CSP'den nonce'u okuyup kendi betiklerine ekler; layout x-nonce ile tema betiğine verir.
  const nonce = nonceUret();
  const csp = cspUret(nonce, process.env.NODE_ENV !== "production");
  const istekBasliklari = new Headers(istek.headers);
  istekBasliklari.set("x-nonce", nonce);
  istekBasliklari.set("content-security-policy", csp);
  const devam = () => NextResponse.next({ request: { headers: istekBasliklari } });
  // WEB-2: tanıtım (kök) alanı. "/" -> /tanitim (yeniden yazım); yalnız tanıtım/yasal yolları açık, gerisi uygulama alanına yönlenir. Oturum/kapı uygulanmaz (herkese açık).
  const kok = kokAlanMi(istek.headers.get("host"));
  let yanit: NextResponse;
  if (kok) {
    const yol = istek.nextUrl.pathname;
    if (!kokAlanYolu(yol)) {
      const app = uygulamaUrl();
      if (yol.startsWith("/api/") || !app) yanit = new NextResponse("Bulunamadı", { status: 404 });
      else yanit = NextResponse.redirect(`${app}${yol}${istek.nextUrl.search}`, 307);
    } else if (yol === "/" || yol === "/tanitim") {
      const url = istek.nextUrl.clone(); url.pathname = "/tanitim";
      yanit = NextResponse.rewrite(url, { request: { headers: istekBasliklari } });
    } else yanit = devam();
    if (yanit.status < 300) yanit.headers.set("X-Robots-Tag", "index, follow"); // kök alan aranabilir (uygulama alanı noindex kalır)
  } else { yanit = await kapiIslem(istek, devam); await oturumuKaydir(istek, yanit); }
  yanit.headers.set("Content-Security-Policy", csp);
  return yanit;
}

/** B5: e-posta oturumu (m="E") 12 saat KAYAN: etkin istekte jeton yeniden imzalanır/çerez yenilenir. Telefon+kod oturumu etkilenmez. */
async function oturumuKaydir(istek: NextRequest, yanit: NextResponse): Promise<void> {
  const ham = istek.cookies.get(OTURUM_COOKIE)?.value;
  if (!ham) return;
  const j = await jetonDogrula(ham);
  if (!j || j.m !== "E" || j.e - Date.now() > OTURUM_YENILEME_ESIGI_MS) return;
  yanit.cookies.set(OTURUM_COOKIE, await jetonImzala({ ...j, e: Date.now() + OTURUM_EPOSTA_SURESI_MS }), {
    httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: Math.floor(OTURUM_EPOSTA_SURESI_MS / 1000),
  });
}

async function kapiIslem(istek: NextRequest, devam: () => NextResponse): Promise<NextResponse> {
  // İnternet yayını: önce erişim şifresi (ERISIM_SIFRE yoksa etkisiz). ACIK_KAYIT=true iken kapı HİÇ uygulanmaz: uygulama ekranlarını oturum korur,
  // oturumsuz yalnız ZIYARETCI_YOLLARI açıktır (lib/yol-kapi.ts = tek yol listesi).
  const kapi = erisimKapisiUygulanir() ? await erisimKapisi(istek) : null;
  if (kapi) return kapi;
  const yol = istek.nextUrl.pathname;
  // B6: /platform ve /api/platform kendi çerezi/kapısıyla çalışır (site oturumundan bağımsız). Geçerli platform oturumu yoksa (giriş hariç) 404: yolun varlığı belli olmaz.
  if (platformYolu(yol)) {
    if (platformGirisYolu(yol) || platformCikisYolu(yol) || (await platformJetonDogrula(istek.cookies.get(PLATFORM_COOKIE)?.value))) return devam();
    return new NextResponse("Bulunamadı", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  if (yol === "/giris" || yol.startsWith("/giris/")) return devam();
  if (yol.startsWith("/d/")) return devam(); // P1-1: sakin davet bağlantısı herkese açık (oturumsuz); jeton + OTP sayfada doğrulanır
  // PL-K1: destek modu = geçerli platform çerezi + geçerli destek çerezi (aynı yönetici). Site yönetici yetkisiyle devam; DB doğrulaması aktifBaglam'da.
  if (await destekCerezleriGecerli(istek.cookies.get(PLATFORM_COOKIE)?.value, istek.cookies.get(DESTEK_COOKIE)?.value)) return devam();
  const jeton = await jetonDogrula(istek.cookies.get(OTURUM_COOKIE)?.value);
  if (!jeton) {
    const oturumsuzIzin = acikKayit() ? ziyaretciYolu(yol) : yol === "/api/giris" || yol === "/api/kayit"; // kayıt kapalıyken yalnız kimlik API'leri (kayıt zaten 403 döner)
    if (oturumsuzIzin) return devam();
    if (demoModuAcik()) return devam();
    if (yol.startsWith("/api/")) return NextResponse.json({ hata: "Giriş yapmanız gerekiyor." }, { status: 401 });
    const url = istek.nextUrl.clone();
    url.pathname = "/giris";
    url.search = `?git=${encodeURIComponent(yol)}`;
    return NextResponse.redirect(url);
  }
  const sec = aktifRolSec(jeton.r, istek.cookies.get(SITE_COOKIE)?.value);
  if (!sec) {
    // Ticari sürüm: e-posta ile yeni kayıt olan kullanıcının henüz sitesi yok -> yalnız kurulum + kimlik yolları; diğerleri /kurulum'a.
    if (jeton.r.length === 0) {
      if (sitesizYolu(yol)) return devam();
      if (yol.startsWith("/api/")) return NextResponse.json({ hata: "Önce site kurulumunu tamamlayın." }, { status: 403 });
      return NextResponse.redirect(new URL("/kurulum", istek.url));
    }
    return NextResponse.redirect(new URL("/giris", istek.url));
  }
  const roller = sec.roller.map((r) => r.r);
  const izin = yolIzni(roller, sec.roller.find((r) => r.r === "SAKIN")?.d, decodeURIComponent(yol));
  if (!izin.izin) {
    if (yol.startsWith("/api/")) return NextResponse.json({ hata: "Bu işlem için yetkiniz yok." }, { status: 403 });
    if (izin.yonlendir && izin.yonlendir !== yol) return NextResponse.redirect(new URL(izin.yonlendir, istek.url));
  }
  return devam();
}

// SK-1: yalnız GERÇEK statik uzantılar hariç. Eskiden ".*\\..*" her noktalı yolu (ör. /sakin/1.-4) dosya sayıp middleware'i (oturum+CSP) atlıyordu.
export const config = { matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpe?g|gif|svg|ico|webp|avif|css|js|map|txt|xml|woff2?|ttf|otf|webmanifest)$).*)"] };
