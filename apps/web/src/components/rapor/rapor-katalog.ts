// RP-3c (ONAY-67 A): rapor ekranının TEK katalogu. 13 rapor -> 5 başlık. URL'ler (/raporlar/<tur>) değişmez; eski bağlantılar çalışır.
// (lib/veri/rapor.ts içindeki RAPOR_TURLERI yalnız sunucu tarafı geçerlilik/sıra için kalır; ekranda ad ve gruplama buradan gelir.)
import { BarChart3, BookOpen, Calculator, ClipboardCheck, FileSignature, FileSpreadsheet, HandCoins, Hourglass, Landmark, PiggyBank, ReceiptText, Scale, Users, type LucideIcon } from "lucide-react";
import type { RaporTuru } from "@/lib/veri/rapor";

export interface RaporBilgi { tur: RaporTuru; ad: string; aciklama: string; ikon: LucideIcon }
export interface RaporBasligi { kod: string; ad: string; aciklama: string; ikon: LucideIcon; raporlar: RaporBilgi[] }

export const RAPOR_BASLIKLARI: RaporBasligi[] = [
  { kod: "gelir-gider", ad: "Gelir-Gider", ikon: BarChart3, aciklama: "Dönemde kasaya ne girdi, ne çıktı; giderler, resmî defter ve bütçe karşılaştırması.", raporlar: [
    { tur: "gelir-gider", ad: "Gelir-gider", aciklama: "Nakit sonuç ve doğan sonuç yan yana; giderler neden arttı.", ikon: BarChart3 },
    { tur: "gider", ad: "Gider", aciklama: "Faturalar, tedarikçiler, ödenen ve kalan tutarlar.", ikon: ReceiptText },
    { tur: "isletme-defteri", ad: "İşletme defteri", aciklama: "Resmî defter düzeninde gelir ve gider satırları.", ikon: BookOpen },
    { tur: "butce", ad: "Bütçe - gerçekleşen", aciklama: "Planlanan ile gerçekleşen gider; aşımlar işaretli.", ikon: Calculator },
  ] },
  { kod: "kasa-tahsilat", ad: "Kasa ve tahsilat", ikon: PiggyBank, aciklama: "Kasada ve bankada ne var, kimden ne zaman ne alındı.", raporlar: [
    { tur: "kasa-defteri", ad: "Kasa defteri", aciklama: "Nakit ve banka hareketleri; açılış, giriş, çıkış, kapanış.", ikon: PiggyBank },
    { tur: "tahsilat", ad: "Tahsilat", aciklama: "Alınan her ödeme: makbuz, daire, yöntem, kasa.", ikon: HandCoins },
  ] },
  { kod: "alacaklar", ad: "Alacaklar", ikon: Users, aciklama: "Kim ne kadar borçlu, borç ne kadar süredir bekliyor.", raporlar: [
    { tur: "borclu", ad: "Borçlu listesi", aciklama: "Kim, hangi kalemden ne kadar borçlu.", ikon: Users },
    { tur: "yaslandirma", ad: "Yaşlandırma", aciklama: "Borçlar ne kadar süredir ödenmemiş (0-30, 31-60, 61-90, 90+ gün).", ikon: Hourglass },
    { tur: "cari-ekstre", ad: "Cari ekstre", aciklama: "Her dairenin hesap hareketleri, ayrı ayrı.", ikon: FileSpreadsheet },
  ] },
  { kod: "genel-kurul", ad: "Genel kurul paketi", ikon: ClipboardCheck, aciklama: "Yılda bir hazırlanan belgeler; Word taslağı olarak indirilir.", raporlar: [
    { tur: "denetim", ad: "Denetim raporu", aciklama: "Denetçi için hazır rakamlar; Word taslağı indirilir.", ikon: ClipboardCheck },
    { tur: "faaliyet", ad: "Faaliyet raporu", aciklama: "Yıllık çalışma özeti; Word taslağı indirilir.", ikon: FileSignature },
  ] },
  { kod: "muhasebe", ad: "Muhasebe (ileri)", ikon: Scale, aciklama: "Muhasebeci ve denetçi için: tüm hesapların dökümü ve sitenin mali durumu.", raporlar: [
    { tur: "mizan", ad: "Mizan", aciklama: "Tüm hesapların borç ve alacak toplamı; denge kanıtlı.", ikon: Scale },
    { tur: "bilanco", ad: "Bilanço", aciklama: "Sitenin varlıkları ve borçları, seçilen güne göre.", ikon: Landmark },
  ] },
];

const TUMU = RAPOR_BASLIKLARI.flatMap((b) => b.raporlar.map((r) => ({ ...r, baslik: b })));
export const raporBilgisi = (tur: string) => TUMU.find((r) => r.tur === tur);
/** Bir raporun kardeşleri (aynı başlıktaki sekmeler). */
export const raporBasligi = (tur: string) => RAPOR_BASLIKLARI.find((b) => b.raporlar.some((r) => r.tur === tur));

// --- Rol bazlı "en sık" kısayollar (RP-3 denetimi madde 5) ---
export type KisayolProfili = "yonetici" | "denetci" | "kurul" | "muhasebeci";
export interface Kisayol { ad: string; href: string; ikon: LucideIcon; not: string }

export const PROFIL_ADI: Record<KisayolProfili, string> = { yonetici: "Yönetici", denetci: "Denetçi", kurul: "Kurul üyesi", muhasebeci: "Muhasebeci" };

export const KISAYOLLAR: Record<KisayolProfili, Kisayol[]> = {
  yonetici: [
    { ad: "Bu ay gelir-gider", href: "/raporlar/gelir-gider?donem=bu-ay", ikon: BarChart3, not: "Kasaya giren, çıkan" },
    { ad: "Borçlu listesi", href: "/raporlar/borclu", ikon: Users, not: "Kim ne kadar borçlu" },
    { ad: "Kasa durumu", href: "/raporlar/kasa-defteri?donem=bu-ay", ikon: PiggyBank, not: "Nakit ve banka" },
    { ad: "Yaşlandırma", href: "/raporlar/yaslandirma", ikon: Hourglass, not: "Borç ne kadar eski" },
    { ad: "Ay sonu paketi", href: "/ay-sonu", ikon: ClipboardCheck, not: "Dönemi kapat" },
  ],
  denetci: [
    { ad: "Denetim raporu", href: "/raporlar/denetim?donem=bu-yil", ikon: ClipboardCheck, not: "Word taslağı" },
    { ad: "Gelir-gider (bu yıl)", href: "/raporlar/gelir-gider?donem=bu-yil", ikon: BarChart3, not: "Yıllık sonuç" },
    { ad: "Kasa defteri", href: "/raporlar/kasa-defteri?donem=bu-yil", ikon: PiggyBank, not: "Nakit ve banka" },
    { ad: "Mizan", href: "/raporlar/mizan?donem=bu-yil", ikon: Scale, not: "Denge kontrolü" },
    { ad: "Cari ekstre", href: "/raporlar/cari-ekstre?donem=bu-yil", ikon: FileSpreadsheet, not: "Daire hareketleri" },
  ],
  kurul: [
    { ad: "Gelir-gider özeti", href: "/raporlar/gelir-gider?donem=bu-yil", ikon: BarChart3, not: "Bu yıl" },
    { ad: "Borçlu özeti", href: "/raporlar/borclu", ikon: Users, not: "Toplam ve daire sayısı" },
    { ad: "Bütçe - gerçekleşen", href: "/raporlar/butce?donem=bu-yil", ikon: Calculator, not: "Aşımlar işaretli" },
    { ad: "Faaliyet raporu", href: "/raporlar/faaliyet?donem=bu-yil", ikon: FileSignature, not: "Word taslağı" },
  ],
  muhasebeci: [
    { ad: "Mizan", href: "/raporlar/mizan?donem=bu-yil", ikon: Scale, not: "Denge kontrolü" },
    { ad: "Bilanço", href: "/raporlar/bilanco?donem=bu-yil", ikon: Landmark, not: "Bugüne göre" },
    { ad: "İşletme defteri", href: "/raporlar/isletme-defteri?donem=bu-yil", ikon: BookOpen, not: "Resmî düzen" },
    { ad: "Cari ekstre", href: "/raporlar/cari-ekstre?donem=bu-yil", ikon: FileSpreadsheet, not: "Daire hareketleri" },
    { ad: "Kasa defteri", href: "/raporlar/kasa-defteri?donem=bu-yil", ikon: PiggyBank, not: "Nakit ve banka" },
  ],
};

/** Oturumdaki rolden varsayılan profil. KULLANICI (personel) günlük işe yakın olduğu için yönetici şeridini görür. */
export function varsayilanProfil(rol: string): KisayolProfili {
  if (rol === "DENETCI") return "denetci";
  if (rol === "KURUL_UYESI") return "kurul";
  return "yonetici";
}
