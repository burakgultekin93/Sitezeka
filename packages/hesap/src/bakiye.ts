import { HesapHatasi, tamsayiKurus } from "./hata";
import { donemTazminati } from "./gecikme";
import { gunFarki, tamAySayisi, type Tarih } from "./tarih";
import {
  VARSAYILAN_AYAR,
  type BakiyeSonuc,
  type BorcDurumu,
  type Borc,
  type HesapAyar,
  type MahsupSatiri,
  type Odeme,
  type AvansKapsami,
} from "./mahsup";

interface Durum {
  borc: Borc;
  anapara: number;
  tazminat: number;
  tahakkuk: number;
  son: Tarih; // tazminatın hesaplandığı son tarih
  sonTamAy: number;
}

function siraliBorclar(durumlar: Durum[], ayar: HesapAyar): Durum[] {
  const kalemler = ayar.kalemSirasi.split(",").map((s) => s.trim());
  const kalemNo = (k: string) => {
    const i = kalemler.indexOf(k);
    return i < 0 ? kalemler.length : i;
  };
  const d = [...durumlar];
  const vadeKars = (a: Durum, b: Durum) => (a.borc.vade < b.borc.vade ? -1 : a.borc.vade > b.borc.vade ? 1 : 0);
  if (ayar.mahsupSirasi === "KALEM_SIRASI") {
    d.sort((a, b) => kalemNo(a.borc.kalem) - kalemNo(b.borc.kalem) || vadeKars(a, b));
  } else {
    d.sort((a, b) => vadeKars(a, b) || kalemNo(a.borc.kalem) - kalemNo(b.borc.kalem));
  }
  return cezaSona(d); // sort kararlı: eşitlikte giriş sırası
}

/** KI-1: cezai şart (kural ihlali bedeli) mahsupta HER ZAMAN en sonda ve gecikme tazminatı HİÇ işlemez (ayardan bağımsız; R-10). */
export const CEZAI_SART_KALEMI = "CEZAI_SART";

/** Kararlı: CEZAI_SART borçları sona taşır, diğerlerinin göreli sırası korunur. */
function cezaSona(durumlar: Durum[]): Durum[] {
  return [...durumlar.filter((d) => d.borc.kalem !== CEZAI_SART_KALEMI), ...durumlar.filter((d) => d.borc.kalem === CEZAI_SART_KALEMI)];
}

/** RP-8: ödeme kapsamı borcun sorumlusuna uygun mu (kapsam yoksa hep uygun). */
function kapsamUygun(d: Durum, kapsam: AvansKapsami | undefined): boolean {
  if (!kapsam) return true;
  const kiraciBorcu = d.borc.sorumlu === "KIRACI";
  return kapsam === "KIRACI_BORCU" ? kiraciBorcu : !kiraciBorcu;
}

function tazminatIsle(d: Durum, tarih: Tarih, ayar: HesapAyar): void {
  if (tarih <= d.son) return;
  if (d.borc.kalem === CEZAI_SART_KALEMI || (ayar.tazminatsizKalemler ?? ["DEVIR"]).includes(d.borc.kalem)) {
    d.son = tarih; // tazminat işlemez; yalnız tarih ilerler
    return;
  }
  const gun = gunFarki(d.son, tarih);
  const tamAy = tamAySayisi(d.borc.vade, tarih);
  const t = donemTazminati(
    d.anapara,
    ayar.gecikmeYontemi,
    gun,
    tamAy - d.sonTamAy,
    ayar.gecikmeOraniAylik,
    ayar.gecikmeBolen,
  );
  d.tazminat += t;
  d.tahakkuk += t;
  d.son = tarih;
  d.sonTamAy = tamAy;
}

/**
 * Borçlar + ödemeler + hesap tarihi -> kalem bazlı ve birleşik bakiye.
 * Her ödeme tarihinde önce tüm borçlara tazminat işlenir (dönem sonunda kuruşa yuvarlanır),
 * sonra ödeme mahsup sırasına göre dağıtılır. Basit: tazminata tazminat işlemez.
 */
export function bakiyeHesapla(
  borclar: Borc[],
  odemeler: Odeme[],
  hesapTarihi: Tarih,
  ayarKismi: Partial<HesapAyar> = {},
): BakiyeSonuc {
  const ayar: HesapAyar = { ...VARSAYILAN_AYAR, ...ayarKismi };
  for (const b of borclar) tamsayiKurus(b.anaparaKurus, `borc ${b.id}`);
  for (const o of odemeler) tamsayiKurus(o.tutarKurus, "odeme");
  const durumlar: Durum[] = borclar.map((b) => ({
    borc: b,
    anapara: b.anaparaKurus,
    tazminat: 0,
    tahakkuk: 0,
    son: b.vade,
    sonTamAy: 0,
  }));
  const aciklama: string[] = [];
  const mahsuplar: MahsupSatiri[] = [];
  const tazminatOnce = ayar.tazminatSirasi === "TAZMINAT_ONCE";
  const turler: ("TAZMINAT" | "ANAPARA")[] = tazminatOnce ? ["TAZMINAT", "ANAPARA"] : ["ANAPARA", "TAZMINAT"];
  /** YK-B: vadesi gelmemiş borca gidemeyen fazla ödeme (avans/alacak); borç vadesi gelince FIFO mahsup edilir. */
  const havuz: { odemeSira: number; tarih: Tarih; kalan: number; sifat?: "MALIK" | "KIRACI"; kapsam?: AvansKapsami }[] = [];
  const kronolojik = odemeler
    .map((o, i) => ({ o, i }))
    .sort((a, b) => (a.o.tarih < b.o.tarih ? -1 : a.o.tarih > b.o.tarih ? 1 : a.i - b.i));

  /** Seçilen borçlara (sıra verilmiş) tutarı mahsup eder; dağıtılamayan kalanı döner. */
  const dagit = (sira: Durum[], tutar: number, odemeSira: number, odemeTarihi: Tarih, mahsupTarihi: Tarih): number => {
    let kalan = tutar;
    for (const d of sira) {
      for (const tur of turler) {
        if (kalan <= 0) break;
        const mevcut = tur === "TAZMINAT" ? d.tazminat : d.anapara;
        const dus = Math.min(kalan, mevcut);
        if (dus <= 0) continue;
        if (tur === "TAZMINAT") d.tazminat -= dus;
        else d.anapara -= dus;
        kalan -= dus;
        mahsuplar.push({ odemeTarihi, odemeSira, mahsupTarihi, borcId: d.borc.id, tur, tutarKurus: dus });
      }
    }
    return kalan;
  };
  const siraKur = (aday: Durum[], sifat: "MALIK" | "KIRACI" | undefined, borcId?: string): Durum[] => {
    let sira = siraliBorclar(aday, ayar);
    if (sifat === "KIRACI" && (ayar.kiraciOdemeMahsup ?? "KIRA_DONEMI_ONCE") === "KIRA_DONEMI_ONCE") {
      // KR-17/Q-2: kiracı ödemesi önce kira dönemine (ONAY-18 (2026-12-04) onaylı varsayılan); kararlı sıralama, kendi içinde normal sıra korunur.
      sira = [...sira.filter((d) => d.borc.kiraDonemi), ...sira.filter((d) => !d.borc.kiraDonemi)];
    }
    sira = cezaSona(sira); // KI-1: kiracı kira-dönemi önceliği de cezai şartı öne alamaz
    if (borcId) {
      // KR-08: açık belirleme ayardan önce.
      sira = [...sira.filter((d) => d.borc.id === borcId), ...sira.filter((d) => d.borc.id !== borcId)];
    }
    return sira.filter((d) => !d.borc.mahsupDisi || d.borc.id === borcId); // ONAY-63
  };

  // Vade günleri: avans havuzu her vade gününde, o gün vadesi gelen borçlara mahsup edilir (vade günü = Borç, ONAY-25 S-2).
  const vadeGunleri = [...new Set(borclar.map((b) => b.vade))].sort();
  let vi = 0;
  const havuzIsle = (limit: Tarih): void => {
    while (vi < vadeGunleri.length && vadeGunleri[vi]! <= limit) {
      const v = vadeGunleri[vi++]!;
      if (!(ayar.avansVadedeMahsup ?? true)) continue;
      for (const h of havuz) {
        if (h.kalan <= 0) continue;
        const yeniler = durumlar.filter((d) => d.borc.vade === v && kapsamUygun(d, h.kapsam));
        if (!yeniler.length) continue; // RP-8: kapsamı uymayan avans bu vadede beklemeye devam eder; diğer avanslar etkilenmez
        h.kalan = dagit(siraKur(yeniler, h.sifat), h.kalan, h.odemeSira, h.tarih, v);
      }
    }
  };

  for (const { o, i } of kronolojik) {
    if (o.tarih > hesapTarihi) throw new HesapHatasi("Ödeme tarihi hesap tarihinden sonra");
    havuzIsle(o.tarih); // ödeme gününe dek vadesi gelenlere önceki avans mahsup edilir; ödeme günü vadesi gelen ödemeyle karşılanır
    for (const d of durumlar) tazminatIsle(d, o.tarih, ayar);
    // YK-B (ONAY-24/25): ödeme yalnız vadesi gelmiş borca mahsup edilir; borçlunun açık beyanı (borcId, S-5) vadesi gelmemişe de gider.
    const aday = durumlar.filter((d) => (d.borc.vade <= o.tarih || (!!o.borcId && d.borc.id === o.borcId)) && kapsamUygun(d, o.kapsam));
    const kalan = dagit(siraKur(aday, o.sifat, o.borcId), o.tutarKurus, i, o.tarih, o.tarih);
    if (kalan > 0) {
      havuz.push({ odemeSira: i, tarih: o.tarih, kalan, sifat: o.sifat, kapsam: o.kapsam });
      aciklama.push(`${o.tarih}: ${kalan} kuruş fazla ödeme alacak bakiyesi`);
    }
  }
  havuzIsle(hesapTarihi);
  const alacak = havuz.reduce((t, h) => t + h.kalan, 0);
  for (const d of durumlar) tazminatIsle(d, hesapTarihi, ayar);

  const sonuc: BorcDurumu[] = durumlar.map((d) => ({
    id: d.borc.id,
    kalem: d.borc.kalem,
    vade: d.borc.vade,
    anaparaKurus: d.anapara,
    tazminatKurus: d.tazminat,
    toplamKurus: d.anapara + d.tazminat,
    toplamTazminatTahakkuku: d.tahakkuk,
  }));
  const kalemBakiyeleri: BakiyeSonuc["kalemBakiyeleri"] = {};
  for (const s of sonuc) {
    const k = (kalemBakiyeleri[s.kalem] ??= { anaparaKurus: 0, tazminatKurus: 0, toplamKurus: 0 });
    k.anaparaKurus += s.anaparaKurus;
    k.tazminatKurus += s.tazminatKurus;
    k.toplamKurus += s.toplamKurus;
  }
  const anaparaToplam = sonuc.reduce((s, x) => s + x.anaparaKurus, 0);
  const tazminatKalan = sonuc.reduce((s, x) => s + x.tazminatKurus, 0);
  // K3: vade günü "Borç"a geçer (ONAY-25 S-2): vade <= hesap tarihi vadesi gelmiş, aksi "Yaklaşan".
  const vadesiGelmisAnapara = sonuc.filter((x) => x.vade <= hesapTarihi).reduce((s, x) => s + x.anaparaKurus, 0);
  const vadesiGelmis = sonuc.filter((x) => x.vade <= hesapTarihi).reduce((s, x) => s + x.toplamKurus, 0);
  const yaklasan = sonuc.filter((x) => x.vade > hesapTarihi).reduce((s, x) => s + x.toplamKurus, 0);
  // RP-8: bekleyen malik avansı ve kiracının vadesi gelmiş borcuna uygulanabilecek kısmı.
  const malikAvansiKalanlari = havuz.filter((h) => h.kapsam === "MALIK_BORCU" && h.kalan > 0).map((h) => ({ odemeSira: h.odemeSira, kalanKurus: h.kalan }));
  const malikAvansiBekleyen = malikAvansiKalanlari.reduce((t, h) => t + h.kalanKurus, 0);
  const kiraciVadesiGelmis = durumlar.filter((d) => d.borc.sorumlu === "KIRACI" && d.borc.vade <= hesapTarihi && !d.borc.mahsupDisi).reduce((t, d) => t + d.anapara + d.tazminat, 0);
  return {
    borclar: sonuc,
    vadesiGelmisAnaparaKurus: vadesiGelmisAnapara,
    vadesiGelmisKurus: vadesiGelmis,
    yaklasanKurus: yaklasan,
    kalemBakiyeleri,
    anaparaToplamKurus: anaparaToplam,
    tazminatKalanToplamKurus: tazminatKalan,
    toplamTazminatTahakkukKurus: sonuc.reduce((s, x) => s + x.toplamTazminatTahakkuku, 0),
    borcBakiyesiKurus: anaparaToplam + tazminatKalan,
    alacakBakiyesiKurus: alacak,
    malikAvansiBekleyenKurus: malikAvansiBekleyen,
    malikAvansiUygulanabilirKurus: Math.min(malikAvansiBekleyen, kiraciVadesiGelmis),
    malikAvansiKalanlari,
    mahsuplar,
    aciklama,
  };
}
