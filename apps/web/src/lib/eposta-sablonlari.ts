// UY-1: Toplu e-posta pencere metinleri. TEK KAYNAK: docs/hukuk/sablonlar/borc-bilgilendirme-mektubu.md bölüm 8 (E-posta metinleri).
// TASLAK — AVUKAT ONAYI BEKLİYOR. Metinleri güncellemek için yalnız bu dosyayı değiştirin (başka yerde metin yok).
// Sistem e-posta GÖNDERMEZ: yönetici metni kopyalar / e-posta programında açar. Gövdede tutar, ay sayısı, "borç", "icra" sözcüğü yoktur (bölüm 8.1).
// Yer tutucular: {ad} {daire} {site} {tarih} {yonetici} {iletisim}. {yonetici} ve {iletisim} site profilinde yoksa o satır atılır.
import type { Ton } from "@/lib/hesap-durumu";

export type EpostaSablonKod = "BILGI" | "NAZIK" | "CIDDI" | "DUYURU";
export interface EpostaSablon { kod: EpostaSablonKod; ad: string; konu: string; govde: string }

const IMZA = "Saygılarımızla,\n{yonetici}\n{site} Yönetimi\n{iletisim}";

export const EPOSTA_SABLONLARI: Record<EpostaSablonKod, EpostaSablon> = {
  BILGI: {
    kod: "BILGI", ad: "Hesap durumu bilgilendirme",
    konu: "{site} — {daire} hesap durumunuz hakkında bilgi",
    govde: `Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin güncel hesap özetinizi ekte bilgilerinize sunuyoruz. Özet, {tarih} tarihindeki kayıtlara göre hazırlanmıştır ve borçlandırmaları, tahsilatları ve kalan durumu içermektedir. Kayıtlarımıza göre vadesi gelmiş önemli bir kalem görünmemektedir; varsa yaklaşan dönem tahakkuku ve vade tarihi ekte yer almaktadır. Ödemelerin vade tarihinde yapılması, site giderlerinin düzenli yürütülmesine katkı sağlamaktadır. Ödeme yaptıysanız ya da kayıtlarla ilgili bir farklılık gördüyseniz lütfen bize bildiriniz. İlginiz için teşekkür ederiz.\n\n${IMZA}`,
  },
  NAZIK: {
    kod: "NAZIK", ad: "Nazik hatırlatma",
    konu: "{site} — {daire} hesap durumu hatırlatması",
    govde: `Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin güncel hesap özetinizi ekte paylaşıyoruz. {tarih} tarihli kayıtlarımızda bazı kalemlerin vadesinin geçmiş göründüğünü, ayrıntıların ekteki özette yer aldığını bilgilerinize sunarız. Gözden kaçmış olabileceğini düşünerek nazik bir hatırlatma yapmak istedik. Uygun olduğunuzda ödemenizi yapabilir veya size uygun bir ödeme düzeni için bizimle görüşebilirsiniz. Ödeme yaptıysanız bu e-postayı dikkate almayınız; kayıtlarla ilgili bir farklılık varsa lütfen bildiriniz. Anlayışınız ve iş birliğiniz için teşekkür ederiz.\n\n${IMZA}`,
  },
  CIDDI: {
    kod: "CIDDI", ad: "Ciddi hatırlatma",
    konu: "{site} — {daire} vadesi geçmiş ödemeler hakkında bilgilendirme",
    govde: `Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin hesap özetinizi, {tarih} tarihli kayıtlara göre ekte sunuyoruz. Ekteki özette görüleceği üzere vadesi geçmiş ödemeler birkaç aydır devam etmektedir. Bu durum, ortak giderlerin karşılanmasında diğer sakinlerimizi de etkilemektedir. Konuyu en kısa sürede birlikte çözmek istiyoruz; ödeme yapabilir ya da bir ödeme planı için bizimle iletişime geçebilirsiniz. Bu e-posta bir ihtar niteliğinde değildir. Ödeme yaptıysanız dikkate almayınız; kayıtlarda bir farklılık düşünüyorsanız lütfen bildiriniz. Sorunu dostane biçimde çözebilmeyi umuyoruz.\n\n${IMZA}`,
  },
  DUYURU: {
    kod: "DUYURU", ad: "Genel duyuru",
    konu: "{site} — {tarih} tarihli bilgilendirme",
    govde: `Sayın {ad},\n\n{site} yönetimi olarak sakinlerimizi aşağıdaki konuda bilgilendirmek istiyoruz: [KONU: toplantı tarihi/saati/yeri veya bakım çalışması, kapsamı ve süresi]. Konuya ilişkin ayrıntılar [ekte / duyuru panosunda] yer almaktadır. Çalışma ya da toplantı kapsamında değişiklik olması hâlinde ayrıca bilgi verilecektir. Soru ve görüşleriniz için aşağıdaki iletişim bilgilerinden bize ulaşabilirsiniz. Anlayışınız için teşekkür eder, iyi günler dileriz.\n\n${IMZA}`,
  },
};
export const EPOSTA_SABLON_SIRASI: EpostaSablonKod[] = ["BILGI", "NAZIK", "CIDDI", "DUYURU"];
/** Genel duyuruda kişiye özel hesap PDF'i eklenmez (hukuk notu bölüm 8.5). */
export const PDF_EKLENIR = (k: EpostaSablonKod): boolean => k !== "DUYURU";

/** Ton otomatik öneri: vadesi geçmiş ay 0 → bilgilendirme, 1-2 → nazik, 3+ → ciddi (PDF-1 ile aynı tonSec sonucu). */
export const tonSablonu = (t: Ton): EpostaSablonKod => t;

export interface EpostaDeger { ad?: string | null; daire: string; site: string; tarih: string; yonetici?: string | null; iletisim?: string | null }

/** Yer tutucuları doldurur. Ad yoksa/maskeliyse "Sayın Sakinimiz"; boş kalan {yonetici}/{iletisim} satırı atılır. */
export function epostaDoldur(metin: string, d: EpostaDeger): string {
  const ad = (d.ad ?? "").trim();
  const adKullan = ad && !ad.includes("*") ? ad : "";
  const yer: Record<string, string> = { ad: adKullan || "Sakinimiz", daire: d.daire, site: d.site, tarih: d.tarih, yonetici: (d.yonetici ?? "").trim(), iletisim: (d.iletisim ?? "").trim() };
  return metin
    .split("\n")
    .filter((s) => { const m = /^\{(yonetici|iletisim)\}$/.exec(s.trim()); return !m || yer[m[1]!]; })
    .map((s) => s.replace(/\{(ad|daire|site|tarih|yonetici|iletisim)\}/g, (_, k: string) => yer[k] ?? ""))
    .join("\n");
}

/** mailto: bağlantısı. Ek eklenemez (tarayıcı/e-posta programı sınırı). Çok uzun gövde bazı programlarda kesilir (~2000 karakter). */
export function mailtoAdresi(eposta: string, konu: string, govde: string): string {
  const crlf = govde.replace(/\r?\n/g, "\r\n");
  return `mailto:${eposta.trim()}?subject=${encodeURIComponent(konu)}&body=${encodeURIComponent(crlf)}`;
}
