// BT-1: site düzeyinde birim adı etiketi ("Daire" | "İşyeri" | "Bölüm") ve bölüm türü adları. Saf; veritabanı bilmez.
// Kullanım: const b = birimEtiketi(site); b.tekil "İşyeri", b.cogul "İşyerleri", b.kucukTekil "işyeri", b.kucukCogul "işyerleri".
// Bilinmeyen/boş değer "Daire"ye düşer (eski kayıtlar bozulmaz).
export type BirimAdi = "Daire" | "İşyeri" | "Bölüm";
export const BIRIM_ADLARI: readonly BirimAdi[] = ["Daire", "İşyeri", "Bölüm"];

export interface BirimEtiketi { tekil: BirimAdi; cogul: string; kucukTekil: string; kucukCogul: string; /** dairenin / işyerinin / bölümün */ tamlayan: string; /** daireye / işyerine / bölüme */ yonelme: string; /** dairelere / işyerlerine / bölümlere */ cogulYonelme: string }

const CEKIM: Record<BirimAdi, BirimEtiketi> = {
  "Daire": { tekil: "Daire", cogul: "Daireler", kucukTekil: "daire", kucukCogul: "daireler", tamlayan: "dairenin", yonelme: "daireye", cogulYonelme: "dairelere" },
  "İşyeri": { tekil: "İşyeri", cogul: "İşyerleri", kucukTekil: "işyeri", kucukCogul: "işyerleri", tamlayan: "işyerinin", yonelme: "işyerine", cogulYonelme: "işyerlerine" },
  "Bölüm": { tekil: "Bölüm", cogul: "Bölümler", kucukTekil: "bölüm", kucukCogul: "bölümler", tamlayan: "bölümün", yonelme: "bölüme", cogulYonelme: "bölümlere" },
};

export function birimEtiketi(site?: { birimAdi?: string | null } | string | null): BirimEtiketi {
  const ad = typeof site === "string" ? site : site?.birimAdi;
  return CEKIM[(BIRIM_ADLARI as readonly string[]).includes(ad ?? "") ? (ad as BirimAdi) : "Daire"];
}

export type BolumTuruKodu = "KONUT" | "ISYERI" | "DEPO" | "OTOPARK" | "DIGER";
export const BOLUM_TURU_ADI: Record<BolumTuruKodu, string> = { KONUT: "Konut", ISYERI: "İşyeri", DEPO: "Depo", OTOPARK: "Otopark", DIGER: "Diğer" };
export const bolumTuruAdi = (t?: string | null): string => BOLUM_TURU_ADI[(t as BolumTuruKodu) ?? "KONUT"] ?? "Konut";
