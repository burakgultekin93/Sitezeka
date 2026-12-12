// POST /api/giris — e-posta ya da telefon + şifre girişi. Gövde: {kimlik | eposta, sifre} (SG-1). Pilot telefon+kod girişi (server action) AYRI ve değişmedi.
// Hatalar genel ("E-posta veya şifre hatalı"); 5 hatada 15 dk kilit (429 + Retry-After).
import { kimlikGiris } from "@/lib/kimlik";
import { oturumAc } from "@/lib/oturum";
import { ayniOrigin, hataYanit, istekIp, jsonGovde, jsonYanit } from "@/lib/kimlik-api";

export const dynamic = "force-dynamic";

export async function POST(istek: Request) {
  if (!ayniOrigin(istek)) return jsonYanit({ ok: false, hata: "İstek reddedildi." }, 403);
  const g = await jsonGovde(istek);
  if (!g) return jsonYanit({ ok: false, hata: "Geçersiz istek." }, 400);
  const s = await kimlikGiris(g.kimlik ?? g.eposta, g.sifre, istekIp(istek));
  if (!s.ok) return hataYanit(s);
  const o = await oturumAc(s.kullanici.id);
  if (!o) return jsonYanit({ ok: false, hata: "E-posta veya şifre hatalı." }, 401);
  return jsonYanit({ ok: true, kullanici: { ad: s.kullanici.ad }, yonlendir: o.yonlendir, siteVar: o.siteVar });
}
