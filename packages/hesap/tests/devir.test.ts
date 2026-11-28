import { describe, it, expect } from "vitest";
import { bakiyeHesapla } from "../src";

describe("DEVIR kalemi tazminatsız (ONAY-15)", () => {
  const devir = { id: "d", kalem: "DEVIR", anaparaKurus: 100000, vade: "2026-01-01" };
  const aidat = { id: "a", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-01-01" };

  it("DEVIR borcuna tazminat işlemez, AIDAT işler", () => {
    const r = bakiyeHesapla([devir, aidat], [], "2026-06-30");
    expect(r.borclar.find((b) => b.id === "d")!.toplamTazminatTahakkuku).toBe(0);
    expect(r.borclar.find((b) => b.id === "a")!.toplamTazminatTahakkuku).toBeGreaterThan(0);
    expect(r.borclar.find((b) => b.id === "d")!.toplamKurus).toBe(100000);
  });
  it("kısmi ödeme DEVIR anaparasından düşer, tazminat 0 kalır", () => {
    const r = bakiyeHesapla([devir], [{ tarih: "2026-03-15", tutarKurus: 40000 }], "2026-06-30");
    expect(r.borcBakiyesiKurus).toBe(60000);
    expect(r.toplamTazminatTahakkukKurus).toBe(0);
  });
  it("sıfır ve fazla ödeme: fazlası avans", () => {
    const r = bakiyeHesapla([devir], [{ tarih: "2026-03-15", tutarKurus: 130000 }], "2026-06-30");
    expect(r.borcBakiyesiKurus).toBe(0);
    expect(r.alacakBakiyesiKurus).toBe(30000);
  });
  it("ayar tazminatsizKalemler=[] ile devir tazminatı açılabilir", () => {
    const r = bakiyeHesapla([devir], [], "2026-06-30", { tazminatsizKalemler: [] });
    expect(r.toplamTazminatTahakkukKurus).toBeGreaterThan(0);
  });
  it("DEVIR olmayan kalemlerde sonuç eskisiyle aynı", () => {
    const a = bakiyeHesapla([aidat], [], "2026-06-30");
    const b = bakiyeHesapla([aidat], [], "2026-06-30", { tazminatsizKalemler: [] });
    expect(a).toEqual(b);
  });
});
