// POST /api/kayit — herkese açık kayıt (yalnız ACIK_KAYIT=true). Gövde: {ad, eposta, telefon?, sifre, sifreTekrar?, kvkkOnay:true, kosulOnay:true, web_sitesi:"" (honeypot)}.
// Başarı: oturum çerezi açılır; sitesi yok -> {yonlendir:"/kurulum", siteVar:false}. Site kurulum sihirbazı B5.
import { acikKayit } from "@/lib/yol-kapi";
import { kayitOl } from "@/lib/kimlik";
import { oturumAc } from "@/lib/oturum";
import { ayniOrigin, hataYanit, istekIp, jsonGovde, jsonYanit } from "@/lib/kimlik-api";

export const dynamic = "force-dynamic";

export async function POST(istek: Request) {
  if (!acikKayit()) return jsonYanit({ ok: false, hata: "Kayıt şu an kapalı." }, 403);
  if (!ayniOrigin(istek)) return jsonYanit({ ok: false, hata: "İstek reddedildi." }, 403);
  const g = await jsonGovde(istek);
  if (!g) return jsonYanit({ ok: false, hata: "Geçersiz istek." }, 400);
  const s = await kayitOl(g, istekIp(istek));
  if (!s.ok) return hataYanit(s);
  if (s.sahte) return jsonYanit({ ok: true, yonlendir: "/kurulum", siteVar: false }); // honeypot: oturum AÇILMAZ
  const o = await oturumAc(s.kullanici.id);
  return jsonYanit({ ok: true, kullanici: { ad: s.kullanici.ad }, yonlendir: o?.yonlendir ?? "/kurulum", siteVar: o?.siteVar ?? false });
}
