// RP-1: gelir-gider tablosunun "tahsil edilen / ödenen" bölümü. Saf; yalnız defter fişlerinden (kasa/banka satırları ve mahsup) türetilir.
// Bakiye mantığı: tahakkuk = 6xx/7xx net (mevcut tablo); tahsil/ödeme ayrı bir sayaç değil, aynı fişlerin kasa/120/320 tarafıdır (çift hesap yok).
import { hesapTuru, kalemHesabi } from "../hesap-plani";
import type { Fis, FisSatiri } from "../tipler";
import { icinde, type RaporDonem } from "./ortak";

export interface GelirGiderDetay {
  /** RP-3b (ONAY-64): NAKİT esaslı. Gelir hesabı (6xx) -> dönemde kasa/bankaya giren, kuruş (avans mahsubu kasaya para sokmadığı için dahil DEĞİL; iptal = ters fiş tarihinde eksi). */
  tahsil: Map<string, number>;
  /** Gider hesabı (7xx) -> dönemde ödenen, kuruş (fatura ödemeleri faturanın gider hesaplarına dağıtılır). */
  odenen: Map<string, number>;
  /** RP-2: kaynak fiş id (fatura / doğrudan masraf; ters fiş aslına bağlanır; yoksa "") -> ödenen, kuruş. Σ = odenen toplamı. */
  odenenFis: Map<string, number>;
  /** Faturası bulunamayan gider ödemeleri (ör. önceki sistemden devir) toplamı. */
  eslesmeyenOdeme: number;
  /** Gelir olmayan alacakların tahsili (devir borcu, işletme avansı vb.). */
  gelirDisiTahsil: number;
  /** Dönemde avans (fazla ödeme) olarak alınan kasa/banka girişi (340). */
  avansAlinan: number;
  /** RP-5: dönemde kasa/bankaya giren ÜYE tahsilatının gelir kalemlerine (600-603, 642) giden kısmı (harici gelir hariç). */
  uyeGelirTahsil: number;
  /** Gider olmayan ödemeler (demirbaş 255 faturası vb.) — nakit çıkış, gider değil. */
  giderDisiOdeme: number;
  /** Önceden alınmış avansın borca mahsubu (kasaya para girmez; bilgi). */
  avansMahsup: number;
}

const kasaSatirMi = (s: FisSatiri) => (s.hesapKod === "100" || s.hesapKod === "102") && !!s.kasaHesapId;

function asilTur(fisler: Fis[], f: Fis): Fis["tur"] {
  if (f.tur !== "TERS") return f.tur;
  return fisler.find((x) => x.id && x.id === f.tersiOlanFisId)?.tur ?? "TERS";
}

/** Tek kalemi gelir hesabına çevirir; gelir olmayan kalem (DEVIR, ISLETME_AVANSI, kalemsiz) için null. */
function gelirHesabi(s: FisSatiri): string | null {
  if (s.aciklama === "tazminat") return "642"; // (tahsilat kırılımı etiketi; ONAY-65'ten sonra da nakit 642 satırı olarak okunur)
  if (!s.kalemKodu) return null;
  try {
    const h = kalemHesabi(s.kalemKodu);
    return hesapTuru(h) === "GELIR" ? h : null;
  } catch {
    return null;
  }
}

/** Tutarı oranlayarak dağıtır (kuruş kalanı en büyük paya). Toplam = tutar. */
export function oranlaDagit(tutar: number, paylar: [string, number][]): [string, number][] {
  const toplam = paylar.reduce((s, [, p]) => s + p, 0);
  if (toplam <= 0 || paylar.length === 0) return [];
  const sonuc: [string, number][] = paylar.map(([k, p]) => [k, Math.trunc((tutar * p) / toplam)]);
  let artik = tutar - sonuc.reduce((s, [, v]) => s + v, 0);
  const sira = paylar.map((_, i) => i).sort((a, b) => paylar[b]![1] - paylar[a]![1] || a - b);
  for (let i = 0; artik !== 0; i = (i + 1) % sira.length) {
    const yon = artik > 0 ? 1 : -1;
    sonuc[sira[i]!]![1] += yon;
    artik -= yon;
  }
  return sonuc;
}

export function gelirGiderDetay(fisler: Fis[], d: RaporDonem): GelirGiderDetay {
  const tahsil = new Map<string, number>();
  const odenen = new Map<string, number>();
  const odenenFis = new Map<string, number>();
  const ekle = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);
  let eslesmeyen = 0, gelirDisi = 0, avans = 0, giderDisi = 0, mahsup = 0, uyeGelir = 0;

  // Fatura (gider tahakkuk) dizinleri: belge no + firma, ve tedarikçi cari
  const faturalar = fisler.filter((f) => f.tur === "GIDER_TAHAKKUK");
  const gider7 = (f: Fis): [string, number][] => {
    const m = new Map<string, number>();
    for (const s of f.satirlar) if (hesapTuru(s.hesapKod) === "GIDER") m.set(s.hesapKod, (m.get(s.hesapKod) ?? 0) + s.borcKurus - s.alacakKurus);
    return [...m.entries()].filter(([, v]) => v > 0);
  };
  const faturaBul = (o: Fis, cariId?: string): Fis | undefined => {
    if (o.belgeNo) {
      const adaylar = faturalar.filter((x) => x.belgeNo === o.belgeNo && (x.karsiTaraf ?? "") === (o.karsiTaraf ?? ""));
      if (adaylar.length) return adaylar[0];
    }
    if (cariId) {
      const adaylar = faturalar.filter((x) => x.satirlar.some((s) => (s.hesapKod === "320" || s.hesapKod === "335") && s.cariId === cariId));
      if (adaylar.length === 1) return adaylar[0];
    }
    return undefined;
  };

  for (const f of fisler) {
    if (!icinde(f.tarih, d)) continue;
    const tur = asilTur(fisler, f);
    const kasa = f.satirlar.some(kasaSatirMi);

    // 1) Üye alacağı tahsili: NAKİT = tahsilat fişinin 120 alacak satırları (kalem kırılımı). Avans mahsubu kasaya para sokmaz (ayrı bilgi).
    if (tur === "TAHSILAT") {
      for (const s of f.satirlar) {
        if (s.hesapKod !== "120") continue;
        const net = s.alacakKurus - s.borcKurus;
        const h = gelirHesabi(s);
        if (h) { ekle(tahsil, h, net); uyeGelir += net; }
        else gelirDisi += net;
      }
      for (const s of f.satirlar) if (s.hesapKod === "340") avans += s.alacakKurus - s.borcKurus;
    } else if (tur === "AVANS_MAHSUP" || tur === "AVANS_SINIFLAMA") {
      for (const s of f.satirlar) if (s.hesapKod === "120") mahsup += s.alacakKurus - s.borcKurus;
    }

    // 2) Kasa/banka karşılıklı doğrudan gelir (harici gelir vb.): 6xx alacak aynı anda tahsildir (TAHSILAT hariç: orada nakit 120 satırlarından gelir, 380/642 satırı aynı paranın gelire çevrilmesidir)
    if (kasa && tur !== "ACILIS" && tur !== "VIRMAN" && tur !== "TAHSILAT") {
      for (const s of f.satirlar) {
        if (hesapTuru(s.hesapKod) === "GELIR") ekle(tahsil, s.hesapKod, s.alacakKurus - s.borcKurus);
      }
      // 3) Doğrudan masraf: kasa/banka karşılıklı 7xx borç aynı anda ödemedir
      for (const s of f.satirlar) {
        if (hesapTuru(s.hesapKod) === "GIDER") { const v = s.borcKurus - s.alacakKurus; ekle(odenen, s.hesapKod, v); ekle(odenenFis, f.tersiOlanFisId ?? f.id ?? "", v); }
      }
    }

    // 4) Fatura ödemesi: 320/335 borç, faturanın gider hesaplarına oranlanır
    if (kasa && tur === "GIDER_ODEME") {
      for (const s of f.satirlar) {
        if (s.hesapKod !== "320" && s.hesapKod !== "335") continue;
        const net = s.borcKurus - s.alacakKurus;
        if (net === 0) continue;
        const fatura = faturaBul(f, s.cariId);
        if (!fatura) { eslesmeyen += net; continue; }
        const paylar = gider7(fatura);
        if (!paylar.length) { giderDisi += net; continue; } // fatura demirbaş (255) vb.: nakit çıkış, gider değil
        for (const [k, v] of oranlaDagit(net, paylar)) { ekle(odenen, k, v); ekle(odenenFis, fatura.id ?? "", v); }
      }
    }
  }
  return { tahsil, odenen, odenenFis, eslesmeyenOdeme: eslesmeyen, gelirDisiTahsil: gelirDisi, avansAlinan: avans, uyeGelirTahsil: uyeGelir, giderDisiOdeme: giderDisi, avansMahsup: mahsup };
}
