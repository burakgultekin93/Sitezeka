import { describe, expect, it } from "vitest";
import { fiyatHesapla, kademeCoz, kdvHesapla } from "./fiyat";

// Örnek PlanFiyat (spec bölüm 6; kodda sabit fiyat yok — testte yalnız doğrulama için): 18 TL/daire, taban 600 TL, 1-50 tam, 51-200 %15, 201+ %25.
const KADEME = kademeCoz('[{"ustDaire":50,"indirimYuzde":0},{"ustDaire":200,"indirimYuzde":15},{"ustDaire":null,"indirimYuzde":25}]');
const AYLIK = { daireBasiKurus: 1800, tabanKurus: 60000, kademe: KADEME };
const YILLIK = { daireBasiKurus: 18000, tabanKurus: 600000, kademe: KADEME };

describe("fiyatHesapla", () => {
  it("30 daire: 540 TL < taban -> 600 TL", () => {
    const s = fiyatHesapla(30, AYLIK, "AYLIK");
    expect(s.toplamKurus).toBe(60000);
    expect(s.tabanUygulandi).toBe(true);
    expect(s.daireBasiAylikKurus).toBe(2000);
  });
  it("50 daire: 900 TL (kademe sınırı dahil)", () => expect(fiyatHesapla(50, AYLIK, "AYLIK").toplamKurus).toBe(90000));
  it("100 daire: 50x18 + 50x15,30 = 1.665 TL", () => {
    const s = fiyatHesapla(100, AYLIK, "AYLIK");
    expect(s.toplamKurus).toBe(166500);
    expect(s.tabanUygulandi).toBe(false);
    expect(s.daireBasiAylikKurus).toBe(1665);
  });
  it("250 daire: 50x18 + 150x15,30 + 50x13,50 = 3.870 TL", () => expect(fiyatHesapla(250, AYLIK, "AYLIK").toplamKurus).toBe(387000));
  it("201. daire %25 indirimli başlar", () => expect(fiyatHesapla(201, AYLIK, "AYLIK").toplamKurus - fiyatHesapla(200, AYLIK, "AYLIK").toplamKurus).toBe(1350));
  it("yıllık: toplam 10 aylık, aylık eşdeğer /12 (100 daire = 1.387,50 -> 1.388 TL)", () => {
    const s = fiyatHesapla(100, YILLIK, "YILLIK");
    expect(s.toplamKurus).toBe(1665000);
    expect(s.aylikEsdegerKurus).toBe(138750);
  });
  it("0 daire = 0; kademesiz satır tam fiyat", () => {
    expect(fiyatHesapla(0, AYLIK, "AYLIK").toplamKurus).toBe(0);
    expect(fiyatHesapla(100, { ...AYLIK, kademe: [] }, "AYLIK").toplamKurus).toBe(180000);
  });
  it("kuruş yuvarlama ROUND_HALF_UP", () => {
    // 1 daire x 1001 kuruş, %15 indirim kademesi: 850,85 -> 851 (taban 0)
    expect(fiyatHesapla(1, { daireBasiKurus: 1001, tabanKurus: 0, kademe: [{ ustDaire: null, indirimYuzde: 15 }] }, "AYLIK").toplamKurus).toBe(851);
  });
  it("bozuk kademeJson kademesiz sayılır", () => expect(kademeCoz("{bozuk")).toEqual([]));
});

describe("kdvHesapla", () => {
  it("600 TL + %20 = 120 TL KDV, 720 TL dahil", () => expect(kdvHesapla(60000, 20)).toEqual({ kdvKurus: 12000, kdvDahilKurus: 72000 }));
  it("kuruşa ROUND_HALF_UP: 1.665,05 TL %20 = 333,01 TL", () => expect(kdvHesapla(166505, 20).kdvKurus).toBe(33301));
  it("0 -> 0", () => expect(kdvHesapla(0, 20)).toEqual({ kdvKurus: 0, kdvDahilKurus: 0 }));
});
