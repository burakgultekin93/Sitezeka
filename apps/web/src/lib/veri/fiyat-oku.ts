// Tanıtım sitesi fiyat verisi: PlanFiyat (platform tablosu, siteId'siz) -> sunucu tarafında okunur. Rakam kodda sabit DEĞİL.
// Her dönem için geçerlilik başlangıcı şimdiden eski olan en yeni satır. Veri yoksa null (arayüz "teklif alın" gösterir).
import { kademeCoz, type FiyatSatiri } from "@sitezeka/hesap";
import { db } from "@/lib/db";

export interface PlanFiyatlari { planKodu: string; planAd: string; aylik: FiyatSatiri; yillik: FiyatSatiri }

export async function tanitimFiyatlari(planKodu = "PROFESYONEL"): Promise<PlanFiyatlari | null> {
  try {
    const plan = await db.plan.findUnique({ where: { kod: planKodu } });
    if (!plan || !plan.aktif) return null;
    const simdi = new Date();
    const al = async (donem: "AYLIK" | "YILLIK"): Promise<FiyatSatiri | null> => {
      const r = await db.planFiyat.findFirst({ where: { planKodu, donem, gecerlilikBaslangic: { lte: simdi } }, orderBy: { gecerlilikBaslangic: "desc" } });
      return r ? { daireBasiKurus: r.daireBasiKurus, tabanKurus: r.tabanKurus, kademe: kademeCoz(r.kademeJson) } : null;
    };
    const [aylik, yillik] = await Promise.all([al("AYLIK"), al("YILLIK")]);
    return aylik && yillik ? { planKodu, planAd: plan.ad, aylik, yillik } : null;
  } catch { return null; }
}
