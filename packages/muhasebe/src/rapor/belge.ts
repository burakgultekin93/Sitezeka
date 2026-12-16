// R12 Denetim raporu ve R13 Faaliyet raporu: şablon alanlarını (docs/hukuk/sablonlar/{denetim,faaliyet}-raporu.md) saf veriyle doldurur.
// Otomatik alanlar fişlerden/motordan; elle alanlar girdiden, yoksa "[eksik: …]" (kabul kriteri 9).
import { isletmeDefteri } from "../defter";
import { hesapAdi, hesapTuru } from "../hesap-plani";
import type { Fis } from "../tipler";
import {
  bosRapor, donemDogrula, hesapNetleri, icinde, oranYuzde, tlYaz, yuzdeYaz,
  type Rapor, type RaporBaglam, type RaporDonem, type RaporSutun,
} from "./ortak";
import { gelirGiderToplam } from "./finans";
import { butceGerceklesen, type ButceKalemiGirdi } from "./uye";

type Deger = string | number | boolean | null | undefined | Deger[] | { [k: string]: Deger };
export type BelgeVeriKaydi = { [k: string]: Deger };

export const eksik = (ad: string) => `[eksik: ${ad}]`;
/** "1.234,56" (şablonda sonrasında " TL" yazılır). */
export const tlSayi = (kurus: number) => tlYaz(kurus).replace(/ ₺$/, "");
const yz = (v: number) => yuzdeYaz(v);

interface MaliOzet {
  acilis: number; tahakkuk: number; tahsilat: number; gider: number; kasa: number; banka: number; kapanis: number;
  borcluDaire: number; toplamAlacak: number; tazminatTahakkuk: number; tazminatTahsil: number;
  tahsilatOrani: number; giderKalemleri: { ad: string; tutar: number }[];
  belgeSayisi: number; eksikBelge: number; bagimsizBolum: number; personel: number;
}

function maliOzet(b: RaporBaglam, d: { baslangic: string; bitis: string }, tahsilatOrani?: number): MaliOzet {
  const isl = isletmeDefteri(b.fisler, d, {});
  const gg = gelirGiderToplam(b.fisler, d);
  let kasa = 0, banka = 0;
  const per = new Map<string, number>();
  const cariBakiye = new Map<string, number>();
  for (const f of b.fisler) {
    if (f.tarih > d.bitis) continue;
    for (const s of f.satirlar) {
      if (s.hesapKod === "100") kasa += s.borcKurus - s.alacakKurus;
      else if (s.hesapKod === "102") banka += s.borcKurus - s.alacakKurus;
      else if (s.hesapKod === "120" && s.cariId) {
        const c = b.cariler.find((x) => x.cariId === s.cariId);
        const k = c?.daireKod ?? s.cariId;
        per.set(k, (per.get(k) ?? 0) + s.borcKurus - s.alacakKurus);
      }
    }
  }
  void cariBakiye;
  const borclular = [...per.values()].filter((v) => v > 0);
  const net = hesapNetleri(b.fisler, d);
  const giderK = [...net].filter(([k, v]) => hesapTuru(k) === "GIDER" && v !== 0).sort(([a], [c]) => (a < c ? -1 : 1)).map(([k, v]) => ({ ad: hesapAdi(k), tutar: v }));
  // ONAY-65: tazminat geliri (642) tahsilde doğar; "tahakkuk" = dönemde üyeye yazılan tazminat alacağı (TAZMINAT_TAHAKKUK fişlerinde 120 borç − alacak).
  let tazT = 0;
  for (const f of b.fisler) {
    if (!icinde(f.tarih, d) || f.tur !== "TAZMINAT_TAHAKKUK") continue;
    for (const s of f.satirlar) if (s.hesapKod === "120") tazT += s.borcKurus - s.alacakKurus;
  }
  let tazTahsil = 0;
  for (const f of b.fisler) {
    if (!icinde(f.tarih, d)) continue;
    const t = f.tur === "TERS" ? b.fisler.find((x) => x.id && x.id === f.tersiOlanFisId)?.tur : f.tur;
    if (t !== "TAHSILAT") continue;
    for (const s of f.satirlar) if (s.hesapKod === "120" && s.aciklama === "tazminat") tazTahsil += s.alacakKurus - s.borcKurus;
  }
  const giderFis = b.fisler.filter((f: Fis) => f.tur === "GIDER_TAHAKKUK" && f.durum === "AKTIF" && icinde(f.tarih, d));
  const oran = tahsilatOrani ?? (isl.tahakkukToplamKurus > 0 ? oranYuzde(isl.tahsilatToplamKurus, isl.tahakkukToplamKurus) : 0);
  return {
    acilis: isl.acilisBakiyesiKurus, tahakkuk: isl.tahakkukToplamKurus, tahsilat: isl.tahsilatToplamKurus, gider: gg.giderKurus,
    kasa, banka, kapanis: kasa + banka, borcluDaire: borclular.length, toplamAlacak: borclular.reduce((s, v) => s + v, 0),
    tazminatTahakkuk: tazT, tazminatTahsil: tazTahsil, tahsilatOrani: oran, giderKalemleri: giderK,
    belgeSayisi: giderFis.length, eksikBelge: giderFis.filter((f) => !f.belgeNo).length,
    bagimsizBolum: new Set(b.cariler.map((c) => c.daireKod).filter(Boolean)).size,
    personel: net.get("710") ?? 0,
  };
}

const BELGE_SUTUN: RaporSutun[] = [
  { anahtar: "alan", ad: "Alan", tur: "METIN" },
  { anahtar: "deger", ad: "Değer", tur: "METIN" },
];

// ================================================================ R12 Denetim raporu
export interface DenetimGirdi {
  denetciAd?: string;
  defterBelgeUyumu?: string; // Uygun / Kısmen uygun / Uygun değil
  sayimMutabakatNotu?: string;
  bulgular?: string;
  oneriler?: string;
  sonucCumlesi?: string;
  gonderimYontemi?: string;
  gonderimTarihi?: string;
  kararDefteriDurum?: string;
  icraDosyaSayisi?: number;
  icraTutarKurus?: number;
  tahsilatOrani?: number;
}

export function denetimRaporuVerisi(b: RaporBaglam, donem: RaporDonem, g: DenetimGirdi = {}): Rapor {
  const d = donemDogrula(donem);
  const m = maliOzet(b, d, g.tahsilatOrani);
  const eksikler: string[] = [];
  const el = (v: string | undefined, ad: string) => { if (v && v.trim()) return v.trim(); eksikler.push(ad); return eksik(ad); };
  const toplamGider = m.giderKalemleri.reduce((s, x) => s + x.tutar, 0);
  const veri: BelgeVeriKaydi = {
    site_adi: b.siteAdi ?? eksik("site adı"),
    donem_baslangic: d.baslangic, donem_bitis: d.bitis, rapor_tarihi: b.uretimTarihi ?? eksik("rapor tarihi"),
    denetci_ad: el(g.denetciAd, "denetçi adı"),
    yonetici_ad: b.hazirlayanYonetici ?? eksik("yönetici adı"),
    isletme_defteri_durum: `Sistemden üretildi (nakit esaslı); dönem kapanış bakiyesi ${tlYaz(m.kapanis)}`,
    karar_defteri_durum: g.kararDefteriDurum ?? eksik("karar defteri durumu"),
    banka_kasa_durum: `Kasa ${tlYaz(m.kasa)}, banka ${tlYaz(m.banka)} (defter bakiyesi; fiili sayım ve banka mutabakatı denetçi tarafından doğrulanır)`,
    belge_sayisi: String(m.belgeSayisi), eksik_belge_sayisi: String(m.eksikBelge),
    tahakkuk_tahsilat_ozet: `Tahakkuk ${tlYaz(m.tahakkuk)}, tahsilat ${tlYaz(m.tahsilat)}`,
    acilis_bakiye: tlSayi(m.acilis), donem_tahakkuk: tlSayi(m.tahakkuk), tahsilat_orani: yz(m.tahsilatOrani), donem_tahsilat: tlSayi(m.tahsilat),
    donem_gider: tlSayi(m.gider), kasa_bakiye: tlSayi(m.kasa), banka_bakiye: tlSayi(m.banka), kapanis_bakiye: tlSayi(m.kapanis),
    borclu_daire: String(m.borcluDaire), toplam_alacak: tlSayi(m.toplamAlacak),
    icra_dosya_sayisi: g.icraDosyaSayisi !== undefined ? String(g.icraDosyaSayisi) : eksik("icra dosya sayısı"),
    icra_tutar: g.icraTutarKurus !== undefined ? tlSayi(g.icraTutarKurus) : eksik("icra tutarı"),
    gider_kalemleri: m.giderKalemleri.map((k) => ({ kalem_ad: k.ad, kalem_tutar: tlSayi(k.tutar), kalem_oran: yz(oranYuzde(k.tutar, toplamGider)) })),
    defter_belge_uyumu: el(g.defterBelgeUyumu, "defter-belge uyumu"),
    sayim_mutabakat_notu: el(g.sayimMutabakatNotu, "kasa sayımı / banka mutabakatı"),
    bulgular: el(g.bulgular, "bulgular"), oneriler: el(g.oneriler, "öneriler"), sonuc_cumlesi: el(g.sonucCumlesi, "sonuç cümlesi (denetçi seçer)"),
    gonderim_yontemi: el(g.gonderimYontemi, "gönderim yöntemi"), gonderim_tarihi: el(g.gonderimTarihi, "gönderim tarihi"),
  };
  if (!b.hazirlayanYonetici) eksikler.push("yönetici adı");
  const r = bosRapor("Denetim Raporu", b, d, BELGE_SUTUN, [
    "Denetçi görevi, sıklığı ve gönderim yöntemi için kaynağı kontrol edin; hüküm cümlesini denetçi seçer/yazar.",
  ]);
  r.satirlar = [
    { alan: "Dönem tahakkuku", deger: tlYaz(m.tahakkuk) }, { alan: "Dönem tahsilatı", deger: tlYaz(m.tahsilat) },
    { alan: "Tahsilat oranı", deger: yz(m.tahsilatOrani) }, { alan: "Dönem giderleri", deger: tlYaz(m.gider) },
    { alan: "Kasa bakiyesi", deger: tlYaz(m.kasa) }, { alan: "Banka bakiyesi", deger: tlYaz(m.banka) },
    { alan: "Kapanış (kasa+banka)", deger: tlYaz(m.kapanis) }, { alan: "Borçlu daire / açık alacak", deger: `${m.borcluDaire} / ${tlYaz(m.toplamAlacak)}` },
  ];
  r.ozet = { tahakkuk: m.tahakkuk, tahsilat: m.tahsilat, gider: m.gider, kasa: m.kasa, banka: m.banka, kapanis: m.kapanis, toplamAlacak: m.toplamAlacak, borcluDaire: m.borcluDaire, eksikAlanSayisi: eksikler.length };
  r.ek = { belgeVeri: veri, eksikAlanlar: eksikler, sablon: "denetim-raporu" };
  return r;
}

// ================================================================ R13 Faaliyet raporu
export interface FaaliyetGirdi {
  kurulUyeleri?: string;
  toplantiTuru?: string;
  toplantiTarihi?: string;
  toplamPay?: string;
  personelOzeti?: string;
  projeKesinlesme?: string;
  gkSayisi?: number;
  kararSayisi?: number;
  acikDavaIcra?: string;
  sigortaSozlesmeNotu?: string;
  yapilanIsler?: { tarih: string; ozet: string; tutarKurus?: number }[];
  yoneticiNotlari?: string;
  gelecekDonem?: string;
  icraDosya?: number;
  icraTutarKurus?: number;
  tahsilatOrani?: number;
  butce?: ButceKalemiGirdi[];
}

export function faaliyetRaporuVerisi(b: RaporBaglam, donem: RaporDonem, g: FaaliyetGirdi = {}): Rapor {
  const d = donemDogrula(donem);
  const m = maliOzet(b, d, g.tahsilatOrani);
  const butce = butceGerceklesen(b, d, g.butce);
  const eksikler: string[] = [];
  const el = (v: string | number | undefined, ad: string) => { if (v !== undefined && String(v).trim() !== "") return String(v).trim(); eksikler.push(ad); return eksik(ad); };
  const toplamGider = m.giderKalemleri.reduce((s, x) => s + x.tutar, 0);
  const butceAd = new Map((butce.ek?.satirlar as { grup: string; butceKurus: number; gerceklesenKurus: number }[] | undefined ?? []).map((x) => [x.grup, x]));
  const veri: BelgeVeriKaydi = {
    site_adi: b.siteAdi ?? eksik("site adı"), donem_baslangic: d.baslangic, donem_bitis: d.bitis, rapor_tarihi: b.uretimTarihi ?? eksik("rapor tarihi"),
    yonetici_ad: b.hazirlayanYonetici ?? eksik("yönetici adı"), yonetici_unvan: b.yoneticiUnvan ?? eksik("yönetici unvanı"),
    kurul_uyeleri: el(g.kurulUyeleri, "yönetim kurulu"), toplanti_turu: el(g.toplantiTuru, "toplantı türü"), toplanti_tarihi: el(g.toplantiTarihi, "toplantı tarihi"),
    toplam_oy: String(m.bagimsizBolum), toplam_pay: el(g.toplamPay, "arsa payı toplamı"),
    personel_ozeti: g.personelOzeti ?? (m.personel > 0 ? `Dönem personel gideri ${tlYaz(m.personel)}` : eksik("personel bilgisi")),
    isletme_projesi_ozet: `${butce.ozet.tahmin ? "Tahmini (son 12 ay ortalaması)" : "Onaylı bütçe"}: ${tlYaz(butce.ozet.butce ?? 0)}; gerçekleşen ${tlYaz(butce.ozet.gerceklesen ?? 0)}`,
    proje_kesinlesme: el(g.projeKesinlesme, "işletme projesi kesinleşme tarihi"),
    acilis_bakiye: tlSayi(m.acilis), toplam_tahakkuk: tlSayi(m.tahakkuk), tahsilat_orani: yz(m.tahsilatOrani), toplam_tahsilat: tlSayi(m.tahsilat),
    toplam_gider: tlSayi(m.gider), kapanis_bakiye: tlSayi(m.kapanis), borclu_daire: String(m.borcluDaire), toplam_alacak: tlSayi(m.toplamAlacak),
    tazminat_tahakkuk: tlSayi(m.tazminatTahakkuk), tazminat_tahsil: tlSayi(m.tazminatTahsil),
    icra_dosya: g.icraDosya !== undefined ? String(g.icraDosya) : eksik("icra dosya sayısı"), icra_tutar: g.icraTutarKurus !== undefined ? tlSayi(g.icraTutarKurus) : eksik("icra tutarı"),
    gider_kalemleri: m.giderKalemleri.map((k) => {
      const p = butceAd.get(k.ad);
      return {
        kalem_ad: k.ad, kalem_tutar: tlSayi(k.tutar), kalem_oran: yz(oranYuzde(k.tutar, toplamGider)),
        kalem_proje: p && p.butceKurus > 0 ? tlSayi(p.butceKurus) : "—", kalem_sapma: p && p.butceKurus > 0 ? tlSayi(p.gerceklesenKurus - p.butceKurus) : "—",
      };
    }),
    isler: g.yapilanIsler?.length
      ? g.yapilanIsler.map((i) => ({ is_tarih: i.tarih, is_ozet: i.ozet, is_tutar: i.tutarKurus !== undefined ? tlSayi(i.tutarKurus) : "—" }))
      : (eksikler.push("yapılan işler"), [{ is_tarih: "—", is_ozet: eksik("yapılan işler"), is_tutar: "—" }]),
    yonetici_notlari: el(g.yoneticiNotlari, "ek notlar"),
    gk_sayisi: el(g.gkSayisi, "genel kurul sayısı"), karar_sayisi: el(g.kararSayisi, "karar sayısı"),
    acik_dava_icra: el(g.acikDavaIcra, "açık dava/icra"), sigorta_sozlesme_notu: el(g.sigortaSozlesmeNotu, "sigorta/sözleşme notu"),
    gelecek_donem: el(g.gelecekDonem, "gelecek dönem öngörüsü"),
  };
  if (!b.hazirlayanYonetici) eksikler.push("yönetici adı");
  if (!b.yoneticiUnvan) eksikler.push("yönetici unvanı");
  const r = bosRapor("Yönetim Faaliyet Raporu", b, d, BELGE_SUTUN, [
    "KMK'da faaliyet raporu biçimi tarif edilmiş görünmüyor; işletme projesi akışı (7579 sonrası) için kaynağı kontrol edin.",
    ...butce.dipnotlar.filter((x) => /tahmin|Bütçe/i.test(x)).slice(0, 1),
  ]);
  r.satirlar = [
    { alan: "Toplam tahakkuk", deger: tlYaz(m.tahakkuk) }, { alan: "Toplam tahsilat", deger: tlYaz(m.tahsilat) },
    { alan: "Tahsilat oranı", deger: yz(m.tahsilatOrani) }, { alan: "Toplam gider", deger: tlYaz(m.gider) },
    { alan: "Dönem sonu kasa+banka", deger: tlYaz(m.kapanis) }, { alan: "Borçlu daire / devreden alacak", deger: `${m.borcluDaire} / ${tlYaz(m.toplamAlacak)}` },
    { alan: "Gecikme tazminatı tahakkuk / tahsil", deger: `${tlYaz(m.tazminatTahakkuk)} / ${tlYaz(m.tazminatTahsil)}` },
  ];
  r.ozet = { tahakkuk: m.tahakkuk, tahsilat: m.tahsilat, gider: m.gider, kapanis: m.kapanis, toplamAlacak: m.toplamAlacak, borcluDaire: m.borcluDaire, giderKalemSayisi: m.giderKalemleri.length, eksikAlanSayisi: eksikler.length };
  r.ek = { belgeVeri: veri, eksikAlanlar: eksikler, sablon: "faaliyet-raporu" };
  return r;
}
