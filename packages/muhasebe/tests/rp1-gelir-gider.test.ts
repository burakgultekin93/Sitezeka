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
    expect(s.nakit).toBe(5_000_000);
    expect(s.kalan).toBe(2_200_000);
    expect(r.ozet.tahsilEdilen).toBe(5_000_000);
    expect(r.ozet.gelirKalan).toBe(2_200_000);
    expect(r.ozet.nakitGelir).toBe(5_000_000);
    expect(r.ozet.doganGelir).toBe(7_200_000);
    expect(r.ozet.nakitFazla).toBe(5_000_000);
    expect(r.ozet.doganFazla).toBe(7_200_000);
  });

  it("gider 10.000 fatura, 6.000 ödenen -> ödenmemiş 4.000; kısmi ödeme", () => {
    const r = gelirGiderTablosu(baglam(numarala([
      giderTahakkukFisi({ tarih: "2026-11-05", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 1_000_000, belgeNo: "E-1", karsiTaraf: "Firma" }),
      giderOdemeFisi({ tarih: "2026-11-20", kasa: BANKA, tedarikciCariId: "t1", tutarKurus: 600_000, belgeNo: "E-1", karsiTaraf: "Firma" }),
    ])), AY);
    const s = satir(r, "720");
    expect([s.donem, s.nakit, s.kalan]).toEqual([1_000_000, 600_000, 400_000]);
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
    expect([s.donem, s.nakit, s.kalan]).toEqual([0, 50_000, -50_000]);
    expect(r.dipnotlar[0]).toContain("Nakit esaslı sonuç");
    expect(r.dipnotlar[0]).toContain("Doğan esaslı sonuç"); // RP-3b: tek cümle, her esas için tek rakam
  });

  it("faturasız ödeme ayrı satırda; harici gelir anında nakittir; avans mahsubu nakit değildir (RP-3b)", () => {
    const r = gelirGiderTablosu(baglam(numarala([
      acilisFisi({ tarih: "2026-10-01", kasalar: [{ ...NAKIT, tutarKurus: 100_000 }], devirBorclari: [] }),
      borclandirmaFisi({ tarih: "2026-11-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 100_000 }] }),
      tahsilatFisi({ tarih: "2026-11-02", kasa: NAKIT, cariId: "c1", tutarKurus: 30_000, kirilim: [], avansKurus: 30_000 }), // yalnız avans
      mahsupFisi({ tarih: "2026-11-03", cariId: "c1", tutarKurus: 30_000, kalemKodu: "AIDAT" }),
      hariciGelirFisi({ tarih: "2026-11-04", kasa: NAKIT, tutarKurus: 12_345, grup: "Otopark" }),
      giderOdemeFisi({ tarih: "2026-11-05", kasa: NAKIT, tedarikciCariId: "t1", tutarKurus: 7_000, belgeNo: "X-9", karsiTaraf: "Bilinmeyen" }),
    ])), AY);
    expect(satir(r, "600").nakit).toBe(0); // mahsup kasaya para sokmaz
    expect(r.ozet.avansMahsup).toBe(30_000);
    expect(satir(r, "602").nakit).toBe(12_345);
    expect(satir(r, "602").kalan).toBe(0);
    expect(satir(r, "320").nakit).toBe(7_000);
    expect(r.ozet.avansAlinan).toBe(30_000);
    expect(satir(r, "340").nakit).toBe(30_000); // gelir dışı giriş satırı: nakit toplamı satırların toplamıdır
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

describe("RP-2 gider ana grup / alt grup kırılımı", () => {
  const fisler = () => numarala([
    giderTahakkukFisi({ tarih: "2026-11-05", giderHesapKod: "710", tedarikciCariId: "t1", tutarKurus: 1_000_001, belgeNo: "M-1", karsiTaraf: "Firma" }), // F1 maaş
    giderTahakkukFisi({ tarih: "2026-11-06", giderHesapKod: "710", tedarikciCariId: "t1", tutarKurus: 500_000, belgeNo: "P-1", karsiTaraf: "Firma" }), // F2 prim
    giderTahakkukFisi({ tarih: "2026-11-07", giderHesapKod: "750", tedarikciCariId: "t1", tutarKurus: 20_033, belgeNo: "K-1", karsiTaraf: "Firma" }), // F3 kırtasiye
    giderTahakkukFisi({ tarih: "2026-11-08", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 70_000, belgeNo: "X-1", karsiTaraf: "Firma" }), // F4 grupsuz
    giderOdemeFisi({ tarih: "2026-11-20", kasa: BANKA, tedarikciCariId: "t1", tutarKurus: 400_000, belgeNo: "M-1", karsiTaraf: "Firma" }),
  ]);
  const harita = { F1: { grup: "Personel", altGrup: "Maaş", grupSira: 1, altSira: 1 }, F2: { grup: "Personel", altGrup: "Prim", grupSira: 1, altSira: 3 }, F3: { grup: "Genel masraflar", altGrup: "Kırtasiye", grupSira: 2, altSira: 1 } };
  const ad = (r: ReturnType<typeof gelirGiderTablosu>, a: string) => r.satirlar.find((s) => String(s.ad).trim() === a)!;

  it("ana ve alt grup ara toplamları, sınıflandırılmamış, toplam korunumu", () => {
    const b = baglam(fisler());
    const eski = gelirGiderTablosu(b, AY);
    const r = gelirGiderTablosu({ ...b, giderFisGrubu: harita }, AY);
    const p = ad(r, "Personel");
    expect([p.donem, p.nakit, p.kalan]).toEqual([1_500_001, 400_000, 1_100_001]);
    expect(ad(r, "Maaş")).toMatchObject({ donem: 1_000_001, nakit: 400_000, kalan: 600_001 });
    expect(ad(r, "Prim")).toMatchObject({ donem: 500_000, nakit: 0 });
    expect(ad(r, "Genel masraflar").donem).toBe(20_033);
    expect(ad(r, "Sınıflandırılmamış").donem).toBe(70_000);
    // sıra: Personel, Genel masraflar, Sınıflandırılmamış (en sonda)
    const anaAd = r.satirlar.filter((s) => s.seviye === "ana").map((s) => s.ad);
    expect(anaAd).toEqual(["Personel", "Genel masraflar", "Sınıflandırılmamış"]);
    // toplam korunumu
    const anaToplam = r.satirlar.filter((s) => s.seviye === "ana").reduce((t, s) => t + (s.donem as number), 0);
    const altToplam = r.satirlar.filter((s) => s.seviye === "alt").reduce((t, s) => t + (s.donem as number), 0);
    expect(anaToplam).toBe(eski.ozet.toplamGider);
    expect(altToplam).toBe(anaToplam - 70_000); // sınıflandırılmamışın alt satırı yok
    expect(r.ozet).toEqual(eski.ozet);
    expect(r.satirlar.find((s) => s.grup === "TOPLAM GİDER")!.nakit).toBe(eski.ozet.odenen);
  });

  it("ters fiş aslının grubuna bağlanır; faturası bulunamayan ödeme sınıflandırılmamışta, toplam değişmez", () => {
    const l = fisler();
    const ters = { ...tersFis(l[0]!, "iptal", "2026-11-15").ters, id: "F9", no: 9 };
    const orphan = { ...giderOdemeFisi({ tarih: "2026-11-25", kasa: NAKIT, tedarikciCariId: "t9", tutarKurus: 5_000, belgeNo: "YOK", karsiTaraf: "Baska" }), id: "F10", no: 10 };
    const b = baglam([...l, ters, orphan]);
    const eski = gelirGiderTablosu(b, AY);
    const r = gelirGiderTablosu({ ...b, giderFisGrubu: harita }, AY);
    expect(r.ozet).toEqual(eski.ozet);
    expect(ad(r, "Sınıflandırılmamış").nakit).toBe(5_000);
    const t = (k: string) => r.satirlar.filter((s) => s.seviye === "ana").reduce((x, s) => x + (s[k] as number), 0);
    expect(t("donem")).toBe(eski.ozet.toplamGider);
    expect(t("nakit")).toBe(eski.ozet.odenen);
  });

  it("sıfır dönem ve harita yok: eski davranış", () => {
    expect(gelirGiderTablosu({ ...baglam([]), giderFisGrubu: {} }, AY).satirlar).toHaveLength(0);
    const r = gelirGiderTablosu(baglam(fisler()), AY);
    expect(r.satirlar.some((s) => s.seviye)).toBe(false);
  });
});

describe("RP-5 gelir-gider: bu dönem kasaya giren üye tahsilatı (mahsup edildiği tahakkukun vadesinden bağımsız)", () => {
  it("vadesi gelmemiş borca ödeme avans (340) olur: kasaya giren toplam = gelir + gelir dışı + avans; gelir tahsili 0, avans ayrı", () => {
    const r = gelirGiderTablosu(baglam(numarala([
      tahsilatFisi({ tarih: "2026-11-10", kasa: NAKIT, cariId: "c1", tutarKurus: 1_000_000, kirilim: [], avansKurus: 1_000_000 }),
    ])), AY);
    expect(r.ozet.uyeTahsilatToplam).toBe(1_000_000);
    expect(r.ozet.avansAlinan).toBe(1_000_000);
    expect(r.ozet.uyeTahsilatGelir).toBe(0);
    expect(r.ozet.uyeTahsilatGelirDisi).toBe(0);
    expect(r.ozet.tahsilEdilen).toBe(0);
    expect(r.ozet.nakitGelir).toBe(1_000_000);
  });
  it("karışık: aidata 600,00 + devir 100,00 + avans 50,00 + harici gelir 20,00: üye tahsilatı 750,00, harici gelir üye tahsilatına girmez", () => {
    const r = gelirGiderTablosu(baglam(numarala([
      borclandirmaFisi({ tarih: "2026-11-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 60_000 }] }),
      tahsilatFisi({ tarih: "2026-11-10", kasa: NAKIT, cariId: "c1", tutarKurus: 75_000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 60_000 }, { kalemKodu: "DEVIR", tutarKurus: 10_000 }], avansKurus: 5_000 }),
      hariciGelirFisi({ tarih: "2026-11-12", kasa: NAKIT, tutarKurus: 2_000, grup: "Otopark" }),
    ])), AY);
    expect(r.ozet.uyeTahsilatToplam).toBe(75_000);
    expect(r.ozet.uyeTahsilatGelir).toBe(60_000);
    expect(r.ozet.uyeTahsilatGelirDisi).toBe(10_000);
    expect(r.ozet.avansAlinan).toBe(5_000);
    expect(r.ozet.nakitGelir).toBe(75_000 + 2_000);
  });
  it("sıfır dönem: üye tahsilatı 0; iptal (ters fiş) tahsilatı geri alır", () => {
    expect(gelirGiderTablosu(baglam([]), AY).ozet.uyeTahsilatToplam).toBe(0);
    const l = numarala([tahsilatFisi({ tarih: "2026-11-02", kasa: NAKIT, cariId: "c1", tutarKurus: 40_000, kirilim: [], avansKurus: 40_000 })]);
    const t = tersFis(l[0]!, "hatalı", "2026-11-03");
    const r = gelirGiderTablosu(baglam([t.orijinal, { ...t.ters, id: "T1", no: 2 }]), AY);
    expect(r.ozet.uyeTahsilatToplam).toBe(0);
    expect(r.ozet.avansAlinan).toBe(0);
  });
});
