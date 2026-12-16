// KI-1: kural ihlali ve cezai şart belge/metin üreticileri (SAF; veritabanı yok). Spec: docs/spec/kural-ihlali.md Bölüm 4 (7 metin).
// Hepsinin başında "TASLAK — AVUKAT ONAYI BEKLİYOR". Hukuki görüş değildir; atıflar DOĞRULANMADI.
// R-13: "idari para cezası" ifadesi YALNIZ bilgi metnindeki sabit cümlede geçer. Bilgi metinleri kodda sabittir; kısaltılamaz/gizlenemez (R-01).
// R-18: belgelerde gerçek ad yok; daire kodu var (hitap alanı yönetici tarafından elle doldurulabilir, varsayılan "Sayın Sakin").
import { kurusMetni, type DayanakTuru } from "@sitezeka/hesap";

export const IHLAL_TASLAK_BASLIK = "TASLAK — AVUKAT ONAYI BEKLİYOR";

/** Bilgi metinlerinin DEĞİŞMEZ ilk cümlesi (R-13: terimin geçtiği tek yer). */
export const IDARI_CEZA_DEGILDIR_CUMLESI = "İşbu ceza, idari para cezası niteliğinde değildir.";
/** Dayanaklı bilgi metninin son (yargı yolu) cümlesi. */
export const YARGI_YOLU_CUMLESI_DAYANAKLI = "Bilgi: Bu karara karşı yargı yolu açıktır; ilgili kat maliki/sakin kararın iptali için dava açabilir.";
/** Dayanaksız bilgi metninin son (dava yolu) cümlesi; ekranda uyarı simgesi, yazdırmada "UYARI:". */
export const YARGI_YOLU_CUMLESI_DAYANAKSIZ = "Bilgi: Bu ceza yönetim planında açık bir dayanağa sahip değildir; karara karşı dava yolu açık olup ilgili kat maliki/sakin tarafından iptal edilebilir.";

export const KISA_ETIKET_DAYANAKLI = "Yargı yolu açık";
export const KISA_ETIKET_DAYANAKSIZ = "Dayanak yok; dava yolu açık, iptal edilebilir";

export interface BilgiMetniGirdi {
  siteAdi: string;
  dayanakTuru: DayanakTuru;
  /** YP_MADDESI için zorunlu. */
  ypMadde?: string | null;
  /** YYYY-AA-GG */
  kararTarihi: string;
  /** Dayanak YOK ve karar tarihi boşsa kullanılan ceza kesim tarihi (YYYY-AA-GG). */
  kesimTarihi?: string;
  ihlalTarihi: string;
  ihlalYeri: string;
  ihlalAciklamasi: string;
  tutarKurus: number;
}

export const trTarih = (t: string) => (/^\d{4}-\d{2}-\d{2}$/.test(t) ? `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}` : t);
export const kararOrganiAdi = (d: DayanakTuru) => (d === "KURUL_KARARI" ? "kat malikleri kurulu" : "yönetim");

export class IhlalMetinHatasi extends Error {
  constructor(m: string) { super(m); this.name = "IhlalMetinHatasi"; }
}

/**
 * 4.1 zorunlu bilgi metni. YP_MADDESI -> (a) dayanaklı; diğerleri -> (b) dayanaksız.
 * yazdirma=true: ⚠️ yerine "UYARI:" (yazdırılan belge). Madde no boşken YP_MADDESI için metin üretilmez (R-01/R-02).
 */
export function bilgiMetni(g: BilgiMetniGirdi, secenek: { yazdirma?: boolean } = {}): string {
  const tutar = kurusMetni(g.tutarKurus);
  const olay = `${trTarih(g.ihlalTarihi)} / ${g.ihlalYeri} / ${g.ihlalAciklamasi}`;
  if (g.dayanakTuru === "YP_MADDESI") {
    if (!String(g.ypMadde ?? "").trim()) throw new IhlalMetinHatasi("Yönetim planı madde numarası olmadan bilgi metni üretilemez.");
    return `${IDARI_CEZA_DEGILDIR_CUMLESI} ${g.siteAdi} Yönetim Planı'nın ${String(g.ypMadde).trim()} maddesi uyarınca kararlaştırılmış cezai şart olarak, ${olay} nedeniyle ${tutar} TL tahakkuk ettirilmiştir. İhlal tutanağı ektedir. ${YARGI_YOLU_CUMLESI_DAYANAKLI}`;
  }
  const isaret = secenek.yazdirma ? "UYARI:" : "⚠️";
  return `${IDARI_CEZA_DEGILDIR_CUMLESI} ${trTarih(g.kararTarihi || g.kesimTarihi || "")} tarihli ${kararOrganiAdi(g.dayanakTuru)} kararıyla ${olay} nedeniyle ${tutar} TL tahakkuk ettirilmiştir. İhlal tutanağı ektedir. ${isaret} ${YARGI_YOLU_CUMLESI_DAYANAKSIZ}`;
}

/** 4.1-c kısa etiket (tutarın yanında; tam metin yerine geçmez). */
export const kisaEtiket = (d: DayanakTuru) => (d === "YP_MADDESI" ? KISA_ETIKET_DAYANAKLI : KISA_ETIKET_DAYANAKSIZ);

/** R-13: "idari para ceza" ifadesi yalnız sabit "niteliğinde değildir" cümlesinde geçiyorsa true. */
export function idariCezaTerimiSadeceSabitCumlede(metin: string): boolean {
  return !/[iİ]dari\s+para\s+ceza/i.test(metin.split(IDARI_CEZA_DEGILDIR_CUMLESI).join(""));
}

// ---------------------------------------------------------------- belgeler
export interface IhlalBelgeVeri {
  /** YYYY-AA-GG (belge tarihi) */
  tarih: string;
  siteAdi: string;
  daireKodu: string;
  /** Varsayılan "Sayın Sakin". Gerçek ad kayda yazılmaz; belgeyi alan yönetici elle ekleyebilir. */
  sakinHitabi?: string;
  ihlalTarihi: string;
  ihlalYeri: string;
  ihlalAciklamasi: string;
  tutanakNo: string;
  ihlalTuruAdi?: string;
  ypMadde?: string | null;
  kuralAciklamasi?: string | null;
  yoneticiAdi?: string;
  iletisim?: string;
  uyariTarihi?: string;
  sureGun?: number;
  dayanakTuru?: DayanakTuru;
  kararTarihi?: string;
  kararNo?: string;
  tutarKurus?: number;
  itirazGun?: number;
  fotoSayisi?: number;
  tanikSayisi?: number;
  gorevli?: string;
}
const BOS = "________________";
const taslak = (m: string) => `${IHLAL_TASLAK_BASLIK}\n\n${m}`;
const hitap = (v: IhlalBelgeVeri) => v.sakinHitabi?.trim() || "Sayın Sakin";
const alici = (v: IhlalBelgeVeri) => `${v.daireKodu} — ${hitap(v)}`;
const kural = (v: IhlalBelgeVeri) => (v.ypMadde?.trim() ? `Yönetim Planı'nın ${v.ypMadde.trim()} maddesi` : v.kuralAciklamasi?.trim() || BOS);
const gerekli = <T>(x: T | undefined | null, ad: string): T => { if (x === undefined || x === null || x === "") throw new IhlalMetinHatasi(`${ad} gerekli.`); return x; };

/** 4.2 Uyarı yazısı (tutarsız). */
export function uyariYazisi(v: IhlalBelgeVeri): string {
  return taslak(`${trTarih(v.tarih)}
${v.daireKodu} sayılı bağımsız bölüm — ${hitap(v)}
Konu: Site kurallarına ilişkin yazılı uyarı (tutarsız)

${trTarih(v.ihlalTarihi)} tarihinde ${v.ihlalYeri} alanında ${v.ihlalAciklamasi} durumu tespit edilmiş, ${v.tutanakNo} sayılı tutanak düzenlenmiştir. İlgili kural: ${kural(v)}. Kuralın bundan sonra gözetilmesini rica ederiz. Bu yazı bir yaptırım içermez; yalnız bilgilendirme ve uyarı amaçlıdır. Görüşünüz varsa ${v.yoneticiAdi?.trim() || BOS} ile iletişime geçebilirsiniz.

${v.siteAdi} Yönetimi
`);
}

/** 4.3 İhtar yazısı. dayanak YP maddesiyse "cezai şart hükmü", değilse "kat malikleri kurulu ve hukuki yollar" sonucu. */
export function ihtarYazisi(v: IhlalBelgeVeri): string {
  const sure = v.sureGun ?? 15;
  const sonuc = v.dayanakTuru === "YP_MADDESI" || (!v.dayanakTuru && v.ypMadde?.trim())
    ? "yönetim planındaki cezai şart hükmünün uygulanması gündeme gelebilecektir"
    : "konunun kat malikleri kuruluna ve gerekirse hukuki yollara taşınacaktır";
  return taslak(`${trTarih(v.tarih)}
${alici(v)}
Konu: İhtar (ikinci bildirim)

Daha önce ${v.uyariTarihi ? trTarih(v.uyariTarihi) : BOS} tarihli yazı ile bildirilen ${v.ihlalAciklamasi} durumunun devam ettiği / tekrarlandığı (${trTarih(v.ihlalTarihi)}, ${v.tutanakNo}) görülmüştür. İlgili kural: ${kural(v)}. İhlalin ${sure} gün içinde giderilmesi gerekmektedir. Aksi halde ${sonuc}. Bu yazı bir ceza kararı değildir. Savunma ve görüşlerinizi yazılı bildirebilirsiniz.

${v.siteAdi} Yönetimi
(Gönderim yöntemi yönetici seçimidir; dışarı gönderim onaya tabidir.)
`);
}

function bilgiGirdisi(v: IhlalBelgeVeri): BilgiMetniGirdi {
  return {
    siteAdi: v.siteAdi, dayanakTuru: gerekli(v.dayanakTuru, "Dayanak türü"), ypMadde: v.ypMadde, kararTarihi: gerekli(v.kararTarihi, "Karar tarihi"),
    ihlalTarihi: v.ihlalTarihi, ihlalYeri: v.ihlalYeri, ihlalAciklamasi: v.ihlalAciklamasi, tutarKurus: gerekli(v.tutarKurus, "Tutar"),
  };
}

/** 4.4 Ceza bildirimi (bilgi metni tam metin; metin yoksa üretilmez — R-01). */
export function cezaBildirimi(v: IhlalBelgeVeri): string {
  const bilgi = bilgiMetni(bilgiGirdisi(v), { yazdirma: true });
  const sure = v.itirazGun ?? 15;
  return taslak(`${trTarih(v.tarih)}
${alici(v)}
Konu: Kural ihlali ve cezai şart bildirimi

${bilgi}
Karar tarihi/no: ${trTarih(v.kararTarihi!)} / ${v.kararNo?.trim() || BOS}. Tutar ${kurusMetni(v.tutarKurus!)} TL; ayrı kalem olarak (aidat ve gecikme tazminatından bağımsız) borç hesabınıza işlenmiştir; bu tutara gecikme tazminatı uygulanmaz. İtirazınızı ${sure} gün içinde sakin portalından veya yönetime yazılı bildirebilirsiniz; itiraz, yargı yoluna başvuru hakkınızı etkilemez.

${v.siteAdi} Yönetimi
`);
}

/** 4.5 İtiraz cevabı. kabul: tahakkuk ters kayıtla iptal; ret: karar kesinleşmiştir + yargı yolu cümlesi tekrarı. */
export function itirazCevabi(v: IhlalBelgeVeri, s: { sonuc: "KABUL" | "RET"; gerekce: string }): string {
  const gerekce = gerekli(s.gerekce?.trim(), "Gerekçe");
  if (s.sonuc === "KABUL") {
    return taslak(`${trTarih(v.tarih)}. ${v.daireKodu} sayılı bağımsız bölüm için ${v.kararNo?.trim() || BOS} sayılı karara yönelik itirazınız incelenmiş; ${gerekce} nedeniyle kabul edilmiş, tahakkuk ters kayıtla iptal edilmiştir.
`);
  }
  const yargi = v.dayanakTuru === "YP_MADDESI" ? YARGI_YOLU_CUMLESI_DAYANAKLI : YARGI_YOLU_CUMLESI_DAYANAKSIZ;
  return taslak(`${trTarih(v.tarih)}. İtirazınız ${gerekce} nedeniyle uygun bulunmamıştır. Karar ${v.kararNo?.trim() || BOS} kesinleşmiştir. ${yargi} Kararın iptali için yetkili mahkemeye başvuru hakkınız saklıdır; süre bakımından avukatınıza danışmanız önerilir.
`);
}

/** 4.6 İhlal tutanağı (delil/tutanak şablonu). */
export function tutanakBelgesi(v: IhlalBelgeVeri): string {
  return taslak(`İhlal Tutanağı No ${v.tutanakNo} — Tarih/saat: ${trTarih(v.ihlalTarihi)} — Yer: ${v.ihlalYeri} — İhlal türü: ${v.ihlalTuruAdi ?? BOS} — Açıklama: ${v.ihlalAciklamasi} — Delil: ${v.fotoSayisi ?? 0} fotoğraf / ${v.tanikSayisi ?? 0} tanık — Tutanağı tutan: ${v.gorevli?.trim() || BOS} — İmza: ____
`);
}

/** 4.7 Belediye / kolluk başvuru taslağı. İhlal edenin adı/TCKN'si YER ALMAZ; gönderim yönetici/avukat kararıyla. */
export function basvuruTaslagi(v: IhlalBelgeVeri, kurum: string): string {
  const k = kurum.trim() || "İLGİLİ KURUM";
  return taslak(`${trTarih(v.tarih)}
${k} Makamına
Konu: ${v.ihlalTuruAdi ?? BOS} şikâyeti / bilgi

${v.siteAdi} adresinde, ${trTarih(v.ihlalTarihi)} tarihinde ${v.ihlalYeri} konumunda ${v.ihlalAciklamasi} olayı yaşanmıştır. Olay tutanak ve ${v.fotoSayisi ?? 0} fotoğraf / ${v.tanikSayisi ?? 0} tanık ile belgelenmiştir; tutanak talep halinde sunulacaktır. İlgili mevzuat çerçevesinde gereğinin yapılmasını arz ederim.

${v.yoneticiAdi?.trim() || BOS}, Site Yöneticisi — ${v.iletisim?.trim() || BOS}
(Not: Taslakta ihlal eden kişinin adı/TCKN'si yer almaz. Gönderim yönetici/avukat kararıyla; asılsız/kasıtlı şikâyet hukuki risk taşır.)
`);
}
