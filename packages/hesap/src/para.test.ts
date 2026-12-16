import { describe, it, expect } from "vitest";
import { kurusaCevir, kurusToplam, Decimal } from "./para";

describe("para yer tutucu", () => {
  it("ROUND_HALF_UP: 10,005 TL -> 1001 kuruş", () => {
    expect(kurusaCevir("10.005")).toBe(1001);
  });
  it("float hatası yok: 0,1 + 0,2 = 0,3", () => {
    expect(new Decimal("0.1").plus("0.2").equals("0.3")).toBe(true);
  });
  it("sıfır", () => {
    expect(kurusaCevir(0)).toBe(0);
  });
});

describe("kurusToplam", () => {
  it("toplar, boş liste 0", () => {
    expect(kurusToplam([10, 20, -5])).toBe(25);
    expect(kurusToplam([])).toBe(0);
  });
});
