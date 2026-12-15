// UY-1: Toplu e-posta pencere metinleri. TEK KAYNAK: docs/hukuk/sablonlar/borc-bilgilendirme-mektubu.md bölüm 8.9 (düz blok, birebir kopya; ONAY-81).
// TASLAK — AVUKAT ONAYI BEKLİYOR. Metinleri güncellemek için yalnız bu dosyayı değiştirin (başka yerde metin yok).
// Sistem e-posta GÖNDERMEZ: yönetici metni kopyalar / e-posta programında açar. Gövdede tutar yoktur.
// Yer tutucular: {ad} {daire} {site} {tarih} {yonetici} {iletisim} {sure_gun}. {yonetici} ve {iletisim} yoksa o satır atılır.
// Sürüm (malik/kiracı) kişinin rolünden otomatik gelir; seçilen yalnız ton'dur.
import type { Ton } from "@/lib/hesap-durumu";

export type EpostaTon = Ton | "DUYURU";
export type EpostaSablonKod = "EPOSTA_BILGILENDIRME" | "EPOSTA_NAZIK_IHTAR_MALIK" | "EPOSTA_NAZIK_IHTAR_KIRACI" | "EPOSTA_CIDDI_IHTAR_MALIK" | "EPOSTA_CIDDI_IHTAR_KIRACI" | "EPOSTA_GENEL_DUYURU";
export interface EpostaSablon { kod: EpostaSablonKod; hedef: "MALIK" | "KIRACI" | "HEPSI"; ihtar: boolean; konu: string; govde: string }

export const EPOSTA_SABLONLARI: Record<EpostaSablonKod, EpostaSablon> = {
  EPOSTA_BILGILENDIRME: { kod: "EPOSTA_BILGILENDIRME", hedef: "HEPSI", ihtar: false, konu: "{site} — {daire} hesap durumunuz hakkında bilgi", govde: "Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin güncel hesap özetinizi ekte bilgilerinize sunuyoruz. Özet, {tarih} tarihindeki kayıtlara göre hazırlanmıştır ve borçlandırmaları, tahsilatları ve kalan durumu içermektedir. Kayıtlarımıza göre vadesi gelmiş önemli bir kalem görünmemektedir; varsa yaklaşan dönem tahakkuku ve vade tarihi ekte yer almaktadır. Ödemelerin vade tarihinde yapılması, site giderlerinin düzenli yürütülmesine katkı sağlamaktadır. Ödeme yaptıysanız ya da kayıtlarla ilgili bir farklılık gördüyseniz lütfen bize bildiriniz. İlginiz için teşekkür ederiz.\n\nSaygılarımızla,\n{yonetici}\n{site} Yönetimi\n{iletisim}" },
  EPOSTA_NAZIK_IHTAR_MALIK: { kod: "EPOSTA_NAZIK_IHTAR_MALIK", hedef: "MALIK", ihtar: true, konu: "{site} — {daire} vadesi geçmiş ödeme hakkında hatırlatma ve ihtar", govde: "Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin hesap özetinizi ekte sunuyoruz. {tarih} tarihli kayıtlarımıza göre, ekteki özette borç kalemi ve dönemi ayrıntılı gösterilen ortak gider/aidat ödemelerinizin vadesi geçmiştir. Gözden kaçmış olabileceğini düşünerek nazik bir hatırlatma yapmak istedik. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcunuzu, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödemenizi rica eder; aksi hâlde gecikme tazminatının işlemeye devam edeceğini ve alacağın tahsili için yasal yollara başvurulabileceğini bildiririz. Ödeme yaptıysanız bu yazıyı dikkate almayınız; kayıtlarla ilgili bir farklılık varsa lütfen bildiriniz. Size uygun bir ödeme düzeni için de bizimle görüşebilirsiniz. Anlayışınız ve iş birliğiniz için teşekkür ederiz.\n\nSaygılarımızla,\n{yonetici}\n{site} Yönetimi\n{iletisim}" },
  EPOSTA_NAZIK_IHTAR_KIRACI: { kod: "EPOSTA_NAZIK_IHTAR_KIRACI", hedef: "KIRACI", ihtar: true, konu: "{site} — {daire} vadesi geçmiş ödeme hakkında hatırlatma ve ihtar", govde: "Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümüne ilişkin hesap özetini ekte sunuyoruz. {tarih} tarihli kayıtlarımıza göre, ekteki özette borç kalemi ve dönemi ayrıntılı gösterilen ortak gider/aidat ödemelerinin vadesi geçmiştir. Gözden kaçmış olabileceğini düşünerek nazik bir hatırlatma yapmak istedik. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcun, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödenmesini rica eder; aksi hâlde alacağın tahsili için yasal yollara başvurulabileceğini bildiririz. Ödeme yaptıysanız bu yazıyı dikkate almayınız; kayıtlarla ilgili bir farklılık varsa lütfen bildiriniz. Anlayışınız ve iş birliğiniz için teşekkür ederiz.\n\nSaygılarımızla,\n{yonetici}\n{site} Yönetimi\n{iletisim}" },
  EPOSTA_CIDDI_IHTAR_MALIK: { kod: "EPOSTA_CIDDI_IHTAR_MALIK", hedef: "MALIK", ihtar: true, konu: "{site} — {daire} vadesi geçmiş ödemeler hakkında ihtar", govde: "Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümünüze ilişkin hesap özetinizi, {tarih} tarihli kayıtlara göre ekte sunuyoruz. Ekteki özette borç kalemleri ve dönemleri ayrıntılı gösterilen ödemelerinizin birkaç aydır vadesi geçmiş durumdadır. Bu durum, ortak giderlerin karşılanmasında diğer sakinlerimizi de etkilemektedir. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcunuzu, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödemenizi ihtar ederiz. Bu süre içinde ödeme yapılmaması hâlinde, gecikme tazminatı işlemeye devam edecek ve alacağın tahsili için yasal yollara başvurulabilecektir. Bu aşamaya gelinmeden konuyu çözmek istiyoruz; ödeme yapabilir ya da bir ödeme planı için bizimle iletişime geçebilirsiniz. Ödeme yaptıysanız dikkate almayınız; kayıtlarda bir farklılık düşünüyorsanız lütfen bildiriniz.\n\nSaygılarımızla,\n{yonetici}\n{site} Yönetimi\n{iletisim}" },
  EPOSTA_CIDDI_IHTAR_KIRACI: { kod: "EPOSTA_CIDDI_IHTAR_KIRACI", hedef: "KIRACI", ihtar: true, konu: "{site} — {daire} vadesi geçmiş ödemeler hakkında ihtar", govde: "Sayın {ad},\n\n{site} yönetimi olarak {daire} numaralı bağımsız bölümüne ilişkin hesap özetini, {tarih} tarihli kayıtlara göre ekte sunuyoruz. Ekteki özette borç kalemleri ve dönemleri ayrıntılı gösterilen ödemelerin birkaç aydır vadesi geçmiş durumdadır. Bu durum, ortak giderlerin karşılanmasında diğer sakinlerimizi de etkilemektedir. Bu yazı ihtar niteliğindedir. Ekteki özette yer alan vadesi geçmiş borcun, bu yazının tebliğinden itibaren {sure_gun} gün içinde ödenmesini ihtar ederiz. Bu süre içinde ödeme yapılmaması hâlinde alacağın tahsili için yasal yollara başvurulabilecektir. Bu aşamaya gelinmeden konuyu çözmek istiyoruz; ödeme yapabilir ya da bir ödeme planı için bizimle iletişime geçebilirsiniz. Ödeme yaptıysanız dikkate almayınız; kayıtlarda bir farklılık düşünüyorsanız lütfen bildiriniz.\n\nSaygılarımızla,\n{yonetici}\n{site} Yönetimi\n{iletisim}" },
  EPOSTA_GENEL_DUYURU: { kod: "EPOSTA_GENEL_DUYURU", hedef: "HEPSI", ihtar: false, konu: "{site} — {tarih} tarihli bilgilendirme", govde: "Sayın {ad},\n\n{site} yönetimi olarak sakinlerimizi aşağıdaki konuda bilgilendirmek istiyoruz: [KONU: toplantı tarihi/saati/yeri veya bakım çalışması, kapsamı ve süresi]. Konuya ilişkin ayrıntılar [ekte / duyuru panosunda] yer almaktadır. Çalışma ya da toplantı kapsamında değişiklik olması hâlinde ayrıca bilgi verilecektir. Soru ve görüşleriniz için aşağıdaki iletişim bilgilerinden bize ulaşabilirsiniz. Anlayışınız için teşekkür eder, iyi günler dileriz.\n\nSaygılarımızla,\n{yonetici}\n{site} Yönetimi\n{iletisim}" },
};

export const EPOSTA_TON_SIRASI: EpostaTon[] = ["BILGI", "NAZIK", "CIDDI", "DUYURU"];
export const EPOSTA_TON_ADI: Record<EpostaTon, string> = { BILGI: "Bilgilendirme", NAZIK: "Nazik hatırlatma (ihtar)", CIDDI: "Ciddi hatırlatma (ihtar)", DUYURU: "Genel duyuru" };
export const VARSAYILAN_SURE_GUN = 7;
export const EN_AZ_SURE_GUN = 3;

/** Ton + kişinin rolü → şablon. Kiracıya malik sürümü hiçbir yoldan seçilemez. */
export function sablonSec(ton: EpostaTon, rol: "MALIK" | "KIRACI"): EpostaSablon {
  const k = rol === "KIRACI" ? "KIRACI" : "MALIK";
  const kod: EpostaSablonKod = ton === "BILGI" ? "EPOSTA_BILGILENDIRME" : ton === "DUYURU" ? "EPOSTA_GENEL_DUYURU" : (`EPOSTA_${ton === "NAZIK" ? "NAZIK" : "CIDDI"}_IHTAR_${k}` as EpostaSablonKod);
  return EPOSTA_SABLONLARI[kod];
}
/** Genel duyuruda kişiye özel hesap PDF'i eklenmez (hukuk notu bölüm 8.5). */
export const PDF_EKLENIR = (s: EpostaSablon): boolean => s.kod !== "EPOSTA_GENEL_DUYURU";

/** Ton otomatik öneri: vadesi geçmiş ay 0 → bilgilendirme, 1-2 → nazik, 3+ → ciddi. */
export const tonSablonu = (t: Ton): EpostaTon => t;

export interface EpostaDeger { ad?: string | null; daire: string; site: string; tarih: string; yonetici?: string | null; iletisim?: string | null; sureGun?: number }

/** Süreyi tam sayıya çevirir; en az 3. */
export const sureDuzelt = (n: number): number => (Number.isFinite(n) ? Math.max(EN_AZ_SURE_GUN, Math.floor(n)) : VARSAYILAN_SURE_GUN);

/** Yer tutucuları doldurur. Ad yoksa/maskeliyse "Sakinimiz"; boş kalan {yonetici}/{iletisim} satırı atılır. */
export function epostaDoldur(metin: string, d: EpostaDeger): string {
  const ad = (d.ad ?? "").trim();
  const adKullan = ad && !ad.includes("*") ? ad : "";
  const yer: Record<string, string> = { ad: adKullan || "Sakinimiz", daire: d.daire, site: d.site, tarih: d.tarih, yonetici: (d.yonetici ?? "").trim(), iletisim: (d.iletisim ?? "").trim(), sure_gun: String(sureDuzelt(d.sureGun ?? VARSAYILAN_SURE_GUN)) };
  return metin
    .split("\n")
    .filter((s) => { const m = /^\{(yonetici|iletisim)\}$/.exec(s.trim()); return !m || yer[m[1]!]; })
    .map((s) => s.replace(/\{(ad|daire|site|tarih|yonetici|iletisim|sure_gun)\}/g, (_, k: string) => yer[k] ?? ""))
    .join("\n");
}

/** mailto: bağlantısı. Ek eklenemez (tarayıcı/e-posta programı sınırı). Çok uzun gövde bazı programlarda kesilir (~2000 karakter). */
export function mailtoAdresi(eposta: string, konu: string, govde: string): string {
  const crlf = govde.replace(/\r?\n/g, "\r\n");
  return `mailto:${eposta.trim()}?subject=${encodeURIComponent(konu)}&body=${encodeURIComponent(crlf)}`;
}
