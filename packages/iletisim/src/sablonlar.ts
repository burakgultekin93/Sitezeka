// Hazır şablonlar (spec §4, hukuk hatirlatma-incelemesi §4). Başlık etiketi ekranda gösterilir; mesaj gövdesine YAZILMAZ.
import type { KitleFiltre } from "./tipler";

export const HUKUKI_ETIKET = "TASLAK — AVUKAT ONAYI BEKLİYOR";

export interface Sablon {
  kod: string;
  ad: string;
  ton?: "NAZIK" | "RESMI";
  /** Hukuki içerik: ekranda HUKUKI_ETIKET gösterilir. */
  hukuki: boolean;
  /** SMS gövdesi (kısa; tam borç dökümü yok — veri minimizasyonu). */
  sms: string;
  /** E-posta (tam metin). */
  eposta?: { konu: string; govde: string };
  /** Önerilen kitle. */
  varsayilanKitle: KitleFiltre;
}

const IMZA = "{site} Yönetimi";

export const SISTEM_SABLONLARI: Sablon[] = [
  {
    kod: "BORC_NAZIK", ad: "Borç bildirimi (nazik)", ton: "NAZIK", hukuki: true,
    sms: "Sn. {ad}, {tarih} itibarıyla {daire} için {borc} tutarında ödenmemiş bakiye görünmektedir. Ödediyseniz dikkate almayınız. Ayrıntı: {portal_linki} {site}",
    eposta: {
      konu: "{site} — {daire} bakiye bilgilendirmesi",
      govde: [
        "Sayın {ad},", "",
        "{site} yönetiminden iyi günler dileriz.",
        "Kayıtlarımıza göre {tarih} itibarıyla {daire} no'lu bağımsız bölümünüze ait ödenmemiş tutar görünmektedir:",
        "Anapara: {anapara}", "Gecikme tazminatı: {tazminat} (Kat Mülkiyeti Kanunu m.20 uyarınca hesaplanmıştır [DOĞRULANMADI: atıf avukat onayında kesinleşecek])", "Toplam: {borc}",
        "Bu tutarlar bilgilendirme amaçlıdır; ödeme tarihine göre değişebilir.", "",
        "Ödemeyi yaptıysanız bu mesajı dikkate almayınız. Bir yanlışlık gördüğünüzü düşünüyorsanız veya ödeme konusunda görüşmek isterseniz {iletisim} üzerinden bize ulaşabilirsiniz.",
        "Ödeme yolu: {odeme_yolu} (açıklama kısmına daire numaranızı yazmanız eşleştirmeyi kolaylaştırır). Önerilen ödeme tarihi: {son_odeme}.", "",
        "Bu mesaj yalnızca sizinle paylaşılmıştır. Kişisel verileriniz aidat takibi amacıyla işlenir: {aydinlatma_linki}", "",
        "Teşekkür ederiz.", IMZA,
      ].join("\n"),
    },
    varsayilanKitle: { tur: "BORCLULAR" },
  },
  {
    kod: "BORC_RESMI", ad: "Borç bildirimi (resmî)", ton: "RESMI", hukuki: true,
    sms: "Sn. {ad}, {tarih} tarihli kayıtlarımıza göre {daire} için {borc} ödenmemiş bakiye görünmektedir. {son_odeme} tarihine kadar ödemenizi rica ederiz. Ayrıntı: {portal_linki} {site}",
    eposta: {
      konu: "{site} — {daire} bakiye bildirimi",
      govde: [
        "Sayın {ad},", "",
        "{tarih} tarihli kayıtlarımıza göre {daire} no'lu bağımsız bölümünüze ait aşağıdaki tutarlar ödenmemiş görünmektedir:",
        "Anapara: {anapara}", "Gecikme tazminatı: {tazminat} (Kat Mülkiyeti Kanunu m.20 uyarınca hesaplanmıştır [DOĞRULANMADI])", "Toplam: {borc}",
        "Tutarlar bilgi amaçlıdır; ödeme tarihine göre güncellenebilir.", "",
        "Ödemenin {son_odeme} tarihine kadar {odeme_yolu} üzerinden yapılmasını rica ederiz. Ödeme yapılmışsa dekontun, tutarlara itiraz veya düzeltme talebiniz varsa gerekçenizin {iletisim} adresine iletilmesi yeterlidir. Ödeme planı için görüşme talep edebilirsiniz.", "",
        "Bu bildirim yalnızca ilgili bağımsız bölüm maliki için hazırlanmıştır; üçüncü kişilerle veya ortak alanlarda paylaşılmamalıdır. Kişisel verilere ilişkin bilgilendirme: {aydinlatma_linki}", "",
        IMZA,
      ].join("\n"),
    },
    varsayilanKitle: { tur: "BORCLULAR" },
  },
  {
    kod: "KIRACI_BORCU_MALIKE", ad: "Kiracı borcunu malike bildir", hukuki: true,
    sms: "Sn. {malik_ad}, {daire} dairenizin kiracısı {kiraci_ad} adına {borc} tutarında ödenmemiş bakiye görünmektedir. Bilgilerinize sunarız. Ayrıntı: {portal_linki} {site}",
    eposta: {
      konu: "{site} — {daire} kiracı bakiyesi hakkında bilgi",
      govde: [
        "Sayın {malik_ad},", "",
        "{tarih} itibarıyla {daire} no'lu bağımsız bölümünüzde oturan {kiraci_ad} adına {borc} tutarında ödenmemiş bakiye görünmektedir.",
        "Bu bilgi yalnızca bağımsız bölüm maliki olarak sizinle paylaşılmıştır; tutarlar bilgilendirme amaçlıdır ve ödeme tarihine göre değişebilir.",
        "Sorumluluk dağılımı yönetim planı ve kiracılık sözleşmesine göre değişebilir; ayrıntı için {iletisim} üzerinden bize ulaşabilirsiniz.", "",
        "Kişisel verilere ilişkin bilgilendirme: {aydinlatma_linki}", "", IMZA,
      ].join("\n"),
    },
    varsayilanKitle: { tur: "KIRACI_BORCLU_MALIKLER" },
  },
  {
    kod: "TOPLANTI_CAGRISI", ad: "Toplantı çağrısı", hukuki: true,
    sms: "Sn. {ad}, {site} kat malikleri kurulu toplantısı {toplanti_tarihi} saat {saat}, {yer}. Gündem ve çağrı: {cagri_linki}",
    eposta: {
      konu: "{site} — Kat malikleri kurulu toplantı çağrısı",
      govde: [
        "Sayın {ad},", "",
        "{site} kat malikleri kurulu {toplanti_tarihi} tarihinde saat {saat}'da {yer} adresinde toplanacaktır.",
        "Gündem: {gundem_ozet}", "Çağrı metni: {cagri_linki}", "",
        "Katılamayacaksanız vekâlet verebilirsiniz.", "", IMZA,
      ].join("\n"),
    },
    varsayilanKitle: { tur: "MALIKLER" },
  },
  {
    kod: "GENEL_DUYURU", ad: "Genel duyuru (serbest metin)", hukuki: false,
    sms: "Sn. {ad}, {site} yönetiminden duyuru: ",
    eposta: { konu: "{site} — Duyuru", govde: ["Sayın {ad},", "", "", IMZA].join("\n") },
    varsayilanKitle: { tur: "TUMU" },
  },
  {
    kod: "SAKIN_DAVET", ad: "Sakin daveti (portal)", hukuki: false,
    sms: "Sn. {ad}, {site} sakin portalına davetlisiniz: {portal_linki} Davet kodunuz: {davet_kodu}",
    varsayilanKitle: { tur: "TUMU" },
  },
];

export function sablonBul(kod: string): Sablon | undefined {
  return SISTEM_SABLONLARI.find((s) => s.kod === kod);
}
