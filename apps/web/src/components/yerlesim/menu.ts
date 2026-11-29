import { Flame, MessageSquare, Scale, FileSpreadsheet, BarChart3, BookUser, Building2, CalendarClock, FileText, HandCoins, Landmark, LayoutDashboard, PiggyBank, PlusCircle, Receipt, ReceiptText, Settings, Sparkles, Users, Wallet } from "lucide-react";

export const MENU = [
  { href: "/panel", ad: "Gösterge Paneli", ikon: LayoutDashboard },
  { href: "/daireler", ad: "Daireler", ikon: Building2 },
  { href: "/borclandir", ad: "Borçlandır", ikon: Receipt },
  { href: "/cari", ad: "Cari hesaplar", ikon: BookUser },
  { href: "/tahsilat", ad: "Tahsilat", ikon: HandCoins },
  { href: "/bakiye", ad: "Bakiyeler", ikon: Wallet },
  { href: "/kasa", ad: "Kasa ve banka", ikon: PiggyBank },
  { href: "/giderler", ad: "Giderler", ikon: ReceiptText },
  { href: "/faturalar", ad: "Faturalar", ikon: FileText },
  { href: "/raporlar", ad: "Raporlar", ikon: BarChart3 },
  { href: "/banka", ad: "Banka", ikon: Landmark },
  { href: "/takvim", ad: "Takvim", ikon: CalendarClock },
  { href: "/genel-kurul", ad: "Genel Kurul", ikon: Users },
  { href: "/asistan", ad: "AI Asistan", ikon: Sparkles },
  { href: "/ayarlar/tahsilat", ad: "Ayarlar", ikon: Settings },
  { href: "/aktarim", ad: "Veri aktarımı", ikon: FileSpreadsheet },
  { href: "/iletisim", ad: "İletişim", ikon: MessageSquare },
  { href: "/sayac", ad: "Sayaç ve yakıt", ikon: Flame },
  { href: "/hukuk", ad: "Hukuk", ikon: Scale },
  { href: "/kurulum", ad: "Yeni site kur", ikon: PlusCircle },
];
