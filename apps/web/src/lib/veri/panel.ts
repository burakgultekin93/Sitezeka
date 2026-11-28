import { tahsilatOrani } from "@sitezeka/hesap";
import { db } from "@/lib/db";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";
import { eksikFaturaSayisi } from "./fatura";
import { eksikSayisi } from "./takvim";

export interface PanelVeri {
  gecikenDaire: number;
  daireSayisi: number;
  toplamAlacakKurus: number;
  tahsilatOrani: number; // 0-100, 1 ondalık; packages/hesap tahsilatOrani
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

  const [tahakkuklar, odemeler, bankaBekleyen, eksikYukumluluk, eksikFatura, bildirimKayitlari] = await Promise.all([
    db.tahakkuk.findMany({ where: { siteId, durum: "AKTIF", donem: { in: aylar } }, select: { donem: true, tutarKurus: true } }),
    db.odeme.findMany({ where: { siteId, durum: "AKTIF" }, select: { tarih: true, tutarKurus: true } }),
    db.bankaHareket.count({ where: { siteId, durum: "YENI" } }),
    eksikSayisi(),
    eksikFaturaSayisi(),
    db.denetimIzi.findMany({ where: { siteId, tablo: "OdemeBildirimi" }, select: { sonraki: true } }),
  ]);
  const bekleyenOdemeBildirimi = bildirimKayitlari.filter((b) => { try { return JSON.parse(b.sonraki ?? "{}").durum === "BEKLIYOR"; } catch { return false; } }).length;

  const grafik = aylar.map((ay) => ({
    ay,
    tahakkukKurus: tahakkuklar.filter((t) => t.donem === ay).reduce((s, t) => s + t.tutarKurus, 0),
    tahsilKurus: odemeler.filter((o) => o.tarih.toISOString().slice(0, 7) === ay).reduce((s, o) => s + o.tutarKurus, 0),
  }));
  const buAy = BUGUN.slice(0, 7);
  const buAyOdemeleri = odemeler.filter((o) => o.tarih.toISOString().slice(0, 7) === buAy);
  // Tek tanım (packages/hesap tahsilatOrani): son 6 ay, vadesi gelmiş anapara, tazminat hariç. Sakin portalıyla aynı.
  const oran = tahsilatOrani(
    daireler.flatMap((d) => d.borclar.map((b) => ({ id: b.id, anaparaKurus: b.anaparaKurus, vade: b.vade }))),
    daireler.flatMap((d) => d.bakiye.mahsuplar),
    BUGUN,
  ).oran;

  return {
    gecikenDaire: daireler.filter((d) => d.gecikmis).length,
    daireSayisi: daireler.length,
    toplamAlacakKurus: daireler.reduce((s, d) => s + d.borcKurus, 0),
    tahsilatOrani: oran,
    grafik,
    bankaBekleyen,
    eksikYukumluluk,
    buAyToplananKurus: buAyOdemeleri.reduce((s, o) => s + o.tutarKurus, 0),
    buAyOdemeSayisi: buAyOdemeleri.length,
    eksikFatura,
    bekleyenOdemeBildirimi,
  };
}
