/**
 * Genel kurul nisap tipleri. Tüm sayılar TAM SAYI (oy adedi, arsa payı birimi); Decimal/float yok.
 * "Yarıdan fazla" = 2*x > toplam. Tüm eşikler DOĞRULANMADI (docs/hukuk/kurallar.md K-13..K-22).
 */
export type NisapTuru = "BASIT" | "NITELIKLI" | "OYBIRLIGI";
export type OyDegeri = "KABUL" | "RET" | "CEKIMSER";
export type KararSonucu = "KABUL" | "RET" | "NISAP_YOK";

export interface Daire {
  id: string;
  /** Arsa payı (pay; payda ortak). Toplam = T. */
  arsaPayi: number;
  /** Bölümün malik (paydaş) sayısı; >1 ise paylı mülkiyet, tek oy (K-18). */
  malikSayisi: number;
}

/** Bir katılım satırı. Aynı daire için birden çok satır (paydaşlar) tek oya indirgenir. */
export interface Katilim {
  daireId: string;
  /** Paylı bölümde temsilci seçildi / yetki var mı? Paylı bölümde true değilse oy SAYILMAZ (ONAY-GK-5). */
  temsilciVar?: boolean;
  /** Vekil kimliği (aynı kişi birden çok bölümün vekili olabilir). Yoksa bizzat katılım. */
  vekilId?: string;
}

export interface Oy {
  gundemId: string;
  daireId: string;
  deger: OyDegeri;
}

export interface GundemTanimi {
  id: string;
  nisapTuru: NisapTuru;
  /** GK-5 (ONAY-60): ibra maddesi. true ise ibraEdilenDaireler (ibra edilen yönetici/denetçi maliklerin bölümleri) bu maddede oy kullanamaz. */
  ibra?: boolean;
  ibraEdilenDaireler?: string[];
}

export interface ToplantiBilgisi {
  /** 1 = ilk toplantı, 2 = ikinci toplantı (K-16). */
  sira: 1 | 2;
  gundem: GundemTanimi[];
}

/** ONAY-09 varsayılanları; hepsi DOĞRULANMADI. */
export interface Ayar {
  /** BAGIMSIZ_BOLUM: her bölüm 1 oy (varsayılan). MALIK: her malik 1 oy (alternatif; DOĞRULANMADI). */
  oyBirimi: "BAGIMSIZ_BOLUM" | "MALIK";
  /** TOPLAM: kabul > toplamın yarısı (varsayılan, sıkı). KATILAN: kabul > hazırın yarısı. İlk toplantıda BASIT madde için. */
  kararNisabiTabani: "TOPLAM" | "KATILAN";
  /** NISAP_ARANMAZ: ikinci toplantıda toplantı nisabı yok, karar KATILAN. ILK_TOPLANTI_GIBI: ilk toplantı kuralları. */
  ikinciToplantiKurali: "NISAP_ARANMAZ" | "ILK_TOPLANTI_GIBI";
  cagriGunu: number;
  /**
   * Q-3 (KR-25), ONAY-18 (2026-12-04) onaylı varsayılan. TAM_GUN_HARIC (varsayılan): çağrı ve toplantı günü hariç tam cagriGunu gün => tarih farkı >= cagriGunu+1.
   * FARK: iki tarihin farkı >= cagriGunu (kesin-kurallar.md KR-25 metni).
   */
  cagriSayim: "TAM_GUN_HARIC" | "FARK";
  /**
   * Q-4 (KR-29), ONAY-18 (2026-12-04) onaylı varsayılan. İkinci toplantıda KATILAN karar ölçütü: SAYI_VE_PAY (varsayılan, ikisi birlikte) | YALNIZ_SAYI.
   */
  ikinciToplantiOlcut: "SAYI_VE_PAY" | "YALNIZ_SAYI";
  toplantiArasiGun: number;
  vekaletYuzde: number;
  /** Küçük yapı eşiği (bölüm sayısı ≤ eşik) ve o durumda vekil başına sınır (K-19). */
  vekaletKucukYapiEsigi: number;
  vekaletKucukYapiSiniri: number;
  /**
   * P6-B: TOPLANTI nisabı modu (karar nisabını etkilemez). KANUNI (varsayılan): sayı VE arsa payı ayrı ayrı yarıdan fazla.
   * SABIT_SAYI: yönetim planındaki sayı — hazır bölüm sayısı >= toplantiNisabiSayi (arsa payı ölçütü aranmaz; HUKUK VARSAYIMI, Burak/avukat onayı bekliyor).
   * OZEL_ORAN: yönetim planındaki oran — sayı ve arsa payı ayrı ayrı >= %toplantiNisabiYuzde.
   * TASLAK — AVUKAT ONAYI BEKLİYOR; emredici kanun hükümleri saklıdır.
   */
  toplantiNisabiModu: "KANUNI" | "SABIT_SAYI" | "OZEL_ORAN";
  toplantiNisabiSayi?: number;
  toplantiNisabiYuzde?: number;
}

export const VARSAYILAN_AYAR: Ayar = {
  oyBirimi: "BAGIMSIZ_BOLUM",
  kararNisabiTabani: "TOPLAM",
  ikinciToplantiKurali: "NISAP_ARANMAZ",
  cagriGunu: 15,
  cagriSayim: "TAM_GUN_HARIC", // ONAY-18 (2026-12-04) onaylı varsayılan (Q-3)
  ikinciToplantiOlcut: "SAYI_VE_PAY", // ONAY-18 (2026-12-04) onaylı varsayılan (Q-4)
  toplantiArasiGun: 7,
  vekaletYuzde: 5,
  vekaletKucukYapiEsigi: 40,
  vekaletKucukYapiSiniri: 2,
  toplantiNisabiModu: "KANUNI",
};

export interface VekilOzeti {
  vekilId: string;
  toplam: number;
  sayilan: number;
  asan: number;
  /** Sınır aşımı nedeniyle sayım dışı kalan daireler (varsayılan: sıradaki son). */
  dusenDaireler: string[];
}

export interface VekaletSonucu {
  sinir: number;
  vekiller: VekilOzeti[];
  dusenDaireler: string[];
  hatalar: string[];
}

export interface Olcut {
  /** Mevcut (kabul/hazır) değer */
  deger: number;
  /** Karşılaştırılan toplam (N, T ya da hazır) */
  taban: number;
  /** Ulaşılması gereken asgari değer (tam sayı); yoksa null (oybirliği vb.) */
  gereken: number;
  saglandi: boolean;
}

export interface ToplantiNisabi {
  aranir: boolean;
  oy: Olcut | null;
  pay: Olcut | null;
  saglandi: boolean;
  aciklama: string;
}

export interface GundemSonucu {
  gundemId: string;
  nisapTuru: NisapTuru;
  kabulOy: number; retOy: number; cekimserOy: number;
  kabulPay: number; retPay: number; cekimserPay: number;
  /** Uygulanan taban: "TOPLAM" | "KATILAN" | "NITELIKLI" | "OYBIRLIGI" */
  uygulananModel: string;
  sayi: Olcut | null;
  pay: Olcut | null;
  gecti: boolean;
  sonuc: KararSonucu;
  aciklama: string;
  /** BASIT maddede iki taban modelinin sonucu; farklıysa uyarı eklenir (ONAY-GK-3). */
  modeller: { TOPLAM: boolean; KATILAN: boolean } | null;
  uyarilar: string[];
  /** GK-5: bu maddede oy kullanamayan (ibra edilen) bölümler; paydadan da çıkarılmıştır. Boş/yok = kısıt yok. */
  oyDisiDaireler?: string[];
}

export interface NisapSonucu {
  toplamOy: number;
  toplamPay: number;
  hazirOy: number;
  hazirPay: number;
  toplanti: ToplantiNisabi;
  gundem: GundemSonucu[];
  vekalet: VekaletSonucu;
  uyarilar: string[];
}
