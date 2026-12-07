// YP-R01…R27 kural motoru. SAF fonksiyon: girdi -> uyarılar; DB/saat/ağ yok. Kaynak: docs/hukuk/yonetim-plani-analizi.md §2 (TASLAK).
// Tüm madde atıfları (K-xx, KMK m.20/22/37…) DOĞRULANMADI; metinlere not düşülür. "hukuka aykırı" denmez.
import Decimal from "decimal.js";
import { VARSAYILAN_ESIKLER } from "./esikler";
import type { AlanDegeri, AlanKodu, Baglam, Esikler, MahsupHukmu, Oneri, PlanAlanlari, Risk, Uyari } from "./types";

export const ALT_NOT = "Taslaktır, avukatınıza danışın.";
const RISK_SIRA: Record<Risk, number> = { YUKSEK: 0, ORTA: 1, DUSUK: 2 };

/** Düşük güvenli (guven < minGuven) BULUNDU alanı BELIRSIZ'a çevirir; girdiyi değiştirmez. */
export function alanlariNormallestir(a: PlanAlanlari, minGuven: number): PlanAlanlari {
  const c: Record<string, unknown> = { ...a };
  for (const [k, v] of Object.entries(a)) {
    if (v && typeof v === "object" && "durum" in v) {
      const f = v as AlanDegeri<unknown>;
      if (f.durum === "BULUNDU" && f.guven !== undefined && f.guven < minGuven) c[k] = { ...f, durum: "BELIRSIZ", deger: undefined };
    }
  }
  return c as PlanAlanlari;
}

const bulundu = <T>(f: AlanDegeri<T> | undefined): T | undefined => (f && f.durum === "BULUNDU" ? f.deger : undefined);
/** Alan ele alınmış (undefined değil) ama değer yok: "planda yok / emin değilim". */
const eksik = <T>(f: AlanDegeri<T> | undefined): boolean => f !== undefined && bulundu(f) === undefined;
const ondalik = (s: string | undefined): Decimal | null => {
  if (s === undefined || !/^\d+(\.\d+)?$/.test(s.trim())) return null;
  return new Decimal(s.trim());
};
const yuzde = (d: Decimal | string) => new Decimal(d).times(100).toDecimalPlaces(4).toString().replace(".", ",");
const atifNotu = (atif: string) => (atif ? ` [Atıf: ${atif} — doğrulanmadı]` : "");

interface Ctx { a: PlanAlanlari; b: Baglam; e: Esikler }
type Kural = (c: Ctx) => Uyari | null;

function uyari(kod: string, risk: Risk, alanKodu: AlanKodu, atif: string, tavsiye: string, ekstra: Partial<Uyari> = {}): Uyari {
  return { kod, risk, alanKodu, tavsiye: tavsiye + atifNotu(atif), atif, dogrulandi: false, altNot: ALT_NOT, ...ekstra };
}
const desteklenen = (ayarAlani: Oneri["ayarAlani"], deger: string | number, ekstra: Partial<Oneri> = {}): Oneri => ({ ayarAlani, deger, desteklenir: true, ...ekstra });
const desteksiz = (ayarAlani: Oneri["ayarAlani"], deger: string | number, destekNotu: string): Oneri => ({ ayarAlani, deger, desteklenir: false, destekNotu });
const OZEL_NOT = "Sistemde karşılığı yok; plan hükmünü elle takip edin (desteklenmiyor).";

/** Yıl ekler; 29 Şubat hedef yıl artık değilse 28 Şubat'a çekilir (geçersiz tarih üretmez). */
const yilEkle = (iso: string, yil: number) => {
  const y = Number(iso.slice(0, 4)) + yil;
  const artik = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const ayGun = iso.slice(5) === "02-29" && !artik ? "02-28" : iso.slice(5);
  return `${String(y).padStart(4, "0")}-${ayGun}`;
};

const KURALLAR: Kural[] = [
  // R01
  ({ a, e }) => {
    const o = ondalik(bulundu(a.gecikmeOrani));
    if (!o || !o.gt(e.kanuniOranAylik)) return null;
    return uyari("YP-R01", "YUKSEK", "gecikmeOrani", "K-01 (KMK m.20)",
      `Planda gecikme tazminatı aylık %${yuzde(o)} (kanuni oran %${yuzde(e.kanuniOranAylik)}) olarak görünüyor; kanundaki oranın üstüne çıkılıp çıkılamayacağı konusunda hukuki tartışma olabilir. ${e.r01KanuniOraniOner ? `Sistem %${yuzde(e.kanuniOranAylik)} ile öneri üretir; kendiliğinden değiştirmez.` : "Yalnız uyarı."} Avukatınıza danışın.`,
      e.r01KanuniOraniOner ? { oneri: desteklenen("gecikmeOraniAylik", e.kanuniOranAylik) } : {});
  },
  // R02
  ({ a, e }) => {
    const o = ondalik(bulundu(a.gecikmeOrani));
    if (!o || !o.lt(e.kanuniOranAylik)) return null;
    return uyari("YP-R02", "DUSUK", "gecikmeOrani", "K-01",
      `Planda kanundaki orandan düşük bir oran (aylık %${yuzde(o)}) görünüyor. Bu oran ayar olarak girilebilir; uygulamadan önce planın bu hükmünü avukatınıza teyit ettirin.`,
      { oneri: desteklenen("gecikmeOraniAylik", o.toString()) });
  },
  // R03
  ({ a, e }) => {
    const f = a.gecikmeOrani;
    if (f === undefined || !(eksik(f) || bulundu(f) === "YOK")) return null;
    return uyari("YP-R03", "DUSUK", "gecikmeOrani", "K-01",
      `Planda gecikme tazminatı oranı bulunamadı (planda yok). Sistem kanuni varsayılanı (aylık %${yuzde(e.kanuniOranAylik)}, gün bazlı) önerir; plan sessizse bu genellikle sorun değildir. Teyit için avukatınıza danışın.`,
      e.planSessizVarsayilanOner ? { oneri: desteklenen("gecikmeOraniAylik", e.kanuniOranAylik), etiket: "PLANDA_YOK" } : {});
  },
  // R04
  ({ a }) => {
    if (bulundu(a.gecikmeYontemi) !== "TAM_AY") return null;
    return uyari("YP-R04", "ORTA", "gecikmeYontemi", "K-02, KR-07",
      "Plan, ay kesrini tam ay saymayı öngörüyor gibi görünüyor. Sistem varsayılanı gün bazlıdır; tam ay yöntemi ancak plan/kurul dayanağıyla açılır. Hükmün geçerliliği için avukatınıza danışın.",
      { oneri: desteklenen("gecikmeYontemi", "GUN_BAZLI") });
  },
  // R05
  ({ a }) => {
    const f = a.gecikmeYontemi;
    if (f === undefined || !(eksik(f) || f.deger === "BELIRSIZ")) return null;
    const o = ondalik(bulundu(a.gecikmeOrani));
    if (!o) return null;
    return uyari("YP-R05", "DUSUK", "gecikmeYontemi", "K-02",
      "Planda tazminatın günlük mü aylık mı işleyeceği net değil. Sistem gün bazlı hesaplayacak; tartışma çıkarsa plan hükmünü netleştirmek için avukatınıza danışın.",
      { oneri: desteklenen("gecikmeYontemi", "GUN_BAZLI"), etiket: "PLANDA_YOK" });
  },
  // R06
  ({ a }) => {
    const f = a.dagitimEsasi;
    if (f === undefined || !(eksik(f) || f.deger === "BELIRSIZ")) return null;
    return uyari("YP-R06", "YUKSEK", "dagitimEsasi", "K-05, K-06",
      "Plan giderlerin nasıl paylaşılacağını açıkça yazmıyor (planda yok). Sistem kanundaki arsa payı esasını önerir. Dağıtım esası itirazlara açık bir konudur; netleştirmek için avukatınıza danışın.",
      { oneri: desteksiz("dagitimAnahtari", "ARSA_PAYI", "Dağıtım anahtarı kalem bazlıdır; kalem ayarından elle seçin."), etiket: "PLANDA_YOK" });
  },
  // R07
  ({ a }) => {
    const d = bulundu(a.dagitimEsasi);
    if (d !== "M2" && d !== "KISI" && d !== "OZEL") return null;
    return uyari("YP-R07", "ORTA", "dagitimEsasi", "K-06",
      "Plandaki dağıtım ölçütü (m²/kişi/özel) sistemde otomatik desteklenmiyor. Elle oran girişi veya arsa payı ile devam edilebilir; plan hükmünün geçerliliğini avukatınıza danışın.",
      { oneri: desteksiz("dagitimAnahtari", "ARSA_PAYI", "Desteklenmiyor, elle: ölçüt otomatik uygulanmaz; ayar değişmez.") });
  },
  // R08
  ({ a }) => bulundu(a.dagitimEsasi) !== "ESIT" ? null : uyari("YP-R08", "ORTA", "dagitimEsasi", "K-06",
    "Plan eşit dağıtım öngörüyor. Sistem bunu planınıza dayanarak uygular; ancak bu hükmün tüm gider türleri için geçerli olup olmadığını avukatınıza danışın."),
  // R09
  ({ a, b }) => {
    const y = a.yakitIsinmaDagitimi;
    const v = bulundu(y);
    const d = bulundu(a.dagitimEsasi);
    const harita: Record<string, string> = { ARSA_PAYI: "ARSA", M2: "M2" };
    const sayacli = v !== undefined && (v.esas === "SAYAC" || v.esas === "KARMA");
    const farkli = v !== undefined && d !== undefined && harita[d] !== v.esas;
    const yok = y !== undefined && v === undefined && b.merkeziIsinmaVar === true;
    if (!sayacli && !farkli && !yok) return null;
    return uyari("YP-R09", "ORTA", "yakitIsinmaDagitimi", "K-06, İŞ-10",
      "Isınma/yakıt giderinin nasıl paylaşılacağı plandan net anlaşılmıyor. Sayaçlı sistemde sabit/tüketim oranı için ilgili yönetmelik ve karar gerekir; oranı sistem kendiliğinden belirlemez. Avukatınıza danışın.");
  },
  // R10
  ({ a, e }) => {
    const g = bulundu(a.cagriSuresiGun);
    if (g === undefined || g >= e.cagriMinGun) return null;
    return uyari("YP-R10", "YUKSEK", "cagriSuresiGun", "K-14",
      `Planda genel kurul çağrı süresi ${e.cagriMinGun} günün altında (${g} gün) görünüyor. Çağrıda kanundaki süreye uymamak kararın iptaline yol açabilir. Çağrıyı en az ${e.cagriMinGun} gün önce yapın; avukatınıza danışın.`,
      { oneri: desteksiz("cagriMinGun", e.cagriMinGun, "Ayar alanı yok; sistem çağrıda en az " + e.cagriMinGun + " gün kuralını zaten uygular.") });
  },
  // R11
  ({ a, e }) => {
    if (a.cagriSuresiGun === undefined || !eksik(a.cagriSuresiGun)) return null;
    return uyari("YP-R11", "DUSUK", "cagriSuresiGun", "K-14",
      `Planda çağrı süresi yazmıyor (planda yok). Sistem ${e.cagriMinGun} günlük süreyi uyarı olarak uygular.`,
      { oneri: desteksiz("cagriMinGun", e.cagriMinGun, "Ayar alanı yok; sistem varsayılanı zaten uygulanır."), etiket: "PLANDA_YOK" });
  },
  // R12 (yalnız bilgi — ONAY-51 c)
  ({ a, e }) => {
    const t = bulundu(a.tebligatUsulu);
    if (!t || t.length === 0 || !t.every((x) => x === "EPOSTA" || x === "DIGER")) return null;
    return uyari("YP-R12", "YUKSEK", "tebligatUsulu", "K-14",
      `Plan çağrıyı yalnız e-posta/mesajla yapmayı öngörüyor görünüyor. Kanundaki usul imza karşılığı belge veya taahhütlü mektuptur; yalnız mesajla yapılan çağrı riskli olabilir. ${e.r12YalnizBilgi ? "Bu kart yalnız bilgidir; çağrı şablonunu engellemez. " : ""}Avukatınıza danışın.`,
      { yalnizBilgi: e.r12YalnizBilgi });
  },
  // R13
  ({ a }) => {
    const n = bulundu(a.toplantiNisabi);
    if (n === undefined || (n.olcut !== undefined && n.olcut !== "YOK")) return null;
    return uyari("YP-R13", "ORTA", "toplantiNisabi", "K-15",
      "Planın toplantı/karar nisabı kanundaki sayı ve arsa payı ölçütüyle uyumlu mu belli değil. Sistem sıkı modeli (toplam üzerinden) önerir. Avukatınıza danışın.",
      { oneri: desteksiz("kararModeli", "TOPLAM", "Ayar alanı yok; karar modeli genel kurul ekranından elle seçilir.") });
  },
  // R14
  ({ a }) => bulundu(a.evcilHayvan) !== "YASAK" ? null : uyari("YP-R14", "ORTA", "evcilHayvan", "",
    "Plan evcil hayvanı yasaklıyor görünüyor. Bu tür genel yasaklar tek başına uygulanmayabilir; ceza/yaptırım uygulamadan önce avukatınıza danışın (madde atfı yok)."),
  // R15
  ({ a, e }) => {
    if (a.olaganToplantiAyi === undefined || !eksik(a.olaganToplantiAyi)) return null;
    return uyari("YP-R15", "DUSUK", "olaganToplantiAyi", "K-13",
      "Planda olağan toplantı zamanı yok (planda yok). Kanun dönemin ilk ayını öngörür gibi görünüyor; sistem ocak ayını önerir.",
      { oneri: desteksiz("olaganToplantiAyi", e.varsayilanOlaganToplantiAyi, "Ayar alanı yok; olağan toplantı ayı varsayılanı (ocak) kodda sabittir."), etiket: "PLANDA_YOK" });
  },
  // R16
  ({ a, b }) => {
    const t = bulundu(a.olaganToplantiAyi);
    if (!t || t.aralikYil === undefined || t.aralikYil <= 1 || b.toplulukYapi) return null;
    return uyari("YP-R16", "ORTA", "olaganToplantiAyi", "K-13",
      "Planda toplantı aralığı yıldan uzun görünüyor. Bu ancak belirli yapı türleri için mümkün olabilir; avukatınıza danışın.");
  },
  // R17
  ({ a }) => {
    const f = a.yoneticiSecimi;
    if (f === undefined) return null;
    const y = bulundu(f);
    if (y !== undefined && !((y.sayi !== undefined && y.sayi > 1 && y.tur !== "KURUL") || (y.sureYil !== undefined && y.sureYil > 1))) return null;
    return uyari("YP-R17", "DUSUK", "yoneticiSecimi", "",
      "Yönetici sayısı/görev süresi plandan net anlaşılmıyor. Kayıt için yönetici seçim kararını ve süresini kontrol edin; avukatınıza danışın.");
  },
  // R18
  ({ a }) => {
    const f = a.denetci;
    if (f === undefined) return null;
    const d = bulundu(f);
    if (d !== undefined && d.var) return null;
    return uyari("YP-R18", "ORTA", "denetci", "K-26",
      "Planda denetçi görünmüyor. Yılsonu hesap denetimi için bir denetçi belirlenmesi gerekebilir. Avukatınıza danışın.");
  },
  // R19
  ({ a }) => {
    const f = a.isletmeProjesi;
    if (f === undefined) return null;
    const p = bulundu(f);
    if (p !== undefined && p.var && p.itirazSuresiGun === undefined) return null;
    return uyari("YP-R19", "ORTA", "isletmeProjesi", "K-09, K-27 (m.37 / m.38-41 çelişkisi)",
      "İşletme projesi hükmü plandan çıkarılamadı veya itiraz süresi içeriyor. Aidatın dayanağı için yıllık işletme projesi ve bildirim usulü önemlidir. Avukatınıza danışın.");
  },
  // R20
  ({ a }) => {
    const k = bulundu(a.kiraciSorumlulugu);
    if (k !== "KIRACI_KALEM" && k !== "KARISIK") return null;
    return uyari("YP-R20", "YUKSEK", "kiraciSorumlulugu", "K-10, K-28 (KMK m.22)",
      "Planda kiracıyı sorumlu tutan bir hüküm görünüyor. Kiracının sorumluluğu kanunda sınırlı olabilir; sistem kiracıyı yalnız anapara için sorumlu kabul eder. Tahsilat öncesi avukatınıza danışın.");
  },
  // R21
  ({ a, e }) => {
    const m = bulundu(a.mahsupHukmu);
    if (m === undefined || m === "YOK" || e.varsayilanMahsup.includes(m)) return null;
    const oneri = (h: MahsupHukmu): Oneri | undefined =>
      h === "ANAPARA_ONCE" ? desteklenen("tazminatSirasi", "ANAPARA_ONCE")
        : h === "TAZMINAT_ONCE" ? desteklenen("tazminatSirasi", "TAZMINAT_ONCE")
          : h === "ESKI_BORC" ? desteklenen("mahsupSirasi", "ESKI_BORC_ONCE") : undefined;
    const o = oneri(m);
    return uyari("YP-R21", "ORTA", "mahsupHukmu", "K-07, KR-08",
      "Planda ödeme mahsup sırası var ve sistemin varsayılanından farklı. Plan hükmünü ayara yansıtmak için onayınız gerekir.", o ? { oneri: o } : {});
  },
  // R22
  ({ a }) => {
    const m = bulundu(a.muafBolumler);
    if (!m || m.length === 0 || m.every((x) => x.sayfaRef !== undefined)) return null;
    return uyari("YP-R22", "ORTA", "muafBolumler", "K-08",
      "Bazı bölümlerin giderden muaf tutulduğu görülüyor. Muafiyeti plana dayandırıp sayfa numarasıyla kaydedin; avukatınıza danışın.");
  },
  // R23
  ({ a, e }) => {
    const o = ondalik(bulundu(a.degisiklikHukmu)?.oran);
    if (!o || !o.lt(e.degisiklikNisabi)) return null;
    return uyari("YP-R23", "ORTA", "degisiklikHukmu", "K-17",
      "Plan değişikliği için planda öngörülen nisap kanundakinden düşük görünüyor. Plan değişikliği yapmadan önce avukatınıza danışın.");
  },
  // R24
  ({ a }) => a.aidatVadeGunu === undefined || !eksik(a.aidatVadeGunu) ? null : uyari("YP-R24", "ORTA", "aidatVadeGunu", "K-03",
    "Planda aidatın son ödeme günü yok. Gecikme hesabı için vade gerekir; kurul kararıyla belirleyin ve sisteme girin."),
  // R25
  ({ a, b }) => {
    const n = bulundu(a.bolumSayisi);
    if (n === undefined || b.daireSayisi === undefined || n === b.daireSayisi) return null;
    return uyari("YP-R25", "ORTA", "bolumSayisi", "K-05",
      `Plandaki bağımsız bölüm sayısı (${n}) sistemdeki daire sayısıyla (${b.daireSayisi}) uyuşmuyor. Arsa payları ve dağıtım etkilenebilir; kontrol edin.`);
  },
  // R26
  ({ a }) => !a.okunamiyor ? null : uyari("YP-R26", "ORTA", "belge", "",
    "Plan belgesi net okunamadı; çıkarımlar eksik olabilir. Daha net bir kopya yükleyin."),
  // R27
  ({ a, b, e }) => {
    const tarih = bulundu(a.planTarihi);
    const eski = tarih !== undefined && b.bugun !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(tarih) && yilEkle(tarih, e.planEskiYil) < b.bugun;
    if (!eski && !a.ekTadilVar) return null;
    return uyari("YP-R27", "DUSUK", "planTarihi", "",
      "Plan eski tarihli olabilir veya ek/tadil içeriyor. Sonraki değişiklikler olduysa güncel metni yükleyin.");
  },
];

export const KURAL_KODLARI: readonly string[] = Array.from({ length: 27 }, (_, i) => `YP-R${String(i + 1).padStart(2, "0")}`);

/** Plan alanlarına YP-R01…R27 kontrol listesini uygular. Sıra: YÜKSEK → ORTA → DÜŞÜK, sonra kural kodu. */
export function kontrolListesi(alanlar: PlanAlanlari, baglam: Baglam = {}, esikler: Partial<Esikler> = {}): Uyari[] {
  const e: Esikler = { ...VARSAYILAN_ESIKLER, ...esikler };
  const c: Ctx = { a: alanlariNormallestir(alanlar, e.minGuven), b: baglam, e };
  const cikti: Uyari[] = [];
  for (const k of KURALLAR) { const u = k(c); if (u) cikti.push(u); }
  return cikti.sort((x, y) => RISK_SIRA[x.risk] - RISK_SIRA[y.risk] || x.kod.localeCompare(y.kod));
}

export function ozet(uyarilar: Uyari[]): { yuksek: number; orta: number; dusuk: number } {
  return { yuksek: uyarilar.filter((u) => u.risk === "YUKSEK").length, orta: uyarilar.filter((u) => u.risk === "ORTA").length, dusuk: uyarilar.filter((u) => u.risk === "DUSUK").length };
}

/**
 * Aylık oran metnini doğrular ve normalleştirir ("0.050" -> "0.05"). Geçersiz, negatif veya `ust`'ten büyükse null.
 * `sifirIzin=false` (varsayılan): 0 geçersiz. Float yok (decimal.js).
 */
export function oranNormallestir(s: string, ust = "1", sifirIzin = false): string | null {
  const d = ondalik(s);
  if (!d || d.gt(ust) || (!sifirIzin && d.lte(0))) return null;
  return d.toString();
}
