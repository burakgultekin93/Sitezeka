// Ticari sürüm: ziyaretçi (oturumsuz) yolları + ERISIM_SIFRE kapısının uygulanma kuralı — TEK KAYNAK. EDGE-GÜVENLİ (saf; Node API yok).
//
// ACIK_KAYIT bayrağı (ONAY-40 A):
//   ACIK_KAYIT=true  -> herkese açık kayıt. ERISIM_SIFRE kapısı HİÇBİR yolda uygulanmaz (env'de tanımlı olsa bile): uygulama ekranlarını OTURUM korur.
//                       Oturumsuz erişilebilen yollar yalnız ZIYARETCI_YOLLARI'dır.
//   diğer (varsayılan) -> eski davranış: ERISIM_SIFRE tanımlıysa kapı TÜM yollarda; /api/kayit KAPALI (403).
export const ZIYARETCI_YOLLARI: readonly string[] = [
  "/", "/giris", "/kayit", "/fiyat", "/yasal", "/api/kayit", "/api/giris", "/d", "/robots.txt", "/sitemap.xml", "/tanitim",
];

export const acikKayit = (env: Record<string, string | undefined> = process.env): boolean => env.ACIK_KAYIT === "true";

/** ERISIM_SIFRE kapısı uygulanır mı? (Yalnız ACIK_KAYIT kapalıyken.) */
export const erisimKapisiUygulanir = (env: Record<string, string | undefined> = process.env): boolean => !acikKayit(env);

/** Oturumsuz erişilebilir mi (tam eşleşme ya da alt yol; "/" yalnız tam eşleşme). */
export function ziyaretciYolu(yol: string): boolean {
  return ZIYARETCI_YOLLARI.some((p) => (p === "/" ? yol === "/" : yol === p || yol.startsWith(p + "/")));
}

/** Oturumu olup henüz sitesi olmayan kullanıcının gidebileceği yollar (kurulum sihirbazı + giriş/kayıt ekranları). */
export const SITESIZ_YOLLAR: readonly string[] = ["/kurulum", "/giris", "/kayit", "/yasal", "/fiyat", "/api/giris", "/api/kayit"];
export const sitesizYolu = (yol: string): boolean => yol === "/" || SITESIZ_YOLLAR.some((p) => yol === p || yol.startsWith(p + "/"));
