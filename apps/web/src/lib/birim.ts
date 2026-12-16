// BT-1: site düzeyinde birim adı etiketi ("Daire" | "İşyeri" | "Bölüm") ve bölüm türü adları. Saf; veritabanı bilmez.
// Kullanım: const b = birimEtiketi(site); b.tekil "İşyeri", b.cogul "İşyerleri", b.kucukTekil "işyeri", b.kucukCogul "işyerleri".
// Bilinmeyen/boş değer "Daire"ye düşer (eski kayıtlar bozulmaz).
export type BirimAdi = "Daire" | "İşyeri" | "Bölüm";
export const BIRIM_ADLARI: readonly BirimAdi[] = ["Daire", "İşyeri", "Bölüm"];

export interface BirimEtiketi { tekil: BirimAdi; cogul: string; kucukTekil: string; kucukCogul: string; /** dairenin / işyerinin / bölümün */ tamlayan: string; /** daireye / işyerine / bölüme */ yonelme: string; /** dairelere / işyerlerine / bölümlere */ cogulYonelme: string; /** daireyi / işyerini / bölümü */ belirtme: string; /** daireleri / işyerlerini / bölümleri */ cogulBelirtme: string; /** daireler / işyerler(i) için çoğul tamlayan: dairelerin / işyerlerinin / bölümlerin */ cogulTamlayan: string; /** dairede / işyerinde / bölümde */ bulunma: string }

const CEKIM: Record<BirimAdi, BirimEtiketi> = {
  "Daire": { tekil: "Daire", cogul: "Daireler", kucukTekil: "daire", kucukCogul: "daireler", tamlayan: "dairenin", yonelme: "daireye", cogulYonelme: "dairelere", belirtme: "daireyi", cogulBelirtme: "daireleri", cogulTamlayan: "dairelerin", bulunma: "dairede" },
  "İşyeri": { tekil: "İşyeri", cogul: "İşyerleri", kucukTekil: "işyeri", kucukCogul: "işyerleri", tamlayan: "işyerinin", yonelme: "işyerine", cogulYonelme: "işyerlerine", belirtme: "işyerini", cogulBelirtme: "işyerlerini", cogulTamlayan: "işyerlerinin", bulunma: "işyerinde" },
  "Bölüm": { tekil: "Bölüm", cogul: "Bölümler", kucukTekil: "bölüm", kucukCogul: "bölümler", tamlayan: "bölümün", yonelme: "bölüme", cogulYonelme: "bölümlere", belirtme: "bölümü", cogulBelirtme: "bölümleri", cogulTamlayan: "bölümlerin", bulunma: "bölümde" },
};

export function birimEtiketi(site?: { birimAdi?: string | null } | string | null): BirimEtiketi {
  const ad = typeof site === "string" ? site : site?.birimAdi;
  return CEKIM[(BIRIM_ADLARI as readonly string[]).includes(ad ?? "") ? (ad as BirimAdi) : "Daire"];
}

export type BolumTuruKodu = "KONUT" | "ISYERI" | "DEPO" | "OTOPARK" | "DIGER";
export const BOLUM_TURU_ADI: Record<BolumTuruKodu, string> = { KONUT: "Konut", ISYERI: "İşyeri", DEPO: "Depo", OTOPARK: "Otopark", DIGER: "Diğer" };
export const bolumTuruAdi = (t?: string | null): string => BOLUM_TURU_ADI[(t as BolumTuruKodu) ?? "KONUT"] ?? "Konut";

/** Cümle başı için ilk harfi büyütür (Türkçe i/İ kuralı). */
export const ilkBuyuk = (s: string): string => s.charAt(0).toLocaleUpperCase("tr") + s.slice(1);

/**
 * Serbest metindeki "daire" sözcüğünü (ve yaygın çekimlerini) site birim adına çevirir.
 * Yalnız TAM sözcükleri değiştirir ("daireKod" gibi bitişik adlara dokunmaz). "Daire" sitede metin aynen kalır.
 * Hukuki şablon ve SMS gövdelerinde KULLANILMAZ; ekran/Excel başlığı içindir.
 */
export function birimMetni(metin: string, b: BirimEtiketi): string {
  if (b.tekil === "Daire") return metin;
  const eslem: [string, string][] = [
    ["dairelerin", b.cogulTamlayan], ["dairelere", b.cogulYonelme], ["daireleri", b.cogulBelirtme], ["daireler", b.kucukCogul],
    ["dairenin", b.tamlayan], ["daireye", b.yonelme], ["daireyi", b.belirtme], ["dairede", b.bulunma], ["daire", b.kucukTekil],
  ];
  const kalip = new RegExp(`(?<![\\p{L}])(${eslem.map(([k]) => k).join("|")})(?![\\p{L}])`, "giu");
  return metin.replace(kalip, (m) => {
    const hedef = eslem.find(([k]) => k === m.toLocaleLowerCase("tr"))![1];
    return m[0] === "D" ? ilkBuyuk(hedef) : hedef;
  });
}
