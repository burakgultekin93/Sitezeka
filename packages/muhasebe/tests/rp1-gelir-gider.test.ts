import { describe, it, expect } from "vitest";
import {
  acilisFisi, borclandirmaFisi, gelirGiderTablosu, giderOdemeFisi, giderTahakkukFisi, hariciGelirFisi, mahsupFisi, tahsilatFisi, tersFis,
  type Fis, type KasaRef, type RaporBaglam,
} from "../src";
import { oranlaDagit } from "../src/rapor/gelir-gider-detay";

const NAKIT: KasaRef = { kasaHesapId: "K1", hesapKod: "100" };
const BANKA: KasaRef = { kasaHesapId: "B1", hesapKod: "102" };
const AY = { baslangic: "2026-11-01", bitis: "2026-11-30" };

const numarala = (l: Fis[]): Fis[] => l.map((f, i) => ({ ...f, id: `F${i + 1}`, no: i + 1 }));
const baglam = (fisler: Fis[]): RaporBaglam => ({
  siteAdi: "Test", uretimTarihi: "2026-11-30", fisler, kasalar: [{ id: "K1", ad: "Kasa", hesapKod: "100" }, { id: "B1", ad: "Banka", hesapKod: "102" }],
  cariler: [{ cariId: "c1", ad: "Ayşe", daireKod: "A-1" }, { cariId: "c2", ad: "Can", daireKod: "A-2" }, { cariId: "t1", ad: "Firma" }],
});
const satir = (r: ReturnType<typeof gelirGiderTablosu>, kod: string) => r.satirlar.find((s) => s.kod === kod)!;

describe("RP-1 gelir-gider: tahakkuk / tahsil / kalan", () => {
  it("tahakkuk 72.000, tahsil 50.000 -> kalan 22.000 (kuruş)", () => {
    const r = gelirGiderTablosu(baglam(numarala([
      borclandirmaFisi({ tarih: "2026-11-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 4_200_000 }, { cariId: "c2", tutarKurus: 3_000_000 }] }),
      tahsilatFisi({ tarih: "2026-11-10", kasa: BANKA, cariId: "c1", tutarKurus: 4_200_000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 4_200_000 }] }),
      tahsilatFisi({ tarih: "2026-11-12", kasa: NAKIT, cariId: "c2", tutarKurus: 800_000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 800_000 }] }),
    ])), AY);
    const s = satir(r, "600");
    expect(s.donem).toBe(7_200_000);
    expect(s.tahsil).toBe(5_000_000);
    expect(s.kalan).toBe(2_200_000);
    expect(r.ozet.tahsilEdilen).toBe(5_000_000);
    expect(r.ozet.gelirKalan).toBe(2_200_000);
    expect(r.ozet.nakitGelir).toBe(5_000_000);
  });

  it("gider 10.000 fatura, 6.000 ödenen -> ödenmemiş 4.000; kısmi ödeme", () => {
    const r = gelirGiderTablosu(baglam(numarala([
      giderTahakkukFisi({ tarih: "2026-11-05", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 1_000_000, belgeNo: "E-1", karsiTaraf: "Firma" }),
      giderOdemeFisi({ tarih: "2026-11-20", kasa: BANKA, tedarikciCariId: "t1", tutarKurus: 600_000, belgeNo: "E-1", karsiTaraf: "Firma" }),
    ])), AY);
    const s = satir(r, "720");
    expect([s.donem, s.tahsil, s.kalan]).toEqual([1_000_000, 600_000, 400_000]);
    expect(r.ozet.giderOdenmemis).toBe(400_000);
    expect(r.ozet.tahakkukFazla).toBe(-1_000_000);
    expect(r.ozet.nakitFazla).toBe(-600_000);
  });

  it("sıfır dönem: satır yok, tüm özet 0", () => {
    const r = gelirGiderTablosu(baglam([]), AY);
    expect(r.satirlar).toHaveLength(0);
    expect(r.ozet.tahsilEdilen).toBe(0);
    expect(r.ozet.nakitFazla).toBe(0);
  });

  it("önceki ay faturasının bu ay ödenmesi: kalan eksi, dipnotta açıklama", () => {
    const r = gelirGiderTablosu(baglam(numarala([
      giderTahakkukFisi({ tarih: "2026-10-05", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 50_000, belgeNo: "E-1", karsiTaraf: "Firma" }),
      giderOdemeFisi({ tarih: "2026-11-02", kasa: NAKIT, tedarikciCariId: "t1", tutarKurus: 50_000, belgeNo: "E-1", karsiTaraf: "Firma" }),
    ])), AY);
    const s = satir(r, "720");
    expect([s.donem, s.tahsil, s.kalan]).toEqual([0, 50_000, -50_000]);
    expect(r.dipnotlar.some((x) => x.includes("eksi"))).toBe(true);
  });

  it("faturasız ödeme ayrı satırda; harici gelir anında tahsildir; mahsup tahsil sayılır ama nakit değildir", () => {
    const r = gelirGiderTablosu(baglam(numarala([
      acilisFisi({ tarih: "2026-10-01", kasalar: [{ ...NAKIT, tutarKurus: 100_000 }], devirBorclari: [] }),
      borclandirmaFisi({ tarih: "2026-11-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 100_000 }] }),
      tahsilatFisi({ tarih: "2026-11-02", kasa: NAKIT, cariId: "c1", tutarKurus: 30_000, kirilim: [], avansKurus: 30_000 }), // yalnız avans
      mahsupFisi({ tarih: "2026-11-03", cariId: "c1", tutarKurus: 30_000, kalemKodu: "AIDAT" }),
      hariciGelirFisi({ tarih: "2026-11-04", kasa: NAKIT, tutarKurus: 12_345, grup: "Otopark" }),
      giderOdemeFisi({ tarih: "2026-11-05", kasa: NAKIT, tedarikciCariId: "t1", tutarKurus: 7_000, belgeNo: "X-9", karsiTaraf: "Bilinmeyen" }),
    ])), AY);
    expect(satir(r, "600").tahsil).toBe(30_000); // mahsup
    expect(satir(r, "602").tahsil).toBe(12_345);
    expect(satir(r, "602").kalan).toBe(0);
    expect(satir(r, "320").tahsil).toBe(7_000);
    expect(r.ozet.avansAlinan).toBe(30_000);
    expect(r.ozet.nakitGelir).toBe(30_000 + 12_345); // avans girişi + harici gelir; mahsup kasaya para sokmaz
    expect(r.ozet.nakitGider).toBe(7_000);
  });

  it("tahsilat iptali (ters fiş) tahsili geri alır; borçlandırma iptali tahsile karışmaz", () => {
    const l = numarala([
      borclandirmaFisi({ tarih: "2026-11-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 100_000 }] }),
      tahsilatFisi({ tarih: "2026-11-02", kasa: NAKIT, cariId: "c1", tutarKurus: 40_000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 40_000 }] }),
    ]);
    const t1 = tersFis(l[1]!, "hatalı", "2026-11-03");
    const t0 = tersFis(l[0]!, "hatalı", "2026-11-04");
    const r = gelirGiderTablosu(baglam([l[0]!, l[1]!].map((x, i) => (i === 0 ? t0.orijinal : t1.orijinal)).concat([{ ...t1.ters, id: "T1", no: 3 }, { ...t0.ters, id: "T0", no: 4 }])), AY);
    expect(r.ozet.tahsilEdilen).toBe(0);
    expect(r.ozet.toplamGelir).toBe(0);
  });

  it("alt grup haritası verilirse ana/alt grup sütunları eklenir", () => {
    const b = baglam(numarala([giderTahakkukFisi({ tarih: "2026-11-05", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 1000, belgeNo: "E-1", karsiTaraf: "Firma" })]));
    expect(gelirGiderTablosu(b, AY).sutunlar.some((c) => c.anahtar === "altGrup")).toBe(false);
    const r = gelirGiderTablosu({ ...b, giderGrupHaritasi: { "720": { grup: "Elektrik", altGrup: "Ortak alan" } } }, AY);
    expect(r.sutunlar.map((c) => c.anahtar).slice(0, 3)).toEqual(["grup", "anaGrup", "altGrup"]);
    expect(satir(r, "720").altGrup).toBe("Ortak alan");
  });

  it("oranlaDagit: toplam korunur, kuruş artığı en büyük paya", () => {
    const d = oranlaDagit(100, [["a", 1], ["b", 1], ["c", 1]]);
    expect(d.reduce((s, [, v]) => s + v, 0)).toBe(100);
    expect(d[0]![1]).toBe(34);
    expect(oranlaDagit(5, [])).toEqual([]);
  });
});
