import { Flame, MessageSquare, Scale, FileSpreadsheet, BarChart3, BookUser, Building2, CalendarClock, FileText, HandCoins, Landmark, LayoutDashboard, PiggyBank, PlusCircle, Receipt, ReceiptText, Settings, Sparkles, Users, Wallet, Home, Gavel, BellRing, CalendarPlus, Send, PackageCheck, BookOpen, Siren, MailOpen, ShieldCheck, UserPlus, FolderOpen, type LucideIcon } from "lucide-react";

export type MenuRol = "YONETICI" | "KURUL_UYESI" | "DENETCI" | "SAKIN";

/** Denetçi salt okunur: bu yazma/veri girişi menüleri ona gösterilmez (yetkiyi sunucu ayrıca denetler). */
const YAZMA_MENUSU = new Set(["/borclandir", "/tahsilat", "/giderler", "/faturalar", "/banka", "/ayarlar/tahsilat", "/aktarim", "/iletisim", "/sayac", "/hukuk", "/kurulum", "/tahsilat/bildirimler", "/talimat", "/ileri-tarihli", "/hukuk/icra-dosyalari", "/ayarlar/kvkk", "/ayarlar/davet", "/ayarlar/belgeler"]);
/** Kurul üyesi yalnız rapor ve genel kurul görür (middleware yolIzni ile aynı). */
const KURUL_MENUSU = new Set(["/raporlar", "/genel-kurul"]);

export interface MenuMadde { href: string; ad: string; ikon: LucideIcon; /** Madde yanında küçük bekleyen iş sayısı. */ rozet?: RozetAnahtar }
export type RozetAnahtar = "eksikYukumluluk" | "gecikmisDaire" | "bankaBekleyen" | "eksikFatura" | "bildirimBekleyen";
export interface MenuGrup {
  id: string;
  ad: string;
  ikon: LucideIcon;
  /** Başlık ikonunun renkli kutusu (tema değişse de aynı kalır; başlıklar renginden tanınır). */
  renk: string;
  maddeler: MenuMadde[];
  /** Başlığın yanındaki bekleyen iş sayısı: tıklayınca ilgili liste açılır. */
  rozet?: { anahtar: RozetAnahtar; href: string; metin: (n: number) => string };
}

/** 8 başlık; kenar menüde akordeon: başlığa tıklayınca alt maddeler altında açılır. Alt maddelerin adresleri değişmedi (eski bağlantılar ve testler çalışır). */
export const MENU_GRUPLARI: MenuGrup[] = [
  {
    id: "ana", ad: "Ana Sayfa", ikon: Home, renk: "bg-sky-500",
    maddeler: [{ href: "/panel", ad: "Gösterge Paneli", ikon: LayoutDashboard }, { href: "/takvim", ad: "Takvim", ikon: CalendarClock }, { href: "/ay-sonu", ad: "Ay sonu paketi", ikon: PackageCheck }],
    rozet: { anahtar: "eksikYukumluluk", href: "/takvim", metin: (n) => `${n} eksik yasal yükümlülük (bu ay)` },
  },
  {
    id: "daireler", ad: "Daireler ve Sakinler", ikon: Building2, renk: "bg-violet-500",
    maddeler: [{ href: "/daireler", ad: "Daireler", ikon: Building2 }, { href: "/cari", ad: "Cari hesaplar", ikon: BookUser }, { href: "/bakiye", ad: "Bakiyeler", ikon: Wallet }],
    rozet: { anahtar: "gecikmisDaire", href: "/daireler?durum=gecikmis", metin: (n) => `${n} gecikmiş daire` },
  },
  {
    id: "tahsilat", ad: "Tahsilat ve Kasa", ikon: HandCoins, renk: "bg-emerald-500",
    maddeler: [{ href: "/tahsilat", ad: "Tahsilat", ikon: HandCoins }, { href: "/kasa", ad: "Kasa ve banka", ikon: PiggyBank }, { href: "/banka", ad: "Banka", ikon: Landmark }, { href: "/tahsilat/bildirimler", ad: "Ödeme bildirimleri", ikon: BellRing, rozet: "bildirimBekleyen" }],
    rozet: { anahtar: "bankaBekleyen", href: "/banka", metin: (n) => `${n} eşleşmeyi bekleyen banka hareketi` },
  },
  {
    id: "gider", ad: "Gider ve Faturalar", ikon: ReceiptText, renk: "bg-amber-500",
    maddeler: [{ href: "/giderler", ad: "Giderler", ikon: ReceiptText }, { href: "/faturalar", ad: "Faturalar", ikon: FileText }, { href: "/talimat", ad: "Ödeme talimatı", ikon: Send }],
    rozet: { anahtar: "eksikFatura", href: "/faturalar", metin: (n) => `${n} girilmemiş fatura` },
  },
  {
    id: "borclandir", ad: "Borçlandır", ikon: Receipt, renk: "bg-rose-500",
    maddeler: [{ href: "/borclandir", ad: "Aidat ve ek borç", ikon: Receipt }, { href: "/sayac", ad: "Sayaç ve yakıt", ikon: Flame }, { href: "/ileri-tarihli", ad: "İleri tarihli borçlar", ikon: CalendarPlus }],
  },
  { id: "rapor", ad: "Raporlar", ikon: BarChart3, renk: "bg-blue-500", maddeler: [{ href: "/raporlar", ad: "Raporlar", ikon: BarChart3 }] },
  {
    id: "hukuk", ad: "Hukuk ve Genel Kurul", ikon: Gavel, renk: "bg-indigo-500",
    maddeler: [{ href: "/hukuk", ad: "Hukuk", ikon: Scale }, { href: "/genel-kurul", ad: "Genel Kurul", ikon: Users }, { href: "/hukuk/bilgi-bankasi", ad: "Bilgi bankası", ikon: BookOpen }, { href: "/hukuk/icra-dosyalari", ad: "İcra dosyaları", ikon: Siren }, { href: "/hukuk/adres-etiketi", ad: "Adres etiketi", ikon: MailOpen }],
  },
  {
    id: "ayar", ad: "Ayarlar", ikon: Settings, renk: "bg-slate-500",
    maddeler: [{ href: "/ayarlar/tahsilat", ad: "Ayarlar", ikon: Settings }, { href: "/ayarlar/kvkk", ad: "KVKK", ikon: ShieldCheck }, { href: "/ayarlar/davet", ad: "Sakin davetleri", ikon: UserPlus }, { href: "/ayarlar/belgeler", ad: "Sakine açık belgeler", ikon: FolderOpen }, { href: "/aktarim", ad: "Veri aktarımı", ikon: FileSpreadsheet }, { href: "/kurulum", ad: "Yeni site kur", ikon: PlusCircle }],
  },
];

/** Üst çubuğa taşınan iki özellik (menüde değil). */
export const UST_CUBUK: MenuMadde[] = [
  { href: "/asistan", ad: "AI Asistan", ikon: Sparkles },
  { href: "/iletisim", ad: "İletişim", ikon: MessageSquare },
];

function izinli(rol: MenuRol, adres: string): boolean {
  const href = adres.split("?")[0]!;
  if (rol === "KURUL_UYESI") return KURUL_MENUSU.has(href);
  if (rol === "DENETCI") return !YAZMA_MENUSU.has(href);
  return true;
}

export function menuRoleGore(rol: MenuRol): MenuGrup[] {
  return MENU_GRUPLARI
    .map((g) => ({ ...g, maddeler: g.maddeler.filter((m) => izinli(rol, m.href)) }))
    .filter((g) => g.maddeler.length > 0)
    // Kurul/denetçi rozet bağlantısı göremediği bir sayfaya gitmesin.
    .map((g) => (g.rozet && !izinli(rol, g.rozet.href) ? { ...g, rozet: undefined } : g));
}

export function ustCubukRoleGore(rol: MenuRol): MenuMadde[] {
  if (rol === "KURUL_UYESI") return [];
  return UST_CUBUK.filter((m) => izinli(rol, m.href));
}
