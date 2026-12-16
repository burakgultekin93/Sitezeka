// RP-7 / RP4-1 (ONAY-71 3. adım, ONAY-79 = A): açılış (devir) bakiyesi hesap motorunda.
// HS-59…HS-64 (yeni; hukuk onayına sunulacak, TASLAK — AVUKAT ONAYI BEKLİYOR). Para kuruş; ROUND_HALF_UP; gün bazlı %5/30.
//  HS-59 devir borcu + ilk ödeme önce devire düşer (ESKI_BORC_ONCE)
//  HS-60 devir alacağı = avans; sonraki borç vadesinde otomatik mahsup
//  HS-61 ayar kapalı: devire tazminat işlemez / ayar açık: açılış tarihinden itibaren gün bazlı
//  HS-62 kiracıya devir yansımaz (kiraciSorumluluk, kalem DEVIR)
//  HS-63 devir borcu tek ödemeyle kapanır; fazlası avans (sıfır ve kuruş)
//  HS-64 kısmi ödeme + ayar açık: tazminat kalan anaparaya, kuruş yuvarlama
import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { bakiyeHesapla, kiraciSorumluluk, type Borc } from "../src";

const AYAR = { gecikmeYontemi: "GUN_BAZLI", gecikmeOraniAylik: "0.05", gecikmeBolen: 30, mahsupSirasi: "ESKI_BORC_ONCE", tazminatSirasi: "TAZMINAT_ONCE", tazminatsizKalemler: ["DEVIR"] };
const ACIK = { ...AYAR, tazminatsizKalemler: [] as string[] }; // devirTazminat=true
const hesap = (b: Borc[], o: { tarih: string; tutarKurus: number }[], t: string, a: object = AYAR) => bakiyeHesapla(b, o, t, a as never);
const DEVIR: Borc = { id: "devir", kalem: "DEVIR", anaparaKurus: 125000, vade: "2026-01-01" };
const AIDAT: Borc = { id: "aidat", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-02-01" };
const kalan = (r: ReturnType<typeof hesap>, id: string) => r.borclar.find((b) => b.id === id)!;

describe("HS-59 devir borcu + ilk ödeme önce devire düşer", () => {
  it("devir 1.250,00 (01-01), aidat 1.000,00 (02-01); 02-10 ödeme 500,00 -> devir kalan 750,00, aidat anapara dokunulmamış", () => {
    const r = hesap([DEVIR, AIDAT], [{ tarih: "2026-02-10", tutarKurus: 50000 }], "2026-02-10");
    const mDevir = r.mahsuplar.filter((m) => m.borcId === "devir" && m.tur === "ANAPARA").reduce((s, m) => s + m.tutarKurus, 0);
    expect(mDevir).toBe(50000);
    expect(r.mahsuplar.filter((m) => m.borcId === "aidat").length).toBe(0);
    expect(kalan(r, "devir").toplamTazminatTahakkuku).toBe(0);
    // aidat 9 gün tazminat: 100000 × 0,05 / 30 × 9 = 1.500 kuruş (devir yok sayılmaz, tazminatsız)
    expect(kalan(r, "aidat").toplamTazminatTahakkuku).toBe(1500);
    expect(r.borcBakiyesiKurus).toBe(75000 + 100000 + 1500);
  });
  it("devir yokken aynı ödeme aidata (tazminat önce) gider: devirin eklenmesi dağılımı değiştirir", () => {
    const r = hesap([AIDAT], [{ tarih: "2026-02-10", tutarKurus: 50000 }], "2026-02-10");
    expect(r.mahsuplar.filter((m) => m.borcId === "aidat" && m.tur === "TAZMINAT").reduce((s, m) => s + m.tutarKurus, 0)).toBe(1500);
    expect(r.borcBakiyesiKurus).toBe(100000 - 48500);
  });
});

describe("HS-60 devir alacağı = avans", () => {
  const ALACAK = [{ tarih: "2026-01-01", tutarKurus: 75250 }];
  it("borç yokken alacak 752,50", () => {
    const r = hesap([], ALACAK, "2026-01-15");
    expect([r.borcBakiyesiKurus, r.alacakBakiyesiKurus]).toEqual([0, 75250]);
  });
  it("sonraki aidat vade gününde avanstan düşer: 1.000,00 − 752,50 = 247,50", () => {
    const r = hesap([AIDAT], ALACAK, "2026-02-01");
    expect([r.alacakBakiyesiKurus, r.vadesiGelmisKurus, r.borcBakiyesiKurus]).toEqual([0, 24750, 24750]);
  });
  it("vade gelmeden avans durur (Yaklaşan ayrı)", () => {
    const r = hesap([AIDAT], ALACAK, "2026-01-20");
    expect(r.alacakBakiyesiKurus).toBe(75250);
    expect(r.vadesiGelmisKurus).toBe(0);
    expect(r.yaklasanKurus).toBe(100000);
  });
});

describe("HS-61 devirTazminat ayarı (ONAY-79 A)", () => {
  it("kapalı (varsayılan): 2026-06-30'da devir tazminatı 0, borç 1.250,00", () => {
    const r = hesap([DEVIR], [], "2026-06-30");
    expect([r.toplamTazminatTahakkukKurus, r.borcBakiyesiKurus]).toEqual([0, 125000]);
  });
  it("açık: 180 gün × (125000×0,05/30) = 37.500 kuruş", () => {
    const r = hesap([DEVIR], [], "2026-06-30", ACIK);
    expect(r.toplamTazminatTahakkukKurus).toBe(37500);
    expect(r.borcBakiyesiKurus).toBe(125000 + 37500);
  });
  it("açık: vade (açılış) günü tazminat 0, ertesi gün 208 kuruş (208,33 → ROUND_HALF_UP)", () => {
    expect(hesap([DEVIR], [], "2026-01-01", ACIK).toplamTazminatTahakkukKurus).toBe(0);
    expect(hesap([DEVIR], [], "2026-01-02", ACIK).toplamTazminatTahakkukKurus).toBe(208);
  });
  it("kapalıyken devir dışı kalemler etkilenmez", () => {
    expect(kalan(hesap([DEVIR, AIDAT], [], "2026-03-01"), "aidat").toplamTazminatTahakkuku).toBe(hesap([AIDAT], [], "2026-03-01").borclar[0]!.toplamTazminatTahakkuku);
  });
});

describe("HS-62 kiracıya devir yansımaz", () => {
  it("devir (dönem 2026-01) kira süresiyle kesişse de kiracı yalnız kendi dönem anaparasından sorumlu", () => {
    const r = kiraciSorumluluk([
      { donem: "2026-01", kalanAnaparaKurus: 125000, kalem: "DEVIR" },
      { donem: "2026-02", kalanAnaparaKurus: 50000, kalem: "AIDAT" },
    ], "2026-01-15", null);
    expect(r.kiraciEnCokKurus).toBe(50000);
    expect(r.malikSorumluKurus).toBe(175000);
    expect(r.kesisenDonemler).toEqual(["2026-02"]);
  });
  it("kalem alanı yoksa eski davranış aynı", () => {
    const r = kiraciSorumluluk([{ donem: "2026-02", kalanAnaparaKurus: 50000 }], "2026-01-15", null);
    expect(r.kiraciEnCokKurus).toBe(50000);
  });
});

describe("HS-63 devir tek ödemeyle kapanır", () => {
  it("tam ödeme: borç 0, alacak 0", () => {
    const r = hesap([DEVIR], [{ tarih: "2026-03-01", tutarKurus: 125000 }], "2026-03-01");
    expect([r.borcBakiyesiKurus, r.alacakBakiyesiKurus]).toEqual([0, 0]);
  });
  it("fazla ödeme: 12,34 avans", () => {
    const r = hesap([DEVIR], [{ tarih: "2026-03-01", tutarKurus: 126234 }], "2026-03-01");
    expect([r.borcBakiyesiKurus, r.alacakBakiyesiKurus]).toEqual([0, 1234]);
  });
  it("sıfır tutarlı devir yok: bakiye 0", () => {
    expect(hesap([], [], "2026-03-01").borcBakiyesiKurus).toBe(0);
  });
});

describe("HS-64 kısmi ödeme, ayar açık, kuruş yuvarlama", () => {
  it("devir 1.250,50 (01-01); 01-11 ödeme 500,00; 01-31 hesap: tazminat ayrı decimal.js ile doğrulanır", () => {
    const d: Borc = { id: "d", kalem: "DEVIR", anaparaKurus: 125050, vade: "2026-01-01" };
    const r = hesap([d], [{ tarih: "2026-01-11", tutarKurus: 50000 }], "2026-01-31", ACIK);
    const oran = (anapara: number, gun: number) => new Decimal(anapara).mul("0.05").div(30).mul(gun);
    // 01-01→01-11 (10 gün) tam anapara; ödemeyle önce tazminat kapanır (TAZMINAT_ONCE); 01-11→01-31 (20 gün) kalan anapara
    const t1 = oran(125050, 10).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
    const kalanAnapara = 125050 - (50000 - t1);
    const t2 = oran(kalanAnapara, 20).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
    expect(r.toplamTazminatTahakkukKurus).toBe(t1 + t2);
    expect(r.borcBakiyesiKurus).toBe(kalanAnapara + t2);
  });
});
