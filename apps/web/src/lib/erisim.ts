// İnternete açılan demo için erişim kapısı (EDGE-GÜVENLİ: yalnız Web Crypto).
// ERISIM_SIFRE tanımlı değilse kapı kapalıdır (yerel demo aynen çalışır).
// Tanımlıysa üç yoldan girilir: (1) paylaşılan bağlantı ?erisim=<şifre>, (2) tarayıcının şifre kutusu
// (HTTP Basic, kullanıcı adı önemsiz), (3) bağlantıyla girilince konan 30 günlük çerez.
import { NextResponse, type NextRequest } from "next/server";

export const ERISIM_COOKIE = "sz_erisim";
const ERISIM_PARAM = "erisim";
const SURE_SN = 30 * 24 * 60 * 60;

async function ozet(sifre: string): Promise<string> {
  const veri = new TextEncoder().encode(`sitezeka-erisim:${sifre}`);
  const h = await crypto.subtle.digest("SHA-256", veri);
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
}

function esit(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i++) fark |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return fark === 0;
}

function basicSifre(istek: NextRequest): string | null {
  const b = istek.headers.get("authorization");
  if (!b || !b.toLowerCase().startsWith("basic ")) return null;
  try {
    const cozuk = atob(b.slice(6).trim());
    const i = cozuk.indexOf(":");
    return i >= 0 ? cozuk.slice(i + 1) : cozuk;
  } catch {
    return null;
  }
}

function cerezKoy(yanit: NextResponse, deger: string) {
  yanit.cookies.set(ERISIM_COOKIE, deger, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: SURE_SN });
  return yanit;
}

/** Erişim yoksa döndürülecek yanıtı verir; erişim varsa null (istek devam eder). */
export async function erisimKapisi(istek: NextRequest): Promise<NextResponse | null> {
  const sifre = process.env.ERISIM_SIFRE;
  if (!sifre) return null;
  const beklenen = await ozet(sifre);

  const cerez = istek.cookies.get(ERISIM_COOKIE)?.value;
  const param = istek.nextUrl.searchParams.get(ERISIM_PARAM);

  if (param !== null) {
    if (esit(await ozet(param), beklenen)) {
      const url = istek.nextUrl.clone();
      url.searchParams.delete(ERISIM_PARAM);
      return cerezKoy(NextResponse.redirect(url), beklenen);
    }
  } else if (cerez && esit(cerez, beklenen)) {
    return null;
  }

  const basic = basicSifre(istek);
  if (basic !== null && esit(await ozet(basic), beklenen)) {
    // Tarayıcı şifreyi her istekte kendisi gönderir; çerez gerekmez.
    return null;
  }

  return new NextResponse("Bu demo şifre korumalıdır.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Doku Yönetim demo", charset="UTF-8"',
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    },
  });
}
