import { tahsilatOrani } from "@sitezeka/hesap";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";
import { eksikFaturaSayisi } from "./fatura";
import { eksikSayisi } from "./takvim";

// Dilimler rapor tanımıyla (packages/muhasebe yasDilimi) aynıdır: vadesi gelmemiş / 0-30 / 31-60 / 61-90 / 90+.
export type YasKodu = "gelmemis" | "0-30" | "31-60" | "61-90" | "90+";
export const YAS_DILIMLERI: { kod: YasKodu; ad: string; renk: string }[] = [
  { kod: "gelmemis", ad: "Vadesi gelmemiş", renk: "#94a3b8" },
  { kod: "0-30", ad: "0-30 gün", renk: "#d4a017" },
  { kod: "31-60", ad: "31-60 gün", renk: "#c2610c" },
  { kod: "61-90", ad: "61-90 gün", renk: "#9a3412" },
  { kod: "90+", ad: "90+ gün", renk: "#7c2d12" },
];

export interface YasDilimi { kod: YasKodu; ad: string; renk: string; tutarKurus: number; daireSayisi: number }

const gunSayisi = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;

/** Vadeye göre dilim kodu. Saf fonksiyon (UI'dan bağımsız). */
export function yasKodu(vade: string, bugun: string): YasKodu {
  const g = gunSayisi(bugun) - gunSayisi(vade);
  if (g < 0) return "gelmemis";
  if (g <= 30) return "0-30";
  if (g <= 60) return "31-60";
  if (g <= 90) return "61-90";
  return "90+";
}

export function yasKodMu(v: string | undefined): v is YasKodu {
  return YAS_DILIMLERI.some((d) => d.kod === v);
}

/** Açık anapara borcunun vadeye göre dağılımı (tazminat hariç). Dilim toplamı = toplam anapara. */
export function yaslandir(daireler: { id: string; borclar: { anaparaKurus: number; vade: string }[] }[], bugun: string): YasDilimi[] {
  return YAS_DILIMLERI.map((d) => {
    let tutar = 0;
    let sayi = 0;
    for (const dr of daireler) {
      const t = dr.borclar.filter((b) => b.anaparaKurus > 0 && yasKodu(b.vade, bugun) === d.kod).reduce((s, b) => s + b.anaparaKurus, 0);
      if (t > 0) { tutar += t; sayi += 1; }
    }
    return { ...d, tutarKurus: tutar, daireSayisi: sayi };
  });
}

export interface SonIslem { id: string; tur: "Ödeme" | "Banka onayı"; daire: string; tutarKurus: number; tarih: string }
export interface BorcluDaire { id: string; sakin: string; borcKurus: number }

export interface PanelVeri {
  yas: YasDilimi[];
  toplamAnaparaKurus: number;
  borclular: BorcluDaire[];
  sonIslemler: SonIslem[];
  gecikenDaire: number;
  daireSayisi: number;
  toplamAlacakKurus: number;
  /** 0-100, 1 ondalık; packages/hesap tahsilatOrani */
  tahsilatOrani: number;
  /** Oran paydası: pencerede vadesi gelmiş anapara. 0 ise oran anlamsız (gösterilmez). */
  tahsilatVadesiGelenKurus: number;
  grafik: { ay: string; tahakkukKurus: number; tahsilKurus: number }[];
  bankaBekleyen: number;
  eksikYukumluluk: number;
  buAyToplananKurus: number;
  buAyOdemeSayisi: number;
  eksikFatura: number;
  bekleyenOdemeBildirimi: number;
}

function sonAltiAy(): string[] {
  const [y, m] = BUGUN.split("-").map(Number) as [number, number];
  return Array.from({ length: 6 }, (_, i) => {
    const t = y * 12 + (m - 1) - (5 - i);
    return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
  });
}

export async function panelVeri(): Promise<PanelVeri> {
  const site = await siteGetir();
  const siteId = site.id;
  const daireler = await daireleriGetir();
  const aylar = sonAltiAy();

  const [tahakkuklar, odemeler, bankaBekleyen, eksikYukumluluk, eksikFatura, bekleyenOdemeBildirimi, sonOdemeler] = await Promise.all([
    db.tahakkuk.findMany({ where: { siteId, durum: "AKTIF", donem: { in: aylar } }, select: { donem: true, tutarKurus: true } }),
    db.odeme.findMany({ where: { siteId, durum: "AKTIF" }, select: { tarih: true, tutarKurus: true } }),
    db.bankaHareket.count({ where: { siteId, durum: "YENI" } }),
    eksikSayisi(),
    eksikFaturaSayisi(),
    db.odemeBildirimi.count({ where: { siteId, durum: "BEKLIYOR" } }), // P0-5: OdemeBildirimi tablosu (bekleyen = yönetici onayını bekleyen)
    db.odeme.findMany({ where: { siteId, durum: "AKTIF" }, orderBy: [{ tarih: "desc" }, { id: "desc" }], take: 5, include: { daire: { include: { blok: true } } } }),
  ]);

  const grafik = aylar.map((ay) => ({
    ay,
    tahakkukKurus: tahakkuklar.filter((t) => t.donem === ay).reduce((s, t) => s + t.tutarKurus, 0),
    tahsilKurus: odemeler.filter((o) => istanbulTarihi(o.tarih).slice(0, 7) === ay).reduce((s, o) => s + o.tutarKurus, 0),
  }));
  const buAy = BUGUN.slice(0, 7);
  const buAyOdemeleri = odemeler.filter((o) => istanbulTarihi(o.tarih).slice(0, 7) === buAy);
  // Tek tanım (packages/hesap tahsilatOrani): son 6 ay, vadesi gelmiş anapara, tazminat hariç. Sakin portalıyla aynı.
  const oranSonuc = tahsilatOrani(
    daireler.flatMap((d) => d.borclar.map((b) => ({ id: b.id, anaparaKurus: b.anaparaKurus, vade: b.vade }))),
    daireler.flatMap((d) => d.bakiye.mahsuplar),
    BUGUN,
  );
  const oran = oranSonuc.oran;

  const yas = yaslandir(daireler.map((d) => ({ id: d.id, borclar: d.bakiye.borclar })), BUGUN);
  return {
    yas,
    toplamAnaparaKurus: daireler.reduce((s, d) => s + d.bakiye.anaparaToplamKurus, 0),
    borclular: [...daireler].sort((a, b) => b.borcKurus - a.borcKurus).filter((d) => d.borcKurus > 0).slice(0, 5).map((d) => ({ id: d.id, sakin: d.sakin, borcKurus: d.borcKurus })),
    sonIslemler: sonOdemeler.map((o) => ({
      id: o.id, tur: o.kaynak === "BANKA" ? "Banka onayı" : "Ödeme", daire: `${daireKodu(o.daire.blok.ad, o.daire.no)}`,
      tutarKurus: o.tutarKurus, tarih: istanbulTarihi(o.tarih),
    })),
    gecikenDaire: daireler.filter((d) => d.gecikmis).length,
    daireSayisi: daireler.length,
    toplamAlacakKurus: daireler.reduce((s, d) => s + d.borcKurus, 0),
    tahsilatOrani: oran,
    tahsilatVadesiGelenKurus: oranSonuc.vadesiGelenKurus,
    grafik,
    bankaBekleyen,
    eksikYukumluluk,
    buAyToplananKurus: buAyOdemeleri.reduce((s, o) => s + o.tutarKurus, 0),
    buAyOdemeSayisi: buAyOdemeleri.length,
    eksikFatura,
    bekleyenOdemeBildirimi,
  };
}
