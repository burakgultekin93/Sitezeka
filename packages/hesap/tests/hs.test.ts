import { describe, it, expect } from "vitest";
import { gecikmeHesapla, giderDagit, bakiyeHesapla, HesapHatasi, ayEkle, tamAySayisi } from "../src";

const g = (anaparaKurus: number, vade: string, odeme: string, yontem: "GUN_BAZLI" | "TAM_AY") =>
  gecikmeHesapla({ anaparaKurus, vade, odeme, yontem }).tazminatKurus;
const pay = (r: { id: string; payKurus: number }[]) => Object.fromEntries(r.map((x) => [x.id, x.payKurus]));

describe("A. Gecikme tazminatı", () => {
  it("HS-01: tam ay, ay sonu (Ocak 31 -> Şubat 28), yöntem B = 50,00", () => {
    expect(g(100000, "2026-01-31", "2026-02-28", "TAM_AY")).toBe(5000);
  });
  it("HS-02: aynı tarihler gün bazlı = 46,67", () => {
    const r = gecikmeHesapla({ anaparaKurus: 100000, vade: "2026-01-31", odeme: "2026-02-28", yontem: "GUN_BAZLI" });
    expect(r.gun).toBe(28);
    expect(r.tazminatKurus).toBe(4667);
  });
  it("HS-03: vade gününde ödeme = 0", () => {
    expect(g(100000, "2026-03-10", "2026-03-10", "GUN_BAZLI")).toBe(0);
    expect(g(100000, "2026-03-10", "2026-03-10", "TAM_AY")).toBe(0);
  });
  it("HS-04: vade ertesi 1 gün = 1,67 (B: 0)", () => {
    expect(g(100000, "2026-03-10", "2026-03-11", "GUN_BAZLI")).toBe(167);
    expect(g(100000, "2026-03-10", "2026-03-11", "TAM_AY")).toBe(0);
  });
  it("HS-05: 31 günlük ay = 129,17 (B: 125,00)", () => {
    expect(g(250000, "2026-03-01", "2026-04-01", "GUN_BAZLI")).toBe(12917);
    expect(g(250000, "2026-03-01", "2026-04-01", "TAM_AY")).toBe(12500);
  });
  it("HS-06: artık yıl Şubat = 58,00 (B: 60,00)", () => {
    expect(g(120000, "2024-02-01", "2024-03-01", "GUN_BAZLI")).toBe(5800);
    expect(g(120000, "2024-02-01", "2024-03-01", "TAM_AY")).toBe(6000);
  });
  it("HS-07: Şubat 28 gün A 56,00; B 60,00", () => {
    expect(g(120000, "2025-02-01", "2025-03-01", "GUN_BAZLI")).toBe(5600);
    expect(g(120000, "2025-02-01", "2025-03-01", "TAM_AY")).toBe(6000);
  });
  it("HS-08: kıst gün A 72,00; B 40,00", () => {
    expect(g(80000, "2026-01-15", "2026-03-10", "GUN_BAZLI")).toBe(7200);
    expect(g(80000, "2026-01-15", "2026-03-10", "TAM_AY")).toBe(4000);
  });
  it("HS-09: B tamamlanmayan ay 0; A 45,00", () => {
    expect(g(100000, "2026-01-31", "2026-02-27", "TAM_AY")).toBe(0);
    expect(g(100000, "2026-01-31", "2026-02-27", "GUN_BAZLI")).toBe(4500);
  });
  it("HS-10: iki tam ay B 200,00; A 196,67", () => {
    expect(g(200000, "2026-01-10", "2026-03-10", "TAM_AY")).toBe(20000);
    expect(g(200000, "2026-01-10", "2026-03-10", "GUN_BAZLI")).toBe(19667);
  });
  it("HS-11: yıl geçişi = 80,00", () => {
    expect(g(300000, "2025-12-20", "2026-01-05", "GUN_BAZLI")).toBe(8000);
  });
  it("HS-12: ROUND_HALF_UP beraberliği 0,5 kuruş -> 1 kuruş", () => {
    expect(g(300, "2026-03-10", "2026-03-11", "GUN_BAZLI")).toBe(1);
  });
});

describe("B. Kısmi ödeme ve mahsup", () => {
  const borc = [{ id: "b1", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-03-01" }];
  const odemeler = (son: number) => [
    { tarih: "2026-03-11", tutarKurus: 40000 },
    { tarih: "2026-03-31", tutarKurus: son },
  ];
  it("HS-13: kısmi ödeme, TAZMINAT_ONCE", () => {
    const r = bakiyeHesapla(borc, odemeler(63723), "2026-03-31", { tazminatSirasi: "TAZMINAT_ONCE" });
    expect(r.toplamTazminatTahakkukKurus).toBe(3723);
    expect(r.borcBakiyesiKurus).toBe(0);
    expect(r.alacakBakiyesiKurus).toBe(0);
    // ödeme-2 tutarı = 31 Mart borcu 637,23
    const oncesi = bakiyeHesapla(borc, [odemeler(0)[0]!], "2026-03-31");
    expect(oncesi.borcBakiyesiKurus).toBe(63723);
  });
  it("HS-14: ANAPARA_ONCE", () => {
    const r = bakiyeHesapla(borc, odemeler(63667), "2026-03-31", { tazminatSirasi: "ANAPARA_ONCE" });
    expect(r.toplamTazminatTahakkukKurus).toBe(3667);
    expect(r.borcBakiyesiKurus).toBe(0);
    const oncesi = bakiyeHesapla(borc, [odemeler(0)[0]!], "2026-03-31", { tazminatSirasi: "ANAPARA_ONCE" });
    expect(oncesi.borcBakiyesiKurus).toBe(63667);
  });
});

describe("C. Çoklu kalem", () => {
  const borclar = [
    { id: "aidat", kalem: "AIDAT", anaparaKurus: 150000, vade: "2026-03-05" },
    { id: "yakit", kalem: "YAKIT", anaparaKurus: 240000, vade: "2026-03-15" },
    { id: "demirbas", kalem: "DEMIRBAS", anaparaKurus: 60000, vade: "2026-04-01" },
  ];
  it("HS-15: üç kalem ödemesiz, birleşik bakiye", () => {
    const r = bakiyeHesapla(borclar, [], "2026-04-10");
    const t = Object.fromEntries(r.borclar.map((b) => [b.id, b.tazminatKurus]));
    expect(t).toEqual({ aidat: 9000, yakit: 10400, demirbas: 900 });
    expect(r.tazminatKalanToplamKurus).toBe(20300);
    expect(r.anaparaToplamKurus).toBe(450000);
    expect(r.borcBakiyesiKurus).toBe(470300);
    const kalemToplam = Object.values(r.kalemBakiyeleri).reduce((s, k) => s + k.toplamKurus, 0);
    expect(kalemToplam).toBe(r.borcBakiyesiKurus);
  });
  it("HS-16: çok kalemde ödeme, ESKI_BORC_ONCE + TAZMINAT_ONCE", () => {
    const r = bakiyeHesapla(borclar, [{ tarih: "2026-04-10", tutarKurus: 100000 }], "2026-04-10", {
      mahsupSirasi: "ESKI_BORC_ONCE",
      tazminatSirasi: "TAZMINAT_ONCE",
    });
    const b = Object.fromEntries(r.borclar.map((x) => [x.id, x]));
    expect(b.aidat).toMatchObject({ anaparaKurus: 59000, tazminatKurus: 0 });
    expect(b.yakit).toMatchObject({ anaparaKurus: 240000, tazminatKurus: 10400 });
    expect(b.demirbas).toMatchObject({ anaparaKurus: 60000, tazminatKurus: 900 });
    expect(r.borcBakiyesiKurus).toBe(370300);
  });
});

describe("D. Gider dağıtımı", () => {
  it("HS-17: arsa payı eşit, kuruş artığı A-1'e", () => {
    const r = giderDagit(
      10000,
      [
        { id: "A-1", arsaPayi: "100" },
        { id: "A-2", arsaPayi: "100" },
        { id: "A-3", arsaPayi: "100" },
      ],
      "ARSA_PAYI",
    );
    expect(pay(r)).toEqual({ "A-1": 3334, "A-2": 3333, "A-3": 3333 });
  });
  it("HS-18: arsa payı farklı kesirler", () => {
    const r = giderDagit(
      123457,
      [
        { id: "A-1", arsaPayi: 100 },
        { id: "A-2", arsaPayi: 250 },
        { id: "A-3", arsaPayi: 300 },
        { id: "A-4", arsaPayi: 350 },
      ],
      "ARSA_PAYI",
    );
    expect(pay(r)).toEqual({ "A-1": 12346, "A-2": 30864, "A-3": 37037, "A-4": 43210 });
    expect(r.reduce((s, x) => s + x.payKurus, 0)).toBe(123457);
  });
  it("HS-19: eşit dağıtım, artık kuruş A-1'e", () => {
    const r = giderDagit(
      10001,
      ["A-1", "A-2", "A-3", "A-4", "A-5"].map((id) => ({ id, arsaPayi: 1 })),
      "ESIT",
    );
    expect(pay(r)).toEqual({ "A-1": 2001, "A-2": 2000, "A-3": 2000, "A-4": 2000, "A-5": 2000 });
  });
  it("HS-20: muaf bölüm hariç dağıtım", () => {
    const r = giderDagit(
      90000,
      [
        { id: "Zemin-D1", arsaPayi: 100, muaf: true },
        { id: "A-1", arsaPayi: 200 },
        { id: "A-2", arsaPayi: 300 },
        { id: "A-3", arsaPayi: 500 },
      ],
      "ARSA_PAYI",
    );
    expect(pay(r)).toEqual({ "Zemin-D1": 0, "A-1": 18000, "A-2": 27000, "A-3": 45000 });
  });
});

describe("E. Uç durumlar", () => {
  it("HS-21: sıfır anapara = 0, hata yok", () => {
    expect(g(0, "2026-03-01", "2026-04-01", "GUN_BAZLI")).toBe(0);
  });
  it("HS-22: erken ödeme = 0", () => {
    expect(g(100000, "2026-03-10", "2026-03-05", "GUN_BAZLI")).toBe(0);
    expect(g(100000, "2026-03-10", "2026-03-05", "TAM_AY")).toBe(0);
  });
  it("HS-23: negatif girdi doğrulama hatası", () => {
    expect(() => g(-10000, "2026-03-10", "2026-03-20", "GUN_BAZLI")).toThrow(HesapHatasi);
    expect(() =>
      bakiyeHesapla([{ id: "x", kalem: "AIDAT", anaparaKurus: 1000, vade: "2026-03-10" }], [{ tarih: "2026-03-20", tutarKurus: -5 }], "2026-03-20"),
    ).toThrow(HesapHatasi);
  });
  it("HS-24: fazla ödeme alacak bakiyesi", () => {
    const r = bakiyeHesapla(
      [{ id: "b", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-03-10" }],
      [{ tarih: "2026-03-10", tutarKurus: 110000 }],
      "2026-03-10",
    );
    expect(r.borcBakiyesiKurus).toBe(0);
    expect(r.alacakBakiyesiKurus).toBe(10000);
  });
});

describe("Ek uç durumlar", () => {
  it("ay ekleme ve geçersiz tarih", () => {
    expect(ayEkle("2026-01-31", 1)).toBe("2026-02-28");
    expect(ayEkle("2024-01-31", 1)).toBe("2024-02-29");
    expect(ayEkle("2025-12-15", 1)).toBe("2026-01-15");
    expect(tamAySayisi("2026-01-31", "2026-03-31")).toBe(2);
    expect(() => g(100, "2026-02-30", "2026-03-01", "GUN_BAZLI")).toThrow(HesapHatasi);
  });
  it("KALEM_SIRASI: önce aidat, vade yeni olsa da", () => {
    const b = [
      { id: "y", kalem: "YAKIT", anaparaKurus: 50000, vade: "2026-03-01" },
      { id: "a", kalem: "AIDAT", anaparaKurus: 50000, vade: "2026-03-20" },
    ];
    const r = bakiyeHesapla(b, [{ tarih: "2026-03-20", tutarKurus: 30000 }], "2026-03-20", { mahsupSirasi: "KALEM_SIRASI" });
    const m = Object.fromEntries(r.borclar.map((x) => [x.id, x]));
    expect(m.a!.anaparaKurus).toBeLessThan(50000);
    expect(m.y!.anaparaKurus).toBe(50000);
  });
  it("dağıtım toplamı her zaman tutara eşit", () => {
    const bol = Array.from({ length: 7 }, (_, i) => ({ id: `D-${i}`, arsaPayi: 13 + i * 7 }));
    for (const t of [1, 99, 10001, 123457]) {
      expect(giderDagit(t, bol, "ARSA_PAYI").reduce((s, x) => s + x.payKurus, 0)).toBe(t);
    }
  });
});
