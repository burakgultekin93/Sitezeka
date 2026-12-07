import { describe, expect, it } from "vitest";
import {
  ESKI_GRUP_KODU, KALEM_ALT_GRUP_KODU, VARSAYILAN_GIDER_AGACI, VARSAYILAN_GIDER_GRUPLARI, VARSAYILAN_HESAP_PLANI, giderAgaciSatirlari, ozelGrupHesabi,
} from "../src/index";

describe("GD-1 gider ağacı", () => {
  const satirlar = giderAgaciSatirlari();
  it("9 ana grup, istenen alt gruplar var; kod ve ad benzersiz", () => {
    expect(VARSAYILAN_GIDER_AGACI).toHaveLength(9);
    expect(satirlar.filter((s) => s.ustKod === null)).toHaveLength(9);
    expect(new Set(satirlar.map((s) => s.kod)).size).toBe(satirlar.length);
    expect(new Set(satirlar.map((s) => s.ad.toLocaleLowerCase("tr"))).size).toBe(satirlar.length); // @@unique([siteId, ad])
    const ad = (kod: string) => satirlar.find((s) => s.kod === kod)!.ad;
    expect(ad("PERSONEL.KIDEM")).toBe("Kıdem tazminatı");
    expect(ad("BAKIM.CATI_CEPHE")).toBe("Çatı/cephe");
    expect(ad("DANISMANLIK.BILIRKISI")).toBe("Bilirkişi/ekspertiz");
    expect(satirlar.filter((s) => s.ustKod === "ANA.PERSONEL")).toHaveLength(8);
  });
  it("her satırın hesap kodu hesap planında var; alt grubun ustKodu ana grup", () => {
    const planda = new Set(VARSAYILAN_HESAP_PLANI.map((h) => h.kod));
    const kodlar = new Set(satirlar.map((s) => s.kod));
    for (const s of satirlar) {
      expect(planda.has(s.hesapKod), `${s.ad}: ${s.hesapKod}`).toBe(true);
      if (s.ustKod) { expect(kodlar.has(s.ustKod)).toBe(true); expect(s.ustKod.startsWith("ANA.")).toBe(true); }
    }
  });
  it("eski 14 grubun hepsi bir alt gruba eşlenir (gider kayıtları bozulmaz)", () => {
    expect(VARSAYILAN_GIDER_GRUPLARI).toHaveLength(14);
    for (const g of VARSAYILAN_GIDER_GRUPLARI) {
      const kod = ESKI_GRUP_KODU[g.ad];
      expect(kod, g.ad).toBeTruthy();
      const s = satirlar.find((x) => x.kod === kod)!;
      expect(s.ustKod).not.toBeNull();
      if (g.kalem) expect(s.kalemKodu, g.ad).toBe(g.kalem); // kalem korunur
    }
    expect(Object.keys(ESKI_GRUP_KODU)).toHaveLength(14);
  });
  it("kalem -> alt grup kodu geçerli", () => {
    for (const k of Object.values(KALEM_ALT_GRUP_KODU)) expect(satirlar.some((s) => s.kod === k)).toBe(true);
  });
  it("özel grup hesabı: geçerli istenen, yoksa ana hesap, yoksa 770", () => {
    expect(ozelGrupHesabi("731", "730")).toBe("731");
    expect(ozelGrupHesabi(undefined, "730")).toBe("730");
    expect(ozelGrupHesabi("999", "abc")).toBe("770");
  });
});
