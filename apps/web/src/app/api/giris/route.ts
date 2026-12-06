// POST /api/giris — e-posta + şifre girişi. Gövde: {eposta, sifre}. Pilot telefon+kod girişi (server action) AYRI ve değişmedi.
// Hatalar genel ("E-posta veya şifre hatalı"); 5 hatada 15 dk kilit (429 + Retry-After).
import { epostaGiris } from "@/lib/kimlik";
import { oturumAc } from "@/lib/oturum";
import { ayniOrigin, hataYanit, istekIp, jsonGovde, jsonYanit } from "@/lib/kimlik-api";

export const dynamic = "force-dynamic";

export async function POST(istek: Request) {
  if (!ayniOrigin(istek)) return jsonYanit({ ok: false, hata: "İstek reddedildi." }, 403);
  const g = await jsonGovde(istek);
  if (!g) return jsonYanit({ ok: false, hata: "Geçersiz istek." }, 400);
  const s = await epostaGiris(g.eposta, g.sifre, istekIp(istek));
  if (!s.ok) return hataYanit(s);
  const o = await oturumAc(s.kullanici.id);
  if (!o) return jsonYanit({ ok: false, hata: "E-posta veya şifre hatalı." }, 401);
  return jsonYanit({ ok: true, kullanici: { ad: s.kullanici.ad }, yonlendir: o.yonlendir, siteVar: o.siteVar });
}
