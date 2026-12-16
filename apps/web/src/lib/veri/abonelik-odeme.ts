// Ticari sürüm B4: abonelik/ödeme ekranı verisi + ödeme bildirimi çekirdeği (havale/EFT). Sunucu tarafı.
// Tutar İSTEMCİDEN ALINMAZ: PlanFiyat + sitenin daire sayısından hesaplanır (packages/hesap fiyatHesapla/kdvHesapla). Para = kuruş Int.
// Onay platform panelindedir; burada yalnız BEKLIYOR kaydı açılır. İkinci açık bildirim engellenir. Fatura/unvan yazılmaz.
import { kdvHesapla } from "@sitezeka/hesap";
import { istanbulTarihi } from "@/lib/bugun";
import { siteAbonelikFiyati } from "@/lib/abonelik-fiyat";
import { db } from "@/lib/db";
import { bugun } from "@/lib/bugun";
import { siteAboneligi, type SiteAbonelikOzeti } from "@/lib/abonelik-kilit";
import { kdvOrani, odemeBilgisi } from "@/lib/ticari-ayar";
import { tanitimFiyatlari } from "@/lib/veri/fiyat-oku";
import { INT32_MAX, FinansHatasi, gecerliTarih } from "@/lib/veri/finans-ortak";

export type Donem = "AYLIK" | "YILLIK";
export interface PlanTutari { donem: Donem; kdvHaricKurus: number; kdvKurus: number; kdvDahilKurus: number; aylikEsdegerKurus: number; tabanUygulandi: boolean;
  /** Liste fiyatı (KDV hariç, indirim öncesi) ve indirim; indirim yoksa indirimKurus 0. kdvHaricKurus = net. */
  listeKurus: number; indirimKurus: number; indirimAciklama: string | null; kilitli?: boolean }
export interface BekleyenOdeme { id: string; tutarKurus: number; havaleTarihi: string | null; bildirimTarihi: string }
export interface AbonelikEkrani {
  siteId: string;
  siteAd: string;
  ozet: SiteAbonelikOzeti | null;
  daireSayisi: number;
  /** Faturalanan daire (platform geçersiz kılması olabilir). */
  faturaDaire: number;
  planAd: string | null;
  /** Fiyat tablosu yoksa null (arayüz "teklif için destek" gösterir). */
  tutarlar: Record<Donem, PlanTutari> | null;
  kdvOrani: number;
  aciklamaKodu: string;
  secilenDonem: Donem;
  odeme: { alici: string; iban: string; hazir: boolean };
  bekleyen: BekleyenOdeme | null;
  sonRed: { redNedeni: string | null; tarih: string } | null;
  bugun: string;
}

/** Siteye özel kısa havale açıklama kodu: DY-XXXXXX (site kimliğinin son 6 karakteri). */
export const aciklamaKoduUret = (siteId: string): string => `DY-${siteId.slice(-6).toUpperCase()}`;

export async function planTutarlari(siteId: string, planKodu: string): Promise<{ planAd: string; daireSayisi: number; faturaDaire: number; tutarlar: Record<Donem, PlanTutari> } | null> {
  const f = (await tanitimFiyatlari(planKodu)) ?? (await tanitimFiyatlari());
  if (!f) return null;
  const [ay, yil] = await Promise.all([siteAbonelikFiyati(siteId, "AYLIK", new Date(), { planKodu }), siteAbonelikFiyati(siteId, "YILLIK", new Date(), { planKodu })]);
  if (!ay || !yil) return null;
  const oran = kdvOrani();
  const hesap = (x: NonNullable<typeof ay>): PlanTutari => {
    const k = kdvHesapla(x.netKurus, oran);
    return { donem: x.donem, kdvHaricKurus: x.netKurus, kdvKurus: k.kdvKurus, kdvDahilKurus: k.kdvDahilKurus, aylikEsdegerKurus: x.donem === "YILLIK" ? Math.round(x.netKurus / 12) : x.netKurus, tabanUygulandi: x.tabanUygulandi, listeKurus: x.listeKurus, indirimKurus: x.indirimKurus, indirimAciklama: x.indirim?.aciklama ?? null, kilitli: x.kilitli };
  };
  return { planAd: f.planAd, daireSayisi: ay.gercekDaire, faturaDaire: ay.faturaDaire, tutarlar: { AYLIK: hesap(ay), YILLIK: hesap(yil) } };
}

export async function abonelikEkraniOku(siteId: string): Promise<AbonelikEkrani> {
  const [site, ozet, ab] = await Promise.all([
    db.site.findUniqueOrThrow({ where: { id: siteId }, select: { ad: true } }),
    siteAboneligi(siteId),
    db.abonelik.findUnique({ where: { siteId }, select: { planKodu: true, donem: true } }),
  ]);
  const p = await planTutarlari(siteId, ab?.planKodu ?? "PROFESYONEL");
  const kayitlar = await db.odemeKaydi.findMany({ where: { siteId }, orderBy: { bildirimTarihi: "desc" }, take: 5 });
  const bekleyen = kayitlar.find((k) => k.durum === "BEKLIYOR");
  const red = kayitlar.find((k) => k.durum === "REDDEDILDI");
  return {
    siteId, siteAd: site.ad, ozet,
    daireSayisi: p?.daireSayisi ?? (await db.daire.count({ where: { siteId } })),
    faturaDaire: p?.faturaDaire ?? p?.daireSayisi ?? 0,
    planAd: p?.planAd ?? null,
    tutarlar: p?.tutarlar ?? null,
    kdvOrani: kdvOrani(),
    aciklamaKodu: aciklamaKoduUret(siteId),
    secilenDonem: ab?.donem ?? "AYLIK",
    odeme: odemeBilgisi(),
    bekleyen: bekleyen ? { id: bekleyen.id, tutarKurus: bekleyen.tutarKurus, havaleTarihi: bekleyen.havaleTarihi ? istanbulTarihi(bekleyen.havaleTarihi) : null, bildirimTarihi: bekleyen.bildirimTarihi.toISOString() } : null,
    sonRed: !bekleyen && red ? { redNedeni: red.redNedeni, tarih: (red.onayTarihi ?? red.bildirimTarihi).toISOString() } : null,
    bugun: bugun(),
  };
}

export interface OdemeBildirimGirdi { donem: Donem; havaleTarihi: string; dekontNo?: string | null }

const GUN_MS = 86_400_000;

/** Ödeme bildirimi: OdemeKaydi(BEKLIYOR) + Abonelik.donem/daireSayisiFiyatlanan + DenetimIzi; tek transaction. Açık BEKLIYOR varsa reddeder. */
export async function odemeBildirimiOlustur(siteId: string, g: OdemeBildirimGirdi, kullanici: string, simdi: Date = new Date()): Promise<{ id: string; tutarKurus: number }> {
  if (g.donem !== "AYLIK" && g.donem !== "YILLIK") throw new FinansHatasi("Lütfen aylık ya da yıllık planı seçin.");
  if (!gecerliTarih(g.havaleTarihi)) throw new FinansHatasi("Havale tarihi geçerli bir tarih olmalı.");
  const bugunIso = bugun(simdi);
  if (g.havaleTarihi > bugunIso) throw new FinansHatasi("Havale tarihi bugünden ileri olamaz.");
  if (Date.parse(`${bugunIso}T00:00:00Z`) - Date.parse(`${g.havaleTarihi}T00:00:00Z`) > 90 * GUN_MS) throw new FinansHatasi("Havale tarihi en fazla 90 gün öncesi olabilir. Daha eski bir ödeme için destek ile iletişime geçin.");
  const dekont = (g.dekontNo ?? "").trim();
  if (dekont.length > 40 || !/^[\p{L}\p{N} ._/-]*$/u.test(dekont)) throw new FinansHatasi("Dekont/referans numarası en çok 40 karakter olmalı; yalnız harf, rakam ve - . _ / kullanın.");
  const ab = await db.abonelik.findUnique({ where: { siteId } });
  if (!ab) throw new FinansHatasi("Bu site için abonelik kaydı yok. Destek ile iletişime geçin.");
  if (ab.durum === "PILOT") throw new FinansHatasi("Pilot hesapta ödeme gerekmez.");
  const p = await planTutarlari(siteId, ab.planKodu);
  if (!p) throw new FinansHatasi("Fiyat bilgisi şu an alınamıyor. Destek ile iletişime geçin.");
  const t = p.tutarlar[g.donem];
  if (p.faturaDaire < 1 || t.kdvDahilKurus < 1 || t.kdvDahilKurus > INT32_MAX) throw new FinansHatasi("Sitede tanımlı daire yok; önce daireleri ekleyin.");
  return db.$transaction(async (tx) => {
    if (await tx.odemeKaydi.findFirst({ where: { siteId, durum: "BEKLIYOR" }, select: { id: true } }))
      throw new FinansHatasi("Bildiriminiz alındı ve kontrol ediliyor. Yeni bir bildirim gönderemezsiniz; sonuçlanınca yeniden deneyebilirsiniz.");
    const kod = aciklamaKoduUret(siteId);
    const k = await tx.odemeKaydi.create({
      data: { siteId, abonelikId: ab.id, tutarKurus: t.kdvDahilKurus, kdvKurus: t.kdvKurus, yontem: "HAVALE", bildirimTarihi: simdi, havaleTarihi: new Date(`${g.havaleTarihi}T00:00:00.000Z`), aciklamaKodu: kod, dekontNo: dekont || null, durum: "BEKLIYOR" },
    });
    await tx.abonelik.update({ where: { id: ab.id }, data: { donem: g.donem, daireSayisiFiyatlanan: p.faturaDaire } });
    await tx.denetimIzi.create({
      data: { siteId, tablo: "OdemeKaydi", kayitId: k.id, islem: "OLUSTUR", kullanici, sonraki: JSON.stringify({ donem: g.donem, tutarKurus: t.kdvDahilKurus, kdvKurus: t.kdvKurus, daire: p.faturaDaire, indirimKurus: t.indirimKurus, havaleTarihi: g.havaleTarihi, aciklamaKodu: kod }), neden: "Müşteri havale/EFT ödeme bildirimi (onay bekliyor)" },
    });
    return { id: k.id, tutarKurus: k.tutarKurus };
  });
}
