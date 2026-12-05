"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { SITE_ADI } from "@/lib/veri/daireler";
import { demoModuAcik, oturumGetir, oturumYenile, yetkiliSiteler } from "@/lib/oturum";
import { SITE_COOKIE } from "@/lib/veri/site-secim";
import { tumunuDogrula, type KurulumGirdi, type KurulumSonuc } from "@/lib/veri/kurulum-tipler";
import { siteKurCekirdek } from "@/lib/veri/kurulum-cekirdek";

/** Yeni site kurar. Kalevar Demo Sitesi'ne dokunmaz. Girdi sunucuda yeniden doğrulanır. */
export async function siteKur(g: KurulumGirdi): Promise<KurulumSonuc> {
  try {
    // V2-09: oturum varsa yalnız YONETICI (ya da henüz hiç rolü olmayan) kullanıcı site kurabilir; denetçi/kurul/sakin kuramaz.
    const o = await oturumGetir();
    if (o && o.roller.length && !o.roller.some((r) => r.rol === "YONETICI")) return { tamam: false, mesaj: "Bu rol yeni site kuramaz." };
    const hatalar = tumunuDogrula(g);
    const ilk = Object.values(hatalar)[0];
    if (ilk) return { tamam: false, mesaj: ilk };

    const ad = g.siteAdi.trim();
    if (ad.toLocaleLowerCase("tr") === SITE_ADI.toLocaleLowerCase("tr")) return { tamam: false, mesaj: "Bu ad demo siteye ait. Kendi sitenizin adını yazın." };
    const var_ = await db.site.findFirst({ where: { ad } });
    if (var_) return { tamam: false, mesaj: `“${ad}” adında bir site zaten var. Başka bir ad yazın ya da “Siteler” listesinden onu seçin.` };

    const sonuc = await db.$transaction(async (tx) => {
      // Kurucu kullanıcı = YONETICI. Oturum yoksa (DEMO) demo yöneticiye bağlanır; böylece giriş yapınca site görünür.
      const kurucu = o ? { id: o.kullaniciId } : demoModuAcik() ? await tx.kullanici.findUnique({ where: { telefon: "05550000001" }, select: { id: true } }) : null;
      return siteKurCekirdek(tx, g, kurucu?.id ?? null, o?.ad ?? "Demo yönetici", "Kurulum sihirbazı");
    }, { timeout: 60_000, maxWait: 10_000 });

    (await cookies()).set(SITE_COOKIE, sonuc.siteId, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
    await oturumYenile(); // jetondaki rol listesine yeni site girsin
    revalidatePath("/", "layout");
    return { tamam: true, ...sonuc };
  } catch {
    return { tamam: false, mesaj: "Site oluşturulamadı; hiçbir kayıt eklenmedi. Lütfen bilgileri kontrol edip yeniden deneyin." };
  }
}

/** Site seçici: id = yeni site; null = demo siteye dön. */
export async function siteSec(id: string | null): Promise<void> {
  const c = await cookies();
  const izinli = new Set((await yetkiliSiteler()).map((x) => x.id));
  if (id && izinli.has(id) && (await db.site.findUnique({ where: { id }, select: { id: true } }))) c.set(SITE_COOKIE, id, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  else c.delete(SITE_COOKIE);
  revalidatePath("/", "layout");
}
