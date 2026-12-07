import type { Kategori, Periyot, VadeGunu, Yukumluluk } from "./tipler.js";

/**
 * Hazır şablon paketi. UYARI: yasal periyot değerleri (kategori YASAL / yasalDayanak dolu olanlar)
 * HUKUK/MEVZUAT AÇISINDAN DOĞRULANMADI; makul varsayılandır. Hukuk ajanı doğrulayana kadar
 * arayüzde "doğrulanmadı" etiketi gösterilmeli, bağlayıcı yasal tavsiye gibi sunulmamalıdır.
 */
export interface SablonYukumluluk {
  anahtar: string;
  ad: string;
  kategori: Kategori;
  periyot: Periyot;
  aylar?: number[];
  vadeGunu: VadeGunu;
  dogrulandi: boolean;
  not: string;
}

const N = "Mevzuat kaynağını kontrol edin; makul varsayılan.";

export const GENEL_KURUL_ANAHTARI = "genel-kurul-olagan";
export const GENEL_KURUL_AD = "Olağan genel kurul toplantısı";
export type GenelKurulPeriyodu = "YILLIK" | "IKI_YILLIK";

/** Site ayarı değerini yükümlülük periyoduna çevirir; bilinmeyen değer YILLIK'a düşer (güvenli taraf: daha sık hatırlat). */
export const genelKurulPeriyodu = (ayar: string | null | undefined): GenelKurulPeriyodu => (ayar === "IKI_YILLIK" ? "IKI_YILLIK" : "YILLIK");

export const VARSAYILAN_YUKUMLULUKLER: readonly SablonYukumluluk[] = [
  { anahtar: "asansor-bakim", ad: "Asansör aylık bakımı", kategori: "BAKIM", periyot: "AYLIK", vadeGunu: 15, dogrulandi: false, not: `${N} Aylık bakım yaygın uygulamadır.` },
  { anahtar: "asansor-periyodik-kontrol", ad: "Asansör periyodik kontrolü (etiket)", kategori: "YASAL", periyot: "YILLIK", vadeGunu: "SON_GUN", dogrulandi: false, not: `${N} Yıllık periyot ve etiket renk kuralı kontrol edilmeli.` },
  { anahtar: "jenerator-bakim", ad: "Jeneratör bakımı", kategori: "BAKIM", periyot: "AYLIK", vadeGunu: 15, dogrulandi: false, not: `${N} Aylık/deneme çalıştırma sıklığı üretici talimatına bağlı.` },
  { anahtar: "hidrofor-bakim", ad: "Hidrofor bakımı", kategori: "BAKIM", periyot: "ALTI_AYLIK", vadeGunu: 15, dogrulandi: false, not: `${N} 6 aylık periyot varsayım.` },
  { anahtar: "kazan-bakim", ad: "Kazan bakımı (yaz ve kış)", kategori: "BAKIM", periyot: "MEVSIMLIK", aylar: [6, 11], vadeGunu: 15, dogrulandi: false, not: `${N} Yaz: Haziran, kış: Kasım varsayımı.` },
  { anahtar: "yangin-tup-kontrol", ad: "Yangın söndürme tüpleri kontrolü", kategori: "YASAL", periyot: "YILLIK", vadeGunu: "SON_GUN", dogrulandi: false, not: `${N} Yıllık periyot varsayım; yangın yönetmeliği ayrıntısı hukuk tarafından doğrulanmalı.` },
  { anahtar: "paratoner-topraklama", ad: "Paratoner ve topraklama ölçümü", kategori: "YASAL", periyot: "YILLIK", vadeGunu: "SON_GUN", dogrulandi: false, not: `${N} Yıllık periyot varsayım.` },
  { anahtar: "dogalgaz-tesisat-kontrol", ad: "Doğalgaz tesisatı/kazan dairesi periyodik kontrolü", kategori: "YASAL", periyot: "YILLIK", vadeGunu: "SON_GUN", dogrulandi: false, not: `${N} Periyot dağıtım şirketi/mevzuata göre değişebilir.` },
  // P6-B: periyot site ayarından (genelKurulPeriyot: YILLIK | IKI_YILLIK) gelir; aşağıdaki YILLIK varsayılandır. Avukat onayı bekler.
  { anahtar: GENEL_KURUL_ANAHTARI, ad: "Olağan genel kurul toplantısı", kategori: "YASAL", periyot: "YILLIK", vadeGunu: "SON_GUN", dogrulandi: false, not: `${N} TASLAK — AVUKAT ONAYI BEKLİYOR. Olağan toplantı sıklığı site ayarındandır (yılda bir ya da yönetim planına dayanarak 2 yılda bir).` },
  { anahtar: "personel-maas", ad: "Personel maaşı", kategori: "MAAS", periyot: "AYLIK", vadeGunu: 25, dogrulandi: true, not: "Yasal periyot değil; site içi ödeme günü. İş hukuku/SGK kapsam dışı." },
  { anahtar: "elektrik-fatura", ad: "Elektrik faturası (ortak alan)", kategori: "FATURA", periyot: "AYLIK", vadeGunu: 20, dogrulandi: true, not: "Yasal periyot değil; fatura son ödeme günü siteye göre ayarlanır." },
  { anahtar: "su-fatura", ad: "Su faturası", kategori: "FATURA", periyot: "AYLIK", vadeGunu: 20, dogrulandi: true, not: "Yasal periyot değil." },
  { anahtar: "dogalgaz-fatura", ad: "Doğalgaz faturası", kategori: "FATURA", periyot: "AYLIK", vadeGunu: 20, dogrulandi: true, not: "Yasal periyot değil." },
];

/** Şablondan siteye yükümlülük üretir (id ve başlangıç çağıran tarafından verilir). */
export function sablondanOlustur(anahtar: string, id: string, baslangic: string): Yukumluluk {
  const s = VARSAYILAN_YUKUMLULUKLER.find((x) => x.anahtar === anahtar);
  if (!s) throw new Error(`Bilinmeyen şablon: ${anahtar}`);
  return { id, ad: s.ad, kategori: s.kategori, periyot: s.periyot, baslangic, vadeGunu: s.vadeGunu, ...(s.aylar ? { aylar: [...s.aylar] } : {}) };
}

/** Doğrulanmamış (hukuk onayı bekleyen) şablonlar. */
export const dogrulanmamisSablonlar = (): SablonYukumluluk[] => VARSAYILAN_YUKUMLULUKLER.filter((s) => !s.dogrulandi);
