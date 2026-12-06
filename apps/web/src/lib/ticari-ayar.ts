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
