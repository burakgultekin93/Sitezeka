// YK-B: Borç (vadesi gelmiş) / Yaklaşan ayrımı, avans vadede mahsup. docs/hukuk/onay-24-dogrulama.md §3 HS-51…HS-58 (ONAY-24/25, hukuk onaylı).
// Yöntem A (gün bazlı), bölen 30, aylık %5, ROUND_HALF_UP; tüm tutarlar kuruş.
import { describe, expect, it } from "vitest";
import { agirlikliDagit, bakiyeHesapla, ihtarKademesi, kiraciSorumluluk, type Borc, type Odeme } from "../src";

const AYAR = { gecikmeYontemi: "GUN_BAZLI", gecikmeOraniAylik: "0.05", gecikmeBolen: 30, mahsupSirasi: "ESKI_BORC_ONCE", tazminatSirasi: "TAZMINAT_ONCE" } as never;
const B = (id: string, vade: string, tutar: number, kalem = "AIDAT"): Borc => ({ id, kalem, anaparaKurus: tutar, vade });
const TAKSIT = B("taksit-1", "2027-01-15", 30000, "EK_BUTCE");
const AIDAT = B("aidat", "2026-11-01", 100000);
const hesap = (b: Borc[], o: Odeme[], t: string, ayar: object = AYAR) => bakiyeHesapla(b, o, t, ayar as never);

describe("HS-51 Yaklaşan: tazminat 0", () => {
  it("taksit 300,00 vade 2027-01-15; hesap 2026-12-05 -> borç 0, yaklaşan 300,00, tazminat 0", () => {
    const r = hesap([TAKSIT], [], "2026-12-05");
    expect([r.vadesiGelmisKurus, r.yaklasanKurus, r.tazminatKalanToplamKurus]).toEqual([0, 30000, 0]);
    expect(r.borcBakiyesiKurus).toBe(30000);
  });
  it("sıfır: borç yok", () => {
    const r = hesap([], [], "2026-12-05");
    expect([r.vadesiGelmisKurus, r.yaklasanKurus, r.alacakBakiyesiKurus]).toEqual([0, 0, 0]);
  });
});

describe("HS-52 vade günü / ertesi (S-2)", () => {
  it("vade günü Borç 300,00 tazminat 0; ertesi gün 0,50; sonraki gün 1,00", () => {
    const g = hesap([TAKSIT], [], "2027-01-15");
    expect([g.vadesiGelmisKurus, g.yaklasanKurus, g.tazminatKalanToplamKurus]).toEqual([30000, 0, 0]);
    const e = hesap([TAKSIT], [], "2027-01-16");
    expect([e.tazminatKalanToplamKurus, e.vadesiGelmisKurus]).toEqual([50, 30050]);
    expect(hesap([TAKSIT], [], "2027-01-17").tazminatKalanToplamKurus).toBe(100);
  });
  it("şubat/ay sonu: 28 Şubat vadesi 28 Şubat'ta Borç, 1 Mart'ta 1 gün tazminat", () => {
    const t = B("t", "2027-02-28", 30000, "EK_BUTCE");
    expect(hesap([t], [], "2027-02-28").vadesiGelmisKurus).toBe(30000);
    expect(hesap([t], [], "2027-03-01").tazminatKalanToplamKurus).toBe(50);
  });
});

describe("HS-53 erken ödeme, beyan yok (S-5/S-7)", () => {
  const borclar = [AIDAT, TAKSIT];
  const od: Odeme[] = [{ tarih: "2026-12-01", tutarKurus: 200000 }];
  it("tazminat 50,00 + anapara 1.000,00 kapanır; kalan 950,00 alacak; taksit Yaklaşan 300,00 (otomatik mahsup yok); Borç 0", () => {
    const r = hesap(borclar, od, "2026-12-01");
    expect(r.mahsuplar.filter((m) => m.tur === "TAZMINAT").reduce((s, m) => s + m.tutarKurus, 0)).toBe(5000);
    expect(r.mahsuplar.filter((m) => m.tur === "ANAPARA").reduce((s, m) => s + m.tutarKurus, 0)).toBe(100000);
    expect(r.alacakBakiyesiKurus).toBe(95000);
    expect([r.vadesiGelmisKurus, r.yaklasanKurus]).toEqual([0, 30000]);
    expect(r.mahsuplar.some((m) => m.borcId === "taksit-1")).toBe(false);
  });
  it("S-7: vade günü avans taksite otomatik mahsup edilir; kalan alacak 650,00; tazminat işlemez", () => {
    const r = hesap(borclar, od, "2027-01-15");
    expect([r.vadesiGelmisKurus, r.yaklasanKurus, r.alacakBakiyesiKurus, r.tazminatKalanToplamKurus]).toEqual([0, 0, 65000, 0]);
    const m = r.mahsuplar.find((x) => x.borcId === "taksit-1")!;
    expect([m.tutarKurus, m.odemeTarihi, m.mahsupTarihi, m.odemeSira]).toEqual([30000, "2026-12-01", "2027-01-15", 0]);
  });
  it("S-7 ayardan kapatılırsa avans vadede de alacak kalır, taksit Borç olur", () => {
    const r = hesap(borclar, od, "2027-01-15", { ...(AYAR as object), avansVadedeMahsup: false });
    expect([r.vadesiGelmisKurus, r.alacakBakiyesiKurus]).toEqual([30000, 95000]);
  });
});

describe("HS-54 kısmi erken ödeme", () => {
  const borclar = [AIDAT, TAKSIT];
  it("(a) beyan yok: tazminat 50,00 + anapara 250,00; kalan anapara 750,00; Yaklaşan 300,00 aynen", () => {
    const r = hesap(borclar, [{ tarih: "2026-12-01", tutarKurus: 30000 }], "2026-12-01");
    expect(r.tazminatKalanToplamKurus).toBe(0);
    expect(r.mahsuplar.map((m) => [m.tur, m.tutarKurus])).toEqual([["TAZMINAT", 5000], ["ANAPARA", 25000]]);
    expect(r.vadesiGelmisAnaparaKurus).toBe(75000);
    expect(r.yaklasanKurus).toBe(30000);
    expect(r.alacakBakiyesiKurus).toBe(0);
  });
  it("(b) borçlu 'taksit-1' beyanı (S-5, yönetici kaydıyla): Yaklaşan 0; aidat 1.000,00 + tazminat 50,00 kalır", () => {
    const r = hesap(borclar, [{ tarih: "2026-12-01", tutarKurus: 30000, borcId: "taksit-1" }], "2026-12-01");
    expect(r.yaklasanKurus).toBe(0);
    expect(r.vadesiGelmisAnaparaKurus).toBe(100000);
    expect(r.tazminatKalanToplamKurus).toBe(5000);
    expect(r.vadesiGelmisKurus).toBe(105000);
    expect(r.alacakBakiyesiKurus).toBe(0);
  });
});

describe("HS-55 ihtar eşiği: Yaklaşan eşiği ve muaccel toplamı değiştirmez", () => {
  const ay = (vade: string, kalan: number) => ({ vade, tutarKurus: 100000, kalanAnaparaKurus: kalan });
  const taksit = { vade: "2026-06-01", tutarKurus: 1_000_000, kalanAnaparaKurus: 1_000_000 };
  it("3 ay x 1.000,00, ek taksit 10.000,00 Yaklaşan: muaccel 3.000,00 >= eşik 2.000,00 -> K-3", () => {
    const r = ihtarKademesi({ donemler: [ay("2026-01-01", 100000), ay("2026-02-01", 100000), ay("2026-03-01", 100000), taksit], kalanTazminatKurus: 0, hesapTarihi: "2026-03-02" });
    expect([r.baslamisAy, r.toplamKalanAnaparaKurus, r.ihtarEsikTutarKurus, r.kademe]).toEqual([3, 300000, 200000, "K3"]);
  });
  it("karşı: her aya 900,00 ödenmiş (kalan 300,00) + Yaklaşan 10.000,00 -> muaccel 300,00 < 2.000,00 -> K-2", () => {
    const r = ihtarKademesi({ donemler: [ay("2026-01-01", 10000), ay("2026-02-01", 10000), ay("2026-03-01", 10000), taksit], kalanTazminatKurus: 0, hesapTarihi: "2026-03-02" });
    expect([r.toplamKalanAnaparaKurus, r.kademe]).toEqual([30000, "K2"]);
  });
});

describe("HS-56 kiracı / malik ve ek bütçe taksiti (S-3)", () => {
  const aidatlar = ["2026-01", "2026-02", "2026-03"].map((donem) => ({ donem, kalanAnaparaKurus: 100000 }));
  it("hesap 2026-03-02: malik 3.000,00; kiracı en çok 2.000,00; taksit Yaklaşan 300,00 malik carisinde, kiracı dışı", () => {
    const k = kiraciSorumluluk(aidatlar, "2026-02-15", "2026-12-31");
    expect([k.malikSorumluKurus, k.kiraciEnCokKurus]).toEqual([300000, 200000]);
    const r = hesap([B("2026-01", "2026-01-01", 100000), B("2026-02", "2026-02-01", 100000), B("2026-03", "2026-03-01", 100000), B("tk", "2026-04-15", 30000, "EK_BUTCE")], [], "2026-03-02");
    expect([r.vadesiGelmisAnaparaKurus, r.yaklasanKurus]).toEqual([300000, 30000]);
  });
  it("hesap 2026-04-16 ek taksit ödenmemiş: Borç 300,00 + tazminat 0,50 (1 gün); kiracı sınırı aidat sınıfına göre iki ayarda ayrı", () => {
    const r = hesap([B("tk", "2026-04-15", 30000, "EK_BUTCE")], [], "2026-04-16");
    expect([r.vadesiGelmisAnaparaKurus, r.tazminatKalanToplamKurus]).toEqual([30000, 50]);
    // aidat sınıfı değil (öneri, onaylı): kiracı sınırına katılmaz
    expect(kiraciSorumluluk(aidatlar, "2026-02-15", "2026-12-31").kiraciEnCokKurus).toBe(200000);
    // aidat sınıfı sayılsaydı (dönem 2026-04 kira süresiyle kesişir): sınır artardı -> varsayılan değil
    expect(kiraciSorumluluk([...aidatlar, { donem: "2026-04", kalanAnaparaKurus: 30000 }], "2026-02-15", "2026-12-31").kiraciEnCokKurus).toBe(230000);
  });
});

describe("HS-57 vade tarihinde fiş (motor tarafı)", () => {
  it("(a) karar 2026-12-05: yaklaşan 300,00, borç 0 (fiş yok = 120'ye girmez); (b) vade günü Borç 300,00; ikinci hesap aynı (idempotent)", () => {
    const a = hesap([TAKSIT], [], "2026-12-05");
    expect([a.vadesiGelmisKurus, a.yaklasanKurus]).toEqual([0, 30000]);
    const b1 = hesap([TAKSIT], [], "2027-01-15"), b2 = hesap([TAKSIT], [], "2027-01-15");
    expect(b1.vadesiGelmisKurus).toBe(30000);
    expect(b2).toEqual(b1);
  });
  it("(c) geçmiş vadeli taksit hemen Borç olur (kilit uygulaması web katmanında: DONEM_KILITLI)", () => {
    const c = hesap([B("tk", "2026-11-15", 30000, "EK_BUTCE")], [], "2026-12-05");
    expect([c.vadesiGelmisAnaparaKurus, c.yaklasanKurus]).toEqual([30000, 0]);
  });
});

describe("HS-58 ek bütçe dağıtımı (arsa payı, kuruş artığı)", () => {
  it("30.000,00: A-1 1/7, A-2 3/7, A-3 3/7 -> 4.285,72 / 12.857,14 / 12.857,14; üç taksit için aynı", () => {
    const bolumler = [{ id: "A-1", arsaPayi: 1 }, { id: "A-2", arsaPayi: 3 }, { id: "A-3", arsaPayi: 3 }];
    const r = agirlikliDagit(3_000_000, bolumler, "ARSA_PAYI");
    expect(r.map((x) => x.payKurus)).toEqual([428572, 1285714, 1285714]);
    expect(r.reduce((s, x) => s + x.payKurus, 0)).toBe(3_000_000);
  });
});

describe("S-7 sıralı vadeler ve kısmi avans", () => {
  const taksitler = [B("t1", "2027-01-15", 30000, "EK_BUTCE"), B("t2", "2027-02-15", 30000, "EK_BUTCE"), B("t3", "2027-03-15", 30000, "EK_BUTCE")];
  it("2 aylık avans: 600,00 peşin; Ocak ve Şubat vadesinde mahsup, Mart Yaklaşan", () => {
    const o: Odeme[] = [{ tarih: "2026-12-10", tutarKurus: 60000 }];
    const r = hesap(taksitler, o, "2027-02-15");
    expect([r.vadesiGelmisKurus, r.yaklasanKurus, r.alacakBakiyesiKurus]).toEqual([0, 30000, 0]);
    expect(hesap(taksitler, o, "2026-12-31").alacakBakiyesiKurus).toBe(60000);
    expect(hesap(taksitler, o, "2027-01-20").alacakBakiyesiKurus).toBe(30000);
  });
  it("kuruş: 100,01 avans, vade günü 100,00 mahsup, 0,01 alacak kalır", () => {
    const r = hesap([B("t", "2027-01-15", 10000, "EK_BUTCE")], [{ tarih: "2026-12-10", tutarKurus: 10001 }], "2027-01-15");
    expect(r.alacakBakiyesiKurus).toBe(1);
    expect(r.vadesiGelmisKurus).toBe(0);
  });
  it("karışık: vadesi gelmiş borç + peşin ödeme sonra vadesi gelen yeni borç (ESKI_BORC_ONCE)", () => {
    const r = hesap([B("a", "2026-11-01", 100000), B("b", "2026-12-20", 100000)], [{ tarih: "2026-12-05", tutarKurus: 150000 }], "2026-12-20");
    // a: 34 gün tazminat 1.000,00 x 0,05 / 30 x 34 = 56,67; önce tazminat sonra anapara; kalan 443,33 avans b'ye vade gününde
    expect(r.yaklasanKurus).toBe(0);
    expect(r.mahsuplar.filter((m) => m.borcId === "b").map((m) => [m.tutarKurus, m.mahsupTarihi])).toEqual([[44333, "2026-12-20"]]);
    expect([r.vadesiGelmisKurus, r.alacakBakiyesiKurus]).toEqual([55667, 0]);
  });
});
