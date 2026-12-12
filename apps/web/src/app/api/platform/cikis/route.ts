// GET/POST /api/platform/cikis — platform çerezini siler (site oturumuna dokunmaz); oturum olsun olmasın 303 ile /platform/giris.
// Location göreli: proxy (Caddy) arkasında istek.url iç adres olabilir; tarayıcı göreli adresi kendi alanına göre çözer.
import { NextResponse } from "next/server";
import { PLATFORM_COOKIE } from "@/lib/platform/cerez";
import { platformCerezSecenek } from "@/lib/platform/oturum";

export const dynamic = "force-dynamic";

function cikis(): NextResponse {
  const y = new NextResponse(null, { status: 303, headers: { Location: "/platform/giris", "Cache-Control": "no-store" } });
  y.cookies.set(PLATFORM_COOKIE, "", { ...platformCerezSecenek(), maxAge: 0 });
  return y;
}

export const GET = cikis;
export const POST = cikis;
