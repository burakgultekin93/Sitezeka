// Onaylı hukuk kuralları (docs/hukuk/kesin-kurallar.md, ONAY-17). Saf fonksiyonlar; para = tamsayı kuruş.
// Tüm eşikler ayar; mevzuat atıflarının kaynağını kontrol edin.
import { HesapHatasi, tamsayiKurus } from "./hata";
import { ayEkle, gunFarki, tarihAyristir, type Tarih } from "./tarih";
import type { GecikmeYontemi } from "./gecikme";

// ------------------------------------------------------------------ KR-07 ayar doğrulama
export interface GecikmeAyarGirdi {
  yontem: GecikmeYontemi;
  /** B (TAM_AY) için yönetim planı / kurul kararı dayanağı. */
  yontemDayanak?: string | null;
}

/** KR-07: TAM_AY seçilirse dayanak zorunlu; boşsa HesapHatasi. */
export function gecikmeAyariDogrula(g: GecikmeAyarGirdi): void {
  if (g.yontem === "TAM_AY" && !(g.yontemDayanak ?? "").trim()) {
    throw new HesapHatasi("Tam ay yöntemi için yönetim planı/kurul kararı dayanağı zorunludur (KR-07).");
  }
}

// ------------------------------------------------------------------ KR-18 gider türüne göre sorumlu
export type GiderTuru = "AIDAT" | "DEMIRBAS" | "YATIRIM" | "YAKIT" | "DIGER";
export interface SorumluAyar {
  yakitSorumlusu?: "MALIK" | "KIRACI_BIRINCIL";
  dayanak?: string | null;
}
export interface SorumluSonuc {
  birincil: "MALIK" | "KIRACI_BIRINCIL";
  ikincil: "MALIK" | null;
}

export function giderSorumlusu(tur: GiderTuru, ayar: SorumluAyar = {}): SorumluSonuc {
  if (ayar.yakitSorumlusu === "KIRACI_BIRINCIL") {
    if (!(ayar.dayanak ?? "").trim()) {
      throw new HesapHatasi("KIRACI_BIRINCIL için yönetim planı/kurul kararı dayanağı zorunludur (KR-18).");
    }
    if (tur === "YAKIT") return { birincil: "KIRACI_BIRINCIL", ikincil: "MALIK" };
  }
  return { birincil: "MALIK", ikincil: null };
}

// ------------------------------------------------------------------ KR-15 devir
export interface DevirGirdi {
  eskiMalikBorcKurus: number;
  devirTarihi: Tarih;
}
export interface DevirSonuc {
  eskiMalikCariKurus: number;
  yeniMalikCariKurus: number;
  eskiMalikEtiketi: string;
  uyariKodlari: string[];
}
/** KR-15: eski borç yeni malike OTOMATİK yansıtılmaz; önceki malik carisinde kalır. */
export function devirIsle(g: DevirGirdi): DevirSonuc {
  tamsayiKurus(g.eskiMalikBorcKurus, "eskiMalikBorcKurus");
  tarihAyristir(g.devirTarihi);
  return {
    eskiMalikCariKurus: g.eskiMalikBorcKurus,
    yeniMalikCariKurus: 0,
    eskiMalikEtiketi: "eski malik",
    uyariKodlari: ["DEVIR_ESKI_BORC_AVUKAT"],
  };
}

// ------------------------------------------------------------------ KR-16 kiracı müteselsil sorumluluk
export interface KiraDonemBorcu {
  /** Takvim ayı "YYYY-MM". */
  donem: string;
  kalanAnaparaKurus: number;
  /** RP-7: kalem kodu. "DEVIR" (açılış/devir borcu) önceki dönemin malik borcudur; kira süresiyle kesişse de kiracıya yansımaz (yalnız malik toplamına girer). */
  kalem?: string;
}
export interface KiraciSorumlulukSonuc {
  malikSorumluKurus: number;
  kiraciEnCokKurus: number;
  /** İki tutar toplanmaz; toplam tahsil edilebilir malikin toplam kalanıdır. */
  toplamTahsilEdilebilirKurus: number;
  kesisenDonemler: string[];
}

/** Takvim ayı [ayBasi, aySonu] kira aralığıyla (kiraSon boş = süresiz) kesişiyor mu. */
export function donemKiraylaKesisir(donem: string, kiraBasi: Tarih, kiraSonu: Tarih | null): boolean {
  const mt = /^(\d{4})-(\d{2})$/.exec(donem);
  if (!mt) throw new HesapHatasi(`Geçersiz dönem: ${donem}`);
  const y = Number(mt[1]);
  const m = Number(mt[2]);
  if (m < 1 || m > 12) throw new HesapHatasi(`Geçersiz dönem: ${donem}`);
  const bas = `${mt[1]}-${mt[2]}-01`;
  const son = `${mt[1]}-${mt[2]}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;
  return bas <= (kiraSonu ?? "9999-12-31") && son >= kiraBasi;
}

/**
 * KR-16: kiracı yalnız kira süresiyle kesişen dönemlerin kalan anaparasından sorumlu (tazminat hariç, Q-2 // ONAY-18 (2026-12-04) onaylı varsayılan);
 * tutar hiçbir halde malikin toplam kalan anaparasını aşamaz.
 */
export function kiraciSorumluluk(
  donemler: KiraDonemBorcu[],
  kiraBasi: Tarih,
  kiraSonu: Tarih | null,
): KiraciSorumlulukSonuc {
  tarihAyristir(kiraBasi);
  if (kiraSonu) tarihAyristir(kiraSonu);
  let toplam = 0;
  let kesisen = 0;
  const kd: string[] = [];
  for (const d of donemler) {
    tamsayiKurus(d.kalanAnaparaKurus, `donem ${d.donem}`);
    toplam += d.kalanAnaparaKurus;
    if (d.kalem !== "DEVIR" && d.kalanAnaparaKurus > 0 && donemKiraylaKesisir(d.donem, kiraBasi, kiraSonu)) {
      kesisen += d.kalanAnaparaKurus;
      kd.push(d.donem);
    }
  }
  return {
    malikSorumluKurus: toplam,
    kiraciEnCokKurus: Math.min(kesisen, toplam),
    toplamTahsilEdilebilirKurus: toplam,
    kesisenDonemler: kd,
  };
}

// ------------------------------------------------------------------ KR-19..23 ihtar kademesi
export type IhtarKademe = "YOK" | "K1" | "K2" | "K3";

export interface IhtarDonem {
  vade: Tarih;
  /** Dönemin özgün tutarı (ihtarEsikTutar varsayılanı için). */
  tutarKurus: number;
  kalanAnaparaKurus: number;
}

export interface IhtarAyar {
  k1Gun: number; // 7
  k2Ay: number; // 2
  k3Ay: number; // 3
  /** K-2'ye geçiş: K-1 gönderiminden bu kadar gün sonra hâlâ açık (varsayılan 30). */
  k2KaldiGun: number;
  /** Yoksa 2 × güncel aylık aidat (ihtarEsikVarsayilan). */
  ihtarEsikTutarKurus?: number;
}

export const VARSAYILAN_IHTAR_AYAR: IhtarAyar = { k1Gun: 7, k2Ay: 2, k3Ay: 3, k2KaldiGun: 30 };

export interface IhtarGirdi {
  donemler: IhtarDonem[];
  /** Ödenmemiş birikmiş tazminat (yalnız KR-22 kontrolü için). */
  kalanTazminatKurus: number;
  hesapTarihi: Tarih;
  ayar?: Partial<IhtarAyar>;
  /** Varsa K-1 gönderim tarihi (k2KaldiGun tetiği). */
  k1GonderimTarihi?: Tarih | null;
}

export interface IhtarSonuc {
  kademe: IhtarKademe;
  baslamisAy: number;
  toplamKalanAnaparaKurus: number;
  ihtarEsikTutarKurus: number;
  /** KR-21: "İhtar hazırla" her zaman açık. */
  ihtarDugmesiAktif: true;
  notlar: string[];
}

/**
 * KR-20 / Q-5 (ONAY-18 (2026-12-04) onaylı varsayılan): eşik yalnız ANAPARA üzerinden; "aylık aidat" = en son vadeli dönemin özgün tutarı.
 * Varsayılan eşik = 2 × bu tutar.
 */
export function ihtarEsikVarsayilan(donemler: IhtarDonem[]): number {
  if (donemler.length === 0) return 0;
  let son = donemler[0]!;
  for (const d of donemler) if (d.vade >= son.vade) son = d;
  tamsayiKurus(son.tutarKurus, "tutarKurus");
  return 2 * son.tutarKurus;
}

/** "Başlamış ay": vadesi geçmiş (vade < hesap; vade günü sayılmaz) ve kalan anaparası > 0 olan dönem sayısı. */
export function baslamisAySayisi(donemler: IhtarDonem[], hesapTarihi: Tarih): number {
  return donemler.filter((d) => d.kalanAnaparaKurus > 0 && d.vade < hesapTarihi).length;
}

export function ihtarKademesi(g: IhtarGirdi): IhtarSonuc {
  const a: IhtarAyar = { ...VARSAYILAN_IHTAR_AYAR, ...g.ayar };
  for (const d of g.donemler) {
    tamsayiKurus(d.kalanAnaparaKurus, "kalanAnaparaKurus");
    tarihAyristir(d.vade);
  }
  tamsayiKurus(g.kalanTazminatKurus, "kalanTazminatKurus");
  const acik = g.donemler.filter((d) => d.kalanAnaparaKurus > 0 && d.vade < g.hesapTarihi);
  const baslamisAy = acik.length;
  // YK-B / HS-55 (ONAY-25 S-3): vadesi gelmemiş (Yaklaşan) dönemler ne toplama ne varsayılan eşiğe girer; yalnız muaccel anapara sayılır.
  const muaccel = g.donemler.filter((d) => d.vade <= g.hesapTarihi);
  const toplam = muaccel.reduce((s, d) => s + d.kalanAnaparaKurus, 0);
  const esik = a.ihtarEsikTutarKurus ?? ihtarEsikVarsayilan(muaccel);
  const notlar: string[] = [];
  const sonuc = (kademe: IhtarKademe): IhtarSonuc => ({
    kademe,
    baslamisAy,
    toplamKalanAnaparaKurus: toplam,
    ihtarEsikTutarKurus: esik,
    ihtarDugmesiAktif: true,
    notlar,
  });

  // KR-22: yalnız tazminat borcu
  if (toplam === 0 && g.kalanTazminatKurus > 0) {
    notlar.push("Yalnızca gecikme tazminatı kaldı; ihtar önerilmez.");
    return sonuc("YOK");
  }
  if (baslamisAy === 0) return sonuc("YOK");

  const enEski = acik.reduce((m, d) => (d.vade < m ? d.vade : m), acik[0]!.vade);
  let kademe: IhtarKademe = "YOK";
  if (gunFarki(enEski, g.hesapTarihi) > a.k1Gun) kademe = "K1";
  if (baslamisAy >= a.k2Ay) kademe = "K2";
  if (kademe === "K1" && g.k1GonderimTarihi && gunFarki(g.k1GonderimTarihi, g.hesapTarihi) >= a.k2KaldiGun) kademe = "K2";
  if (baslamisAy >= a.k3Ay) {
    if (toplam >= esik) kademe = "K3";
    else {
      if (kademe !== "K2") kademe = "K2";
      notlar.push("İhtar yine de hazırlanabilir (tutar eşiğinin altında).");
    }
  }
  if (kademe !== "K3" && kademe !== "YOK") notlar.push("İhtar yine de hazırlanabilir.");
  return sonuc(kademe);
}

export interface IhtarMuhatap {
  muhatap: "KIRACI" | "MALIK";
  kiraciyaKopya: false;
}
/** KR-23: K-1/K-2 aidat kiracıdaysa kiracıya; K-3 ve sonrası yalnız malike; ihtarda kiracıya kopya kapalı. */
export function ihtarMuhatabi(kademe: IhtarKademe, aidatSorumlusuKiraci: boolean): IhtarMuhatap {
  const k = (kademe === "K1" || kademe === "K2") && aidatSorumlusuKiraci;
  return { muhatap: k ? "KIRACI" : "MALIK", kiraciyaKopya: false };
}

// ------------------------------------------------------------------ KR-24 zamanaşımı uyarısı
/** Vadeden itibaren `yil` (varsayılan 4) yıl dolduysa uyarı; yalnız uyarı, hesap engellenmez. */
export function zamanasimiUyarisi(vade: Tarih, hesapTarihi: Tarih, yil = 4): boolean {
  return hesapTarihi >= ayEkle(vade, 12 * yil);
}

// ------------------------------------------------------------------ KR-36 işletme projesi itiraz süresi
export function itirazSonTarihi(tebligTarihi: Tarih, itirazGun = 7): Tarih {
  const { y, m, d } = tarihAyristir(tebligTarihi);
  const t = new Date(Date.UTC(y, m - 1, d + itirazGun));
  return t.toISOString().slice(0, 10);
}

// ------------------------------------------------------------------ KR-37 saklama
/** Mali kayıt: kaydın yılı sonu + saklamaYil (varsayılan 10). Karar defteri/tutanak/hazirun süresiz (null). */
export function saklamaBitisi(
  belgeTarihi: Tarih,
  tur: "MALI" | "KARAR_DEFTERI" = "MALI",
  saklamaYil = 10,
): Tarih | null {
  if (tur === "KARAR_DEFTERI") return null;
  const { y } = tarihAyristir(belgeTarihi);
  return `${String(y + saklamaYil).padStart(4, "0")}-12-31`;
}
