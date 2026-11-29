import { Flame, MessageSquare, Scale, FileSpreadsheet, BarChart3, BookUser, Building2, CalendarClock, FileText, HandCoins, Landmark, LayoutDashboard, PiggyBank, PlusCircle, Receipt, ReceiptText, Settings, Sparkles, Users, Wallet } from "lucide-react";

export type MenuRol = "YONETICI" | "KURUL_UYESI" | "DENETCI" | "SAKIN";

/** Denetçi salt okunur: bu yazma/veri girişi menüleri ona gösterilmez (yetkiyi sunucu ayrıca denetler). */
const YAZMA_MENUSU = new Set(["/borclandir", "/tahsilat", "/giderler", "/faturalar", "/banka", "/ayarlar/tahsilat", "/aktarim", "/iletisim", "/sayac", "/hukuk", "/kurulum"]);
/** Kurul üyesi yalnız rapor ve genel kurul görür (middleware yolIzni ile aynı). */
const KURUL_MENUSU = new Set(["/raporlar", "/genel-kurul"]);

export function menuRoleGore(rol: MenuRol) {
  if (rol === "KURUL_UYESI") return MENU.filter((m) => KURUL_MENUSU.has(m.href));
  if (rol === "DENETCI") return MENU.filter((m) => !YAZMA_MENUSU.has(m.href));
  return MENU;
}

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
