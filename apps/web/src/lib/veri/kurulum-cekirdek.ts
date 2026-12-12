// Site kurulumunun veritabanı çekirdeği: hem /kurulum sihirbazı (siteKur) hem `pnpm pilot:kur` betiği kullanır.
// Oturum/çerez bilmez (next/headers yok): betikten de çağrılabilir. Bir transaction (tx) içinde çalıştırın.
import type { Prisma } from "@prisma/client";
import { VARSAYILAN_HESAP_PLANI, giderAgaciSatirlari } from "@sitezeka/muhasebe";
import { KALEM_ADI } from "@/lib/format";
import { blokAdi, etkinBloklar, tlKurus, toplamDaire, tumunuDogrula, type KurulumGirdi } from "@/lib/veri/kurulum-tipler";
import { VARSAYILAN_DENEME_PLANI, planlariTohumla } from "@/lib/veri/ticari-tohum";
import { denemeBitisi, denemeGunu } from "@/lib/ticari-ayar";
import { EK_SITE_ISARETI } from "@/lib/abonelik";

export const KURULUM_KALEMLERI = ["AIDAT", "YAKIT", "DEMIRBAS", "ELEKTRIK", "SU", "DOGALGAZ", "DIGER", "EK_BUTCE", "DEVIR"] as const;
const EK_AD: Record<string, string> = { EK_BUTCE: "Ek bütçe", DEVIR: "Devir bakiyesi" };

export interface KurulumCekirdekSonuc { siteId: string; blokSayisi: number; daireSayisi: number }
/** abonelik: "DENEME" (varsayılan; web kayıt/sihirbaz; süre DENEME_GUN ayarından, varsayılan 30) | "PILOT" (pilot:kur; ücretsiz, bitişsiz, salt-okunura düşmez)
 *  | "EK_SITE" (ONAY-44: kullanıcının ikinci+ sitesi; denemesiz, SURESI_DOLDU + işaret = ödeme bekler, salt-okunur). */
export interface KurulumSecenek { abonelik?: "DENEME" | "PILOT" | "EK_SITE"; simdi?: Date; denemeGun?: number; denemePlani?: string }

/** Site kaydı için gereken alanlar (v1 KurulumGirdi ve v2 durumu ortak kullanır). */
export interface TemelGirdi {
  ad: string; il: string; ilce: string;
  profil?: KurulumGirdi["profil"];
  bolumTuru?: KurulumGirdi["bolumTuru"]; birimAdi?: KurulumGirdi["birimAdi"];
  adres?: string;
  /** abonelik kaydındaki fiyatlanan daire sayısı */
  toplamDaire: number;
}

/**
 * KR-2: v1 ve v2 ortak temel: Site + abonelik + ayar + kalemler + hesap planı + gider ağacı + Nakit Kasa.
 * Blok/daire/cari/rol/denetim izi çağıranın işidir. Girdi doğrulaması çağıranın işidir.
 */
export async function siteTemeliKur(tx: Prisma.TransactionClient, t: TemelGirdi, secenek: KurulumSecenek = {}) {
  const pilot = secenek.abonelik === "PILOT";
  const p = t.profil;
  const bos = (v?: string) => (v && v.trim() !== "" ? v.trim() : null);
  const bolumTuru = t.bolumTuru ?? "KONUT";
  const birimAdi = t.birimAdi ?? (bolumTuru === "ISYERI" ? "İşyeri" : "Daire");
  const toplam = t.toplamDaire;
  const site = await tx.site.create({
    data: { ad: t.ad, birimAdi, il: bos(t.il), ilce: bos(t.ilce), pilot, unvan: bos(p?.unvan), vkn: bos(p?.vkn?.replace(/\s/g, "")), vergiDairesi: bos(p?.vergiDairesi), adres: bos(p?.adres ?? t.adres) },
  });
  // Abonelik (B1). Fiyat/deneme değerleri KESİN DEĞİL: süre ayardan (DENEME_GUN, varsayılan 30), plan Plan tablosundan. Kısıtlama motoru B3'te.
  await planlariTohumla(tx);
  const simdi = secenek.simdi ?? new Date();
  await tx.abonelik.create({
    data: pilot
      ? { siteId: site.id, planKodu: "PILOT", durum: "PILOT", baslangic: simdi }
      : secenek.abonelik === "EK_SITE"
      ? { siteId: site.id, planKodu: secenek.denemePlani ?? VARSAYILAN_DENEME_PLANI, durum: "SURESI_DOLDU", baslangic: simdi, daireSayisiFiyatlanan: toplam, notPlatform: EK_SITE_ISARETI }
      : { siteId: site.id, planKodu: secenek.denemePlani ?? VARSAYILAN_DENEME_PLANI, durum: "DENEME", baslangic: simdi, denemeBitis: denemeBitisi(simdi, secenek.denemeGun ?? denemeGunu()), daireSayisiFiyatlanan: toplam },
  });
  await tx.siteAyar.create({ data: { siteId: site.id, sayacKullan: false } }); // varsayılanlar şemadan gelir; SY-1: yeni kurulumda sayaç kapalı (Ayarlar'dan açılır)
  await tx.kalem.createMany({ data: KURULUM_KALEMLERI.map((kod) => ({ siteId: site.id, kod, ad: KALEM_ADI[kod] ?? EK_AD[kod] ?? kod })) });
  await tx.hesap.createMany({ data: VARSAYILAN_HESAP_PLANI.map((h) => ({ siteId: site.id, kod: h.kod, ad: h.ad, tur: h.tur })) });
  // Gider ekranı grupsuz çalışamaz (gider/tedarikçi/fatura onayı alt grup ister): varsayılan iki seviyeli ağaç (GD-1) kurulumla gelir.
  {
    const satirlar = giderAgaciSatirlari();
    const anaId = new Map<string, string>();
    for (const a of satirlar.filter((x) => !x.ustKod)) {
      anaId.set(a.kod, (await tx.giderGrubu.create({ data: { siteId: site.id, ad: a.ad, hesapKod: a.hesapKod, kod: a.kod, sira: a.sira } })).id);
    }
    await tx.giderGrubu.createMany({ data: satirlar.filter((x) => x.ustKod).map((x) => ({ siteId: site.id, ad: x.ad, hesapKod: x.hesapKod, kalemKodu: x.kalemKodu, kod: x.kod, ustGrupId: anaId.get(x.ustKod!)!, sira: x.sira })) });
  }
  await tx.kasaHesap.create({ data: { siteId: site.id, ad: "Nakit Kasa", tur: "KASA", hesapKod: "100", sira: 0 } });
  return site;
}

/**
 * Site + ayar + kalemler + hesap planı + Nakit Kasa + (aidat grubu) + blok/daireler + daire başına "Malik bilgisi girilmedi" cari
 * + kurucuId varsa YONETICI rolü + denetim izi. Girdi doğrulaması çağıranın işidir (tumunuDogrula).
 */
export async function siteKurCekirdek(tx: Prisma.TransactionClient, g: KurulumGirdi, kurucuId: string | null, kullaniciAd: string, neden: string, secenek: KurulumSecenek = {}): Promise<KurulumCekirdekSonuc> {
  // Savunma: çağıran doğrulamayı atlasa bile geçersiz girdi (örn. aidatYontem yazım hatası) hiçbir kayıt oluşturmadan reddedilir (KUR-FIX).
  const ilkHata = Object.values(tumunuDogrula(g))[0];
  if (ilkHata) throw new Error(ilkHata);
  const ad = g.siteAdi.trim();
  const bloklar = etkinBloklar(g);
  const toplam = toplamDaire(g);
  const arsaVar = g.arsaPayi === "esit";
  const aidatKurus = g.aidatTL.trim() === "" ? null : tlKurus(g.aidatTL);
  const bolumTuru = g.bolumTuru ?? "KONUT";
  const birimAdi = g.birimAdi ?? (bolumTuru === "ISYERI" ? "İşyeri" : "Daire");
  const site = await siteTemeliKur(tx, { ad, il: g.il, ilce: g.ilce, profil: g.profil, bolumTuru: g.bolumTuru, birimAdi: g.birimAdi, toplamDaire: toplam }, secenek);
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
        siteId: site.id, blokId: blok.id, no: String(k + 1), tur: bolumTuru, m2: 0, kisiSayisi: 1,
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
  if (kurucuId) await tx.kullaniciRol.create({ data: { kullaniciId: kurucuId, siteId: site.id, rol: "YONETICI" } });
  await tx.denetimIzi.create({
    data: { siteId: site.id, tablo: "Site", kayitId: site.id, islem: "OLUSTUR", kullanici: kullaniciAd, sonraki: JSON.stringify({ il: g.il.trim(), ilce: g.ilce.trim(), tip: g.tip, blok: bloklar.length, daire: daireSayisi, ...(bolumTuru !== "KONUT" ? { bolumTuru, birimAdi } : {}) }), neden },
  });
  return { siteId: site.id, blokSayisi: bloklar.length, daireSayisi };
}
