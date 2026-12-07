import { describe, it, expect } from "vitest";
import { m2BirimTutar, m2BirimDagit, m2EksikBolumler, avansTutari, agirlikliDagit, bakiyeHesapla, HesapHatasi } from "../src";

describe("m2BirimTutar (oran × m², ROUND_HALF_UP)", () => {
  it("27,50 TL/m² × 85 m² = 2337,50 TL", () => expect(m2BirimTutar(2750, 85)).toBe(233750));
  it("kesirli m²: 2750 × 85,5 = 235125", () => expect(m2BirimTutar(2750, "85.5")).toBe(235125));
  it("kuruş yuvarlama yarı yukarı: 2750 × 85,33 = 234657,5 -> 234658", () => expect(m2BirimTutar(2750, "85.33")).toBe(234658));
  it("yarı değer aşağı değil yukarı: 1 kuruş/m² × 0,5 m² = 0,5 -> 1", () => expect(m2BirimTutar(1, "0.5")).toBe(1));
  it("0 m², 0 oran, negatif reddedilir", () => {
    expect(() => m2BirimTutar(2750, 0)).toThrow(HesapHatasi);
    expect(() => m2BirimTutar(0, 80)).toThrow(HesapHatasi);
    expect(() => m2BirimTutar(-1, 80)).toThrow(HesapHatasi);
    expect(() => m2BirimTutar(2750, -5)).toThrow(HesapHatasi);
  });
});

describe("m2BirimDagit", () => {
  const b = [{ id: "A-1", m2: 80 }, { id: "A-2", m2: 95 }, { id: "A-3", m2: "110.4" }];
  it("toplam paylaştırılmaz: her bölüm oran × m²", () => {
    expect(m2BirimDagit(2750, b).map((x) => x.payKurus)).toEqual([220000, 261250, 303600]);
  });
  it("agirlikliDagit M2'den farklı: orada tutar TOPLAMDIR", () => {
    const toplamYontemi = agirlikliDagit(784850, b.map((x) => ({ id: x.id, m2: x.m2 })), "M2").map((x) => x.payKurus);
    expect(toplamYontemi.reduce((s, x) => s + x, 0)).toBe(784850);
    expect(m2BirimDagit(2750, b).reduce((s, x) => s + x.payKurus, 0)).toBe(220000 + 261250 + 303600);
  });
  it("muaf bölüm 0, m²'si eksik muaf olmayan bölüm HesapHatasi", () => {
    expect(m2BirimDagit(2750, [{ id: "A-1", m2: 80 }, { id: "D-1", m2: 0, muaf: true }]).map((x) => x.payKurus)).toEqual([220000, 0]);
    expect(() => m2BirimDagit(2750, [{ id: "A-1", m2: 80 }, { id: "A-2", m2: 0 }])).toThrow(/A-2/);
    expect(m2EksikBolumler([{ id: "A-1", m2: 0 }, { id: "A-2", m2: null }, { id: "A-3", m2: 5 }])).toEqual(["A-1", "A-2"]);
  });
  it("boş liste boş sonuç", () => expect(m2BirimDagit(2750, [])).toEqual([]));
});

describe("avansTutari (N × aylık)", () => {
  it("2 aylık: 2337,50 TL -> 4675,00 TL", () => expect(avansTutari(233750, 2)).toBe(467500));
  it("0 aidat -> 0; 1 ay = aylık", () => { expect(avansTutari(0, 3)).toBe(0); expect(avansTutari(12345, 1)).toBe(12345); });
  it("geçersiz ay sayısı / kuruş reddedilir", () => {
    expect(() => avansTutari(1000, 0)).toThrow(HesapHatasi);
    expect(() => avansTutari(1000, 25)).toThrow(HesapHatasi);
    expect(() => avansTutari(1000, 1.5)).toThrow(HesapHatasi);
    expect(() => avansTutari(10.5, 2)).toThrow(HesapHatasi);
  });
  it("AYLIK önce kuruşa yuvarlanır sonra çarpılır (234657,5 -> 234658 × 2)", () => expect(avansTutari(m2BirimTutar(2750, "85.33"), 2)).toBe(469316));
});

describe("ISLETME_AVANSI kalemi bakiyede ayrı izlenir; tazminat ayara bağlı", () => {
  const ayar = { gecikmeYontemi: "GUN_BAZLI", gecikmeOraniAylik: "0.05", gecikmeBolen: 30, mahsupSirasi: "ESKI_BORC_ONCE", tazminatSirasi: "TAZMINAT_ONCE", kalemSirasi: "AIDAT,YAKIT,DEMIRBAS,ELEKTRIK,SU,DOGALGAZ,DIGER" } as never;
  const borclar = [
    { id: "t1", kalem: "AIDAT", anaparaKurus: 233750, vade: "2026-01-15" },
    { id: "t2", kalem: "ISLETME_AVANSI", anaparaKurus: 467500, vade: "2026-01-15" },
  ];
  it("varsayılan (tazminatsiz): avansa tazminat işlemez, aidata işler", () => {
    const r = bakiyeHesapla(borclar, [], "2026-03-16", { ...(ayar as object), tazminatsizKalemler: ["DEVIR", "ISLETME_AVANSI"] } as never);
    expect(r.kalemBakiyeleri.ISLETME_AVANSI).toEqual({ anaparaKurus: 467500, tazminatKurus: 0, toplamKurus: 467500 });
    expect(r.kalemBakiyeleri.AIDAT!.tazminatKurus).toBeGreaterThan(0);
  });
  it("ayar açıkken avansa da tazminat işler", () => {
    const r = bakiyeHesapla(borclar, [], "2026-03-16", { ...(ayar as object), tazminatsizKalemler: ["DEVIR"] } as never);
    expect(r.kalemBakiyeleri.ISLETME_AVANSI!.tazminatKurus).toBeGreaterThan(0);
  });
});
