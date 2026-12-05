// V2-09: oturum + rol bazlı yol koruması. EDGE: yalnız imza doğrulama (Web Crypto); veritabanı yok.
//  - DEMO_MODE açık (varsayılan) + oturum yok  -> yönetici sayfaları serbest (demo bozulmaz); sağ üstte "Demo yönetici" gösterilir.
//  - DEMO_MODE=false + oturum yok              -> /giris
//  - Oturum var                                 -> rol/yol kuralı (oturum-imza.ts yolIzni): sakin yalnız kendi dairesi, kurul yalnız rapor+genel kurul...
import { NextResponse, type NextRequest } from "next/server";
import { erisimKapisi } from "@/lib/erisim";
import { OTURUM_COOKIE, SITE_COOKIE, aktifRolSec, demoModuAcik, jetonDogrula, yolIzni } from "@/lib/oturum-imza";

export async function middleware(istek: NextRequest) {
  // İnternet yayını: önce erişim şifresi (ERISIM_SIFRE yoksa etkisiz).
  const kapi = await erisimKapisi(istek);
  if (kapi) return kapi;
  const yol = istek.nextUrl.pathname;
  if (yol === "/giris" || yol.startsWith("/giris/")) return NextResponse.next();
  if (yol.startsWith("/d/")) return NextResponse.next(); // P1-1: sakin davet bağlantısı herkese açık (oturumsuz); jeton + OTP sayfada doğrulanır
  const jeton = await jetonDogrula(istek.cookies.get(OTURUM_COOKIE)?.value);
  if (!jeton) {
    if (demoModuAcik()) return NextResponse.next();
    if (yol.startsWith("/api/")) return NextResponse.json({ hata: "Giriş yapmanız gerekiyor." }, { status: 401 });
    const url = istek.nextUrl.clone();
    url.pathname = "/giris";
    url.search = `?git=${encodeURIComponent(yol)}`;
    return NextResponse.redirect(url);
  }
  const sec = aktifRolSec(jeton.r, istek.cookies.get(SITE_COOKIE)?.value);
  if (!sec) return NextResponse.redirect(new URL("/giris", istek.url));
  const roller = sec.roller.map((r) => r.r);
  const izin = yolIzni(roller, sec.roller.find((r) => r.r === "SAKIN")?.d, decodeURIComponent(yol));
  if (!izin.izin) {
    if (yol.startsWith("/api/")) return NextResponse.json({ hata: "Bu işlem için yetkiniz yok." }, { status: 403 });
    if (izin.yonlendir && izin.yonlendir !== yol) return NextResponse.redirect(new URL(izin.yonlendir, istek.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"] };
