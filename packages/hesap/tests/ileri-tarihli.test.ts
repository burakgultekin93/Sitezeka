// F-1 İleri tarihli borç kabul kriterleri (docs/spec/ileri-tarihli-borc.md §6). Tutarlar tamsayı kuruş.
import { describe, expect, it } from "vitest";
import { bakiyeHesapla, ileriTarihliBorc, odemePlani, ILERI_BOS_MESAJ, type IleriKalem } from "../src";

const BUGUN = "2026-12-04";
const k = (o: Partial<IleriKalem> & { id: string; vade: string; tutarKurus: number }): IleriKalem => ({
  daireId: "B-7", kalem: "AIDAT", donem: o.vade.slice(0, 7), kalanKurus: o.tutarKurus, kaynak: "TAHAKKUK", ...o,
});
/** 6 taksitli 3.000,00 demirbaş: 500,00 x 6, vade her ayın 5'i, Aralık'tan başlar. */
const taksitler = (daireId: string, odenen = 0): IleriKalem[] =>
  ["2026-12-05", "2027-01-05", "2027-02-05", "2027-03-05", "2027-04-05", "2027-05-05"].map((vade, i) =>
    k({ id: `${daireId}-t${i + 1}`, daireId, kalem: "DEMIRBAS", vade, tutarKurus: 50000, kalanKurus: i < odenen ? 0 : 50000, ad: "Asansör yenileme", taksitNo: i + 1, taksitSayisi: 6, kararNo: "2026/9" }));

describe("F-1 ileri tarihli tanım (KK-1)", () => {
  it("vade 12-05 listede; vade 12-04 (vade günü) listede YOK", () => {
    const r = ileriTarihliBorc([k({ id: "a", vade: "2026-12-05", tutarKurus: 1000 }), k({ id: "b", vade: "2026-12-04", tutarKurus: 2000 }), k({ id: "c", vade: "2026-12-03", tutarKurus: 4000 })], BUGUN);
    expect(r.satirlar.map((s) => s.id)).toEqual(["a"]);
    expect(r.genelToplamKurus).toBe(1000);
  });
  it("kalan anapara 0 ise satır yok; boş durum mesajı", () => {
    const r = ileriTarihliBorc([k({ id: "a", vade: "2026-12-05", tutarKurus: 1000, kalanKurus: 0 })], BUGUN);
    expect(r.bos).toBe(true); expect(r.bosMesaj).toBe(ILERI_BOS_MESAJ);
    expect(r.genelToplamKurus).toBe(0); expect(r.aylar).toEqual([]); expect(r.matris).toEqual([]);
    expect(ileriTarihliBorc([], BUGUN).bos).toBe(true);
  });
  it("bitiş filtresi varsayılan +6 ay; sınır dahil, sonrası dışarıda (ay sonu/şubat)", () => {
    const r = ileriTarihliBorc([k({ id: "a", vade: "2027-06-04", tutarKurus: 1 }), k({ id: "b", vade: "2027-06-05", tutarKurus: 1 })], BUGUN);
    expect(r.bitis).toBe("2027-06-04"); expect(r.satirlar.map((s) => s.id)).toEqual(["a"]);
    expect(ileriTarihliBorc([], "2026-08-31").bitis).toBe("2027-02-28");
  });
  it("geçersiz kuruş (ondalık) reddedilir", () => {
    expect(() => ileriTarihliBorc([k({ id: "a", vade: "2026-12-05", tutarKurus: 10.5 })], BUGUN)).toThrow();
  });
});

describe("F-1 tazminat vadeden önce 0 (KK-2; KR-04/12/14)", () => {
  it("satır tazminatı 0; motor da vadeden önce tazminat işletmez", () => {
    const r = ileriTarihliBorc([k({ id: "a", vade: "2026-12-05", tutarKurus: 100000 })], BUGUN);
    expect(r.satirlar[0]!.tazminatKurus).toBe(0);
    const m = bakiyeHesapla([{ id: "a", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-12-05" }], [], BUGUN);
    expect(m.tazminatKalanToplamKurus).toBe(0);
    expect(m.borcBakiyesiKurus).toBe(100000);
  });
  it("vade 12-05, hesap 12-06: gün 1, tam ay 0; vadeden 1 tam ay sonra (01-05) tazminat başlar", () => {
    const b = [{ id: "a", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-12-05" }];
    const bir = bakiyeHesapla(b, [], "2026-12-06");
    const ay = bakiyeHesapla(b, [], "2027-01-05");
    expect(bir.tazminatKalanToplamKurus).toBeLessThanOrEqual(ay.tazminatKalanToplamKurus);
    expect(ay.tazminatKalanToplamKurus).toBeGreaterThan(0);
    // vade günü ve öncesi: 0
    expect(bakiyeHesapla(b, [], "2026-12-05").tazminatKalanToplamKurus).toBe(0);
  });
});

describe("F-1 6 taksitli demirbaş (KK-3)", () => {
  it("3.000,00 (500,00 x 6): daire toplamı 3.000,00; 6 satır", () => {
    const r = ileriTarihliBorc(taksitler("B-7"), BUGUN);
    expect(r.satirlar).toHaveLength(6);
    expect(r.genelToplamKurus).toBe(300000);
    expect(odemePlani(r, "B-7").toplamKurus).toBe(300000);
  });
  it("ilk taksit ödenmiş: planda 5 satır, 2.500,00; taksit numaraları 2..6 ve kaynak metni", () => {
    const r = ileriTarihliBorc(taksitler("B-7", 1), BUGUN);
    const p = odemePlani(r, "B-7");
    expect(p.satirlar).toHaveLength(5); expect(p.toplamKurus).toBe(250000);
    expect(p.satirlar.map((s) => s.taksitNo)).toEqual([2, 3, 4, 5, 6]);
    expect(p.satirlar[0]!.kaynakMetni).toBe("Asansör yenileme 2/6");
    expect(p.satirlar[0]!.kararNo).toBe("2026/9");
    expect(p.not).toMatch(/bilgi amaçlı/i);
  });
  it("kısmi ödeme: kalan 123,45 yalnız kalan tutar toplanır (kuruş)", () => {
    const x = taksitler("B-7"); x[0] = { ...x[0]!, kalanKurus: 12345 };
    expect(ileriTarihliBorc(x, BUGUN).genelToplamKurus).toBe(12345 + 5 * 50000);
  });
  it("kuruş artığı taksitleri (333,34 + 333,33 + 333,33) toplamı 1.000,00", () => {
    const r = ileriTarihliBorc([33334, 33333, 33333].map((t, i) => k({ id: `x${i}`, vade: `2027-0${i + 1}-05`, tutarKurus: t })), BUGUN);
    expect(r.genelToplamKurus).toBe(100000);
  });
});

describe("F-1 matris toplamları (KK-4)", () => {
  const veri = [...taksitler("B-7"), ...taksitler("A-2", 2), k({ id: "tah", daireId: "A-10", vade: "2027-01-05", tutarKurus: 123456, kaynak: "TAHMIN", ad: "Ocak aidatı" })];
  it("satır toplamları = sütun toplamları = genel toplam; kesin ve tahmin ayrı", () => {
    const r = ileriTarihliBorc(veri, BUGUN);
    const satirT = r.matris.reduce((t, s) => t + s.toplamKurus, 0);
    const sutunT = Object.values(r.sutunToplamlari).reduce((t, h) => t + h.toplamKurus, 0);
    expect(satirT).toBe(r.genelToplamKurus); expect(sutunT).toBe(r.genelToplamKurus);
    expect(r.genelToplamKurus).toBe(300000 + 200000 + 123456);
    expect(r.tahminToplamKurus).toBe(123456); expect(r.kesinToplamKurus).toBe(500000);
    for (const s of r.matris) expect(Object.values(s.hucreler).reduce((t, h) => t + h.toplamKurus, 0)).toBe(s.toplamKurus);
    expect(r.aylar).toEqual(["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"]);
    expect(r.matris.map((s) => s.daireId)).toEqual(["A-2", "A-10", "B-7"]); // blok, sonra sayısal no
    expect(r.etkilenenDaireSayisi).toBe(3);
    expect(r.satirlar.find((s) => s.id === "tah")!.etiket).toBe("Tahmin");
  });
  it("vadesi en yakın 30 gün kartı: 2027-01-03 dahil, 01-04 dışarıda (bugün + 30)", () => {
    const r = ileriTarihliBorc([k({ id: "a", vade: "2027-01-03", tutarKurus: 100 }), k({ id: "b", vade: "2027-01-04", tutarKurus: 200 })], BUGUN);
    expect(r.yakin30GunKurus).toBe(100);
  });
  it("filtreler: blok, kalem, sorumlu, tahmin hariç", () => {
    expect(ileriTarihliBorc(veri, BUGUN, { blok: "A" }).etkilenenDaireSayisi).toBe(2);
    expect(ileriTarihliBorc(veri, BUGUN, { kalem: "AIDAT" }).genelToplamKurus).toBe(123456);
    expect(ileriTarihliBorc(veri, BUGUN, { tahminDahil: false }).tahminToplamKurus).toBe(0);
    expect(ileriTarihliBorc([k({ id: "a", vade: "2026-12-05", tutarKurus: 5, sorumlu: "KIRACI" })], BUGUN, { sorumlu: "MALIK" }).bos).toBe(true);
    expect(ileriTarihliBorc(veri, BUGUN, { bitis: "2027-01-31" }).aylar).toEqual(["2026-12", "2027-01"]);
  });
  it("ödeme planı başka daireyi içermez (sızıntı yok)", () => {
    const r = ileriTarihliBorc(veri, BUGUN);
    expect(odemePlani(r, "A-2").satirlar).toHaveLength(4);
    expect(odemePlani(r, "Z-9").satirlar).toEqual([]);
  });
});
