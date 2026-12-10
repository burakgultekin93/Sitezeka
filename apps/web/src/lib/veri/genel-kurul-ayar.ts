// P6-B: genel kurul site ayarları (olağan toplantı periyodu + toplantı nisabı modu). Her sorgu siteId ile; değişiklik DenetimIzi'ne yazılır.
// Hukuk: yönetim planına dayanan sayı/oran = TASLAK — AVUKAT ONAYI BEKLİYOR; emredici kanun hükümleri saklıdır.
import { genelKurulAyariDogrula, katMulkiyetiDurumuCoz, nisapAyariOlustur, type GenelKurulSiteAyari } from "@sitezeka/genel-kurul";
import { GENEL_KURUL_AD } from "@sitezeka/takvim";
import { db } from "@/lib/db";
import { aktifBaglam } from "@/lib/oturum";

export class GenelKurulAyarHatasi extends Error {}

const oku = (a: { genelKurulPeriyot: string; nisapModu: string; nisapSabitSayi: number | null; nisapOzelYuzde: number | null; planElektronikCagri: boolean; katMulkiyetiDurumu: string } | null): GenelKurulSiteAyari => ({
  genelKurulPeriyot: a?.genelKurulPeriyot === "IKI_YILLIK" ? "IKI_YILLIK" : "YILLIK",
  nisapModu: a?.nisapModu === "SABIT_SAYI" || a?.nisapModu === "OZEL_ORAN" ? a.nisapModu : "KANUNI",
  nisapSabitSayi: a?.nisapSabitSayi ?? null, nisapOzelYuzde: a?.nisapOzelYuzde ?? null,
  planElektronikCagri: a?.planElektronikCagri === true, katMulkiyetiDurumu: katMulkiyetiDurumuCoz(a?.katMulkiyetiDurumu),
});

export async function genelKurulAyariOku(siteId?: string): Promise<{ siteId: string; ayar: GenelKurulSiteAyari; bolumSayisi: number }> {
  const sid = siteId ?? (await aktifBaglam()).siteId;
  const [a, bolumSayisi] = await Promise.all([db.siteAyar.findUnique({ where: { siteId: sid } }), db.daire.count({ where: { siteId: sid } })]);
  return { siteId: sid, ayar: oku(a), bolumSayisi };
}

/** nisapHesapla'ya verilecek ayar parçası (siteId ile). */
export async function nisapAyari(siteId?: string) {
  return nisapAyariOlustur((await genelKurulAyariOku(siteId)).ayar);
}

/** Ayarı kaydeder; varsa "Olağan genel kurul toplantısı" yükümlülüğünün periyodunu da eşler (yükümlülük silinmez, güncellenir + iz). */
export async function genelKurulAyariKaydet(girdi: Partial<GenelKurulSiteAyari>): Promise<{ ayar: GenelKurulSiteAyari }> {
  const b = await aktifBaglam();
  const siteId = b.siteId;
  const aktorAd = b.oturum?.ad ?? "Demo yönetici";
  const bolumSayisi = await db.daire.count({ where: { siteId } });
  const d = genelKurulAyariDogrula(girdi, bolumSayisi);
  if (!d.ok) throw new GenelKurulAyarHatasi(d.hata);
  const yeni = d.ayar;
  const eskiSatir = await db.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const eski = oku(eskiSatir);
  await db.$transaction(async (tx) => {
    await tx.siteAyar.update({ where: { siteId }, data: { genelKurulPeriyot: yeni.genelKurulPeriyot, nisapModu: yeni.nisapModu, nisapSabitSayi: yeni.nisapSabitSayi, nisapOzelYuzde: yeni.nisapOzelYuzde, planElektronikCagri: yeni.planElektronikCagri, katMulkiyetiDurumu: yeni.katMulkiyetiDurumu } });
    await tx.denetimIzi.create({ data: { siteId, tablo: "SiteAyar", kayitId: eskiSatir.id, islem: "DUZELT", kullanici: aktorAd, onceki: JSON.stringify(eski), sonraki: JSON.stringify(yeni), neden: "Genel kurul ayarı değişti (olağan toplantı sıklığı / toplantı nisabı / elektronik çağrı hükmü / kat mülkiyeti durumu)" } });
    if (eski.genelKurulPeriyot !== yeni.genelKurulPeriyot) {
      const yuk = await tx.yukumluluk.findMany({ where: { siteId, ad: GENEL_KURUL_AD, aktif: true } });
      for (const y of yuk) {
        await tx.yukumluluk.update({ where: { id: y.id }, data: { periyot: yeni.genelKurulPeriyot } });
        await tx.denetimIzi.create({ data: { siteId, tablo: "Yukumluluk", kayitId: y.id, islem: "DUZELT", kullanici: aktorAd, onceki: JSON.stringify({ periyot: y.periyot }), sonraki: JSON.stringify({ periyot: yeni.genelKurulPeriyot }), neden: "Olağan genel kurul periyodu site ayarına uyduruldu" } });
      }
    }
  });
  return { ayar: yeni };
}
