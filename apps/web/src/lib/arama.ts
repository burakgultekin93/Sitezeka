// Genel arama / komut çubuğu: ortak tipler, işlem listesi ve Türkçe uyumlu eşleştirme (saf fonksiyonlar).
// Sunucu tarafı veri araması: lib/veri/arama-actions.ts. Burada kişisel veri (TCKN, telefon) yoktur.
import { aramaNormal } from "./arama-normal";
export type AramaGrubu = "daire" | "kisi" | "islem" | "sayfa" | "ai";
export interface AramaSonucu { id: string; grup: AramaGrubu; baslik: string; alt?: string; href: string }

export const GRUP_ADI: Record<AramaGrubu, string> = { daire: "Daireler", kisi: "Kişiler", islem: "İşlemler", sayfa: "Sayfalar", ai: "Yapay zekâ" };
export const GRUP_SIRASI: AramaGrubu[] = ["daire", "kisi", "islem", "sayfa", "ai"];

/** Küçük harf, Türkçe harfleri sadeleştirir: "Tahsilat Gir" ~ "tahsilat gir", "Şükrü" ~ "sukru". */
export function norm(s: string): string {
  return aramaNormal(s);
}
/** "B 7", "b-7", "B7" -> "b7" */
export const kodSadelestir = (s: string) => norm(s).replace(/^daire\s*/, "").replace(/[\s\-_.]/g, "");

export interface Islem { baslik: string; href: string; anahtar: string }
/** Yönetici işleri. Hedef sayfa o role açık değilse (menü yetkisi) sonuçta görünmez. */
export const ISLEMLER: Islem[] = [
  { baslik: "Tahsilat gir", href: "/tahsilat", anahtar: "tahsilat ode odeme al para geldi makbuz kasaya" },
  { baslik: "Ödeme bildirimlerini onayla", href: "/tahsilat/bildirimler", anahtar: "odeme bildirim bildirimi onayla sakin odedim eslestir makbuz" },
  { baslik: "Fatura ekle", href: "/faturalar", anahtar: "fatura gir yukle fotograf ocr elektrik su dogalgaz" },
  { baslik: "Gider gir", href: "/giderler", anahtar: "gider harcama masraf tedarikci" },
  { baslik: "Borçlandır", href: "/borclandir", anahtar: "borclandir aidat ek borc tahakkuk donem" },
  { baslik: "İleri tarihli borçlar / ödeme planı", href: "/ileri-tarihli", anahtar: "ileri tarihli borc odeme plani taksit gelecek vade yaklasan tahmin" },
  { baslik: "Ödeme talimatı hazırla", href: "/talimat", anahtar: "odeme talimat banka eft havale tedarikci maas liste yazdir" },
  { baslik: "Sayaç okuması gir", href: "/sayac", anahtar: "sayac okuma yakit isinma su" },
  { baslik: "Banka hareketlerini eşleştir", href: "/banka", anahtar: "banka ekstre eslestir hareket havale" },
  { baslik: "Hatırlatma / duyuru gönder", href: "/iletisim", anahtar: "mesaj sms eposta duyuru hatirlat iletisim" },
  { baslik: "Üye listesi (malik, kiracı, eski üyeler)", href: "/uyeler", anahtar: "uye liste malik kiraci eski yeni borclu uyeler kisi" },
  { baslik: "Toplu SMS gönder (üyeler)", href: "/uyeler/toplu-sms", anahtar: "toplu sms uye sec gonder mesaj" },
  { baslik: "Toplu e-posta hazırla (üyeler)", href: "/uyeler/toplu-eposta", anahtar: "toplu eposta e-posta uye sec kopyala mailto pdf" },
  { baslik: "Hesap durumu PDF'leri (toplu)", href: "/iletisim/hesap-durumu", anahtar: "hesap durumu pdf toplu zip ekstre borc bilgilendirme mesaj whatsapp" },
  { baslik: "Genel kurul hazırla", href: "/genel-kurul", anahtar: "genel kurul toplanti cagri tutanak" },
  { baslik: "İhtar hazırla", href: "/hukuk", anahtar: "ihtar hukuk icra gecikme dosya" },
  { baslik: "Ay sonu paketini hazırla (dönemi kapat)", href: "/ay-sonu", anahtar: "ay sonu paket donem kapat kapanis kontrol yonetim kurulu ozet aciklama mizan gelir gider" },
  { baslik: "Hukuk bilgi bankası", href: "/hukuk/bilgi-bankasi", anahtar: "hukuk bilgi bankasi madde gecikme tazminat kmk avukata danis kvkk" },
  { baslik: "İcra dosyaları", href: "/hukuk/icra-dosyalari", anahtar: "icra dosya avukat takip kalan borc" },
  { baslik: "Adres etiketi yazdır", href: "/hukuk/adres-etiketi", anahtar: "adres etiket yazdir mektup zarf a4 posta" },
  { baslik: "Veri aktar (Excel)", href: "/aktarim", anahtar: "aktar excel yonetimcell ice aktar tasi program degistir gecis" },
  { baslik: "Yeni site kur", href: "/kurulum", anahtar: "yeni site kur kurulum ekle" },
  { baslik: "Rapor: Mizan", href: "/raporlar/mizan", anahtar: "rapor mizan" },
  { baslik: "Rapor: Gelir-gider tablosu", href: "/raporlar/gelir-gider", anahtar: "rapor gelir gider tablo" },
  { baslik: "Rapor: Bilanço", href: "/raporlar/bilanco", anahtar: "rapor bilanco" },
  { baslik: "Rapor: Borçlu listesi", href: "/raporlar/borclu", anahtar: "rapor borclu liste kim borclu" },
  { baslik: "Rapor: Kasa defteri", href: "/raporlar/kasa-defteri", anahtar: "rapor kasa defter" },
  { baslik: "Rapor: Yaşlandırma", href: "/raporlar/yaslandirma", anahtar: "rapor yaslandirma gecikme" },
];

/** Her sözcük hedef metinde geçiyorsa eşleşir ("rapor mizan" -> "Rapor: Mizan"). */
export function eslesir(sorgu: string, ...metinler: string[]): boolean {
  const havuz = norm(metinler.join(" "));
  const kelimeler = norm(sorgu).split(" ").filter(Boolean);
  return kelimeler.length > 0 && kelimeler.every((k) => havuz.includes(k));
}
