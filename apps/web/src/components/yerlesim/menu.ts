import { Flame, Mail, MessageSquare, Scale, FileSpreadsheet, BarChart3, BookUser, Building2, CalendarClock, FileText, HandCoins, Landmark, LayoutDashboard, PiggyBank, PlusCircle, Receipt, ReceiptText, Settings, Sparkles, Users, Wallet, Home, Gavel, BellRing, CalendarPlus, Send, PackageCheck, BookOpen, Siren, MailOpen, ShieldCheck, UserPlus, FolderOpen, ClipboardCheck, UserCog, CreditCard, ScrollText, Lock, ShieldAlert, type LucideIcon } from "lucide-react";

export type MenuRol = "YONETICI" | "KULLANICI" | "KURUL_UYESI" | "DENETCI" | "SAKIN";

/** SY-1: izin listesine eklenen işaret; /sayac menü maddesini gizler (izin anahtarı değildir). */
export const SAYAC_GIZLI = "-menu:sayac";
/** KI-2: kural ihlali modülü kapalıyken /ihlaller menü maddesi gizlenir (aynı mekanizma). */
export const IHLAL_GIZLI = "-menu:ihlal";

/** Denetçi salt okunur: bu yazma/veri girişi menüleri ona gösterilmez (yetkiyi sunucu ayrıca denetler). */
const YAZMA_MENUSU = new Set(["/borclandir", "/tahsilat", "/giderler", "/faturalar", "/banka", "/ayarlar/tahsilat", "/aktarim", "/iletisim", "/iletisim/hesap-durumu", "/uyeler/toplu-sms", "/uyeler/toplu-eposta", "/sayac", "/hukuk", "/kurulum", "/tahsilat/bildirimler", "/talimat", "/ileri-tarihli", "/hukuk/icra-dosyalari", "/ihlaller", "/ayarlar/kvkk", "/ayarlar/davet", "/ayarlar/belgeler", "/ayarlar/kullanicilar", "/ayarlar/yonetim-plani"]);
/** KY-F: KULLANICI menüsü: yazma sayfası yalnız ilgili izni etkinse görünür (izni olmayan madde görünmez; asıl yetki sunucuda). */
const YAZMA_IZNI: Record<string, string> = {
  "/borclandir": "borclandir", "/sayac": "borclandir", "/ileri-tarihli": "borclandir",
  "/tahsilat": "tahsilat.gir", "/banka": "tahsilat.gir", "/tahsilat/bildirimler": "tahsilat.gir",
  "/giderler": "gider.gir", "/faturalar": "gider.gir", "/talimat": "gider.onayla",
  "/iletisim": "iletisim.gonder", "/iletisim/hesap-durumu": "iletisim.gonder", "/uyeler/toplu-sms": "iletisim.gonder", "/uyeler/toplu-eposta": "iletisim.gonder", "/ayarlar/davet": "iletisim.gonder",
  "/ayarlar/tahsilat": "ayar.degistir", "/aktarim": "ayar.degistir", "/kurulum": "ayar.degistir", "/hukuk": "ayar.degistir", "/hukuk/icra-dosyalari": "ayar.degistir", "/ayarlar/kvkk": "ayar.degistir", "/ayarlar/belgeler": "ayar.degistir", "/ayarlar/yonetim-plani": "ayar.degistir",
  "/ayarlar/kullanicilar": "kullanici.yonet", "/ihlaller": "ihlal",
};
/** Kurul üyesi yalnız rapor ve genel kurul görür (middleware yolIzni ile aynı). */
const KURUL_MENUSU = new Set(["/raporlar", "/genel-kurul"]);

export interface MenuMadde { href: string; ad: string; ikon: LucideIcon; /** Madde yanında küçük bekleyen iş sayısı. */ rozet?: RozetAnahtar; /** UM-1: üst menü panelinde adın altında tek satır sade açıklama (yoksa gizlenir). */ aciklama?: string }
export type RozetAnahtar = "eksikYukumluluk" | "gecikmisDaire" | "bankaBekleyen" | "eksikFatura" | "bildirimBekleyen" | "duzeltmeBekleyen" | "buHaftaYukumluluk" | "tahsilatEylem" | "giderOnayBekleyen";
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
    maddeler: [{ href: "/panel", ad: "Gösterge Paneli", ikon: LayoutDashboard, aciklama: "Bugün yapılacaklar tek ekranda" }, { href: "/takvim", ad: "Takvim", ikon: CalendarClock, aciklama: "Yasal işler ve vade tarihleri" }, { href: "/ay-sonu", ad: "Ay sonu paketi", ikon: PackageCheck, aciklama: "Ay sonu kontrolü ve belgeler" }, { href: "/duzeltme-talepleri", ad: "Düzeltme talepleri", ikon: ClipboardCheck, rozet: "duzeltmeBekleyen" }, { href: "/hesap/sifre", ad: "Şifremi değiştir", ikon: Lock }],
    rozet: { anahtar: "buHaftaYukumluluk", href: "/takvim", metin: (n) => `${n} yasal yükümlülük bu hafta vadeli` },
  },
  {
    id: "daireler", ad: "Üyeler", ikon: Users, renk: "bg-violet-500",
    maddeler: [{ href: "/uyeler", ad: "Üye listesi", ikon: Users, aciklama: "Malik, kiracı ve eski üyeler" }, { href: "/daireler", ad: "Taşınmaz listesi", ikon: Building2, aciklama: "Daire, malik ve kiracı bilgileri" }, { href: "/uyeler/toplu-sms", ad: "Toplu SMS gönder", ikon: MessageSquare, aciklama: "Seçtiğiniz üyelere SMS hazırlayın" }, { href: "/uyeler/toplu-eposta", ad: "Toplu e-posta gönder", ikon: Mail, aciklama: "E-posta metni ve PDF hazırlayın" }, { href: "/cari", ad: "Cari hesaplar", ikon: BookUser }, { href: "/bakiye", ad: "Bakiyeler", ikon: Wallet, aciklama: "Kimin ne kadar borcu var" }, { href: "/iletisim/hesap-durumu", ad: "Hesap durumu PDF", ikon: FileText, aciklama: "Her sakin için PDF hesap özeti" }],
    rozet: { anahtar: "gecikmisDaire", href: "/daireler?durum=gecikmis", metin: (n) => `${n} gecikmiş daire` },
  },
  {
    id: "tahsilat", ad: "Tahsilat ve Kasa", ikon: HandCoins, renk: "bg-emerald-500",
    maddeler: [{ href: "/tahsilat", ad: "Tahsilat", ikon: HandCoins, aciklama: "Gelen ödemeyi kaydedin" }, { href: "/kasa", ad: "Kasa ve banka", ikon: PiggyBank }, { href: "/banka", ad: "Banka", ikon: Landmark, aciklama: "Banka hareketlerini dairelerle eşleştirin" }, { href: "/tahsilat/bildirimler", ad: "Ödeme bildirimleri", ikon: BellRing, rozet: "bildirimBekleyen", aciklama: "Sakinin bildirdiği ödemeleri onaylayın" }],
    rozet: { anahtar: "tahsilatEylem", href: "/tahsilat/bildirimler", metin: (n) => `${n} onay bekleyen ödeme bildirimi` },
  },
  {
    id: "gider", ad: "Gider ve Faturalar", ikon: ReceiptText, renk: "bg-amber-500",
    maddeler: [{ href: "/giderler", ad: "Giderler", ikon: ReceiptText, aciklama: "Giderleri kaydedin ve dağıtın" }, { href: "/faturalar", ad: "Faturalar", ikon: FileText, aciklama: "Faturayı fotoğraftan okutun" }, { href: "/talimat", ad: "Ödeme talimatı", ikon: Send }],
    rozet: { anahtar: "giderOnayBekleyen", href: "/giderler", metin: (n) => `${n} onay bekleyen gider` },
  },
  {
    id: "borclandir", ad: "Borçlandır", ikon: Receipt, renk: "bg-rose-500",
    maddeler: [{ href: "/borclandir", ad: "Aidat ve ek borç", ikon: Receipt, aciklama: "Aylık aidatı tüm dairelere işleyin" }, { href: "/sayac", ad: "Sayaç ve yakıt", ikon: Flame }, { href: "/ileri-tarihli", ad: "İleri tarihli borçlar", ikon: CalendarPlus }],
  },
  { id: "rapor", ad: "Raporlar", ikon: BarChart3, renk: "bg-blue-500", maddeler: [{ href: "/raporlar", ad: "Raporlar", ikon: BarChart3 }] },
  {
    id: "hukuk", ad: "Hukuk ve Genel Kurul", ikon: Gavel, renk: "bg-indigo-500",
    maddeler: [{ href: "/hukuk", ad: "Hukuk", ikon: Scale }, { href: "/genel-kurul", ad: "Genel Kurul", ikon: Users }, { href: "/hukuk/bilgi-bankasi", ad: "Bilgi bankası", ikon: BookOpen }, { href: "/hukuk/icra-dosyalari", ad: "İcra dosyaları", ikon: Siren }, { href: "/hukuk/adres-etiketi", ad: "Adres etiketi", ikon: MailOpen }, { href: "/ihlaller", ad: "Kural ihlalleri", ikon: ShieldAlert }],
  },
  {
    id: "ayar", ad: "Ayarlar", ikon: Settings, renk: "bg-slate-500",
    maddeler: [{ href: "/ayarlar/tahsilat", ad: "Ayarlar", ikon: Settings }, { href: "/ayarlar/yonetim-plani", ad: "Yönetim planı", ikon: ScrollText }, { href: "/ayarlar/kvkk", ad: "KVKK", ikon: ShieldCheck }, { href: "/ayarlar/davet", ad: "Sakin davetleri", ikon: UserPlus }, { href: "/ayarlar/belgeler", ad: "Sakine açık belgeler", ikon: FolderOpen }, { href: "/ayarlar/kullanicilar", ad: "Kullanıcılar", ikon: UserCog }, { href: "/abonelik", ad: "Abonelik", ikon: CreditCard }, { href: "/aktarim", ad: "Veri aktarımı", ikon: FileSpreadsheet }, { href: "/kurulum", ad: "Yeni site kur", ikon: PlusCircle }],
  },
];

/** Üst çubuğa taşınan iki özellik (menüde değil). */
export const UST_CUBUK: MenuMadde[] = [
  { href: "/asistan", ad: "AI Asistan", ikon: Sparkles },
  { href: "/iletisim", ad: "İletişim", ikon: MessageSquare },
];

/** izinler: etkin izin anahtarları (KY-F). Verilmezse yalnız YONETICI her şeyi görür; diğer roller eski davranışla çalışır. */
function izinli(rol: MenuRol, adres: string, izinler?: readonly string[]): boolean {
  const href = adres.split("?")[0]!;
  const var_ = (i: string) => !!izinler?.includes(i);
  if (href === "/sayac" && var_(SAYAC_GIZLI)) return false; // SY-1: site ayarı "sayaç kullanılmıyor" (layout bu işareti izinlere ekler)
  if (href === "/ihlaller" && var_(IHLAL_GIZLI)) return false; // KI-2: modül kapalı
  if (rol === "SAKIN") return true;
  if (href === "/abonelik") return rol === "YONETICI";
  if (href === "/duzeltme-talepleri") return rol === "YONETICI" ? true : rol !== "KURUL_UYESI" && (var_("talep.olustur") || var_("duzeltme.karar"));
  if (rol === "KURUL_UYESI") return KURUL_MENUSU.has(href);
  if (rol === "KULLANICI") { const gerek = YAZMA_IZNI[href]; return gerek ? var_(gerek) : true; }
  if (rol === "DENETCI") return !YAZMA_MENUSU.has(href);
  return true;
}

/** Düzeltme sayfasının menü adı: karar yetkisi yoksa "Taleplerim". */
function menuAdi(m: MenuMadde, rol: MenuRol, izinler?: readonly string[]): MenuMadde {
  return m.href === "/duzeltme-talepleri" && rol !== "YONETICI" && !izinler?.includes("duzeltme.karar") ? { ...m, ad: "Taleplerim", rozet: undefined } : m;
}

export function menuRoleGore(rol: MenuRol, izinler?: readonly string[]): MenuGrup[] {
  return MENU_GRUPLARI
    .map((g) => ({ ...g, maddeler: g.maddeler.filter((m) => izinli(rol, m.href, izinler)).map((m) => menuAdi(m, rol, izinler)) }))
    .filter((g) => g.maddeler.length > 0)
    // Kurul/denetçi rozet bağlantısı göremediği bir sayfaya gitmesin.
    .map((g) => (g.rozet && !izinli(rol, g.rozet.href, izinler) ? { ...g, rozet: undefined } : g));
}

export function ustCubukRoleGore(rol: MenuRol, izinler?: readonly string[]): MenuMadde[] {
  if (rol === "KURUL_UYESI") return [];
  return UST_CUBUK.filter((m) => izinli(rol, m.href, izinler));
}
