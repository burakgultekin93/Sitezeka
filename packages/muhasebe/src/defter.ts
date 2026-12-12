import { hesapAdi, hesapTuru } from "./hesap-plani";
import type { Donem, Fis, Tarih } from "./tipler";

const icinde = (t: Tarih, d: Donem) => (!d.baslangic || t >= d.baslangic) && (!d.bitis || t <= d.bitis);
const oncesi = (t: Tarih, d: Donem) => !!d.baslangic && t < d.baslangic;
const siraliFisler = (fisler: Fis[]) =>
  fisler.map((f, i) => ({ f, i })).sort((a, b) => (a.f.tarih < b.f.tarih ? -1 : a.f.tarih > b.f.tarih ? 1 : (a.f.no ?? 0) - (b.f.no ?? 0) || a.i - b.i)).map((x) => x.f);

export const TASLAK_UYARISI = "Bu çıktı resmî/noter onaylı defterin yerine geçmez; yönetici imzası ve gerekirse noter tasdiki ayrıca gerekir.";
export const MEVZUAT_NOTU = "Mevzuat dayanaklarının kaynağını kontrol edin.";

// ---------- Mizan ----------
export interface MizanSatiri {
  hesapKod: string;
  hesapAd: string;
  borcToplamKurus: number;
  alacakToplamKurus: number;
  borcBakiyeKurus: number;
  alacakBakiyeKurus: number;
}
export interface Mizan {
  satirlar: MizanSatiri[];
  toplamBorcKurus: number;
  toplamAlacakKurus: number;
  dengeli: boolean;
}

/** Dönem içindeki (sınırlar dahil) tüm fişler (aktif + ters edilen + ters) hesap bazında toplanır. */
export function mizan(fisler: Fis[], donem: Donem = {}): Mizan {
  const m = new Map<string, { b: number; a: number }>();
  for (const f of fisler) {
    if (!icinde(f.tarih, donem)) continue;
    for (const s of f.satirlar) {
      const x = m.get(s.hesapKod) ?? { b: 0, a: 0 };
      x.b += s.borcKurus;
      x.a += s.alacakKurus;
      m.set(s.hesapKod, x);
    }
  }
  const satirlar = [...m.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([kod, x]) => ({
      hesapKod: kod,
      hesapAd: hesapAdi(kod),
      borcToplamKurus: x.b,
      alacakToplamKurus: x.a,
      borcBakiyeKurus: Math.max(0, x.b - x.a),
      alacakBakiyeKurus: Math.max(0, x.a - x.b),
    }));
  const tb = satirlar.reduce((s, r) => s + r.borcToplamKurus, 0);
  const ta = satirlar.reduce((s, r) => s + r.alacakToplamKurus, 0);
  return { satirlar, toplamBorcKurus: tb, toplamAlacakKurus: ta, dengeli: tb === ta };
}

// ---------- Cari ekstre ----------
export interface EkstreSatiri {
  tarih: Tarih;
  fisNo?: number;
  fisId?: string;
  fisTuru: string;
  belgeNo?: string;
  aciklama: string;
  hesapKod: string;
  kalemKodu?: string;
  borcKurus: number;
  alacakKurus: number;
  bakiyeKurus: number; // yürüyen, borç − alacak (+ = B)
  bakiyeYonu: "B" | "A" | "-";
}
export interface CariEkstre {
  cariId: string;
  donem: Donem;
  acilisBakiyeKurus: number;
  satirlar: EkstreSatiri[];
  toplamBorcKurus: number;
  toplamAlacakKurus: number;
  /** Cari etiketli tüm satırlar: borç − alacak (üye için 120 + 340 net bakiyesi; + = borçlu). */
  netBakiyeKurus: number;
  netYonu: "B" | "A" | "-";
}
const yon = (n: number): "B" | "A" | "-" => (n > 0 ? "B" : n < 0 ? "A" : "-");

export function cariEkstre(fisler: Fis[], cariId: string, donem: Donem = {}): CariEkstre {
  let acilis = 0;
  let yuruyen = 0;
  const satirlar: EkstreSatiri[] = [];
  let tb = 0;
  let ta = 0;
  for (const f of siraliFisler(fisler)) {
    for (const s of f.satirlar) {
      if (s.cariId !== cariId) continue;
      if (oncesi(f.tarih, donem)) {
        acilis += s.borcKurus - s.alacakKurus;
        continue;
      }
      if (!icinde(f.tarih, donem)) continue;
      if (satirlar.length === 0) yuruyen = acilis;
      yuruyen += s.borcKurus - s.alacakKurus;
      tb += s.borcKurus;
      ta += s.alacakKurus;
      satirlar.push({
        tarih: f.tarih,
        fisNo: f.no,
        fisId: f.id,
        fisTuru: f.tur,
        belgeNo: f.belgeNo,
        aciklama: s.aciklama ? `${f.aciklama} (${s.aciklama})` : f.aciklama,
        hesapKod: s.hesapKod,
        kalemKodu: s.kalemKodu,
        borcKurus: s.borcKurus,
        alacakKurus: s.alacakKurus,
        bakiyeKurus: yuruyen,
        bakiyeYonu: yon(yuruyen),
      });
    }
  }
  const net = acilis + tb - ta;
  return { cariId, donem, acilisBakiyeKurus: acilis, satirlar, toplamBorcKurus: tb, toplamAlacakKurus: ta, netBakiyeKurus: net, netYonu: yon(net) };
}

// ---------- Kasa defteri ----------
export interface KasaSatiri {
  tarih: Tarih;
  fisNo?: number;
  fisId?: string;
  aciklama: string;
  girisKurus: number;
  cikisKurus: number;
  bakiyeKurus: number;
}
export interface KasaDefteri {
  kasaHesapId: string;
  donem: Donem;
  acilisBakiyeKurus: number;
  satirlar: KasaSatiri[];
  toplamGirisKurus: number;
  toplamCikisKurus: number;
  kapanisBakiyeKurus: number;
}

export function kasaDefteri(fisler: Fis[], kasaHesapId: string, donem: Donem = {}): KasaDefteri {
  let acilis = 0;
  let bak = 0;
  let g = 0;
  let c = 0;
  const satirlar: KasaSatiri[] = [];
  for (const f of siraliFisler(fisler)) {
    for (const s of f.satirlar) {
      if (s.kasaHesapId !== kasaHesapId || (s.hesapKod !== "100" && s.hesapKod !== "102")) continue;
      if (oncesi(f.tarih, donem)) {
        acilis += s.borcKurus - s.alacakKurus;
        continue;
      }
      if (!icinde(f.tarih, donem)) continue;
      if (satirlar.length === 0) bak = acilis;
      bak += s.borcKurus - s.alacakKurus;
      g += s.borcKurus;
      c += s.alacakKurus;
      satirlar.push({ tarih: f.tarih, fisNo: f.no, fisId: f.id, aciklama: f.aciklama, girisKurus: s.borcKurus, cikisKurus: s.alacakKurus, bakiyeKurus: bak });
    }
  }
  return { kasaHesapId, donem, acilisBakiyeKurus: acilis, satirlar, toplamGirisKurus: g, toplamCikisKurus: c, kapanisBakiyeKurus: acilis + g - c };
}

// ---------- İşletme defteri (nakit görünümü; defter-rapor.md §5.2) ----------
export interface RaporBaslik {
  siteId?: string;
  siteAdi?: string;
  siteAdres?: string;
  donemBaslangic?: Tarih;
  donemBitis?: Tarih;
  uretimTarihi?: Tarih;
  hazirlayanYonetici?: string;
  yoneticiUnvan?: string;
  taslakUyarisi: string;
  mevzuatDurumNotu: string;
}
export interface IsletmeBaglam {
  siteId?: string;
  siteAdi?: string;
  siteAdres?: string;
  uretimTarihi?: Tarih;
  hazirlayanYonetici?: string;
  yoneticiUnvan?: string;
}
export interface IsletmeGelirSatiri {
  tarih: Tarih;
  belgeNo?: string;
  fisNo?: number;
  kalem: string;
  kaynak?: string; // cariId (daire) ya da açıklama
  kasaHesapId?: string;
  tutarKurus: number; // iade/ters için negatif olabilir
}
export interface IsletmeGiderSatiri {
  tarih: Tarih;
  belgeNo?: string;
  fisNo?: number;
  firma?: string;
  kalem: string;
  kasaHesapId?: string;
  odemeSekli: "KASA" | "BANKA";
  tutarKurus: number;
}
export interface IsletmeDefteri {
  baslik: RaporBaslik;
  acilisBakiyesiKurus: number;
  gelirSatirlari: IsletmeGelirSatiri[];
  giderSatirlari: IsletmeGiderSatiri[];
  donemGelirToplamKurus: number;
  donemGiderToplamKurus: number;
  kapanisBakiyesiKurus: number;
  kasaBankaBakiyeleri: { kasaHesapId: string; hesapKod: string; bakiyeKurus: number }[];
  tahakkukToplamKurus: number; // dönem aidat/katılım/demirbaş tahakkuku (600,601,603 net)
  tahsilatToplamKurus: number; // üye tahsilatı (nakit gelir satırlarından 120/340 kaynaklı)
  imzaAlani: string;
}

/** ONAY-65: tahsilat fişinde tazminatın gelire çevrilmesini gösteren 380/642 satırlarının etiketi. */
export const TAZMINAT_TAHSIL_ETIKETI = "tazminat tahsil";
const GELIR_KARSI = new Set(["120", "340", "600", "601", "602", "6021", "6022", "6023", "603", "642"]);
const GIDER_KARSI = new Set(["320", "335", "159", "255", "360"]);
const gelirKarsi = (k: string) => GELIR_KARSI.has(k);
const giderKarsi = (k: string) => GIDER_KARSI.has(k) || hesapTuru(k) === "GIDER";

/**
 * Nakit esaslı gelir-gider görünümü: yalnız kasa/banka satırı olan fişler. Karşı hesap gelir sınıfındaysa gelir,
 * gider sınıfındaysa gider satırı; ters fişler negatif satır üretir. Virman/açılış gelir-gider değildir
 * (ACILIS kasa tutarları açılış bakiyesine girer).
 */
export function isletmeDefteri(fisler: Fis[], donem: Donem, baglam: IsletmeBaglam = {}): IsletmeDefteri {
  let acilis = 0;
  const gelir: IsletmeGelirSatiri[] = [];
  const gider: IsletmeGiderSatiri[] = [];
  const bakiye = new Map<string, { kod: string; b: number }>();
  let tahakkuk = 0;
  let tahsilat = 0;

  for (const f of siraliFisler(fisler)) {
    const donemde = icinde(f.tarih, donem);
    const once = oncesi(f.tarih, donem);
    if (!donemde && !once) continue;
    const kasaSatirlari = f.satirlar.filter((s) => (s.hesapKod === "100" || s.hesapKod === "102") && s.kasaHesapId);
    for (const s of kasaSatirlari) {
      const net = s.borcKurus - s.alacakKurus;
      const x = bakiye.get(s.kasaHesapId!) ?? { kod: s.hesapKod, b: 0 };
      x.b += net;
      bakiye.set(s.kasaHesapId!, x);
      if (once || f.tur === "ACILIS") acilis += net;
    }
    if (donemde) {
      for (const s of f.satirlar) if (["600", "601", "603"].includes(s.hesapKod)) tahakkuk += s.alacakKurus - s.borcKurus;
    }
    if (!donemde || f.tur === "ACILIS" || f.tur === "VIRMAN" || kasaSatirlari.length === 0) continue;
    const kasa = kasaSatirlari[0]!;
    const sekil = kasa.hesapKod === "102" ? "BANKA" : "KASA";
    for (const s of f.satirlar) {
      if (s.hesapKod === "100" || s.hesapKod === "102") continue;
      if (s.aciklama === TAZMINAT_TAHSIL_ETIKETI) continue; // ONAY-65: tahsilat fişindeki 380/642 satırları aynı paranın ikinci yazımı (120 tazminat satırı zaten nakit gelir)
      if (gelirKarsi(s.hesapKod)) {
        const t = s.alacakKurus - s.borcKurus;
        if (s.hesapKod === "120" || s.hesapKod === "340") tahsilat += t;
        gelir.push({ tarih: f.tarih, belgeNo: f.belgeNo, fisNo: f.no, kalem: s.kalemKodu ?? (s.hesapKod === "340" ? "AVANS" : hesapAdi(s.hesapKod)), kaynak: s.cariId ?? s.aciklama ?? f.aciklama, kasaHesapId: kasa.kasaHesapId, tutarKurus: t });
      } else if (giderKarsi(s.hesapKod)) {
        gider.push({ tarih: f.tarih, belgeNo: f.belgeNo, fisNo: f.no, firma: f.karsiTaraf ?? s.cariId, kalem: hesapAdi(s.hesapKod), kasaHesapId: kasa.kasaHesapId, odemeSekli: sekil, tutarKurus: s.borcKurus - s.alacakKurus });
      }
    }
  }
  const gt = gelir.reduce((s, r) => s + r.tutarKurus, 0);
  const dt = gider.reduce((s, r) => s + r.tutarKurus, 0);
  return {
    baslik: {
      siteId: baglam.siteId,
      siteAdi: baglam.siteAdi,
      siteAdres: baglam.siteAdres,
      donemBaslangic: donem.baslangic,
      donemBitis: donem.bitis,
      uretimTarihi: baglam.uretimTarihi,
      hazirlayanYonetici: baglam.hazirlayanYonetici,
      yoneticiUnvan: baglam.yoneticiUnvan,
      taslakUyarisi: TASLAK_UYARISI,
      mevzuatDurumNotu: MEVZUAT_NOTU,
    },
    acilisBakiyesiKurus: acilis,
    gelirSatirlari: gelir,
    giderSatirlari: gider,
    donemGelirToplamKurus: gt,
    donemGiderToplamKurus: dt,
    kapanisBakiyesiKurus: acilis + gt - dt,
    kasaBankaBakiyeleri: [...bakiye.entries()].map(([id, x]) => ({ kasaHesapId: id, hesapKod: x.kod, bakiyeKurus: x.b })),
    tahakkukToplamKurus: tahakkuk,
    tahsilatToplamKurus: tahsilat,
    imzaAlani: "Yönetici imzası: ______________________",
  };
}
