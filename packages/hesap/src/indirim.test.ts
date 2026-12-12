import { describe, expect, it } from "vitest";
import { fiyatHesapla, kademeCoz } from "./fiyat";
import { indirimUygula } from "./indirim";

const AYLIK = { daireBasiKurus: 1800, tabanKurus: 60000, kademe: kademeCoz('[{"ustDaire":50,"indirimYuzde":0},{"ustDaire":200,"indirimYuzde":15},{"ustDaire":null,"indirimYuzde":25}]') };

describe("indirimUygula", () => {
  it("indirim yok: net = liste", () => expect(indirimUygula(60000, null)).toEqual({ listeKurus: 60000, indirimKurus: 0, netKurus: 60000 }));
  it("yüzde %10: 1.665 TL -> 166,50 TL indirim", () => expect(indirimUygula(166500, { tur: "YUZDE", yuzdeBp: 1000 })).toEqual({ listeKurus: 166500, indirimKurus: 16650, netKurus: 149850 }));
  it("yüzde kuruş yuvarlama ROUND_HALF_UP: 1001 x %0,05 = 0,5005 -> 1 kuruş; 999 x %0,05 = 0,4995 -> 0", () => {
    expect(indirimUygula(1001, { tur: "YUZDE", yuzdeBp: 5 }).indirimKurus).toBe(1);
    expect(indirimUygula(999, { tur: "YUZDE", yuzdeBp: 5 }).indirimKurus).toBe(0);
    expect(indirimUygula(1005, { tur: "YUZDE", yuzdeBp: 5000 }).indirimKurus).toBe(503); // 502,5 -> 503
  });
  it("yüzde 0 ve %100", () => {
    expect(indirimUygula(60000, { tur: "YUZDE", yuzdeBp: 0 }).netKurus).toBe(60000);
    expect(indirimUygula(60000, { tur: "YUZDE", yuzdeBp: 10000 }).netKurus).toBe(0);
  });
  it("sabit tutar düşer; liste fiyatını aşarsa net 0 (negatif olamaz)", () => {
    expect(indirimUygula(60000, { tur: "SABIT", sabitKurus: 10000 }).netKurus).toBe(50000);
    expect(indirimUygula(60000, { tur: "SABIT", sabitKurus: 60000 }).netKurus).toBe(0);
    const r = indirimUygula(60000, { tur: "SABIT", sabitKurus: 90000 });
    expect(r.netKurus).toBe(0); expect(r.indirimKurus).toBe(60000);
  });
  it("taban önce uygulanır: 16 daire taban 600 TL, %10 indirim -> 540 TL (tabanın altı olabilir)", () => {
    const liste = fiyatHesapla(16, AYLIK, "AYLIK");
    expect(liste.toplamKurus).toBe(60000); expect(liste.tabanUygulandi).toBe(true);
    expect(indirimUygula(liste.toplamKurus, { tur: "YUZDE", yuzdeBp: 1000 }).netKurus).toBe(54000);
  });
  it("sıfır liste (0 daire): net 0", () => expect(indirimUygula(0, { tur: "SABIT", sabitKurus: 500 }).netKurus).toBe(0));
  it("sonuç hep tamsayı", () => expect(Number.isInteger(indirimUygula(12345, { tur: "YUZDE", yuzdeBp: 3333 }).netKurus)).toBe(true));
});
