// POST /api/platform/cikis — platform çerezini siler (site oturumuna dokunmaz).
import { NextResponse } from "next/server";
import { PLATFORM_COOKIE } from "@/lib/platform/cerez";

export const dynamic = "force-dynamic";

export async function POST(istek: Request) {
  const y = NextResponse.redirect(new URL("/platform/giris", istek.url), 303);
  y.cookies.set(PLATFORM_COOKIE, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  y.headers.set("Cache-Control", "no-store");
  return y;
}
