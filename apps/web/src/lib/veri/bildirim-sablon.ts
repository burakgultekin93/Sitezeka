// KK-1/DA-3: borç bildirimi şablonları (SAF: veritabanı yok, yan etki yok). Üç kanal:
//  - YAZI   : yazdırılabilir bilgilendirme yazısı (yapısal veri + düz metin). İhtar DEĞİLDİR; "ihtar/icra/dava/tahsil/derhal" geçmez.
//  - PORTAL : sakin portalında YALNIZ o daireye görünen bildirim (portal girişi gerektirir; tutar içerebilir).
//  - SMS    : yalnız "Portalınızda yeni bilgi var." (ONAY-22: SMS'te tutar/borç/ad/daire YOK).
// Tutarlar kuruş Int. Toplamlar motorun borcDokumu çıktısından alınır; burada yeniden hesaplanmaz.
import { paraBicim, tarihBicim } from "@/lib/format";
import type { BorcDokumu } from "./hesap-ozeti";

export const BOS_ALAN = "________";
export const YAZI_BASLIK = "Borç Durumu Bilgilendirmesi";
export const YAZI_UST_NOT = "Bu yazı bilgilendirme amaçlıdır.";
/** ONAY-22: SMS gövdesi sabittir; tutar/ad/daire/site adı içermez. */
export const SMS_METNI = "Portalınızda yeni bilgi var.";
/** Son ödeme önerisi: hesap gününden sonra bu kadar gün (iletişim şablonlarındaki {son_odeme} ile aynı). */
export const SON_ODEME_GUN = 10;

const KALEM_AD: Record<string, string> = {
  AIDAT: "Aidat", YAKIT: "Yakıt", DEMIRBAS: "Demirbaş", ELEKTRIK: "Elektrik", SU: "Su", DOGALGAZ: "Doğalgaz", DIGER: "Diğer", ISLETME_AVANSI: "İşletme avansı", CEZAI_SART: "Cezai şart (kural ihlali bedeli)", DEVIR: "Devir",
};
const AY_AD = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const kalemAd = (k: string) => KALEM_AD[k] ?? k;
const donemAd = (d: string) => (/^\d{4}-\d{2}/.test(d) ? `${AY_AD[Number(d.slice(5, 7)) - 1] ?? d.slice(5, 7)} ${d.slice(0, 4)}` : d);

export function gunEkle(iso: string, n: number): string {
  return new Date(new Date(`${iso}T00:00:00.000Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
}

export interface BorcYaziSatiri {
  donem: string; donemMetni: string; kalem: string; kalemMetni: string; vade: string; vadeMetni: string;
  gecikmeGun: number; tutarKurus: number; anaparaKalanKurus: number; tazminatKurus: number; kalanKurus: number;
}
export interface BorcYazisi {
  baslik: string;
  ustNot: string;
  siteAdi: string;
  tarih: string; tarihMetni: string;
  daireKodu: string;
  muhatapAd: string;
  muhatapRol: "MALIK" | "KIRACI";
  /** Yalnız vadesi gelmiş kalemler (borcDokumu.vadesiGelmis). */
  satirlar: BorcYaziSatiri[];
  anaparaKurus: number; tazminatKurus: number;
  /** = borcDokumu.vadesiGelmis.toplamKurus. */
  toplamKurus: number;
  /** Bilgi: vadesi gelmemiş (yaklasan) tutar; toplama dahil DEĞİL. */
  yaklasanKurus: number;
  /** Bilgi: dairenin avans/alacak bakiyesi. */
  alacakKurus: number;
  sonOdemeTarihi: string; sonOdemeMetni: string;
  /** Sitenin ödeme hesabı IBAN'ı; yoksa "________". */
  iban: string;
  ibanSahibi: string;
  /** Yazdırma için paragraf paragraf düz metin (tablo hariç). */
  paragraflar: string[];
}
export interface BorcPortalBildirimi { baslik: string; metin: string }
export interface BorcSmsBildirimi { metin: string }

export interface BorcBildirimGirdisi {
  siteAdi: string;
  bugun: string;
  daireKodu: string;
  muhatapAd: string;
  muhatapRol: "MALIK" | "KIRACI";
  dokum: BorcDokumu;
  iban?: string | null;
  ibanSahibi?: string | null;
}

export function borcYazisiUret(g: BorcBildirimGirdisi): BorcYazisi {
  const vg = g.dokum.vadesiGelmis;
  const sonOdeme = gunEkle(g.bugun, SON_ODEME_GUN);
  const iban = g.iban?.trim() || BOS_ALAN;
  const ibanSahibi = g.ibanSahibi?.trim() || BOS_ALAN;
  const tarihMetni = tarihBicim(g.bugun);
  const satirlar: BorcYaziSatiri[] = vg.satirlar.map((s) => ({
    donem: s.donem, donemMetni: donemAd(s.donem), kalem: s.kalem, kalemMetni: kalemAd(s.kalem), vade: s.vade, vadeMetni: tarihBicim(s.vade),
    gecikmeGun: s.gecikmeGun, tutarKurus: s.tutarKurus, anaparaKalanKurus: s.anaparaKalanKurus, tazminatKurus: s.tazminatKurus, kalanKurus: s.kalanKurus,
  }));
  const paragraflar = [
    `Sayın ${g.muhatapAd},`,
    `${tarihMetni} tarihi itibarıyla ${g.siteAdi} kayıtlarında ${g.daireKodu} numaralı bağımsız bölüm için vadesi gelmiş ${paraBicim(vg.toplamKurus)} tutarında ödenmemiş bakiye görünmektedir. Kalemlerin dökümü aşağıdaki tabloda yer almaktadır.`,
    `Ödemenizi ${tarihBicim(sonOdeme)} tarihine kadar yapmanızı rica ederiz. Ödeme yaptıysanız bu yazıyı dikkate almayınız; kayıtlarda farklılık görürseniz lütfen site yönetimiyle iletişime geçiniz.`,
    `Ödeme hesabı: ${ibanSahibi} — IBAN: ${iban}. Açıklama alanına daire kodunuzu (${g.daireKodu}) yazınız.`,
    YAZI_UST_NOT,
  ];
  return {
    baslik: YAZI_BASLIK, ustNot: YAZI_UST_NOT, siteAdi: g.siteAdi, tarih: g.bugun, tarihMetni, daireKodu: g.daireKodu, muhatapAd: g.muhatapAd, muhatapRol: g.muhatapRol,
    satirlar, anaparaKurus: vg.anaparaKurus, tazminatKurus: vg.tazminatKurus, toplamKurus: vg.toplamKurus,
    yaklasanKurus: g.dokum.yaklasan.toplamKurus, alacakKurus: g.dokum.alacakKurus,
    sonOdemeTarihi: sonOdeme, sonOdemeMetni: tarihBicim(sonOdeme), iban, ibanSahibi, paragraflar,
  };
}

/** Yazının yasaklı-ifade denetimine ve kayda girecek düz metni (tablo satırları dahil). */
export function borcYazisiDuzMetin(y: BorcYazisi): string {
  const tablo = y.satirlar.map((s) => `- ${s.donemMetni} ${s.kalemMetni}: vade ${s.vadeMetni}, kalan ${paraBicim(s.kalanKurus)}${s.tazminatKurus > 0 ? ` (gecikme tazminatı ${paraBicim(s.tazminatKurus)} dahil)` : ""}`);
  return [y.baslik, y.ustNot, ...y.paragraflar.slice(0, -1), ...tablo, `Toplam: ${paraBicim(y.toplamKurus)}`, y.ustNot].join("\n");
}

export function borcPortalBildirimiUret(g: BorcBildirimGirdisi): BorcPortalBildirimi {
  const vg = g.dokum.vadesiGelmis;
  const sonOdeme = tarihBicim(gunEkle(g.bugun, SON_ODEME_GUN));
  return {
    baslik: "Borç durumu bilgilendirmesi",
    metin: `Sayın ${g.muhatapAd}, ${tarihBicim(g.bugun)} itibarıyla ${g.daireKodu} için vadesi gelmiş ${paraBicim(vg.toplamKurus)} tutarında ödenmemiş bakiye görünmektedir (${vg.satirlar.length} kalem). Ödemenizi ${sonOdeme} tarihine kadar yapmanızı rica ederiz. Kalem ayrıntısı için hesap ekstrenize bakabilirsiniz. Ödeme yaptıysanız bu bildirimi dikkate almayınız. ${YAZI_UST_NOT}`,
  };
}

export const borcSmsBildirimiUret = (): BorcSmsBildirimi => ({ metin: SMS_METNI });
