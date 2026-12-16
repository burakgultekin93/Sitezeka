// /api/kayit ve /api/giris için ortak yardımcılar (yalnız sunucu).
import { NextResponse } from "next/server";
import type { KimlikSonuc } from "@/lib/kimlik";

export function istekIp(istek: Request): string {
  const ip = istek.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || istek.headers.get("x-real-ip") || "yerel";
  return ip.slice(0, 64);
}

/** CSRF freni: tarayıcı Origin gönderiyorsa Host ile aynı olmalı (sameSite=lax çerezine ek). Origin yoksa (script/test) geçer. */
export function ayniOrigin(istek: Request): boolean {
  const o = istek.headers.get("origin");
  if (!o) return true;
  try { return new URL(o).host === (istek.headers.get("x-forwarded-host") ?? istek.headers.get("host")); } catch { return false; }
}

/** JSON gövdesi (en çok 8 KB). Bozuksa null. */
export async function jsonGovde(istek: Request): Promise<Record<string, unknown> | null> {
  if (!(istek.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) return null;
  try {
    const metin = await istek.text();
    if (metin.length > 8192) return null;
    const v = JSON.parse(metin) as unknown;
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch { return null; }
}

const BASLIK = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
export const jsonYanit = (govde: unknown, status = 200, ek: Record<string, string> = {}) => NextResponse.json(govde, { status, headers: { ...BASLIK, ...ek } });
export function hataYanit(s: Extract<KimlikSonuc, { ok: false }>) {
  return jsonYanit({ ok: false, hata: s.hata, alanlar: s.alanlar }, s.durum, s.beklemeSn ? { "Retry-After": String(s.beklemeSn) } : {});
}
