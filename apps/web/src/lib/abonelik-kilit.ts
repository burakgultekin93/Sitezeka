// Ticari sürüm B3: abonelik değerlendirmesi + yazma kilidi (sunucu; DB). Tek merkez: oturum.ts / yetki.ts yazma kapıları buradan çağırır.
// Süresi geçmiş DENEME/AKTIF, okuma ya da yazma anında SURESI_DOLDU'ya çekilir (cron gerekmez) ve DenetimIzi'ne yazılır (yarış güvenli: koşullu güncelleme).
// Aboneliği olmayan site (B1 öncesi eski kayıt) kilitlenmez. DEMO_MODE'da "bugün" sabit demo tarihidir (lib/bugun.ts) -> demo hiç dolmaz.
import { db } from "@/lib/db";
import { bugun } from "@/lib/bugun";
import { abonelikDegerlendir, type AbonelikDegerlendirme } from "@/lib/abonelik";

export interface SiteAbonelikOzeti extends AbonelikDegerlendirme {
  planKodu: string;
  denemeBitis: string | null;
  donemBitis: string | null;
}

/** Siteyi değerlendirir; gerekiyorsa durumu SURESI_DOLDU'ya günceller (+DenetimIzi). Abonelik yoksa null. */
export async function siteAboneligi(siteId: string, simdi: Date = new Date(), bugunTarih: string = bugun(simdi)): Promise<SiteAbonelikOzeti | null> {
  const a = await db.abonelik.findUnique({ where: { siteId } });
  if (!a) return null;
  const d = abonelikDegerlendir({ durum: a.durum, denemeBitis: a.denemeBitis, donemBitis: a.donemBitis, notPlatform: a.notPlatform }, bugunTarih);
  if (d.durumDegisti && d.etkinDurum === "SURESI_DOLDU" && (a.durum === "DENEME" || a.durum === "AKTIF")) {
    const g = await db.abonelik.updateMany({ where: { id: a.id, durum: a.durum }, data: { durum: "SURESI_DOLDU" } });
    if (g.count === 1) {
      await db.denetimIzi.create({
        data: { siteId, tablo: "Abonelik", kayitId: a.id, islem: "DUZELT", kullanici: "sistem", onceki: JSON.stringify({ durum: a.durum }), sonraki: JSON.stringify({ durum: "SURESI_DOLDU", neden: d.neden }), neden: d.neden === "DENEME_BITTI" ? "Deneme süresi doldu (otomatik)" : "Abonelik dönemi ve ek süre doldu (otomatik)" },
      });
    }
  }
  return { ...d, planKodu: a.planKodu, denemeBitis: a.denemeBitis?.toISOString() ?? null, donemBitis: a.donemBitis?.toISOString() ?? null };
}

/** Yazma kapalıysa kullanıcıya gösterilecek mesaj; açıksa (ya da abonelik yoksa) null. */
export async function yazmaKilidiMesaji(siteId: string, simdi?: Date): Promise<string | null> {
  const o = await siteAboneligi(siteId, simdi);
  return o && !o.yazmaIzni ? o.mesaj : null;
}
