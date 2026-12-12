// KR-2 / kurulum-v2 §7 kriter 11: "Siteniz hazır" -> "İlk aidatı borçlandır". Kurulumun yazdığı PASİF plan kaydından Borçlandır formunun ön dolum verisi.
// SALT OKUR: hiçbir taslak/borç üretmez (sessiz para işlemi yok); borçlandırma yalnız yöneticinin önizle + uygula adımıyla olur.
import { daireleriGetir, siteGetir, BUGUN } from "./daireler";
import { planDonustur, type BorclandirmaGirdi } from "./borclandirma";
import { db } from "@/lib/db";

export const KURULUM_PLAN_AD = "Aylık aidat (kurulumdan)";
const KURULUM_ACIKLAMA_ON_EK = "Kurulum sihirbazından";

export interface KurulumPlani {
  /** Aktif sitede kurulumdan gelen pasif aidat planı var mı ("Sonra" seçildiyse ya da eski/ demo sitede yok). */
  var: boolean;
  planId: string | null;
  /** borclandirmaOnizle(girdi) ile doğrudan önizlenebilir; önizleme toplamı = aylikToplamKurus (SABIT/grup: Σ daire aidatı; M²/arsa payı: girilen toplam). */
  girdi: BorclandirmaGirdi | null;
  /** Kurulumdaki kural: SABIT (aidat grupları) | ARSA_PAYI | M2. */
  kural: "SABIT" | "ARSA_PAYI" | "M2" | null;
  /** Beklenen aylık toplam (kuruş): kurulum özetindeki aylikAidatToplamKurus ile aynı. */
  aylikToplamKurus: number;
  daireSayisi: number;
  /** Vade günü bu ayın bugünden önceki bir tarihine düşüyorsa true (form uyarı göstersin; vade serbestçe değiştirilebilir). */
  vadeGecmiste: boolean;
}

const YOK: KurulumPlani = { var: false, planId: null, girdi: null, kural: null, aylikToplamKurus: 0, daireSayisi: 0, vadeGecmiste: false };

/** Aktif sitenin kurulumdan gelen pasif aidat planı -> Borçlandır ön dolumu. Plan yoksa { var: false }. */
export async function kurulumPlaniGetir(bugun: string = BUGUN): Promise<KurulumPlani> {
  const site = await siteGetir();
  const satirlar = await db.borclandirmaPlan.findMany({ where: { siteId: site.id, kalem: "AIDAT", aktif: false, ad: KURULUM_PLAN_AD }, orderBy: { id: "desc" }, take: 1 });
  const s = satirlar[0];
  if (!s) return YOK;
  const p = planDonustur(s);
  if (!(p.aciklama ?? "").startsWith(KURULUM_ACIKLAMA_ON_EK)) return YOK;
  const donem = bugun.slice(0, 7);
  const vade = `${donem}-${String(p.vadeGunu).padStart(2, "0")}`;
  const daireler = await daireleriGetir();
  const girdi: BorclandirmaGirdi = {
    tur: "AIDAT", donem, vade, yontem: p.yontem, tutarKurus: p.yontem === "AIDAT_GRUBU" ? 0 : p.tutarKurus,
    hedef: p.hedef, aciklama: "", sorumlu: p.sorumlu,
  };
  // Beklenen toplam: grup = Σ daire aidat grubu tutarı (kurulumda daire başına atanır); diğer yöntemlerde girilen toplam.
  let aylikToplamKurus = p.tutarKurus;
  if (p.yontem === "AIDAT_GRUBU") {
    const d = await db.daire.findMany({ where: { siteId: site.id }, select: { aidatGrubu: { select: { tutarKurus: true } } } });
    aylikToplamKurus = d.reduce((t, x) => t + (x.aidatGrubu?.tutarKurus ?? 0), 0);
  }
  const kural = p.yontem === "AIDAT_GRUBU" ? "SABIT" : p.yontem === "ARSA_PAYI" ? "ARSA_PAYI" : p.yontem === "M2" ? "M2" : null;
  return { var: true, planId: p.id, girdi, kural, aylikToplamKurus, daireSayisi: daireler.length, vadeGecmiste: vade < bugun };
}
