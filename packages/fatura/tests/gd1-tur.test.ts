import { describe, expect, it } from "vitest";
import { FATURA_TURLERI, FATURA_TURU_ALT_GRUP_KODU, faturaTuruAltGrubaCoz } from "../src/index.js";

const alt = [
  { id: "a1", kod: "ENERJI.ELEKTRIK" }, { id: "a2", kod: "ENERJI.SU" }, { id: "a3", kod: "ENERJI.DOGALGAZ" },
  { id: "a4", kod: "DIGER.DIGER" }, { id: "a5", kod: null }, { id: "a6", kod: "BAKIM.ASANSOR" },
];

describe("GD-1 fatura türü = gider alt grubu", () => {
  it("eski dört tür ilgili alt gruba eşlenir (geri uyum)", () => {
    for (const t of FATURA_TURLERI) expect(faturaTuruAltGrubaCoz(t, alt)?.kod).toBe(FATURA_TURU_ALT_GRUP_KODU[t]);
    expect(faturaTuruAltGrubaCoz("ELEKTRIK", alt)?.id).toBe("a1");
    expect(faturaTuruAltGrubaCoz("DOGALGAZ", alt)?.id).toBe("a3");
  });
  it("ID ve kod doğrudan çözülür; özel (kodsuz) alt grup ID ile bulunur", () => {
    expect(faturaTuruAltGrubaCoz("a6", alt)?.kod).toBe("BAKIM.ASANSOR");
    expect(faturaTuruAltGrubaCoz("BAKIM.ASANSOR", alt)?.id).toBe("a6");
    expect(faturaTuruAltGrubaCoz("a5", alt)?.id).toBe("a5");
  });
  it("boş / bilinmeyen / eşlenecek alt grup yok -> null", () => {
    expect(faturaTuruAltGrubaCoz("", alt)).toBeNull();
    expect(faturaTuruAltGrubaCoz(null, alt)).toBeNull();
    expect(faturaTuruAltGrubaCoz("GAZ", alt)).toBeNull();
    expect(faturaTuruAltGrubaCoz("SU", [{ id: "x", kod: null }])).toBeNull();
  });
});
