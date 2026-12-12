import { describe, it, expect } from "vitest";
import { donemEkle, donemFarki, ayEkle } from "./tarih";

describe("BR-3 dönem ilerletme", () => {
  it("normal ay", () => expect(donemEkle("2026-11", 1)).toBe("2026-12"));
  it("Aralık -> Ocak yıl geçişi", () => expect(donemEkle("2026-12", 1)).toBe("2027-01"));
  it("sıfır ve geri", () => { expect(donemEkle("2026-12", 0)).toBe("2026-12"); expect(donemEkle("2027-01", -1)).toBe("2026-12"); });
  it("uzun atlama", () => expect(donemEkle("2026-12", 14)).toBe("2028-02"));
  it("geçersiz dönem", () => expect(() => donemEkle("2026-13", 1)).toThrow());
  it("dönem farkı", () => { expect(donemFarki("2026-12", "2027-02")).toBe(2); expect(donemFarki("2026-12", "2026-12")).toBe(0); });
  it("vade ay sonu/şubat kırpma", () => { expect(ayEkle("2027-01-31", 1)).toBe("2027-02-28"); expect(ayEkle("2027-12-15", 1)).toBe("2028-01-15"); expect(ayEkle("2027-12-31", 2)).toBe("2028-02-29"); });
});
