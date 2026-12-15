// F-2 demo: 1 TASLAK ödeme talimatı (spec docs/spec/banka-talimati.md). Talimat yevmiye YAZMAZ.
// Satırlar: mevcut ödenmemiş Ekim giderlerinden 2 (elektrik, asansör) + 1 personel maaşı (Aralık 2026, yeni ONAYLI gider: 7xx B / 335 A).
// Yeni gider yalnız gider/yevmiye tarafıdır; Tahakkuk/Odeme/120/aidat borçları DEĞİŞMEZ (kilit rakamlar). IBAN'lar tamamen sahte, hiçbiri gerçek değil.
import type { PrismaClient } from "@prisma/client";
import { giderTahakkukFisi } from "../packages/muhasebe/src/index";

const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);
const maske = (i: string) => `${i.slice(0, 2)}** **** **** **** **** **${i.slice(-2)}`;
const SAHTE_IBAN: Record<string, string> = {
  "DEMO ELEKTRIK A.S. (ortak alan)": "TR000000000000000000000001",
  "DEMO ASANSOR BAKIM LTD.": "TR000000000000000000000002",
  "DEMO PERSONEL — kapıcı maaşı (sahte)": "TR000000000000000000000003",
};
const BELGE_TARIHI = "2026-11-28";

export async function talimatSeed(prisma: PrismaClient, siteId: string): Promise<number> {
  const ted = await prisma.tedarikci.findMany({ where: { siteId } });
  const tedAd = (ad: string) => ted.find((t) => t.ad === ad) ?? (() => { throw new Error(`Talimat seed: tedarikçi yok ${ad}`); })();
  for (const [ad, iban] of Object.entries(SAHTE_IBAN)) await prisma.tedarikci.update({ where: { id: tedAd(ad).id }, data: { ibanSahte: maske(iban) } });

  const banka = await prisma.kasaHesap.findFirstOrThrow({ where: { siteId, ad: "Banka-1 (aidat)" } });
  const kalem = await prisma.kalem.findFirstOrThrow({ where: { siteId, kod: "DIGER" } });
  const grup = await prisma.giderGrubu.findFirstOrThrow({ where: { siteId, kod: "PERSONEL.MAAS" } });
  const per = tedAd("DEMO PERSONEL — kapıcı maaşı (sahte)");
  const perCari = await prisma.cariHesap.findFirstOrThrow({ where: { siteId, tedarikciId: per.id } });

  // Personel maaşı (ödenmemiş): ONAYLI gider + tahakkuk fişi (7xx B / 335 A). Aidattan karşılanır (dağıtım yok).
  const maas = await prisma.gider.create({
    data: {
      siteId, kalemId: kalem.id, tedarikci: per.ad, donem: "2026-12", tutarKurus: 2_650_000, sonOdeme: gun("2026-12-27"), dagitimAnahtari: "ESIT", durum: "ONAYLI",
      belgeDosya: "AIDATTAN_KARSILANDI", tedarikciId: per.id, giderGrubuId: grup.id, belgeNo: "FTR-2026-12-PER", belgeTarihi: gun(BELGE_TARIHI), aciklama: "Personel maaşı 2026-12",
    },
  });
  const fis = giderTahakkukFisi({
    tarih: BELGE_TARIHI, giderHesapKod: grup.hesapKod, tedarikciCariId: perCari.id, tutarKurus: maas.tutarKurus, personel: true,
    aciklama: "Personel maaşı 2026-12", kaynakTur: "Gider", kaynakId: maas.id, belgeNo: "FTR-2026-12-PER", karsiTaraf: per.ad,
  });
  const ayar = await prisma.siteAyar.update({ where: { siteId }, data: { sonFisNo: { increment: 1 } }, select: { sonFisNo: true } });
  const k = await prisma.yevmiyeFis.create({
    data: {
      siteId, no: ayar.sonFisNo, tarih: gun(fis.tarih), tur: fis.tur as never, aciklama: fis.aciklama, kaynakTur: fis.kaynakTur, kaynakId: fis.kaynakId,
      belgeNo: fis.belgeNo, karsiTaraf: fis.karsiTaraf, durum: "AKTIF", olusturan: "seed",
      satirlar: { create: fis.satirlar.map((s, i) => ({ siteId, sira: i + 1, hesapKod: s.hesapKod, cariId: s.cariId, kasaHesapId: s.kasaHesapId, kalemKodu: s.kalemKodu as never, borcKurus: s.borcKurus, alacakKurus: s.alacakKurus, aciklama: s.aciklama })) },
    },
  });
  await prisma.gider.update({ where: { id: maas.id }, data: { fisId: k.id } });

  // Talimat (TASLAK, tür KARISIK): Ekim elektrik + Ekim asansör (ödenmemiş) + personel maaşı. Yevmiye YOK.
  const ekim = await prisma.gider.findMany({ where: { siteId, donem: "2026-10", tedarikci: { in: ["DEMO ELEKTRIK A.S. (ortak alan)", "DEMO ASANSOR BAKIM LTD."] }, tedarikciId: { not: null } }, orderBy: { tutarKurus: "desc" } });
  if (ekim.length !== 2) throw new Error(`Talimat seed: 2 Ekim gideri bekleniyordu, ${ekim.length}`);
  const giderler = [...ekim, maas];
  const satirlar = [];
  for (const [i, g] of giderler.entries()) {
    const t = tedAd(g.tedarikci);
    const cari = await prisma.cariHesap.findFirstOrThrow({ where: { siteId, tedarikciId: t.id } });
    satirlar.push({ siteId, sira: i + 1, giderId: g.id, tedarikciId: t.id, cariId: cari.id, aliciAd: t.ad, tutarKurus: g.tutarKurus, aciklama: `${t.ad} ${g.donem}`, belgeNo: g.belgeNo, ibanMaske: maske(SAHTE_IBAN[t.ad]!) });
  }
  const tal = await prisma.bankaTalimati.create({
    data: { siteId, no: 1, tur: "KARISIK", kasaHesapId: banka.id, durum: "TASLAK", aciklama: "Demo: Ekim ödenmemiş giderler + Aralık personel maaşı", olusturan: "seed", tarih: gun(BELGE_TARIHI), satirlar: { create: satirlar } },
  });
  await prisma.denetimIzi.create({ data: { siteId, tablo: "BankaTalimati", kayitId: tal.id, islem: "OLUSTUR", kullanici: "seed", sonraki: JSON.stringify({ kod: "T-1", satir: 3 }), neden: "Demo ödeme talimatı (TASLAK)" } });
  return satirlar.length;
}
