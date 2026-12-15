// RP-8 (ONAY-80 A): malik avansının kiracı borcuna uygulanması fişi (340 malik B / 120 kiracı A; tazminat payı tahsilde gelir).
import { describe, expect, it } from "vitest";
import { fisHatalari, malikAvansiUygulamaFisi, tersFis } from "../src";

describe("malikAvansiUygulamaFisi", () => {
  it("anapara: 340 malik B = 120 kiracı A; kasa yok; tür AVANS_MAHSUP; dengeli", () => {
    const f = malikAvansiUygulamaFisi({ tarih: "2026-12-15", malikCariId: "M", gruplar: [{ cariId: "K", kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 50000 }] }] });
    expect(f.tur).toBe("AVANS_MAHSUP");
    expect(f.satirlar.map((s) => [s.hesapKod, s.cariId, s.borcKurus, s.alacakKurus])).toEqual([["340", "M", 50000, 0], ["120", "K", 0, 50000]]);
    expect(f.satirlar.some((s) => s.kasaHesapId)).toBe(false);
    expect(fisHatalari({ ...f, no: 1 }, {})).toEqual([]);
  });
  it("tazminat payı: 120 aciklama tazminat + 380 B / 642 A (ONAY-65); kuruş 1.333 + 48.667", () => {
    const f = malikAvansiUygulamaFisi({ tarih: "2026-12-15", malikCariId: "M", gruplar: [{ cariId: "K", kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 1333, tazminat: true }, { kalemKodu: "AIDAT", tutarKurus: 48667 }] }] });
    expect(f.satirlar.find((s) => s.hesapKod === "340")!.borcKurus).toBe(50000);
    expect(f.satirlar.find((s) => s.hesapKod === "642")!.alacakKurus).toBe(1333);
    expect(f.satirlar.find((s) => s.hesapKod === "380")!.borcKurus).toBe(1333);
    expect(fisHatalari({ ...f, no: 1 }, {})).toEqual([]);
  });
  it("iki kiracı carisi (eski/yeni kiracı): tek 340 satırı, cari başına 120", () => {
    const f = malikAvansiUygulamaFisi({ tarih: "2026-12-15", malikCariId: "M", gruplar: [{ cariId: "K1", kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 100 }] }, { cariId: "K2", kirilim: [{ kalemKodu: "YAKIT", tutarKurus: 250 }] }] });
    expect(f.satirlar.filter((s) => s.hesapKod === "340")).toHaveLength(1);
    expect(f.satirlar.find((s) => s.hesapKod === "340")!.borcKurus).toBe(350);
    expect(f.satirlar.filter((s) => s.hesapKod === "120").map((s) => s.cariId)).toEqual(["K1", "K2"]);
  });
  it("sıfır / negatif / kesirli tutar reddedilir", () => {
    expect(() => malikAvansiUygulamaFisi({ tarih: "2026-12-15", malikCariId: "M", gruplar: [] })).toThrow();
    expect(() => malikAvansiUygulamaFisi({ tarih: "2026-12-15", malikCariId: "M", gruplar: [{ cariId: "K", kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 0 }] }] })).toThrow();
    expect(() => malikAvansiUygulamaFisi({ tarih: "2026-12-15", malikCariId: "M", gruplar: [{ cariId: "K", kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 10.5 }] }] })).toThrow();
  });
  it("ters fiş yönleri değiştirir (geri al)", () => {
    const f = { ...malikAvansiUygulamaFisi({ tarih: "2026-12-15", malikCariId: "M", gruplar: [{ cariId: "K", kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 500 }] }] }), id: "F1", no: 1 };
    const { ters } = tersFis(f, "geri al", "2026-12-16");
    expect(ters.satirlar.find((s) => s.hesapKod === "340")!.alacakKurus).toBe(500);
    expect(ters.satirlar.find((s) => s.hesapKod === "120")!.borcKurus).toBe(500);
  });
});
