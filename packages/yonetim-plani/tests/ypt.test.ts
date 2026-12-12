// YPT-1…7: docs/hukuk/yonetim-plani-analizi.md §4 senaryoları birebir (YPT-8 Aşama 2 / B4).
import { describe, expect, it } from "vitest";
import { kontrolListesi, ozet, type AlanDegeri, type PlanAlanlari } from "../src";

const B = <T,>(deger: T): AlanDegeri<T> => ({ deger, durum: "BULUNDU" });
const YOK = { durum: "BULUNAMADI" } as const;
const BELIRSIZ = { durum: "BELIRSIZ" } as const;
const kodlar = (a: PlanAlanlari, baglam = {}) => kontrolListesi(a, baglam).map((u) => u.kod).sort();

describe("YPT-1 temiz tipik plan", () => {
  const a: PlanAlanlari = {
    dagitimEsasi: B("ARSA_PAYI"), gecikmeOrani: B("0.05"), gecikmeYontemi: B("GUN"), aidatVadeGunu: B(5),
    olaganToplantiAyi: B({ ay: 1 }), cagriSuresiGun: B(15), tebligatUsulu: B(["IMZA", "TAAHHUTLU"]),
    yoneticiSecimi: B({ tur: "TEK", sayi: 1, sureYil: 1 }), denetci: B({ var: true }), isletmeProjesi: B({ var: true }),
  };
  it("uyarı yok", () => expect(kontrolListesi(a)).toEqual([]));
});

describe("YPT-2 oran 5'in üstünde, tam ay", () => {
  const a: PlanAlanlari = { gecikmeOrani: B("0.10"), gecikmeYontemi: B("TAM_AY") };
  it("R01 (YÜKSEK) + R04 (ORTA)", () => {
    const u = kontrolListesi(a);
    expect(u.map((x) => [x.kod, x.risk])).toEqual([["YP-R01", "YUKSEK"], ["YP-R04", "ORTA"]]);
    expect(u[0]!.oneri).toEqual({ ayarAlani: "gecikmeOraniAylik", deger: "0.05", desteklenir: true });
    expect(u[0]!.tavsiye).not.toContain("Atıf:");
    expect(u[0]!.atif).toBeTruthy();
    expect(u[0]!.dogrulandi).toBe(false);
  });
});

describe("YPT-3 dağıtım belirsiz, vade yok, gecikme hükmü yok", () => {
  const a: PlanAlanlari = {
    dagitimEsasi: B("BELIRSIZ"), gecikmeOrani: B("YOK"), aidatVadeGunu: YOK,
    olaganToplantiAyi: YOK, denetci: YOK, isletmeProjesi: YOK,
  };
  it("R06,R03,R24,R15,R18,R19", () => {
    expect(kodlar(a)).toEqual(["YP-R03", "YP-R06", "YP-R15", "YP-R18", "YP-R19", "YP-R24"]);
  });
  it("plan sessiz: kanuni varsayılan 'planda yok' etiketiyle önerilir", () => {
    const r03 = kontrolListesi(a).find((u) => u.kod === "YP-R03")!;
    expect(r03.etiket).toBe("PLANDA_YOK");
    expect(r03.oneri?.deger).toBe("0.05");
  });
  it("YÜKSEK önce", () => expect(kontrolListesi(a)[0]!.kod).toBe("YP-R06"));
});

describe("YPT-4 kısa çağrı, mesajla tebligat", () => {
  const a: PlanAlanlari = { cagriSuresiGun: B(7), tebligatUsulu: B(["EPOSTA", "DIGER"]) };
  it("R10 + R12 (R12 yalnız bilgi)", () => {
    const u = kontrolListesi(a);
    expect(u.map((x) => x.kod).sort()).toEqual(["YP-R10", "YP-R12"]);
    expect(u.every((x) => x.risk === "YUKSEK")).toBe(true);
    const r12 = u.find((x) => x.kod === "YP-R12")!;
    expect(r12.yalnizBilgi).toBe(true);
    expect(r12.oneri).toBeUndefined();
  });
});

describe("YPT-5 eşit dağıtım, muafiyet, kiracı", () => {
  const a: PlanAlanlari = { dagitimEsasi: B("ESIT"), muafBolumler: B([{ bolum: "dükkânlar", kalem: "asansör" }]), kiraciSorumlulugu: B("KARISIK") };
  it("R08,R22,R20", () => expect(kodlar(a)).toEqual(["YP-R08", "YP-R20", "YP-R22"]));
});

describe("YPT-6 ısınma ve mahsup", () => {
  const a: PlanAlanlari = { yakitIsinmaDagitimi: B({ esas: "KARMA", sabitYuzde: 30 }), mahsupHukmu: B("ANAPARA_ONCE") };
  it("R09,R21; öneri tazminatSirasi=ANAPARA_ONCE", () => {
    const u = kontrolListesi(a);
    expect(u.map((x) => x.kod).sort()).toEqual(["YP-R09", "YP-R21"]);
    expect(u.find((x) => x.kod === "YP-R21")!.oneri).toEqual({ ayarAlani: "tazminatSirasi", deger: "ANAPARA_ONCE", desteklenir: true });
  });
});

describe("YPT-7 toplantı aralığı uzun, nisap/değişiklik düşük, evcil hayvan", () => {
  const a: PlanAlanlari = {
    olaganToplantiAyi: B({ aralikYil: 2 }), toplantiNisabi: B({ oran: "0.5" }), degisiklikHukmu: B({ oran: "0.5" }), evcilHayvan: B("YASAK"),
  };
  it("R16,R23,R14,R13", () => expect(kodlar(a)).toEqual(["YP-R13", "YP-R14", "YP-R16", "YP-R23"]));
  it("özet sayıları", () => expect(ozet(kontrolListesi(a))).toEqual({ yuksek: 0, orta: 4, dusuk: 0 }));
});
