// Ticari sürüm B1: sistem/platform planlarını (Plan, PlanFiyat) yoksa ekler. İDEMPOTENT; var olan satıra DOKUNMAZ (platform yöneticisi fiyatı düzenlemiş olabilir).
// Bu rakamlar spec docs/spec/ticari-surum.md bölüm 6'daki ÖRNEKTİR; ONAY-13/41..46 KESİN DEĞİL. Kodda sabit fiyat yok: gerçek kaynak PlanFiyat tablosu.
// siteId taşımayan platform tabloları (bkz. schema.prisma ticari bölüm yorumu).
import type { Prisma, PrismaClient } from "@prisma/client";

type Db = PrismaClient | Prisma.TransactionClient;

const KADEME = JSON.stringify([{ ustDaire: 50, indirimYuzde: 0 }, { ustDaire: 200, indirimYuzde: 15 }, { ustDaire: null, indirimYuzde: 25 }]);
const PLANLAR = [
  { kod: "TEMEL", ad: "Temel", aktif: true, aylik: { daireBasiKurus: 1200, tabanKurus: 25000 } },
  { kod: "PROFESYONEL", ad: "Profesyonel", aktif: true, aylik: { daireBasiKurus: 1800, tabanKurus: 60000 } },
] as const;

export const VARSAYILAN_DENEME_PLANI = "PROFESYONEL";

export async function planlariTohumla(db: Db): Promise<void> {
  if (!(await db.plan.findUnique({ where: { kod: "PILOT" } }))) await db.plan.create({ data: { kod: "PILOT", ad: "Pilot (ücretsiz)", aktif: false } });
  for (const p of PLANLAR) {
    if (!(await db.plan.findUnique({ where: { kod: p.kod } }))) await db.plan.create({ data: { kod: p.kod, ad: p.ad, aktif: p.aktif } });
    if ((await db.planFiyat.count({ where: { planKodu: p.kod } })) === 0) {
      await db.planFiyat.createMany({ data: [
        { planKodu: p.kod, donem: "AYLIK", ...p.aylik, kademeJson: KADEME },
        { planKodu: p.kod, donem: "YILLIK", daireBasiKurus: p.aylik.daireBasiKurus * 10, tabanKurus: p.aylik.tabanKurus * 10, kademeJson: KADEME }, // yıllık = 10 aylık bedel
      ] });
    }
  }
}
