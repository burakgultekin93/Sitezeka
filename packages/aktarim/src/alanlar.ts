export type HedefTur = "DAIRE_MALIK" | "DEVIR" | "BANKA";
export const HEDEF_TURLER: HedefTur[] = ["DAIRE_MALIK", "DEVIR", "BANKA"];
export type Bicim = "SITEZEKA_SABLONU" | "YONETIMCELL_TAHMINI" | "DIGER";

export const TUR_ADI: Record<HedefTur, string> = {
  DAIRE_MALIK: "Daire ve malik/kiracı", DEVIR: "Devir (açılış) bakiyesi", BANKA: "Banka hareketi",
};

export const LIMITLER = { maxSatir: 5000, maxBayt: 5 * 1024 * 1024 } as const;

export interface AlanTanim {
  alan: string;
  ad: string; // kullanıcıya gösterilen
  zorunlu: boolean;
  esAnlamlilar: string[]; // ham yazım; norm() ile karşılaştırılır
}

const A = (alan: string, ad: string, zorunlu: boolean, esAnlamlilar: string[]): AlanTanim => ({ alan, ad, zorunlu, esAnlamlilar });

export const ALANLAR: Record<HedefTur, AlanTanim[]> = {
  DAIRE_MALIK: [
    A("daire", "Daire no", true, ["Daire No", "Kapı No", "No", "Bağımsız Bölüm", "Bağımsız Bölüm No", "BB No", "BB", "Daire", "Daire Numarası", "Kapı", "Bağımsız Bölüm Numarası"]),
    A("blok", "Blok", false, ["Blok", "Blok Adı", "Bina", "Blok No", "Blok Adi"]),
    A("malikAdi", "Malik adı", false, ["Malik", "Malik Adı", "Malik Ad Soyad", "Ev Sahibi", "Mal Sahibi", "Kat Maliki", "Sahibi", "Malik Adı Soyadı"]),
    A("kiraciAdi", "Kiracı adı", false, ["Kiracı", "Kiracı Adı", "Kiracı Ad Soyad", "Kiracı Adı Soyadı"]),
    A("adSoyad", "Ad soyad", false, ["Ad Soyad", "Adı Soyadı", "Ad Soyadı", "İsim", "Üye Adı", "Üye", "Sakin"]),
    A("rol", "Durumu (malik/kiracı)", false, ["Durumu", "Durum", "Kişi Tipi", "Üyelik Tipi", "Statü", "Rol", "Tipi"]),
    A("arsaPayi", "Arsa payı", false, ["Arsa Payı", "Arsa", "Arsa Pay", "Pay", "Arsa Payı (Pay)"]),
    A("arsaPayiPayda", "Arsa payı paydası", false, ["Arsa Payı Payda", "Payda", "Arsa Payda"]),
    A("m2", "m²", false, ["m2", "m²", "Metrekare", "Brüt Alan", "Brüt m2", "Alan", "Net Alan", "Brüt", "Daire Alanı", "Brüt Metrekare"]),
    A("kisiSayisi", "Kişi sayısı", false, ["Kişi Sayısı", "Kişi", "Nüfus", "Yaşayan Sayısı", "Kişi Adedi", "Ikamet Eden Sayısı"]),
    A("tur", "Tür", false, ["Tür", "Tur", "Bölüm Türü", "Bağımsız Bölüm Türü", "Bölüm Tipi", "Birim Türü", "Kullanım Türü"]),
    A("telefon", "Telefon", false, ["Telefon", "Tel", "Cep", "Cep Telefonu", "GSM", "Telefon 1", "GSM No", "Tel No", "Telefon No", "Cep Tel"]),
    A("eposta", "E-posta", false, ["E-Posta", "E-Posta 1", "Eposta", "Mail", "E-Mail", "Email", "E Posta Adresi"]),
  ],
  DEVIR: [
    A("daire", "Daire no", true, ["Daire No", "Kapı No", "No", "Bağımsız Bölüm", "BB No", "Daire", "Kapı"]),
    A("blok", "Blok", false, ["Blok", "Blok Adı", "Bina"]),
    A("bakiye", "Devir bakiyesi", true, ["Devir Bakiyesi", "Devir", "Bakiye", "Borç", "Tutar", "Devir Tutarı", "Açılış Bakiyesi", "Borç Bakiyesi", "Kalan", "Toplam Bakiye"]),
    A("yon", "Yön (B/A)", false, ["Yön", "Borç Alacak", "B/A", "Bakiye Yönü", "Yonu"]),
    A("tarih", "Tarih", false, ["Tarih", "Devir Tarihi", "Açılış Tarihi", "Bakiye Tarihi"]),
  ],
  BANKA: [
    A("tarih", "Tarih", true, ["Tarih", "İşlem Tarihi", "Valör", "Valör Tarihi", "Hareket Tarihi"]),
    A("aciklama", "Açıklama", true, ["Açıklama", "İşlem Açıklaması", "Detay", "Açıklama Bilgisi", "Hareket Açıklaması", "Gönderen Açıklama"]),
    A("tutar", "Tutar", true, ["Tutar", "İşlem Tutarı", "Miktar", "Tutar (TL)", "Tutar TL", "Hareket Tutarı"]),
    A("bakiye", "Bakiye", false, ["Bakiye", "Hesap Bakiyesi", "Son Bakiye"]),
  ],
};

/** Kişisel veri minimizasyonu: bu başlıklar okunmaz, saklanmaz (spec §3, §8). */
export const YOK_SAYILAN_BASLIKLAR = ["TC", "TCKN", "TC Kimlik", "TC Kimlik No", "TC Kimlik Numarası", "Kimlik No", "Kimlik Numarası", "T.C. No", "TC No", "Vergi No"];

export interface BicimTanim {
  ad: string;
  dogrulandi: boolean;
  etiket?: string;
  /** hedef tür → şablon/ön tanımlı başlık satırı */
  basliklar: Partial<Record<HedefTur, string[]>>;
}

export const BICIMLER: Record<Exclude<Bicim, "DIGER">, BicimTanim> = {
  SITEZEKA_SABLONU: {
    ad: "Doku Yönetim şablonu",
    dogrulandi: true,
    basliklar: {
      DAIRE_MALIK: ["Blok", "Daire No", "Malik Adı", "Kiracı Adı", "Arsa Payı", "m²", "Kişi Sayısı", "Telefon", "Tür"],
      DEVIR: ["Blok", "Daire No", "Devir Bakiyesi", "Yön", "Tarih"],
      BANKA: ["Tarih", "Açıklama", "Tutar"],
    },
  },
  YONETIMCELL_TAHMINI: {
    ad: "Yönetimcell dışa aktarımı (tahmini)",
    dogrulandi: false,
    etiket: "doğrulanmadı",
    basliklar: {
      DAIRE_MALIK: ["Blok", "Kapı No", "Ad Soyad", "Durumu", "Telefon 1", "Telefon 2", "E-Posta 1", "E-Posta 2", "TC Kimlik No"],
      DEVIR: ["Blok", "Kapı No", "Ad Soyad", "Bakiye"],
    },
  },
};
