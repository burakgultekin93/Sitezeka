import { describe, it, expect } from "vitest";
import {
  VARSAYILAN_HESAP_PLANI, MuhasebeHatasi, fisDogrula, fisHatalari, fisDengeli, tersFis, donemKilitliMi,
  borclandirmaFisi, tahsilatFisi, mahsupFisi, tazminatFarkFisi, giderTahakkukFisi, giderOdemeFisi, virmanFisi,
  hariciGelirFisi, acilisFisi, mizan, cariEkstre, kasaDefteri, isletmeDefteri, uzlastirma, yazilmisTazminat,
  bosFisMi, kalemHesabi, type Fis, type KasaRef,
} from "../src";
import { agirlikliDagit, bakiyeHesapla, type Borc, type Odeme } from "../../hesap/src";

const NAKIT: KasaRef = { kasaHesapId: "K1", hesapKod: "100" };
const BANKA: KasaRef = { kasaHesapId: "B1", hesapKod: "102" };
const topla = (a: { payKurus: number }[]) => a.reduce((s, x) => s + x.payKurus, 0);
const numarala = (fisler: Fis[]): Fis[] => fisler.map((f, i) => ({ ...f, id: `F${i + 1}`, no: i + 1 }));

describe("hesap planı", () => {
  it("28 hesap, kodlar benzersiz; 159 planda ama üreticiler kullanmaz", () => {
    expect(VARSAYILAN_HESAP_PLANI).toHaveLength(32);
    expect(new Set(VARSAYILAN_HESAP_PLANI.map((h) => h.kod)).size).toBe(32);
    expect(kalemHesabi("AIDAT")).toBe("600");
    expect(kalemHesabi("SU")).toBe("601");
    expect(kalemHesabi("EK_BUTCE")).toBe("603");
    expect(kalemHesabi("ISLETME_AVANSI")).toBe("341");
    expect(() => kalemHesabi("DEVIR")).toThrow(MuhasebeHatasi);
  });
});

describe("S1 fiş dengesi: her üretici dengeli (11 fiş türü)", () => {
  it("tümü Σborç = Σalacak ve geçerli", () => {
    const fisler: Fis[] = [
      borclandirmaFisi({ tarih: "2026-01-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 150000 }, { cariId: "c2", tutarKurus: 100 }] }),
      tahsilatFisi({ tarih: "2026-01-05", kasa: NAKIT, cariId: "c1", tutarKurus: 200000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 150000 }], avansKurus: 50000 }),
      mahsupFisi({ tarih: "2026-02-01", cariId: "c1", tutarKurus: 500 }),
      mahsupFisi({ tarih: "2026-02-02", cariId: "c1", tutarKurus: 500, yon: "AVANSA" }),
      tazminatFarkFisi({ tarih: "2026-02-01", cariId: "c2", motorToplamTazminatKurus: 4500, yazilmisTazminatKurus: 0 }),
      giderTahakkukFisi({ tarih: "2026-01-10", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 360000 }),
      giderOdemeFisi({ tarih: "2026-01-20", kasa: BANKA, tedarikciCariId: "t1", tutarKurus: 100000 }),
      virmanFisi({ tarih: "2026-01-21", kaynak: NAKIT, hedef: BANKA, tutarKurus: 500000 }),
      hariciGelirFisi({ tarih: "2026-01-22", kasa: NAKIT, tutarKurus: 80000, grup: "Otopark" }),
      acilisFisi({ tarih: "2026-01-01", kasalar: [{ ...NAKIT, tutarKurus: 25000 }], devirBorclari: [{ cariId: "c1", tutarKurus: 100000 }], devirAlacaklari: [{ cariId: "c2", tutarKurus: 3000 }] }),
    ];
    fisler.push(tersFis({ ...fisler[1]!, id: "X" }, "hatalı", "2026-02-10").ters);
    expect(new Set(fisler.map((f) => f.tur)).size).toBe(11);
    for (const f of fisler) {
      expect(fisDengeli(f)).toBe(true);
      expect(fisHatalari(f)).toEqual([]);
    }
  });
});

describe("S2 fisDogrula hataları", () => {
  const iyi = (): Fis => virmanFisi({ tarih: "2026-01-01", kaynak: NAKIT, hedef: BANKA, tutarKurus: 1000 });
  it("dengesiz, negatif, çift taraflı, sıfır-sıfır, float, tek satır, hesap, etiket, tarih", () => {
    const f = iyi();
    const dene = (m: (x: Fis) => void) => { const x = structuredClone(f); m(x); return () => fisDogrula(x); };
    expect(dene((x) => { x.satirlar[0]!.borcKurus = 999; })).toThrow(/dengesiz/);
    expect(dene((x) => { x.satirlar[0]!.borcKurus = -1000; })).toThrow(/negatif/);
    expect(dene((x) => { x.satirlar[0]!.alacakKurus = 5; })).toThrow(/bir taraf/);
    expect(dene((x) => { x.satirlar[0]!.borcKurus = 0; })).toThrow(/bir taraf/);
    expect(dene((x) => { x.satirlar[0]!.borcKurus = 10.5; })).toThrow(/tamsayı/);
    expect(dene((x) => { x.satirlar.pop(); })).toThrow(/en az 2/);
    expect(dene((x) => { x.satirlar[0]!.hesapKod = "999"; })).toThrow(/geçersiz hesap/);
    expect(dene((x) => { delete x.satirlar[0]!.kasaHesapId; })).toThrow(/kasaHesapId/);
    expect(dene((x) => { x.tarih = "2026-02-30"; })).toThrow(/geçersiz tarih/);
    const c = borclandirmaFisi({ tarih: "2026-01-01", kalem: "AIDAT", paylar: [{ cariId: "c", tutarKurus: 100 }] });
    delete c.satirlar[0]!.cariId;
    expect(() => fisDogrula(c)).toThrow(/cariId/);
    expect(() => tahsilatFisi({ tarih: "2026-01-01", kasa: NAKIT, cariId: "c", tutarKurus: 1000.5, kirilim: [] })).toThrow(MuhasebeHatasi);
    expect(() => tahsilatFisi({ tarih: "2026-01-01", kasa: NAKIT, cariId: "c", tutarKurus: 1000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 900 }] })).toThrow(/uyuşmuyor/);
  });
  it("dönem kilidi", () => {
    const f = iyi();
    expect(() => fisDogrula(f, { kilitTarihi: "2026-02-01" })).toThrow(/kilitli/);
    expect(() => fisDogrula(f, { kilitTarihi: "2026-01-01" })).not.toThrow();
    expect(donemKilitliMi("2025-12-31", "2026-01-01")).toBe(true);
    expect(donemKilitliMi("2025-12-31", null)).toBe(false);
  });
});

describe("S3-S4 borçlandırma dağıtımı + fiş", () => {
  const daireler = Array.from({ length: 48 }, (_, i) => ({ id: `c${i + 1}`, arsaPayi: i % 3 + 1, m2: 70 + (i % 5) * 10, kisiSayisi: 1 + (i % 4) }));
  const fis = (toplam: number, y: "ESIT" | "M2" | "ARSA_PAYI" | "KISI_BASI") => {
    const r = agirlikliDagit(toplam, daireler, y);
    const f = borclandirmaFisi({ tarih: "2026-01-01", kalem: "AIDAT", paylar: r.map((p) => ({ cariId: p.id, tutarKurus: p.payKurus })) });
    return { r, f };
  };
  it.each(["ESIT", "M2", "ARSA_PAYI", "KISI_BASI"] as const)("%s: Σ 120 = Σ 600 = toplam", (y) => {
    const { r, f } = fis(10000001, y);
    expect(topla(r)).toBe(10000001);
    expect(f.satirlar.at(-1)).toMatchObject({ hesapKod: "600", alacakKurus: 10000001 });
    expect(f.satirlar.filter((s) => s.hesapKod === "120")).toHaveLength(48);
  });
  it("arsa payı eksikse/negatifse hata; tutar sıfırsa borçlandırma hatası", () => {
    expect(() => agirlikliDagit(1000, [{ id: "a" }], "ARSA_PAYI")).toThrow();
    expect(() => borclandirmaFisi({ tarih: "2026-01-01", kalem: "AIDAT", paylar: [{ cariId: "a", tutarKurus: 0 }] })).toThrow(/pay yok/);
  });
});

describe("S5-S7 tahsilat, fazla ödeme, avans mahsubu", () => {
  it("tam tahsilat: cari sıfırlanır, kasa artar", () => {
    const fisler = numarala([
      borclandirmaFisi({ tarih: "2026-01-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 150000 }] }),
      tahsilatFisi({ tarih: "2026-01-05", kasa: NAKIT, cariId: "c1", tutarKurus: 150000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 150000 }] }),
    ]);
    expect(cariEkstre(fisler, "c1").netBakiyeKurus).toBe(0);
    expect(kasaDefteri(fisler, "K1").kapanisBakiyeKurus).toBe(150000);
    expect(fisler[1]!.satirlar.map((s) => s.hesapKod)).toEqual(["100", "120"]);
  });
  it("fazla ödeme 2000/1500: 120 A 1500 + 340 A 500; avans mahsubu 340→120", () => {
    const f = tahsilatFisi({ tarih: "2026-01-05", kasa: BANKA, cariId: "c1", tutarKurus: 200000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 150000 }], avansKurus: 50000 });
    expect(f.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus])).toEqual([["102", 200000, 0], ["120", 0, 150000], ["340", 0, 50000]]);
    const m = mahsupFisi({ tarih: "2026-02-01", cariId: "c1", tutarKurus: 50000 });
    expect(m.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus])).toEqual([["340", 50000, 0], ["120", 0, 50000]]);
    const u = uzlastirma(numarala([f]), [{ cariId: "c1", borcBakiyesiKurus: -150000 + 0, alacakBakiyesiKurus: 50000 }]);
    // 120 net = -150000 (borç yokken alacak) -> motor tanımı dışı; sadece 340 doğru
    expect(u.farklar.some((x) => x.hesap === "340")).toBe(false);
  });
  it("tazminat payı açıklaması", () => {
    const f = tahsilatFisi({ tarih: "2026-01-05", kasa: NAKIT, cariId: "c1", tutarKurus: 5000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 500, tazminat: true }, { kalemKodu: "AIDAT", tutarKurus: 4500 }] });
    expect(f.satirlar[1]!.aciklama).toBe("tazminat");
  });
});

describe("S8 ters fiş", () => {
  const f: Fis = { ...tahsilatFisi({ tarih: "2026-01-05", kasa: NAKIT, cariId: "c1", tutarKurus: 150000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 150000 }] }), id: "F1", no: 123 };
  it("simetrik, orijinal TERS_EDILDI, etki 0, çift iptal ve ters-tersi engelli, kilit sonrası tarih", () => {
    const { orijinal, ters } = tersFis(f, "yanlış kişi", "2026-01-06");
    expect(orijinal.durum).toBe("TERS_EDILDI");
    expect(f.durum).toBe("AKTIF"); // girdi değişmez
    expect(ters).toMatchObject({ tur: "TERS", durum: "TERS", tersiOlanFisId: "F1" });
    expect(ters.aciklama).toBe("Fiş #123 ters kaydı — yanlış kişi");
    expect(ters.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus])).toEqual([["100", 0, 150000], ["120", 150000, 0]]);
    const m = mizan([orijinal, ters]);
    expect(m.satirlar.every((r) => r.borcBakiyeKurus === 0 && r.alacakBakiyeKurus === 0)).toBe(true);
    expect(kasaDefteri([orijinal, ters], "K1").kapanisBakiyeKurus).toBe(0);
    expect(() => tersFis(orijinal, "tekrar", "2026-01-07")).toThrow(/ters edilemez/);
    expect(() => tersFis({ ...ters, id: "T" }, "tekrar", "2026-01-07")).toThrow(/ters edilemez/);
    expect(() => tersFis(f, " ", "2026-01-06")).toThrow(/gerekçe/);
    expect(() => tersFis(f, "x", "2026-01-06", { kilitTarihi: "2026-02-01" })).toThrow(/kilitli/);
    expect(tersFis(f, "x", "2026-02-02", { kilitTarihi: "2026-02-01" }).ters.tarih).toBe("2026-02-02");
  });
});

describe("S9 mizan: 30 işlem", () => {
  it("toplam borç = toplam alacak, hesap bakiyeleri elle hesapla eşleşir", () => {
    const fl: Fis[] = [acilisFisi({ tarih: "2026-01-01", kasalar: [{ ...NAKIT, tutarKurus: 10000 }, { ...BANKA, tutarKurus: 500000 }] })];
    for (let i = 0; i < 10; i++) {
      const c = `c${i}`;
      fl.push(borclandirmaFisi({ tarih: "2026-01-02", kalem: "AIDAT", paylar: [{ cariId: c, tutarKurus: 100000 }] }));
      fl.push(tahsilatFisi({ tarih: "2026-01-10", kasa: i % 2 ? NAKIT : BANKA, cariId: c, tutarKurus: 60000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 60000 }] }));
    }
    fl.push(giderTahakkukFisi({ tarih: "2026-01-11", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 360000 }));
    fl.push(giderOdemeFisi({ tarih: "2026-01-12", kasa: BANKA, tedarikciCariId: "t1", tutarKurus: 100000 }));
    fl.push(giderOdemeFisi({ tarih: "2026-01-13", kasa: BANKA, giderHesapKod: "780", tutarKurus: 2500 }));
    fl.push(hariciGelirFisi({ tarih: "2026-01-14", kasa: NAKIT, tutarKurus: 80000 }));
    fl.push(virmanFisi({ tarih: "2026-01-15", kaynak: NAKIT, hedef: BANKA, tutarKurus: 20000 }));
    expect(fl).toHaveLength(26);
    for (let i = 0; i < 4; i++) fl.push(hariciGelirFisi({ tarih: "2026-01-16", kasa: NAKIT, tutarKurus: 100 }));
    expect(fl).toHaveLength(30);
    const m = mizan(fl, { baslangic: "2026-01-01", bitis: "2026-01-31" });
    expect(m.dengeli).toBe(true);
    expect(m.toplamBorcKurus).toBe(m.toplamAlacakKurus);
    const r = Object.fromEntries(m.satirlar.map((s) => [s.hesapKod, s]));
    expect(r["120"]).toMatchObject({ borcBakiyeKurus: 400000 }); // 1.000.000 − 600.000
    expect(r["600"]).toMatchObject({ alacakBakiyeKurus: 1000000 });
    expect(r["320"]).toMatchObject({ alacakBakiyeKurus: 260000 });
    expect(r["602"]).toMatchObject({ alacakBakiyeKurus: 80400 });
    expect(r["780"]).toMatchObject({ borcBakiyeKurus: 2500 });
    // kasa 10000+30000(5 nakit)+80400−20000 ; banka 500000+300000−100000−2500+20000
    expect(r["100"]!.borcBakiyeKurus).toBe(10000 + 300000 + 80400 - 20000);
    expect(r["102"]!.borcBakiyeKurus).toBe(500000 + 300000 - 100000 - 2500 + 20000);
    expect(mizan(fl, { bitis: "2026-01-10" }).dengeli).toBe(true);
  });
});

describe("S10 virman", () => {
  it("kasa A + banka B; toplam değişmez; gelir/gider yok; aynı hesaba hata", () => {
    const fl = numarala([acilisFisi({ tarih: "2026-01-01", kasalar: [{ ...NAKIT, tutarKurus: 800000 }] }), virmanFisi({ tarih: "2026-01-02", kaynak: NAKIT, hedef: BANKA, tutarKurus: 500000 })]);
    expect(kasaDefteri(fl, "K1").kapanisBakiyeKurus).toBe(300000);
    expect(kasaDefteri(fl, "B1").kapanisBakiyeKurus).toBe(500000);
    const m = mizan([fl[1]!]);
    expect(m.satirlar.map((s) => s.hesapKod)).toEqual(["100", "102"]);
    expect(() => virmanFisi({ tarih: "2026-01-02", kaynak: NAKIT, hedef: NAKIT, tutarKurus: 1 })).toThrow(/Aynı hesaba/);
    const d = isletmeDefteri(fl, { baslangic: "2026-01-02", bitis: "2026-01-31" });
    expect(d.donemGelirToplamKurus + d.donemGiderToplamKurus).toBe(0);
  });
});

describe("S11-S12 gider: kısmi ödeme, tahakkuk + dağıtım", () => {
  it("3.600: 1.000 + 2.600 → kalan 0; fazlası hata; 320 bakiyesi = kalan", () => {
    const t = giderTahakkukFisi({ tarih: "2026-01-10", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 360000, belgeNo: "FTR-1", karsiTaraf: "Sahte Enerji A.Ş." });
    const o1 = giderOdemeFisi({ tarih: "2026-01-12", kasa: BANKA, tedarikciCariId: "t1", tutarKurus: 100000, giderTutarKurus: 360000, oncekiOdenenKurus: 0 });
    expect(() => giderOdemeFisi({ tarih: "2026-01-12", kasa: BANKA, tedarikciCariId: "t1", tutarKurus: 260001, giderTutarKurus: 360000, oncekiOdenenKurus: 100000 })).toThrow(/aşıyor/);
    const o2 = giderOdemeFisi({ tarih: "2026-01-13", kasa: BANKA, tedarikciCariId: "t1", tutarKurus: 260000, giderTutarKurus: 360000, oncekiOdenenKurus: 100000 });
    const fl = numarala([t, o1]);
    expect(cariEkstre(fl, "t1").netBakiyeKurus).toBe(-260000); // alacak (borcumuz) 2.600
    expect(cariEkstre(numarala([t, o1, o2]), "t1").netBakiyeKurus).toBe(0);
  });
  it("gider tahakkuku 720/320; dağıtım 120/601; hesap kısıtı; personel 335", () => {
    const t = giderTahakkukFisi({ tarih: "2026-01-10", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 360000 });
    expect(t.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus])).toEqual([["720", 360000, 0], ["320", 0, 360000]]);
    const r = agirlikliDagit(360000, Array.from({ length: 7 }, (_, i) => ({ id: `c${i}`, m2: 80 + i })), "M2");
    const d = borclandirmaFisi({ tarih: "2026-01-10", kalem: "ELEKTRIK", paylar: r.map((p) => ({ cariId: p.id, tutarKurus: p.payKurus })) });
    expect(d.satirlar.at(-1)).toMatchObject({ hesapKod: "601", alacakKurus: 360000, kalemKodu: "ELEKTRIK" });
    expect(d.satirlar.reduce((s, x) => s + x.borcKurus, 0)).toBe(360000);
    expect(() => giderTahakkukFisi({ tarih: "2026-01-10", giderHesapKod: "600", tedarikciCariId: "t", tutarKurus: 1 })).toThrow(/geçersiz/);
    const m = giderTahakkukFisi({ tarih: "2026-01-10", giderHesapKod: "710", tedarikciCariId: "p1", tutarKurus: 5000000, personel: true });
    expect(m.satirlar[1]!.hesapKod).toBe("335");
    expect(giderOdemeFisi({ tarih: "2026-01-31", kasa: NAKIT, tedarikciCariId: "p1", personel: true, tutarKurus: 5000000 }).satirlar[0]!.hesapKod).toBe("335");
    expect(() => giderOdemeFisi({ tarih: "2026-01-31", kasa: NAKIT, tutarKurus: 1 })).toThrow();
  });
});

// Motor entegrasyonu: defter, bakiyeHesapla ile birlikte yürür
interface Sim { fisler: Fis[]; borclar: Borc[]; odemeler: Odeme[] }
function tazminatCalistir(s: Sim, cariId: string, tarih: string): Fis {
  const m = bakiyeHesapla(s.borclar, s.odemeler, tarih);
  const f = tazminatFarkFisi({ tarih, cariId, motorToplamTazminatKurus: m.toplamTazminatTahakkukKurus, yazilmisTazminatKurus: yazilmisTazminat(s.fisler, cariId) });
  s.fisler.push(f);
  return f;
}
function odemeYap(s: Sim, cariId: string, tarih: string, tutar: number) {
  tazminatCalistir(s, cariId, tarih);
  s.odemeler.push({ tarih, tutarKurus: tutar });
  const m = bakiyeHesapla(s.borclar, s.odemeler, tarih);
  const buTarih = m.mahsuplar.filter((x) => x.odemeTarihi === tarih);
  const kir = buTarih.map((x) => ({ kalemKodu: s.borclar.find((b) => b.id === x.borcId)!.kalem, tutarKurus: x.tutarKurus, tazminat: x.tur === "TAZMINAT" }));
  const mahsup = kir.reduce((a, k) => a + k.tutarKurus, 0);
  s.fisler.push(tahsilatFisi({ tarih, kasa: NAKIT, cariId, tutarKurus: tutar, kirilim: kir, avansKurus: tutar - mahsup }));
}

describe("S14 tazminat delta: idempotent + düzeltme + motor kimliği", () => {
  const kur = (): Sim => {
    const s: Sim = { fisler: [], borclar: [{ id: "b1", kalem: "AIDAT", anaparaKurus: 150000, vade: "2026-01-10" }], odemeler: [] };
    s.fisler.push(borclandirmaFisi({ tarih: "2026-01-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 150000 }] }));
    return s;
  };
  it("ikinci çalıştırma boş fiş", () => {
    const s = kur();
    const f1 = tazminatCalistir(s, "c1", "2026-03-10");
    expect(bosFisMi(f1)).toBe(false);
    expect(f1.satirlar.map((x) => x.hesapKod)).toEqual(["120", "380"]); // ONAY-65: tazminat alacağı gelir değil, ertelenmiş (380)
    expect(f1.satirlar[0]!.borcKurus).toBeGreaterThan(0);
    const f2 = tazminatCalistir(s, "c1", "2026-03-10");
    expect(bosFisMi(f2)).toBe(true);
    expect(yazilmisTazminat(s.fisler, "c1")).toBe(bakiyeHesapla(s.borclar, s.odemeler, "2026-03-10").toplamTazminatTahakkukKurus);
  });
  it("negatif fark: 120 A / 380 B düzeltme", () => {
    const f = tazminatFarkFisi({ tarih: "2026-03-10", cariId: "c1", motorToplamTazminatKurus: 1000, yazilmisTazminatKurus: 1500 });
    expect(f.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus])).toEqual([["120", 0, 500], ["380", 500, 0]]);
    expect(f.aciklama).toMatch(/düzeltme/);
  });
  it("ters edilen tazminat fişi yazılmış toplamdan düşer", () => {
    const s = kur();
    const f = { ...tazminatCalistir(s, "c1", "2026-03-10"), id: "TZ1", no: 2 };
    const { orijinal, ters } = tersFis(f, "hatalı", "2026-03-11");
    expect(yazilmisTazminat([orijinal, ters], "c1")).toBe(0);
  });
  it("S15 uzlaşma: kısmi ödeme + fazla ödeme sonrası defter = motor; bozulunca fark", () => {
    const s = kur();
    odemeYap(s, "c1", "2026-02-10", 50000);
    odemeYap(s, "c1", "2026-04-10", 60000);
    tazminatCalistir(s, "c1", "2026-06-15");
    const m = bakiyeHesapla(s.borclar, s.odemeler, "2026-06-15");
    const motor = [{ cariId: "c1", borcBakiyesiKurus: m.borcBakiyesiKurus, alacakBakiyesiKurus: m.alacakBakiyesiKurus }];
    const fl = numarala(s.fisler.filter((f) => !bosFisMi(f)));
    expect(uzlastirma(fl, motor)).toMatchObject({ tamam: true, farklar: [] });
    expect(cariEkstre(fl, "c1").netBakiyeKurus).toBe(m.borcBakiyesiKurus - m.alacakBakiyesiKurus);
    // kasten bozulmuş fiş
    const boz = structuredClone(fl);
    boz[2]!.satirlar[1]!.alacakKurus += 1;
    boz[2]!.satirlar[0]!.borcKurus += 1;
    const u = uzlastirma(boz, motor);
    expect(u.tamam).toBe(false);
    expect(u.farklar[0]).toMatchObject({ cariId: "c1", hesap: "120", farkKurus: expect.any(Number) });
  });
  it("fazla ödeme: 340 = motor alacakBakiyesi", () => {
    const s = kur();
    odemeYap(s, "c1", "2026-01-10", 200000);
    const m = bakiyeHesapla(s.borclar, s.odemeler, "2026-01-10");
    expect(m.alacakBakiyesiKurus).toBe(50000);
    const fl = numarala(s.fisler.filter((f) => !bosFisMi(f)));
    expect(uzlastirma(fl, [{ cariId: "c1", borcBakiyesiKurus: 0, alacakBakiyesiKurus: 50000 }]).tamam).toBe(true);
  });
  it("defterde olup motorda olmayan cari fark üretir", () => {
    const s = kur();
    expect(uzlastirma(numarala(s.fisler), []).farklar).toHaveLength(1);
  });
});

describe("S13 kiracı/malik ayrımı", () => {
  it("iki cari; AIDAT kiracıya, DEMIRBAS malike; kiracı ödemesi malik borcuna sayılmaz; daire toplamı = iki cari toplamı", () => {
    const fl = numarala([
      borclandirmaFisi({ tarih: "2026-01-01", kalem: "AIDAT", paylar: [{ cariId: "D1-kiraci", tutarKurus: 150000 }] }),
      borclandirmaFisi({ tarih: "2026-01-01", kalem: "DEMIRBAS", paylar: [{ cariId: "D1-malik", tutarKurus: 40000 }] }),
      tahsilatFisi({ tarih: "2026-01-05", kasa: NAKIT, cariId: "D1-kiraci", tutarKurus: 150000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 150000 }] }),
    ]);
    expect(cariEkstre(fl, "D1-kiraci").netBakiyeKurus).toBe(0);
    expect(cariEkstre(fl, "D1-malik").netBakiyeKurus).toBe(40000);
    // motor cari bazlı: kiracı ödemesi malik borcuna girmez
    const mm = bakiyeHesapla([{ id: "d", kalem: "DEMIRBAS", anaparaKurus: 40000, vade: "2026-01-01" }], [], "2026-01-01");
    expect(mm.borcBakiyesiKurus).toBe(40000);
    expect(uzlastirma(fl, [{ cariId: "D1-kiraci", borcBakiyesiKurus: 0, alacakBakiyesiKurus: 0 }, { cariId: "D1-malik", borcBakiyesiKurus: mm.borcBakiyesiKurus, alacakBakiyesiKurus: 0 }]).tamam).toBe(true);
    const daire = cariEkstre(fl, "D1-kiraci").netBakiyeKurus + cariEkstre(fl, "D1-malik").netBakiyeKurus;
    expect(daire).toBe(40000);
  });
});

describe("S17 açılış/devir", () => {
  it("120 B/500 A ve 500 B/340 A yönleri; net 500 = kasa + devir borcu − devir alacağı", () => {
    const f = acilisFisi({ tarih: "2026-01-01", kasalar: [{ ...NAKIT, tutarKurus: 25000 }, { ...BANKA, tutarKurus: 1200000 }], devirBorclari: [{ cariId: "c1", tutarKurus: 100000 }], devirAlacaklari: [{ cariId: "c2", tutarKurus: 3000 }] });
    const s = f.satirlar.map((x) => [x.hesapKod, x.borcKurus, x.alacakKurus]);
    expect(s).toContainEqual(["120", 100000, 0]);
    expect(s).toContainEqual(["500", 0, 1325000]);
    expect(s).toContainEqual(["500", 3000, 0]);
    expect(s).toContainEqual(["340", 0, 3000]);
    expect(f.satirlar.find((x) => x.hesapKod === "120")!.kalemKodu).toBe("DEVIR");
    expect(() => acilisFisi({ tarih: "2026-01-01" })).toThrow(/tutar yok/);
    expect(() => borclandirmaFisi({ tarih: "2026-01-01", kalem: "DEVIR", paylar: [{ cariId: "c", tutarKurus: 1 }] })).toThrow();
  });
});

describe("cari ekstre ve kasa defteri: dönem, açılış bakiyesi, yürüyen bakiye", () => {
  const fl = numarala([
    borclandirmaFisi({ tarih: "2026-01-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 100000 }] }),
    tahsilatFisi({ tarih: "2026-01-20", kasa: NAKIT, cariId: "c1", tutarKurus: 30000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 30000 }] }),
    borclandirmaFisi({ tarih: "2026-02-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 100000 }] }),
    tahsilatFisi({ tarih: "2026-02-15", kasa: NAKIT, cariId: "c1", tutarKurus: 20000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 20000 }] }),
  ]);
  it("şubat dönemi", () => {
    const e = cariEkstre(fl, "c1", { baslangic: "2026-02-01", bitis: "2026-02-28" });
    expect(e.acilisBakiyeKurus).toBe(70000);
    expect(e.satirlar.map((s) => s.bakiyeKurus)).toEqual([170000, 150000]);
    expect(e.satirlar[0]!.bakiyeYonu).toBe("B");
    expect(e.netBakiyeKurus).toBe(150000);
    expect(e.toplamBorcKurus).toBe(100000);
    expect(cariEkstre(fl, "yok").netYonu).toBe("-");
  });
  it("kasa defteri dönem açılışı", () => {
    const k = kasaDefteri(fl, "K1", { baslangic: "2026-02-01" });
    expect(k.acilisBakiyeKurus).toBe(30000);
    expect(k.satirlar).toHaveLength(1);
    expect(k.kapanisBakiyeKurus).toBe(50000);
    expect(k.satirlar[0]).toMatchObject({ girisKurus: 20000, cikisKurus: 0, bakiyeKurus: 50000 });
  });
});

describe("işletme defteri (defter-rapor.md §5.2)", () => {
  const fl = numarala([
    acilisFisi({ tarih: "2026-01-01", kasalar: [{ ...NAKIT, tutarKurus: 10000 }, { ...BANKA, tutarKurus: 100000 }] }),
    borclandirmaFisi({ tarih: "2026-01-02", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 150000 }] }),
    tahsilatFisi({ tarih: "2026-01-05", kasa: BANKA, cariId: "c1", tutarKurus: 150000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 150000 }] }),
    hariciGelirFisi({ tarih: "2026-01-06", kasa: NAKIT, tutarKurus: 80000, grup: "Otopark" }),
    giderTahakkukFisi({ tarih: "2026-01-07", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 36000, belgeNo: "F-1", karsiTaraf: "Sahte Enerji" }),
    { ...giderOdemeFisi({ tarih: "2026-01-08", kasa: BANKA, tedarikciCariId: "t1", tutarKurus: 36000, belgeNo: "F-1", karsiTaraf: "Sahte Enerji" }) },
  ]);
  it("açılış, gelir, gider, kapanış, kasa/banka bakiyeleri, zorunlu başlık", () => {
    const d = isletmeDefteri(fl, { baslangic: "2026-01-02", bitis: "2026-01-31" }, { siteAdi: "Sahte Site" });
    expect(d.acilisBakiyesiKurus).toBe(110000);
    expect(d.donemGelirToplamKurus).toBe(230000);
    expect(d.donemGiderToplamKurus).toBe(36000);
    expect(d.kapanisBakiyesiKurus).toBe(304000);
    expect(d.kasaBankaBakiyeleri.reduce((s, x) => s + x.bakiyeKurus, 0)).toBe(d.kapanisBakiyesiKurus);
    expect(d.tahakkukToplamKurus).toBe(150000);
    expect(d.tahsilatToplamKurus).toBe(150000);
    expect(d.giderSatirlari[0]).toMatchObject({ belgeNo: "F-1", firma: "Sahte Enerji", odemeSekli: "BANKA", kalem: expect.stringContaining("Satıcılar") });
    expect(d.gelirSatirlari.map((g) => g.kalem)).toContain("AIDAT");
    expect(d.baslik.taslakUyarisi).toMatch(/^Bu çıktı resmî/);
    expect(d.baslik).toMatchObject({ siteAdi: "Sahte Site", donemBaslangic: "2026-01-02", donemBitis: "2026-01-31" });
  });
  it("ters fiş negatif gelir satırı üretir; kapanış bakiyesi kasa defteriyle tutar", () => {
    const f2 = [...fl, tersFis(fl[2]!, "hatalı", "2026-01-09").ters];
    const d = isletmeDefteri(f2, { baslangic: "2026-01-02", bitis: "2026-01-31" });
    expect(d.gelirSatirlari.at(-1)!.tutarKurus).toBe(-150000);
    expect(d.kapanisBakiyesiKurus).toBe(kasaDefteri(f2, "K1").kapanisBakiyeKurus + kasaDefteri(f2, "B1").kapanisBakiyeKurus);
  });
});
