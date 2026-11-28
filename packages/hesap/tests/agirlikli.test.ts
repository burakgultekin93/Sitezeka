import { describe, it, expect } from "vitest";
import { agirlikliDagit, giderDagit, HesapHatasi } from "../src";

const topla = (r: { payKurus: number }[]) => r.reduce((s, x) => s + x.payKurus, 0);

describe("agirlikliDagit", () => {
  const b = [
    { id: "A-1", arsaPayi: 1, m2: 80, kisiSayisi: 2 },
    { id: "A-2", arsaPayi: 1, m2: 80, kisiSayisi: 3 },
    { id: "A-3", arsaPayi: 1, m2: 120, kisiSayisi: 1 },
  ];
  it("ESIT 10000 / 3: artık ilk bölümlere (giderDagit ile birebir)", () => {
    const r = agirlikliDagit(10000, b, "ESIT");
    expect(r.map((x) => x.payKurus)).toEqual([3334, 3333, 3333]);
    const g = giderDagit(10000, b.map((x) => ({ id: x.id, arsaPayi: x.arsaPayi })), "ESIT");
    expect(r).toEqual(g);
  });
  it("ARSA_PAYI giderDagit ile aynı sonucu verir (beraberlik: büyük arsa payı)", () => {
    const bol = [
      { id: "A-1", arsaPayi: "1" },
      { id: "A-2", arsaPayi: "2" },
      { id: "A-3", arsaPayi: "1" },
    ];
    expect(agirlikliDagit(1001, bol, "ARSA_PAYI")).toEqual(giderDagit(1001, bol, "ARSA_PAYI"));
  });
  it("M2: Σ = toplam", () => {
    const r = agirlikliDagit(100001, b, "M2");
    expect(topla(r)).toBe(100001);
    expect(r[2]!.payKurus).toBeGreaterThan(r[0]!.payKurus);
  });
  it("KISI_BASI: orantılı, Σ = toplam", () => {
    const r = agirlikliDagit(6000, b, "KISI_BASI");
    expect(r.map((x) => x.payKurus)).toEqual([2000, 3000, 1000]);
  });
  it("SABIT: birim tutar, muaf 0", () => {
    const r = agirlikliDagit(150000, [...b, { id: "A-4", muaf: true }], "SABIT");
    expect(r.map((x) => x.payKurus)).toEqual([150000, 150000, 150000, 0]);
  });
  it("sıfır tutar, muaf, eksik alan, kuruş olmayan tutar", () => {
    expect(topla(agirlikliDagit(0, b, "M2"))).toBe(0);
    const r = agirlikliDagit(1000, [...b, { id: "A-4", muaf: true }], "ESIT");
    expect(r[3]!.payKurus).toBe(0);
    expect(topla(r)).toBe(1000);
    expect(() => agirlikliDagit(1000, [{ id: "x" }], "M2")).toThrow(HesapHatasi);
    expect(() => agirlikliDagit(10.5, b, "ESIT")).toThrow(HesapHatasi);
    expect(() => agirlikliDagit(1000, [{ id: "x", m2: 0 }], "M2")).toThrow(HesapHatasi);
  });
  it("ESIT 48 daire 100.000,01 TL: Σ = toplam", () => {
    const d = Array.from({ length: 48 }, (_, i) => ({ id: `D-${i + 1}` }));
    const r = agirlikliDagit(10000001, d, "ESIT");
    expect(topla(r)).toBe(10000001);
    expect(new Set(r.map((x) => x.payKurus))).toEqual(new Set([208334, 208333]));
  });
});
