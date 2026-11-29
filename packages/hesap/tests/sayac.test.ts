import { describe, it, expect } from "vitest";
import { HesapHatasi, milliOkuma, okumaMilli, sapmaKontrol, sayacDagit, tuketimHesapla } from "../src";

describe("tuketimHesapla", () => {
  it("1234,5 - 1100,25 = 134,25 (Decimal)", () => {
    expect(tuketimHesapla("1100.25", "1234.5").tuketim.toString()).toBe("134.25");
  });
  it("0,1 + 0,2 benzeri: 0,3 - 0,1 = 0,2 tam", () => {
    expect(tuketimHesapla("0.1", "0.3").tuketim.toString()).toBe("0.2");
  });
  it("sıfır tüketim", () => {
    expect(tuketimHesapla("500", "500").tuketim.isZero()).toBe(true);
  });
  it("virgüllü giriş kabul edilir", () => {
    expect(tuketimHesapla("100,5", "110,25").tuketim.toString()).toBe("9.75");
  });
  it("yeni < önceki hata", () => {
    expect(() => tuketimHesapla("100", "99.999")).toThrow(HesapHatasi);
  });
  it("negatif / geçersiz okuma hata", () => {
    expect(() => tuketimHesapla("-1", "5")).toThrow(HesapHatasi);
    expect(() => tuketimHesapla("abc", "5")).toThrow(HesapHatasi);
  });
  it("3 ondalığa yuvarlar (HALF_UP)", () => {
    expect(tuketimHesapla("0", "1.0005").tuketim.toString()).toBe("1.001");
  });
  it("milli dönüşüm gidiş-dönüş", () => {
    expect(okumaMilli("1234.567")).toBe(1234567);
    expect(milliOkuma(1234567).toString()).toBe("1234.567");
  });
  it("sapma uyarısı tuketimHesapla içinde", () => {
    expect(tuketimHesapla("0", "340", { gecmis: [100, 100, 100] }).sapma.kod).toBe("YUKSEK");
  });
});

describe("sapmaKontrol", () => {
  const g = [100, 100, 100];
  it("ort 100, 340 -> UYARI (>=3x)", () => {
    const s = sapmaKontrol(1000, 1340, { gecmis: g });
    expect(s.seviye).toBe("UYARI");
    expect(s.kod).toBe("YUKSEK");
    expect(s.mesaj).toContain("3,4");
  });
  it("tam 300 -> UYARI (eşik dahil), 299,999 -> OK", () => {
    expect(sapmaKontrol(0, 300, { gecmis: g }).seviye).toBe("UYARI");
    expect(sapmaKontrol(0, "299.999", { gecmis: g }).seviye).toBe("OK");
  });
  it("250 -> OK", () => expect(sapmaKontrol(0, 250, { gecmis: g }).seviye).toBe("OK"));
  it("yeni < önceki -> HATA", () => expect(sapmaKontrol(50, 40, { gecmis: g }).seviye).toBe("HATA"));
  it("eşik ayardan: 2 kat eşikle 250 -> UYARI", () => expect(sapmaKontrol(0, 250, { gecmis: g, esik: 2 }).seviye).toBe("UYARI"));
  it("düşük tüketim (<= %20) UYARI", () => expect(sapmaKontrol(0, 20, { gecmis: g }).kod).toBe("DUSUK"));
  it("geçmiş yok -> OK; geçmiş ortalaması 0 -> OK", () => {
    expect(sapmaKontrol(0, 999).seviye).toBe("OK");
    expect(sapmaKontrol(0, 999, { gecmis: [0, 0] }).seviye).toBe("OK");
  });
  it("yalnız son 3 dönem ortalamaya girer", () => {
    expect(sapmaKontrol(0, 250, { gecmis: [1000, 100, 100, 100] }).seviye).toBe("OK");
  });
});

const daireler = (n: number, tuketim: (i: number) => number) =>
  Array.from({ length: n }, (_, i) => ({ id: `D-${i + 1}`, tuketim: tuketim(i), arsaPayi: 250, m2: 100 + (i % 5) * 10 }));

describe("sayacDagit", () => {
  it("48 daire + %20 ortak: Σ = fatura, kuruş farkı yok (ARSA_PAYI / M2 / ESIT)", () => {
    for (const ortakAnahtar of ["ARSA_PAYI", "M2", "ESIT"] as const) {
      const r = sayacDagit({ toplamTutar: 9_600_001, ortakAlanYuzde: 20, tuketimler: daireler(48, (i) => 100 + i * 7.3), ortakAnahtar });
      expect(r.satirlar.reduce((s, x) => s + x.toplamKurus, 0)).toBe(9_600_001);
      expect(r.ortakToplamKurus).toBe(1_920_000); // round(9.600.001 * 0,2) = 1.920.000,2 -> 1.920.000
      expect(r.tuketimToplamKurus).toBe(7_680_001);
    }
  });
  it("tüketimi 0 olan daire yalnız ortak pay alır", () => {
    const r = sayacDagit({ toplamTutar: 100_000, ortakAlanYuzde: 20, ortakAnahtar: "ESIT", tuketimler: [{ id: "A", tuketim: 0 }, { id: "B", tuketim: 50 }, { id: "C", tuketim: 50 }] });
    const a = r.satirlar.find((x) => x.id === "A")!;
    expect(a.tuketimKurus).toBe(0);
    expect(a.ortakKurus).toBeGreaterThan(0);
    expect(r.satirlar.reduce((s, x) => s + x.toplamKurus, 0)).toBe(100_000);
  });
  it("kuruş artığı: 10000 / 3 eşit tüketim, ortak yok -> 3334/3333/3333", () => {
    const r = sayacDagit({ toplamTutar: 10_000, ortakAlanYuzde: 0, tuketimler: [1, 2, 3].map((i) => ({ id: `A-${i}`, tuketim: 10, arsaPayi: 1 })) });
    expect(r.satirlar.map((x) => x.toplamKurus)).toEqual([3334, 3333, 3333]);
  });
  it("tüketim oranlı: 300/100 -> 3:1", () => {
    const r = sayacDagit({ toplamTutar: 40_000, ortakAlanYuzde: 0, tuketimler: [{ id: "A", tuketim: 300 }, { id: "B", tuketim: 100 }] });
    expect(r.satirlar.map((x) => x.toplamKurus)).toEqual([30_000, 10_000]);
  });
  it("ondalık tüketimde (0,1+0,2) kayma yok", () => {
    const r = sayacDagit({ toplamTutar: 3_000, ortakAlanYuzde: 0, tuketimler: [{ id: "A", tuketim: "0.1" }, { id: "B", tuketim: "0.2" }] });
    expect(r.satirlar.map((x) => x.toplamKurus)).toEqual([1_000, 2_000]);
  });
  it("Σ tüketim 0 -> tamamı ortak anahtarla (uyarı), toplam korunur", () => {
    const r = sayacDagit({ toplamTutar: 99_999, ortakAlanYuzde: 20, ortakAnahtar: "ESIT", tuketimler: [{ id: "A", tuketim: 0 }, { id: "B", tuketim: 0 }] });
    expect(r.tuketimYok).toBe(true);
    expect(r.uyarilar.length).toBe(1);
    expect(r.satirlar.reduce((s, x) => s + x.toplamKurus, 0)).toBe(99_999);
  });
  it("%100 ortak: tüketim payı 0", () => {
    const r = sayacDagit({ toplamTutar: 10_001, ortakAlanYuzde: 100, ortakAnahtar: "ESIT", tuketimler: [{ id: "A", tuketim: 5 }, { id: "B", tuketim: 1 }] });
    expect(r.tuketimToplamKurus).toBe(0);
    expect(r.satirlar.map((x) => x.toplamKurus)).toEqual([5001, 5000]);
  });
  it("sıfır fatura -> hepsi 0", () => {
    const r = sayacDagit({ toplamTutar: 0, ortakAlanYuzde: 20, tuketimler: daireler(3, () => 10) });
    expect(r.toplamKurus).toBe(0);
  });
  it("ortak pay kuruşa HALF_UP yuvarlanır: 1005 * %50 = 502,5 -> 503", () => {
    const r = sayacDagit({ toplamTutar: 1005, ortakAlanYuzde: 50, ortakAnahtar: "ESIT", tuketimler: [{ id: "A", tuketim: 1 }] });
    expect(r.ortakToplamKurus).toBe(503);
  });
  it("deterministik: aynı girdi aynı çıktı", () => {
    const g = { toplamTutar: 9_600_001, ortakAlanYuzde: "12.5", tuketimler: daireler(48, (i) => 100 + ((i * 37) % 11)) };
    expect(sayacDagit(g)).toEqual(sayacDagit(g));
  });
  it("gerekçe metni ortak ve tüketim bölümünü içerir", () => {
    const r = sayacDagit({ toplamTutar: 100_000, ortakAlanYuzde: 20, tuketimler: [{ id: "A", tuketim: 10, arsaPayi: 1 }, { id: "B", tuketim: 30, arsaPayi: 1 }] });
    expect(r.satirlar[0]!.gerekce).toContain("Ortak alan (%20");
    expect(r.satirlar[0]!.gerekce).toContain("Tüketim 10 / 40");
  });
  it("hatalar: boş liste, yüzde aralık dışı, negatif tüketim, kuruş olmayan tutar, yinelenen id", () => {
    expect(() => sayacDagit({ toplamTutar: 100, ortakAlanYuzde: 20, tuketimler: [] })).toThrow(HesapHatasi);
    expect(() => sayacDagit({ toplamTutar: 100, ortakAlanYuzde: 101, tuketimler: [{ id: "A", tuketim: 1 }] })).toThrow(HesapHatasi);
    expect(() => sayacDagit({ toplamTutar: 100, ortakAlanYuzde: -1, tuketimler: [{ id: "A", tuketim: 1 }] })).toThrow(HesapHatasi);
    expect(() => sayacDagit({ toplamTutar: 100, ortakAlanYuzde: 0, tuketimler: [{ id: "A", tuketim: -1 }] })).toThrow(HesapHatasi);
    expect(() => sayacDagit({ toplamTutar: 10.5, ortakAlanYuzde: 0, tuketimler: [{ id: "A", tuketim: 1 }] })).toThrow(HesapHatasi);
    expect(() => sayacDagit({ toplamTutar: 100, ortakAlanYuzde: 0, tuketimler: [{ id: "A", tuketim: 1 }, { id: "A", tuketim: 1 }] })).toThrow(HesapHatasi);
  });
  it("ARSA_PAYI anahtarı arsa payı eksikse hata", () => {
    expect(() => sayacDagit({ toplamTutar: 100, ortakAlanYuzde: 20, ortakAnahtar: "M2", tuketimler: [{ id: "A", tuketim: 1 }] })).toThrow(HesapHatasi);
  });
});
