"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { KALEM_ADI } from "@/lib/format";
import { SITE_ADI } from "@/lib/veri/daireler";
import { oturumGetir, oturumYenile, yetkiliSiteler } from "@/lib/oturum";
import { SITE_COOKIE } from "@/lib/veri/site-secim";
import { blokAdi, etkinBloklar, tlKurus, toplamDaire, tumunuDogrula, type KurulumGirdi, type KurulumSonuc } from "@/lib/veri/kurulum-tipler";

const KALEMLER = ["AIDAT", "YAKIT", "DEMIRBAS", "ELEKTRIK", "SU", "DOGALGAZ", "DIGER", "EK_BUTCE", "DEVIR"] as const;
const EK_AD: Record<string, string> = { EK_BUTCE: "Ek bütçe", DEVIR: "Devir bakiyesi" };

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

    const bloklar = etkinBloklar(g);
    const toplam = toplamDaire(g);
    const arsaVar = g.arsaPayi === "esit";
    const aidatKurus = g.aidatTL.trim() === "" ? null : tlKurus(g.aidatTL);

    const sonuc = await db.$transaction(async (tx) => {
      const site = await tx.site.create({ data: { ad } });
      await tx.siteAyar.create({ data: { siteId: site.id } }); // varsayılanlar şemadan gelir
      await tx.kalem.createMany({ data: KALEMLER.map((kod) => ({ siteId: site.id, kod, ad: KALEM_ADI[kod] ?? EK_AD[kod] ?? kod })) });
      await tx.kasaHesap.create({ data: { siteId: site.id, ad: "Nakit Kasa", tur: "KASA", hesapKod: "100", sira: 0 } });
      const grup = aidatKurus
        ? await tx.aidatGrubu.create({ data: { siteId: site.id, ad: g.aidatYontem === "sabit" ? "Sabit aidat" : "Arsa payına göre aidat (aylık toplam)", tutarKurus: aidatKurus } })
        : null;

      let daireSayisi = 0;
      for (let i = 0; i < bloklar.length; i++) {
        const b = bloklar[i]!;
        const n = b.mod === "kat" ? b.kat * b.katDaire : b.toplam;
        const blok = await tx.blok.create({ data: { siteId: site.id, ad: blokAdi(i, g.adlandirma) } });
        await tx.daire.createMany({
          data: Array.from({ length: n }, (_, k) => ({
            siteId: site.id, blokId: blok.id, no: String(k + 1), m2: 0, kisiSayisi: 1,
            arsaPayi: arsaVar ? 1 : 0, arsaPayiPayda: arsaVar ? toplam : 1, // 0/1 = "henüz girilmedi"
            aidatGrubuId: grup && g.aidatYontem === "sabit" ? grup.id : null,
          })),
        });
        daireSayisi += n;
      }
      const daireler = await tx.daire.findMany({ where: { siteId: site.id }, select: { id: true } });
      // "0 kayıtla başarılı" denmez: oluşan sayı beklenenle uyuşmuyorsa her şey geri alınır.
      if (daireler.length < 1 || daireler.length !== daireSayisi) throw new Error("Daireler oluşturulamadı.");
      await tx.cariHesap.createMany({ data: daireler.map((d) => ({ siteId: site.id, tur: "UYE_MALIK" as const, daireId: d.id, ad: "Malik bilgisi girilmedi" })) });
      // Kurucu kullanıcı = YONETICI. Oturum yoksa (DEMO) demo yöneticiye bağlanır; böylece giriş yapınca site görünür.
      const kurucu = o ? { id: o.kullaniciId } : await tx.kullanici.findUnique({ where: { telefon: "05550000001" }, select: { id: true } });
      if (kurucu) await tx.kullaniciRol.create({ data: { kullaniciId: kurucu.id, siteId: site.id, rol: "YONETICI" } });
      await tx.denetimIzi.create({
        data: { siteId: site.id, tablo: "Site", kayitId: site.id, islem: "OLUSTUR", kullanici: "Demo yönetici", sonraki: JSON.stringify({ il: g.il.trim(), ilce: g.ilce.trim(), tip: g.tip, blok: bloklar.length, daire: daireSayisi }), neden: "Kurulum sihirbazı" },
      });
      return { siteId: site.id, blokSayisi: bloklar.length, daireSayisi };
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
