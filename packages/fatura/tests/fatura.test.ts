import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ayEkle, dagitimOnizle, faturaAiIstegiOlustur, faturaDogrula, faturaOku, faturaYanitiDogrula, gorselHash,
  type FaturaTaslagi, type FaturaGorseli,
} from "../src/index.js";

const klasor = join(dirname(fileURLToPath(import.meta.url)), "../../../demo-dosyalar/faturalar");
const yukle = (ad: string): FaturaGorseli => ({ ad, icerik: new Uint8Array(readFileSync(join(klasor, ad))), mime: "image/svg+xml" });

const temel = (): FaturaTaslagi => ({
  tedarikci: "Örnek Enerji A.Ş.", faturaTuru: "ELEKTRIK", donemBaslangic: "2026-10-01", donemBitis: "2026-10-31",
  sonOdemeTarihi: "2026-11-15", tutarKurus: 487235, aboneNo: "1000-2345-67", alanGuven: {}, uyarilar: [],
});
const kodlar = (f: FaturaTaslagi, m = []) => faturaDogrula(f, m).map((u) => u.kod);

describe("demo cevapları", () => {
  it("elektrik: 5 alan doğru, uyarı yok", async () => {
    const s = await faturaOku(yukle("elektrik-ortak-alan.svg"), { demoMode: true });
    expect(s).toMatchObject({ tedarikci: "Örnek Enerji A.Ş.", faturaTuru: "ELEKTRIK", donemBaslangic: "2026-10-01", donemBitis: "2026-10-31", sonOdemeTarihi: "2026-11-15", tutarKurus: 487235 });
    expect(s.uyarilar).toEqual([]);
  });
  it("su", async () => {
    const s = await faturaOku(yukle("su.svg"), { demoMode: true });
    expect(s).toMatchObject({ faturaTuru: "SU", tutarKurus: 1864090, donemBaslangic: "2026-10-05", donemBitis: "2026-11-04", sonOdemeTarihi: "2026-11-20" });
    expect(s.uyarilar).toEqual([]);
  });
  it("asansör: DIGER, düşük güven uyarıları + AI notu", async () => {
    const s = await faturaOku(yukle("asansor-bakim.svg"), { demoMode: true });
    expect(s).toMatchObject({ faturaTuru: "DIGER", tutarKurus: 325000 });
    expect(s.uyarilar.filter((u) => u.kod === "DUSUK_GUVEN").map((u) => u.alan).sort()).toEqual(["aboneNo", "faturaTuru"]);
    expect(s.uyarilar.some((u) => u.kod === "AI_NOTU")).toBe(true);
  });
  it("hash kaydı: SVG değişirse demo cevabı sessizce kaymasın (hash ile bulunur)", async () => {
    const g = yukle("su.svg");
    const s = await faturaOku({ ...g, ad: "yeniden-adlandirilmis.jpg" }, { demoMode: true });
    expect(gorselHash(g)).toHaveLength(64);
    expect(s.tutarKurus).toBe(1864090);
  });
  it("yalnız dosya adıyla da bulunur", async () => {
    const s = await faturaOku({ ad: "C:\\x\\Su.SVG", icerik: new Uint8Array([1]) }, { demoMode: true });
    expect(s.tutarKurus).toBe(1864090);
  });
  it("bilinmeyen görsel: okunamadı, patlamaz", async () => {
    const s = await faturaOku({ ad: "rastgele.png", icerik: new Uint8Array([1, 2, 3]) }, { demoMode: true });
    expect(s.tutarKurus).toBeNull();
    expect(s.tedarikci).toBeNull();
    expect(s.uyarilar.map((u) => u.kod)).toEqual(["OKUNAMADI"]);
    const bos = await faturaOku({ ad: "", icerik: new Uint8Array() }, { demoMode: true });
    expect(bos.uyarilar[0]?.kod).toBe("OKUNAMADI");
  });
  it("mükerrer: aynı faturayı ikinci kez okuyunca uyarır", async () => {
    const s = await faturaOku(yukle("su.svg"), { demoMode: true, mevcutFaturalar: [{ aboneNo: "7700123456", donemBaslangic: "2026-10-05", donemBitis: "2026-11-04" }] });
    expect(s.uyarilar.map((u) => u.kod)).toContain("MUKERRER");
  });
});

describe("doğrulama kuralları", () => {
  it("temiz fatura uyarısız", () => expect(kodlar(temel())).toEqual([]));
  it("tutar sıfır / negatif / null", () => {
    expect(kodlar({ ...temel(), tutarKurus: 0 })).toEqual(["TUTAR_GECERSIZ"]);
    expect(kodlar({ ...temel(), tutarKurus: -5 })).toEqual(["TUTAR_GECERSIZ"]);
    expect(kodlar({ ...temel(), tutarKurus: 12.5 })).toEqual(["TUTAR_GECERSIZ"]);
    expect(kodlar({ ...temel(), tutarKurus: null })).toEqual(["EKSIK_ALAN"]);
  });
  it("1 kuruş geçerli", () => expect(kodlar({ ...temel(), tutarKurus: 1 })).toEqual([]));
  it("son ödeme dönem bitişinden önce -> HATA; eşit geçerli", () => {
    const u = faturaDogrula({ ...temel(), sonOdemeTarihi: "2026-10-30" });
    expect(u).toMatchObject([{ kod: "SON_ODEME_ERKEN", seviye: "HATA" }]);
    expect(kodlar({ ...temel(), sonOdemeTarihi: "2026-10-31" })).toEqual([]);
  });
  it("dönem 3 ay sınırı (ay sonu/şubat)", () => {
    expect(kodlar({ ...temel(), donemBaslangic: "2026-08-01", donemBitis: "2026-11-01", sonOdemeTarihi: "2026-12-01" })).toEqual([]);
    expect(kodlar({ ...temel(), donemBaslangic: "2026-08-01", donemBitis: "2026-11-02", sonOdemeTarihi: "2026-12-01" })).toEqual(["DONEM_UZUN"]);
    expect(kodlar({ ...temel(), donemBaslangic: "2026-11-30", donemBitis: "2027-02-28", sonOdemeTarihi: "2027-03-10" })).toEqual([]);
    expect(kodlar({ ...temel(), donemBaslangic: "2026-11-30", donemBitis: "2027-03-01", sonOdemeTarihi: "2027-03-10" })).toEqual(["DONEM_UZUN"]);
    expect(ayEkle("2026-12-31", 2)).toBe("2027-02-28");
    expect(ayEkle("2027-11-30", 3)).toBe("2028-02-29");
  });
  it("dönem ters / geçersiz tarih / eksik", () => {
    expect(kodlar({ ...temel(), donemBaslangic: "2026-10-31", donemBitis: "2026-10-01" })).toContain("DONEM_GECERSIZ");
    expect(kodlar({ ...temel(), donemBitis: "2026-02-30" })).toContain("DONEM_GECERSIZ");
    expect(kodlar({ ...temel(), donemBaslangic: null })).toContain("EKSIK_ALAN");
  });
  it("mükerrer: aynı abone+dönem; farklı dönem/abone değil; abonesiz tedarikçiyle", () => {
    const m = { aboneNo: "1000 2345 67", donemBaslangic: "2026-10-01", donemBitis: "2026-10-31" };
    expect(kodlar(temel(), [m] as never)).toEqual(["MUKERRER"]);
    expect(kodlar(temel(), [{ ...m, donemBaslangic: "2026-09-01", donemBitis: "2026-09-30" }] as never)).toEqual([]);
    expect(kodlar(temel(), [{ ...m, aboneNo: "999" }] as never)).toEqual([]);
    expect(kodlar({ ...temel(), aboneNo: null }, [{ tedarikci: "örnek enerji a.ş.", donemBaslangic: "2026-10-01", donemBitis: "2026-10-31" }] as never)).toEqual(["MUKERRER"]);
  });
  it("düşük güven: 79 uyarır, 80 uyarmaz; okunmayan (null) alan için ayrıca DUSUK_GUVEN yok", () => {
    const u = faturaDogrula({ ...temel(), alanGuven: { tutar: 79, tedarikci: 80, aboneNo: 10 } });
    expect(u.map((x) => x.alan).sort()).toEqual(["aboneNo", "tutar"]);
    expect(kodlar({ ...temel(), aboneNo: null, alanGuven: { aboneNo: 10 } })).toEqual([]);
  });
});

describe("Claude yanıt doğrulama ve istek", () => {
  const gecerli = {
    tedarikci: "Örnek Su", faturaTuru: "SU", donemBaslangic: "2026-10-01", donemBitis: "2026-10-31",
    sonOdemeTarihi: "2026-11-10", tutar: "1234.56", aboneNo: "A1", alanGuven: { tutar: 95.4, tedarikci: 120 }, notlar: ["x"],
  };
  it("geçerli yanıt: tutar kuruş Int, güven kırpılır", () => {
    const { taslak, notlar } = faturaYanitiDogrula(gecerli);
    expect(taslak.tutarKurus).toBe(123456);
    expect(taslak.alanGuven).toEqual({ tutar: 95, tedarikci: 100 });
    expect(notlar).toEqual(["x"]);
  });
  it("tutar virgül ve tek ondalık; 0.1+0.2 tipi float yok", () => {
    expect(faturaYanitiDogrula({ ...gecerli, tutar: "1234,5" }).taslak.tutarKurus).toBe(123450);
    expect(faturaYanitiDogrula({ ...gecerli, tutar: "0.30" }).taslak.tutarKurus).toBe(30);
  });
  it("geçersiz yanıtlar reddedilir", () => {
    for (const k of [null, [], "x", { ...gecerli, tutar: 12.5 }, { ...gecerli, tutar: "12.345" }, { ...gecerli, faturaTuru: "GAZ" },
      { ...gecerli, donemBitis: "2026-13-01" }, { ...gecerli, alanGuven: { tutar: "yüksek" } }]) {
      expect(() => faturaYanitiDogrula(k)).toThrow();
    }
  });
  it("gerçek mod: istemci yanıtı işlenir; model ayardan gelir; bozuk yanıt okunamadı döner", async () => {
    let gorulen: unknown;
    const s = await faturaOku(yukle("su.svg"), { demoMode: false, model: "ayar-model", istemci: async (i) => { gorulen = i; return gecerli; } });
    expect(s.tutarKurus).toBe(123456);
    expect((gorulen as { model: string }).model).toBe("ayar-model");
    const bozuk = await faturaOku(yukle("su.svg"), { demoMode: false, model: "m", istemci: async () => ({ tutar: 5 }) });
    expect(bozuk.uyarilar[0]?.kod).toBe("OKUNAMADI");
  });
  it("gerçek mod: istemci/model yoksa fırlatır", async () => {
    await expect(faturaOku(yukle("su.svg"), { demoMode: false })).rejects.toThrow();
    await expect(faturaOku(yukle("su.svg"), { demoMode: false, istemci: async () => ({}) })).rejects.toThrow();
  });
  it("istek: görsel base64, PDF document, model zorunlu", () => {
    const i = faturaAiIstegiOlustur(yukle("su.svg"), { model: "m" });
    expect(i.messages[0]?.content.map((c) => c.type)).toEqual(["image", "text"]);
    const p = faturaAiIstegiOlustur({ ad: "a.pdf", icerik: new Uint8Array([1]), mime: "application/pdf" }, { model: "m" });
    expect(p.messages[0]?.content[0]?.type).toBe("document");
    expect(() => faturaAiIstegiOlustur(yukle("su.svg"), { model: "" })).toThrow();
  });
});

describe("dağıtım önizleme", () => {
  const daireler = Array.from({ length: 48 }, (_, i) => ({ id: `d${i + 1}`, kod: `A-${i + 1}`, arsaPayi: 20 + (i % 7) * 3 + (i % 5) }));
  for (const anahtar of ["ESIT", "ARSA_PAYI"] as const) {
    it(`48 daire, 12.345,67 TL, ${anahtar}: toplam birebir`, () => {
      const o = dagitimOnizle({ tutarKurus: 1234567 }, daireler, anahtar);
      expect(o.satirlar).toHaveLength(48);
      expect(o.satirlar.reduce((s, r) => s + r.payKurus, 0)).toBe(1234567);
      expect(o.toplamKurus).toBe(1234567);
      expect(o.ozet.minKurus).toBeLessThanOrEqual(o.ozet.ortalamaKurus);
      expect(o.ozet.maxKurus).toBeGreaterThanOrEqual(o.ozet.ortalamaKurus);
      expect(o.satirlar.every((r) => Number.isInteger(r.payKurus) && r.payKurus >= 0)).toBe(true);
    });
  }
  it("ESIT: 1234567/48 = 25720,14 -> paylar yalnız 25720 ve 25721 kuruş", () => {
    const o = dagitimOnizle({ tutarKurus: 1234567 }, daireler, "ESIT");
    expect(new Set(o.satirlar.map((r) => r.payKurus))).toEqual(new Set([25720, 25721]));
    expect(o.ozet).toMatchObject({ minKurus: 25720, maxKurus: 25721, ortalamaKurus: 25720, dahilSayisi: 48, muafSayisi: 0 });
  });
  it("ARSA_PAYI büyük pay daha çok öder", () => {
    const o = dagitimOnizle({ tutarKurus: 1000000 }, [{ id: "a", arsaPayi: 10 }, { id: "b", arsaPayi: 30 }], "ARSA_PAYI");
    expect(o.satirlar.map((r) => r.payKurus)).toEqual([250000, 750000]);
  });
  it("muaf daire 0 öder, toplam yine tutar; özet muafı dışlar", () => {
    const o = dagitimOnizle({ tutarKurus: 10000 }, daireler.slice(0, 3), "ESIT", ["d2"]);
    expect(o.satirlar.map((r) => r.payKurus)).toEqual([5000, 0, 5000]);
    expect(o.ozet).toMatchObject({ dahilSayisi: 2, muafSayisi: 1, minKurus: 5000 });
  });
  it("sıfır tutar; 1 kuruş 3 daireye; kimse dahil değilse hata", () => {
    expect(dagitimOnizle({ tutarKurus: 0 }, daireler.slice(0, 3), "ESIT").toplamKurus).toBe(0);
    const o = dagitimOnizle({ tutarKurus: 1 }, daireler.slice(0, 3), "ESIT");
    expect(o.satirlar.map((r) => r.payKurus)).toEqual([1, 0, 0]); // eşit kesirde yalnız daire sırası (KR-10, ONAY-07/17; Q-1 ONAY-18 (2026-12-04) onaylı varsayılan)
    expect(() => dagitimOnizle({ tutarKurus: 100 }, daireler.slice(0, 2), "ESIT", ["d1", "d2"])).toThrow();
  });
  it("demo faturaları 48 daireye tam dağılır", async () => {
    for (const ad of ["elektrik-ortak-alan.svg", "su.svg", "asansor-bakim.svg"]) {
      const s = await faturaOku(yukle(ad), { demoMode: true });
      for (const a of ["ESIT", "ARSA_PAYI"] as const) expect(dagitimOnizle({ tutarKurus: s.tutarKurus! }, daireler, a).toplamKurus).toBe(s.tutarKurus);
    }
  });
});
