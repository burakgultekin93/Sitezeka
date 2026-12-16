// GD-1: Gider grup / alt grup ağacı (iki seviye). Gider her zaman bir ALT grubu seçer; ana grup alt gruptan türetilir.
// Tek kaynak: kurulum çekirdeği, demo seed ve 20261208170100_gd1_veri migration'ı (SQL bu listeden üretilmiştir) aynı ağacı kullanır.
// `kod` sabit anahtardır (yeniden adlandırmadan etkilenmez; fatura türü eşlemesi buna bağlıdır). hesapKod: 7xx gider hesabı (hesap planında var).
export type GiderKalemKodu = "ELEKTRIK" | "SU" | "DOGALGAZ" | "YAKIT" | "DIGER";

export interface GiderAltGrupTanim { kod: string; ad: string; hesapKod: string; kalem?: GiderKalemKodu; eskiAd?: string }
export interface GiderAnaGrupTanim { kod: string; ad: string; hesapKod: string; alt: GiderAltGrupTanim[] }

export const VARSAYILAN_GIDER_AGACI: readonly GiderAnaGrupTanim[] = [
  { kod: "ANA.PERSONEL", ad: "Personel", hesapKod: "710", alt: [
    { kod: "PERSONEL.MAAS", ad: "Maaş", hesapKod: "710", eskiAd: "Personel" },
    { kod: "PERSONEL.EK_MESAI", ad: "Ek mesai", hesapKod: "710" },
    { kod: "PERSONEL.PRIM", ad: "Prim/ikramiye", hesapKod: "710" },
    { kod: "PERSONEL.KIDEM", ad: "Kıdem tazminatı", hesapKod: "710" },
    { kod: "PERSONEL.IHBAR", ad: "İhbar tazminatı", hesapKod: "710" },
    { kod: "PERSONEL.SGK", ad: "SGK primi", hesapKod: "710" },
    { kod: "PERSONEL.VERGI", ad: "Vergi/stopaj", hesapKod: "710" },
    { kod: "PERSONEL.YEMEK_YOL", ad: "Yemek/yol", hesapKod: "710" },
  ] },
  { kod: "ANA.GENEL", ad: "Genel masraflar", hesapKod: "750", alt: [
    { kod: "GENEL.KIRTASIYE", ad: "Kırtasiye", hesapKod: "750" },
    { kod: "GENEL.OFIS", ad: "Ofis malzemesi", hesapKod: "750" },
    { kod: "GENEL.KARGO", ad: "Kargo/posta", hesapKod: "750" },
    { kod: "GENEL.BANKA", ad: "Banka masrafı", hesapKod: "780", eskiAd: "Banka masrafı" },
    { kod: "GENEL.NOTER", ad: "Noter", hesapKod: "750" },
    { kod: "GENEL.TEMSIL", ad: "Temsil/ağırlama", hesapKod: "750" },
    { kod: "GENEL.YONETIM", ad: "Yönetim gideri", hesapKod: "750", eskiAd: "Yönetim" },
  ] },
  { kod: "ANA.ENERJI", ad: "Enerji ve abonelik", hesapKod: "720", alt: [
    { kod: "ENERJI.ELEKTRIK", ad: "Elektrik (ortak alan)", hesapKod: "720", kalem: "ELEKTRIK", eskiAd: "Elektrik" },
    { kod: "ENERJI.SU", ad: "Su", hesapKod: "720", kalem: "SU", eskiAd: "Su" },
    { kod: "ENERJI.DOGALGAZ", ad: "Doğalgaz", hesapKod: "720", kalem: "DOGALGAZ", eskiAd: "Doğalgaz" },
    { kod: "ENERJI.INTERNET", ad: "İnternet/telefon", hesapKod: "750" },
    { kod: "ENERJI.YAKIT", ad: "Yakıt", hesapKod: "721", kalem: "YAKIT", eskiAd: "Yakıt" },
  ] },
  { kod: "ANA.BAKIM", ad: "Bakım ve onarım", hesapKod: "730", alt: [
    { kod: "BAKIM.ASANSOR", ad: "Asansör bakımı", hesapKod: "730", eskiAd: "Asansör" },
    { kod: "BAKIM.JENERATOR", ad: "Jeneratör", hesapKod: "730" },
    { kod: "BAKIM.HIDROFOR", ad: "Hidrofor/pompa", hesapKod: "730" },
    { kod: "BAKIM.YANGIN", ad: "Yangın sistemi", hesapKod: "730" },
    { kod: "BAKIM.BOYA", ad: "Boya/badana", hesapKod: "730" },
    { kod: "BAKIM.TESISAT", ad: "Tesisat", hesapKod: "730" },
    { kod: "BAKIM.CATI_CEPHE", ad: "Çatı/cephe", hesapKod: "730" },
    { kod: "BAKIM.GENEL", ad: "Genel bakım", hesapKod: "730", eskiAd: "Bakım" },
  ] },
  { kod: "ANA.HIZMET", ad: "Hizmet alımı", hesapKod: "731", alt: [
    { kod: "HIZMET.TEMIZLIK", ad: "Temizlik", hesapKod: "731", eskiAd: "Temizlik" },
    { kod: "HIZMET.GUVENLIK", ad: "Güvenlik", hesapKod: "731", eskiAd: "Güvenlik" },
    { kod: "HIZMET.PEYZAJ", ad: "Peyzaj/bahçe", hesapKod: "731" },
    { kod: "HIZMET.ILACLAMA", ad: "İlaçlama", hesapKod: "731" },
    { kod: "HIZMET.COP", ad: "Çöp/atık", hesapKod: "731" },
  ] },
  { kod: "ANA.SIGORTA", ad: "Sigorta ve vergi", hesapKod: "740", alt: [
    { kod: "SIGORTA.BINA", ad: "Bina sigortası", hesapKod: "740", eskiAd: "Sigorta" },
    { kod: "SIGORTA.ASANSOR", ad: "Asansör sigortası", hesapKod: "740" },
    { kod: "SIGORTA.EMLAK", ad: "Emlak vergisi", hesapKod: "760" },
    { kod: "SIGORTA.HARC", ad: "Diğer harç", hesapKod: "760" },
    { kod: "SIGORTA.VERGI", ad: "Vergi (genel)", hesapKod: "760", eskiAd: "Vergi" },
  ] },
  { kod: "ANA.DANISMANLIK", ad: "Danışmanlık ve hukuk", hesapKod: "750", alt: [
    { kod: "DANISMANLIK.MALI_MUSAVIR", ad: "Mali müşavir", hesapKod: "750" },
    { kod: "DANISMANLIK.AVUKAT", ad: "Avukat", hesapKod: "750" },
    { kod: "DANISMANLIK.BILIRKISI", ad: "Bilirkişi/ekspertiz", hesapKod: "750" },
  ] },
  { kod: "ANA.MALZEME", ad: "Malzeme", hesapKod: "730", alt: [
    { kod: "MALZEME.TEMIZLIK", ad: "Temizlik malzemesi", hesapKod: "731" },
    { kod: "MALZEME.ELEKTRIK", ad: "Elektrik malzemesi", hesapKod: "730" },
    { kod: "MALZEME.HIRDAVAT", ad: "Hırdavat", hesapKod: "730" },
  ] },
  { kod: "ANA.DIGER", ad: "Diğer", hesapKod: "770", alt: [
    { kod: "DIGER.DIGER", ad: "Diğer giderler", hesapKod: "770", kalem: "DIGER", eskiAd: "Diğer" },
  ] },
];

/** Düz satır: kurulum/seed/migration üretimi için. ustKod null = ana grup. */
export interface GiderAgacSatiri { kod: string; ad: string; hesapKod: string; kalemKodu: GiderKalemKodu | null; ustKod: string | null; sira: number; eskiAd: string | null }

export function giderAgaciSatirlari(): GiderAgacSatiri[] {
  const s: GiderAgacSatiri[] = [];
  VARSAYILAN_GIDER_AGACI.forEach((a, i) => {
    s.push({ kod: a.kod, ad: a.ad, hesapKod: a.hesapKod, kalemKodu: null, ustKod: null, sira: (i + 1) * 10, eskiAd: null });
    a.alt.forEach((x, j) => s.push({ kod: x.kod, ad: x.ad, hesapKod: x.hesapKod, kalemKodu: x.kalem ?? null, ustKod: a.kod, sira: (j + 1) * 10, eskiAd: x.eskiAd ?? null }));
  });
  return s;
}

/** Eski (düz, 14 grup) ad -> yeni alt grup kodu. */
export const ESKI_GRUP_KODU: Readonly<Record<string, string>> = Object.fromEntries(
  VARSAYILAN_GIDER_AGACI.flatMap((a) => a.alt.filter((x) => x.eskiAd).map((x) => [x.eskiAd!, x.kod] as const)),
);

/** Fatura kalemi (Gider.kalem.kod) -> varsayılan alt grup kodu. */
export const KALEM_ALT_GRUP_KODU: Readonly<Record<string, string>> = {
  ELEKTRIK: "ENERJI.ELEKTRIK", SU: "ENERJI.SU", DOGALGAZ: "ENERJI.DOGALGAZ", YAKIT: "ENERJI.YAKIT", DIGER: "DIGER.DIGER",
};

/** Özel (kullanıcı) alt grubu için varsayılan hesap: ana grubun hesabı; geçersizse 770. */
export function ozelGrupHesabi(istenen: string | undefined, anaHesap: string): string {
  const h = (istenen ?? "").trim();
  return /^7\d\d$/.test(h) ? h : /^7\d\d$/.test(anaHesap) ? anaHesap : "770";
}
