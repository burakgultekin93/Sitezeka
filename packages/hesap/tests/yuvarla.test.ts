import { describe, it, expect } from "vitest";
import { tutarYuvarla, yuvarlamaEtiketi, HesapHatasi } from "../src";

describe("tutarYuvarla", () => {
  it("YOK değişmez", () => { expect(tutarYuvarla(12345, "YOK", "YAKIN")).toBe(12345); expect(tutarYuvarla(12345, "YOK", "YUKARI")).toBe(12345); });
  it("sıfır", () => { for (const a of ["KURUS_YOK", "BES", "ON"] as const) expect(tutarYuvarla(0, a, "YUKARI")).toBe(0); });
  it("KURUS_YOK sınır x,50", () => {
    expect(tutarYuvarla(10049, "KURUS_YOK", "YAKIN")).toBe(10000);
    expect(tutarYuvarla(10050, "KURUS_YOK", "YAKIN")).toBe(10100);
    expect(tutarYuvarla(10001, "KURUS_YOK", "YUKARI")).toBe(10100);
    expect(tutarYuvarla(10000, "KURUS_YOK", "YUKARI")).toBe(10000);
  });
  it("BES: 2,50 TL sınırı", () => {
    expect(tutarYuvarla(1249, "BES", "YAKIN")).toBe(1000);
    expect(tutarYuvarla(1250, "BES", "YAKIN")).toBe(1500);
    expect(tutarYuvarla(1001, "BES", "YUKARI")).toBe(1500);
    expect(tutarYuvarla(1500, "BES", "YUKARI")).toBe(1500);
  });
  it("ON: 5 TL sınırı", () => {
    expect(tutarYuvarla(2499, "ON", "YAKIN")).toBe(2000);
    expect(tutarYuvarla(2500, "ON", "YAKIN")).toBe(3000);
    expect(tutarYuvarla(2001, "ON", "YUKARI")).toBe(3000);
  });
  it("küçük tutar 0'a düşmez, ham 0 kalır", () => {
    expect(tutarYuvarla(320, "ON", "YAKIN")).toBe(1000);
    expect(tutarYuvarla(1, "BES", "YAKIN")).toBe(500);
    expect(tutarYuvarla(49, "KURUS_YOK", "YAKIN")).toBe(100);
    expect(tutarYuvarla(320, "ON", "YUKARI")).toBe(1000);
    expect(tutarYuvarla(0, "ON", "YAKIN")).toBe(0);
    expect(tutarYuvarla(1, "YOK", "YAKIN")).toBe(1);
  });
  it("negatif/kesirli reddedilir", () => {
    expect(() => tutarYuvarla(-1, "BES", "YAKIN")).toThrow(HesapHatasi);
    expect(() => tutarYuvarla(1.5, "BES", "YAKIN")).toThrow(HesapHatasi);
  });
  it("etiket", () => { expect(yuvarlamaEtiketi({ adim: "BES", yontem: "YAKIN" })).toBe("Yuvarlama: 5 TL, yakın"); expect(yuvarlamaEtiketi({ adim: "YOK", yontem: "YAKIN" })).toBe(""); });
});
