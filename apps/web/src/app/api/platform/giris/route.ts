// POST /api/platform/giris — platform yöneticisi girişi. Gövde: {eposta, sifre, kod}. Ayrı çerez (sz_platform), 8 saat.
import { NextResponse } from "next/server";
import { ayniOrigin, istekIp, jsonGovde, jsonYanit } from "@/lib/kimlik-api";
import { PLATFORM_COOKIE } from "@/lib/platform/cerez";
import { platformCerezSecenek, platformGiris } from "@/lib/platform/oturum";

export const dynamic = "force-dynamic";

export async function POST(istek: Request) {
  if (!ayniOrigin(istek)) return jsonYanit({ ok: false, hata: "İstek reddedildi." }, 403);
  const g = await jsonGovde(istek);
  if (!g) return jsonYanit({ ok: false, hata: "Geçersiz istek." }, 400);
  const s = await platformGiris(g.eposta, g.sifre, g.kod, istekIp(istek));
  if (!s.ok) return jsonYanit({ ok: false, hata: s.hata }, s.durum, s.beklemeSn ? { "Retry-After": String(s.beklemeSn) } : {});
  const y = jsonYanit({ ok: true, yonlendir: "/platform" });
  (y as NextResponse).cookies.set(PLATFORM_COOKIE, s.jeton, platformCerezSecenek());
  return y;
}
