"use server";
import { izinGerekli } from "@/lib/yetki";
import { revalidatePath } from "next/cache";
import { bakiyeHesapla } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { BUGUN, ayarDonustur, ayarGetir, daireBul } from "@/lib/veri/daireler";

export interface AyarDegerleri {
  mahsupSirasi: "ESKI_BORC_ONCE" | "KALEM_SIRASI";
  tazminatSirasi: "TAZMINAT_ONCE" | "ANAPARA_ONCE";
  kalemSirasi: string;
  gecikmeYontemi: "GUN_BAZLI" | "TAM_AY";
}

interface Tutarlar { anaparaKurus: number; tazminatKurus: number; toplamKurus: number }
export interface OnizlemeSonucu {
  daire: string;
  sakin: string;
  once: Tutarlar;
  sonra: Tutarlar;
  kalemler: { kalem: string; once: Tutarlar; sonra: Tutarlar }[];
  /** Yalnızca değişen borç satırları */
  satirlar: { id: string; kalem: string; donem: string; onceKurus: number; sonraKurus: number }[];
}

const MAHSUP = ["ESKI_BORC_ONCE", "KALEM_SIRASI"];
const TAZMINAT = ["TAZMINAT_ONCE", "ANAPARA_ONCE"];
const YONTEM = ["GUN_BAZLI", "TAM_AY"];
const KALEMLER = ["AIDAT", "YAKIT", "DEMIRBAS", "ELEKTRIK", "SU", "DOGALGAZ", "DIGER"];

function dogrula(a: AyarDegerleri): AyarDegerleri {
  const sira = a.kalemSirasi.split(",").map((s) => s.trim());
  if (
    !MAHSUP.includes(a.mahsupSirasi) || !TAZMINAT.includes(a.tazminatSirasi) || !YONTEM.includes(a.gecikmeYontemi) ||
    sira.length !== KALEMLER.length || !KALEMLER.every((k) => sira.includes(k))
  ) throw new Error("Geçersiz ayar");
  return { ...a, kalemSirasi: sira.join(",") };
}

const topla = (r: ReturnType<typeof bakiyeHesapla>): Tutarlar => ({
  anaparaKurus: r.anaparaToplamKurus, tazminatKurus: r.tazminatKalanToplamKurus, toplamKurus: r.borcBakiyesiKurus,
});

/** Seçili örnek daire için kayıtlı ayar ile önerilen ayarı bakiyeHesapla ile karşılaştırır. Hiçbir şey kaydetmez. */
export async function onizle(daireId: string, oneri: AyarDegerleri): Promise<OnizlemeSonucu | null> {
  const yeni = dogrula(oneri);
  const d = await daireBul(daireId);
  if (!d) return null;
  const { ayar } = await ayarGetir();
  const once = bakiyeHesapla(d.borclar, d.odemeler, BUGUN, ayarDonustur(ayar));
  const sonra = bakiyeHesapla(d.borclar, d.odemeler, BUGUN, ayarDonustur({ ...ayar, ...yeni }));
  const kodlar = [...new Set([...Object.keys(once.kalemBakiyeleri), ...Object.keys(sonra.kalemBakiyeleri)])];
  const bos = { anaparaKurus: 0, tazminatKurus: 0, toplamKurus: 0 };
  const eski = new Map(once.borclar.map((b) => [b.id, b.toplamKurus]));
  const ham = new Map(d.borclar.map((b) => [b.id, b]));
  return {
    daire: d.id,
    sakin: d.sakin,
    once: topla(once),
    sonra: topla(sonra),
    kalemler: kodlar.map((kalem) => ({ kalem, once: once.kalemBakiyeleri[kalem] ?? bos, sonra: sonra.kalemBakiyeleri[kalem] ?? bos })),
    satirlar: sonra.borclar
      .filter((b) => b.toplamKurus !== eski.get(b.id))
      .map((b) => ({ id: b.id, kalem: b.kalem, donem: ham.get(b.id)!.donem, onceKurus: eski.get(b.id) ?? 0, sonraKurus: b.toplamKurus })),
  };
}

/** SiteAyar'ı günceller ve DenetimIzi yazar. Mahsup kayıtları yeniden üretilmez: sayfalar her istekte bakiyeHesapla çalıştırır. */
export async function kaydet(yeni: AyarDegerleri, onayVerildi: boolean): Promise<{ tamam: boolean }> {
  await izinGerekli("ayar.degistir");
  if (!onayVerildi) throw new Error("Onay gerekli");
  const v = dogrula(yeni);
  const { siteId, ayar } = await ayarGetir();
  const sec = (a: AyarDegerleri) => ({ mahsupSirasi: a.mahsupSirasi, tazminatSirasi: a.tazminatSirasi, kalemSirasi: a.kalemSirasi, gecikmeYontemi: a.gecikmeYontemi });
  await db.$transaction([
    db.siteAyar.update({ where: { siteId }, data: v }),
    db.denetimIzi.create({
      data: {
        siteId, tablo: "SiteAyar", kayitId: ayar.id, islem: "DUZELT", kullanici: "Demo yönetici",
        onceki: JSON.stringify(sec(ayar as unknown as AyarDegerleri)), sonraki: JSON.stringify(sec(v)),
        neden: "Tahsilat ayarı değiştirildi; onay kutusu işaretlendi",
      },
    }),
  ]);
  revalidatePath("/", "layout");
  return { tamam: true };
}
