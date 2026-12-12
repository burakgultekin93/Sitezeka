// Her kural: en az bir tetikleyen + bir tetiklemeyen; eşik sınırları (0.05, 15 gün, 4/5, 10 yıl); güven; Esikler ayarı.
import { describe, expect, it } from "vitest";
import { KURAL_KODLARI, VARSAYILAN_ESIKLER, kontrolListesi, type AlanDegeri, type PlanAlanlari } from "../src";

const B = <T,>(deger: T): AlanDegeri<T> => ({ deger, durum: "BULUNDU" });
const YOK = { durum: "BULUNAMADI" } as const;
const BEL = { durum: "BELIRSIZ" } as const;
const var_ = (a: PlanAlanlari, kod: string, baglam = {}, esik = {}) => kontrolListesi(a, baglam, esik).some((u) => u.kod === kod);

describe("eşik sınırları", () => {
  it("R01: tam %5 tetiklemez, 0.0501 tetikler", () => {
    expect(var_({ gecikmeOrani: B("0.05") }, "YP-R01")).toBe(false);
    expect(var_({ gecikmeOrani: B("0.0501") }, "YP-R01")).toBe(true);
  });
  it("R01: ondalık string hassasiyeti (0.050 = 0.05)", () => expect(var_({ gecikmeOrani: B("0.050") }, "YP-R01")).toBe(false));
  it("R02: 0.04 tetikler, 0.05 tetiklemez; öneri plan değeri", () => {
    expect(var_({ gecikmeOrani: B("0.05") }, "YP-R02")).toBe(false);
    const u = kontrolListesi({ gecikmeOrani: B("0.04") }).find((x) => x.kod === "YP-R02")!;
    expect(u.risk).toBe("DUSUK"); expect(u.oneri?.deger).toBe("0.04");
  });
  it("R10: 14 tetikler, 15 tetiklemez, 16 tetiklemez", () => {
    expect(var_({ cagriSuresiGun: B(14) }, "YP-R10")).toBe(true);
    expect(var_({ cagriSuresiGun: B(15) }, "YP-R10")).toBe(false);
    expect(var_({ cagriSuresiGun: B(16) }, "YP-R10")).toBe(false);
  });
  it("R23: 4/5 (0.8) tetiklemez, 0.79 tetikler", () => {
    expect(var_({ degisiklikHukmu: B({ oran: "0.8" }) }, "YP-R23")).toBe(false);
    expect(var_({ degisiklikHukmu: B({ oran: "0.79" }) }, "YP-R23")).toBe(true);
  });
  it("R27: tam 10 yıl tetiklemez, 10 yıl + 1 gün tetikler; ek/tadil tetikler; bugün yoksa değerlendirilmez", () => {
    const a = { planTarihi: B("2016-12-07") };
    expect(var_(a, "YP-R27", { bugun: "2026-12-07" })).toBe(false);
    expect(var_(a, "YP-R27", { bugun: "2026-12-08" })).toBe(true);
    expect(var_(a, "YP-R27")).toBe(false);
    expect(var_({ ekTadilVar: true }, "YP-R27")).toBe(true);
  });
  it("R27: 29 Şubat planı: hedef yıl artık değilse sınır 28 Şubat (28'inde tetiklemez, 1 Mart'ta tetikler)", () => {
    expect(var_({ planTarihi: B("2016-02-29") }, "YP-R27", { bugun: "2026-02-28" })).toBe(false);
    expect(var_({ planTarihi: B("2016-02-29") }, "YP-R27", { bugun: "2026-03-01" })).toBe(true);
  });
});

describe("kural bazında tetikleyen / tetiklemeyen", () => {
  const durumlar: [string, PlanAlanlari, PlanAlanlari, object?][] = [
    ["YP-R03", { gecikmeOrani: YOK }, { gecikmeOrani: B("0.05") }],
    ["YP-R04", { gecikmeYontemi: B("TAM_AY") }, { gecikmeYontemi: B("GUN") }],
    ["YP-R05", { gecikmeYontemi: B("BELIRSIZ"), gecikmeOrani: B("0.05") }, { gecikmeYontemi: B("BELIRSIZ"), gecikmeOrani: YOK }],
    ["YP-R06", { dagitimEsasi: YOK }, { dagitimEsasi: B("ARSA_PAYI") }],
    ["YP-R07", { dagitimEsasi: B("M2") }, { dagitimEsasi: B("ESIT") }],
    ["YP-R08", { dagitimEsasi: B("ESIT") }, { dagitimEsasi: B("ARSA_PAYI") }],
    ["YP-R09", { yakitIsinmaDagitimi: B({ esas: "SAYAC" }) }, { yakitIsinmaDagitimi: B({ esas: "ARSA" }), dagitimEsasi: B("ARSA_PAYI") }],
    ["YP-R11", { cagriSuresiGun: YOK }, { cagriSuresiGun: B(15) }],
    ["YP-R12", { tebligatUsulu: B(["EPOSTA"]) }, { tebligatUsulu: B(["EPOSTA", "TAAHHUTLU"]) }],
    ["YP-R13", { toplantiNisabi: B({ oran: "0.5", olcut: "YOK" }) }, { toplantiNisabi: B({ oran: "0.5", olcut: "IKISI" }) }],
    ["YP-R14", { evcilHayvan: B("YASAK") }, { evcilHayvan: B("KISITLI") }],
    ["YP-R15", { olaganToplantiAyi: YOK }, { olaganToplantiAyi: B({ ay: 3 }) }],
    ["YP-R16", { olaganToplantiAyi: B({ aralikYil: 2 }) }, { olaganToplantiAyi: B({ aralikYil: 1 }) }],
    ["YP-R17", { yoneticiSecimi: B({ tur: "TEK", sayi: 2 }) }, { yoneticiSecimi: B({ tur: "KURUL", sayi: 3, sureYil: 1 }) }],
    ["YP-R18", { denetci: B({ var: false }) }, { denetci: B({ var: true }) }],
    ["YP-R19", { isletmeProjesi: B({ var: true, itirazSuresiGun: 15 }) }, { isletmeProjesi: B({ var: true }) }],
    ["YP-R20", { kiraciSorumlulugu: B("KIRACI_KALEM") }, { kiraciSorumlulugu: B("MALIK") }],
    ["YP-R21", { mahsupHukmu: B("ANAPARA_ONCE") }, { mahsupHukmu: B("TAZMINAT_ONCE") }],
    ["YP-R22", { muafBolumler: B([{ bolum: "z", kalem: "k" }]) }, { muafBolumler: B([{ bolum: "z", kalem: "k", sayfaRef: 4 }]) }],
    ["YP-R24", { aidatVadeGunu: BEL }, { aidatVadeGunu: B(5) }],
    ["YP-R25", { bolumSayisi: B(40) }, { bolumSayisi: B(48) }, { daireSayisi: 48 }],
    ["YP-R26", { okunamiyor: true }, { okunamiyor: false }],
  ];
  for (const [kod, tetik, tetikleme, baglam] of durumlar) {
    it(`${kod} tetikler`, () => expect(var_(tetik, kod, baglam)).toBe(true));
    it(`${kod} tetiklemez`, () => expect(var_(tetikleme, kod, baglam)).toBe(false));
  }
  it("R16: toplu yapıda tetiklemez", () => expect(var_({ olaganToplantiAyi: B({ aralikYil: 2 }) }, "YP-R16", { toplulukYapi: true })).toBe(false));
  it("R09: yakıt bulunamadı + merkezi ısınma ipucu tetikler; ipucu yoksa tetiklemez", () => {
    expect(var_({ yakitIsinmaDagitimi: YOK }, "YP-R09", { merkeziIsinmaVar: true })).toBe(true);
    expect(var_({ yakitIsinmaDagitimi: YOK }, "YP-R09", {})).toBe(false);
  });
  it("R09: dağıtım esası ile ısınma esası farklıysa tetikler", () => {
    expect(var_({ dagitimEsasi: B("ARSA_PAYI"), yakitIsinmaDagitimi: B({ esas: "M2" }) }, "YP-R09")).toBe(true);
  });
  it("R21: ESKI_BORC / YOK tetiklemez; kural kodları 27 adet", () => {
    expect(var_({ mahsupHukmu: B("ESKI_BORC") }, "YP-R21")).toBe(false);
    expect(var_({ mahsupHukmu: B("YOK") }, "YP-R21")).toBe(false);
    expect(KURAL_KODLARI).toHaveLength(27);
  });
});

describe("genel davranış", () => {
  it("boş plan: uyarı yok (hiçbir alan ele alınmadı)", () => expect(kontrolListesi({})).toEqual([]));
  it("düşük güven (<0.7) BELIRSIZ sayılır; 0.7 sayılmaz", () => {
    expect(var_({ cagriSuresiGun: { deger: 7, durum: "BULUNDU", guven: 0.69 } }, "YP-R10")).toBe(false);
    expect(var_({ cagriSuresiGun: { deger: 7, durum: "BULUNDU", guven: 0.69 } }, "YP-R11")).toBe(true);
    expect(var_({ cagriSuresiGun: { deger: 7, durum: "BULUNDU", guven: 0.7 } }, "YP-R10")).toBe(true);
  });
  it("girdi değiştirilmez", () => {
    const a: PlanAlanlari = { cagriSuresiGun: { deger: 7, durum: "BULUNDU", guven: 0.1 } };
    const kopya = JSON.parse(JSON.stringify(a));
    kontrolListesi(a);
    expect(a).toEqual(kopya);
  });
  it("her uyarıda altNot; atıf ayrı alanda, tavsiye metnine eklenmez; dogrulandi=false", () => {
    const u = kontrolListesi({ gecikmeOrani: B("0.1"), dagitimEsasi: B("ESIT"), evcilHayvan: B("YASAK") });
    for (const x of u) {
      expect(x.altNot).toBe("Taslaktır, avukatınıza danışın.");
      if (x.atif) { expect(x.tavsiye).not.toContain("Atıf:"); expect(x.tavsiye).not.toContain("doğrulanmadı"); expect(x.dogrulandi).toBe(false); }
      expect(x.tavsiye).not.toMatch(/hukuka aykırı/i);
    }
  });
  it("Esikler ayarı: R01 öneri kapatılır; eşik değişir", () => {
    const u = kontrolListesi({ gecikmeOrani: B("0.10") }, {}, { r01KanuniOraniOner: false }).find((x) => x.kod === "YP-R01")!;
    expect(u.oneri).toBeUndefined();
    expect(var_({ cagriSuresiGun: B(10) }, "YP-R10", {}, { cagriMinGun: 7 })).toBe(false);
    expect(var_({ gecikmeOrani: YOK }, "YP-R03", {}, { planSessizVarsayilanOner: false })).toBe(true);
    expect(kontrolListesi({ gecikmeOrani: YOK }, {}, { planSessizVarsayilanOner: false })[0]!.oneri).toBeUndefined();
    expect(VARSAYILAN_ESIKLER.kanuniOranAylik).toBe("0.05");
  });
  it("R12 yalnız bilgi kapatılabilir", () => {
    const u = kontrolListesi({ tebligatUsulu: B(["EPOSTA"]) }, {}, { r12YalnizBilgi: false }).find((x) => x.kod === "YP-R12")!;
    expect(u.yalnizBilgi).toBe(false);
  });
  it("geçersiz oran metni çökmez", () => expect(() => kontrolListesi({ gecikmeOrani: B("abc") })).not.toThrow());
  it("desteklenmeyen öneriler desteklenir=false", () => {
    const u = kontrolListesi({ dagitimEsasi: B("KISI"), cagriSuresiGun: B(7) });
    for (const x of u) if (x.oneri && ["dagitimAnahtari", "cagriMinGun"].includes(x.oneri.ayarAlani)) expect(x.oneri.desteklenir).toBe(false);
  });
});

describe("oranNormallestir", () => {
  it("normalleştirir ve sınırları denetler", async () => {
    const { oranNormallestir } = await import("../src");
    expect(oranNormallestir("0.050")).toBe("0.05");
    expect(oranNormallestir("1")).toBe("1");
    expect(oranNormallestir("1.01")).toBeNull();
    expect(oranNormallestir("0")).toBeNull();
    expect(oranNormallestir("0", "1", true)).toBe("0");
    expect(oranNormallestir("-0.1")).toBeNull();
    expect(oranNormallestir("abc")).toBeNull();
    expect(oranNormallestir("0,05")).toBeNull();
  });
});
