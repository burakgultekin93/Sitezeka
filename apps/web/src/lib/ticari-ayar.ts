// Ticari sürüm ayarları (ONAY-41..46 henüz KESİN DEĞİL: değerler kodda sabit değil, ortamdan okunur; varsayılanlar önerilerdir).
const tamsayi = (v: string | undefined, vars: number, min: number, max: number): number => {
  const n = Number(v);
  return v !== undefined && v !== "" && Number.isInteger(n) && n >= min && n <= max ? n : vars;
};
/** Deneme süresi (gün). DENEME_GUN ortam değişkeni; varsayılan 30. */
export const denemeGunu = (env: Record<string, string | undefined> = process.env): number => tamsayi(env.DENEME_GUN, 30, 1, 365);
/** Günlük toplam kayıt tavanı (bot/spam freni). GUNLUK_KAYIT_TAVANI; varsayılan 200. */
export const gunlukKayitTavani = (env: Record<string, string | undefined> = process.env): number => tamsayi(env.GUNLUK_KAYIT_TAVANI, 200, 1, 100000);
/** Kullanım koşulları sürümü (metin hukuk onayında; sürüm onay kaydıyla birlikte saklanır). */
export const KOSUL_SURUMU = "taslak-1";

/** Deneme bitiş anı = başlangıç + gün. */
export function denemeBitisi(baslangic: Date, gun: number): Date { return new Date(baslangic.getTime() + gun * 86_400_000); }

// ---- B4: ödeme bilgisi ve yasal sayfa ayarları (hepsi ortamdan; kodda gerçek unvan/IBAN yok) ----
const bos = (v: string | undefined): string => (v ?? "").trim();
export const DESTEK_EPOSTA = "support@dokuyonetim.com";
/** KDV oranı (%). KDV_ORAN ortam değişkeni; varsayılan 20 (TAHMİN: muhasebeci teyidi bekliyor). */
export const kdvOrani = (env: Record<string, string | undefined> = process.env): number => tamsayi(env.KDV_ORAN, 20, 0, 100);
/** Havale/EFT alıcısı. İkisi de doluysa ödeme bilgisi gösterilir; değilse destek adresi. */
export function odemeBilgisi(env: Record<string, string | undefined> = process.env): { alici: string; iban: string; hazir: boolean } {
  const alici = bos(env.ODEME_ALICI), iban = bos(env.ODEME_IBAN).replace(/\s+/g, "").toUpperCase();
  return { alici, iban, hazir: alici !== "" && iban !== "" };
}
/** "TR12 3456 ..." biçimi (okunaklı gruplama). */
export const ibanGrupla = (iban: string): string => iban.replace(/(.{4})/g, "$1 ").trim();

/** Yasal sayfa yer tutucuları: şablondaki {{ANAHTAR}} -> ortam. ZORUNLU olanlardan biri boşsa ya da YASAL_YAYIN!=true ise sayfa açılmaz. */
export const YASAL_ZORUNLU = ["UNVAN", "ADRES", "VKN", "MERSIS", "TARIH"] as const;
export const YASAL_ISTEGE_BAGLI = ["KEP", "TELEFON", "IBAN"] as const;
export interface YasalAyar { yayin: boolean; degerler: Record<string, string>; eksik: string[]; eposta: string }
export function yasalAyar(env: Record<string, string | undefined> = process.env): YasalAyar {
  const degerler: Record<string, string> = {
    UNVAN: bos(env.YASAL_SORUMLU), ADRES: bos(env.YASAL_ADRES), VKN: bos(env.YASAL_VKN), MERSIS: bos(env.YASAL_MERSIS), TARIH: bos(env.YASAL_YURURLUK),
    KEP: bos(env.YASAL_KEP), TELEFON: bos(env.YASAL_TELEFON), IBAN: ibanGrupla(bos(env.ODEME_IBAN).replace(/\s+/g, "").toUpperCase()),
  };
  const eksik = YASAL_ZORUNLU.filter((k) => degerler[k] === "");
  return { yayin: bos(env.YASAL_YAYIN) === "true" && eksik.length === 0, degerler, eksik, eposta: bos(env.YASAL_EPOSTA) || "info@dokuyonetim.com" };
}
