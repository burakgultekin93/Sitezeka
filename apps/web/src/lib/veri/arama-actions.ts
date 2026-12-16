"use server";
// Genel arama (komut çubuğu). Sunucuda, aktif siteId'ye ve role göre süzülür.
// Sonuçta yalnız daire kodu, kişi adı ve rolü döner: TCKN / telefon / e-posta ASLA.
import { db } from "@/lib/db";
import { daireKodu } from "@/lib/daire-kod";
import { aktifBaglam } from "@/lib/oturum";
import { ISLEMLER, eslesir, kodSadelestir, norm, type AramaSonucu } from "@/lib/arama";
import { menuRoleGore, ustCubukRoleGore, type MenuRol } from "@/components/yerlesim/menu";

const LIMIT = 6;

export async function genelAra(sorgu: string): Promise<AramaSonucu[]> {
  const q = String(sorgu ?? "").trim().slice(0, 100);
  const b = await aktifBaglam();
  const rol = (["YONETICI", "DENETCI", "KURUL_UYESI", "SAKIN"] as MenuRol[]).find((r) => b.roller.includes(r));
  if (!rol || rol === "SAKIN") return []; // sakin yönetici ekranlarını/işlemlerini görmez

  // İzinli sayfalar = o rolün menüsü (+ üst çubuk). İşlemler de yalnız izinli sayfalara gider.
  const sayfalar = [...menuRoleGore(rol).flatMap((g) => g.maddeler), ...ustCubukRoleGore(rol)];
  const izinli = (href: string) => sayfalar.some((s) => href === s.href || href.startsWith(s.href + "/"));
  const sonuc: AramaSonucu[] = [];

  if (rol !== "KURUL_UYESI" && q) {
    const kod = kodSadelestir(q);
    const [daireler, bagler] = await Promise.all([
      db.daire.findMany({ where: { siteId: b.siteId }, select: { no: true, blok: { select: { ad: true } } } }),
      db.daireKisi.findMany({ where: { siteId: b.siteId, bitis: null }, select: { rol: true, kisi: { select: { ad: true } }, daire: { select: { no: true, blok: { select: { ad: true } } } } } }),
    ]);
    const kodu = (blok: string, no: string) => daireKodu(blok, no);
    daireler
      .map((d) => kodu(d.blok.ad, d.no))
      .filter((k) => kod.length >= 2 && kodSadelestir(k).startsWith(kod))
      .sort((a, c) => a.localeCompare(c, "tr", { numeric: true }))
      .slice(0, LIMIT)
      .forEach((k) => sonuc.push({ id: `daire-${k}`, grup: "daire", baslik: `Daire ${k}`, alt: "Bakiye ve hareketler", href: `/bakiye/${encodeURIComponent(k)}` }));
    bagler
      .filter((x) => eslesir(q, x.kisi.ad))
      .slice(0, LIMIT)
      .forEach((x) => {
        const k = kodu(x.daire.blok.ad, x.daire.no);
        sonuc.push({ id: `kisi-${k}-${x.rol}-${norm(x.kisi.ad)}`, grup: "kisi", baslik: x.kisi.ad, alt: `${x.rol === "MALIK" ? "Malik" : "Kiracı"} · Daire ${k}`, href: `/bakiye/${encodeURIComponent(k)}` });
      });
  }

  ISLEMLER.filter((i) => izinli(i.href) && (!q || eslesir(q, i.baslik, i.anahtar)))
    .slice(0, q ? LIMIT : 5)
    .forEach((i) => sonuc.push({ id: `islem-${i.href}`, grup: "islem", baslik: i.baslik, href: i.href }));

  sayfalar.filter((s) => !q || eslesir(q, s.ad))
    .slice(0, q ? LIMIT : 6)
    .forEach((s) => sonuc.push({ id: `sayfa-${s.href}`, grup: "sayfa", baslik: s.ad, href: s.href }));

  if (q && ustCubukRoleGore(rol).some((m) => m.href === "/asistan")) {
    sonuc.push({ id: "ai", grup: "ai", baslik: `AI'a sor: ${q}`, alt: "Asistan cevap hazırlar; siz onaylamadan işlem yapmaz", href: `/asistan?soru=${encodeURIComponent(q)}` });
  }
  return sonuc;
}
