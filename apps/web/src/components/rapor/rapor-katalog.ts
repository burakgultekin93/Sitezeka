import { BarChart3, BookOpen, Calculator, ClipboardCheck, FileSignature, FileSpreadsheet, HandCoins, Hourglass, Landmark, PiggyBank, ReceiptText, Scale, Users, type LucideIcon } from "lucide-react";
import type { RaporTuru } from "@/lib/veri/rapor";

export const RAPOR_GRUPLARI: { ad: string; raporlar: { tur: RaporTuru; ad: string; aciklama: string; ikon: LucideIcon }[] }[] = [
  { ad: "Mali", raporlar: [
    { tur: "gelir-gider", ad: "Gelir-gider", aciklama: "Dönemde ne girdi, ne çıktı; giderler neden arttı.", ikon: BarChart3 },
    { tur: "mizan", ad: "Mizan", aciklama: "Tüm hesapların borç ve alacak toplamı; denge kanıtlı.", ikon: Scale },
    { tur: "bilanco", ad: "Bilanço", aciklama: "Sitenin varlıkları ve borçları, seçilen güne göre.", ikon: Landmark },
    { tur: "isletme-defteri", ad: "İşletme defteri", aciklama: "Resmî defter düzeninde gelir ve gider satırları.", ikon: BookOpen },
    { tur: "butce", ad: "Bütçe - gerçekleşen", aciklama: "Planlanan ile gerçekleşen gider; aşımlar işaretli.", ikon: Calculator },
  ] },
  { ad: "Tahsilat", raporlar: [
    { tur: "tahsilat", ad: "Tahsilat", aciklama: "Alınan her ödeme: makbuz, daire, yöntem, kasa.", ikon: HandCoins },
    { tur: "borclu", ad: "Borçlu listesi", aciklama: "Kim, hangi kalemden ne kadar borçlu.", ikon: Users },
    { tur: "yaslandirma", ad: "Yaşlandırma", aciklama: "Borçlar ne kadar süredir ödenmemiş (0-30, 31-60, 61-90, 90+ gün).", ikon: Hourglass },
    { tur: "cari-ekstre", ad: "Cari ekstre", aciklama: "Her dairenin hesap hareketleri, ayrı ayrı.", ikon: FileSpreadsheet },
  ] },
  { ad: "Kasa ve gider", raporlar: [
    { tur: "kasa-defteri", ad: "Kasa defteri", aciklama: "Nakit ve banka hareketleri; açılış, giriş, çıkış, kapanış.", ikon: PiggyBank },
    { tur: "gider", ad: "Gider", aciklama: "Faturalar, tedarikçiler, ödenen ve kalan tutarlar.", ikon: ReceiptText },
  ] },
  { ad: "Genel kurul", raporlar: [
    { tur: "denetim", ad: "Denetim raporu", aciklama: "Denetçi için hazır rakamlar; Word taslağı indirilir.", ikon: ClipboardCheck },
    { tur: "faaliyet", ad: "Faaliyet raporu", aciklama: "Yıllık çalışma özeti; Word taslağı indirilir.", ikon: FileSignature },
  ] },
];
