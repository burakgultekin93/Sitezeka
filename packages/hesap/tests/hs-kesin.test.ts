// HS-25..HS-40, HS-49, HS-50 (docs/hukuk/kesin-kurallar.md bölüm 6). Tutarlar tamsayı kuruş.
import { describe, it, expect } from "vitest";
import {
  bakiyeHesapla, baslamisAySayisi, devirIsle, gecikmeAyariDogrula, gecikmeHesapla, giderDagit, giderSorumlusu,
  HesapHatasi, ihtarEsikVarsayilan, ihtarKademesi, ihtarMuhatabi, itirazSonTarihi, kiraciSorumluluk, saklamaBitisi,
  zamanasimiUyarisi, type IhtarDonem,
} from "../src";

describe("HS-25 kuruş artığı beraberliği (KR-10)", () => {
  it("HS-25: 3 kuruş, A-1 1/6, A-2 5/6: beraberlikte yalnız daire sırası -> 1 + 2", () => {
    const r = giderDagit(3, [{ id: "A-1", arsaPayi: 1 }, { id: "A-2", arsaPayi: 5 }], "ARSA_PAYI");
    expect(r.map((x) => x.payKurus)).toEqual([1, 2]);
  });
  it("HS-25: toplam her zaman tutara eşit (sıfır ve eşit bölünme dahil)", () => {
    expect(giderDagit(0, [{ id: "A-1", arsaPayi: 1 }, { id: "A-2", arsaPayi: 5 }], "ARSA_PAYI").map((x) => x.payKurus)).toEqual([0, 0]);
    expect(giderDagit(100, [{ id: "A-1", arsaPayi: 1 }, { id: "A-2", arsaPayi: 1 }, { id: "A-3", arsaPayi: 1 }], "ESIT").map((x) => x.payKurus)).toEqual([34, 33, 33]);
  });
});

describe("HS-26 devir bakiyesine tazminat işletilmez (KR-14)", () => {
  it("HS-26: DEVIR 2.000,00 / vade 2026-01-01 / hesap 2026-03-01 -> tazminat 0, bakiye 2.000,00", () => {
    const r = bakiyeHesapla([{ id: "d", kalem: "DEVIR", anaparaKurus: 200000, vade: "2026-01-01" }], [], "2026-03-01");
    expect(r.tazminatKalanToplamKurus).toBe(0);
    expect(r.borcBakiyesiKurus).toBe(200000);
  });
  it("HS-26 karşı kontrol: aynı girdi devir değil -> 59 gün, 196,67; bakiye 2.196,67", () => {
    const r = bakiyeHesapla([{ id: "a", kalem: "AIDAT", anaparaKurus: 200000, vade: "2026-01-01" }], [], "2026-03-01");
    expect(r.tazminatKalanToplamKurus).toBe(19667);
    expect(r.borcBakiyesiKurus).toBe(219667);
  });
});

describe("HS-27 vade hafta sonu, kayma yok (KR-04)", () => {
  it("HS-27: vade 2026-05-30 (Cumartesi), ödeme 2026-06-01 -> gün 2, 5,00 TL", () => {
    const r = gecikmeHesapla({ anaparaKurus: 150000, vade: "2026-05-30", odeme: "2026-06-01" });
    expect(r.gun).toBe(2);
    expect(r.tazminatKurus).toBe(500);
  });
});

describe("HS-28 ödeme tazminatı bile kapatmaz (KR-05, KR-08)", () => {
  it("HS-28: 20,00 ödeme tamamı tazminata; basit hesap; tahakkuk 66,67, kalan tazminat 46,67, bakiye 1.046,67", () => {
    const r = bakiyeHesapla(
      [{ id: "b", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-03-01" }],
      [{ tarih: "2026-03-31", tutarKurus: 2000 }],
      "2026-04-10",
    );
    expect(r.toplamTazminatTahakkukKurus).toBe(6667);
    expect(r.tazminatKalanToplamKurus).toBe(4667);
    expect(r.anaparaToplamKurus).toBe(100000);
    expect(r.borcBakiyesiKurus).toBe(104667);
  });
});

describe("HS-29 çoklu kalem, iki mahsup ayarı (KR-09)", () => {
  const borclar = [
    { id: "yakit", kalem: "YAKIT", anaparaKurus: 200000, vade: "2026-02-01" },
    { id: "aidat", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-03-01" },
  ];
  const odeme = [{ tarih: "2026-04-01", tutarKurus: 60000 }];
  const al = (r: ReturnType<typeof bakiyeHesapla>, id: string) => r.borclar.find((b) => b.id === id)!;
  it("HS-29: ESKI_BORC_ONCE: Yakıt 1.596,67 + 0; Aidat 1.000,00 + 51,67; toplam 2.648,34", () => {
    const r = bakiyeHesapla(borclar, odeme, "2026-04-01", { mahsupSirasi: "ESKI_BORC_ONCE" });
    expect(al(r, "yakit").anaparaKurus).toBe(159667); expect(al(r, "yakit").tazminatKurus).toBe(0);
    expect(al(r, "aidat").anaparaKurus).toBe(100000); expect(al(r, "aidat").tazminatKurus).toBe(5167);
    expect(r.borcBakiyesiKurus).toBe(264834);
  });
  it("HS-29: KALEM_SIRASI: Aidat 451,67 + 0; Yakıt 2.000,00 + 196,67; toplam 2.648,34", () => {
    const r = bakiyeHesapla(borclar, odeme, "2026-04-01", { mahsupSirasi: "KALEM_SIRASI" });
    expect(al(r, "aidat").anaparaKurus).toBe(45167); expect(al(r, "aidat").tazminatKurus).toBe(0);
    expect(al(r, "yakit").anaparaKurus).toBe(200000); expect(al(r, "yakit").tazminatKurus).toBe(19667);
    expect(r.borcBakiyesiKurus).toBe(264834);
  });
});

describe("HS-30 B yöntemi dayanak zorunlu (KR-07)", () => {
  it("HS-30: TAM_AY + dayanak boş -> doğrulama hatası; dolu -> kabul; A dayanaksız kabul", () => {
    expect(() => gecikmeAyariDogrula({ yontem: "TAM_AY", yontemDayanak: "" })).toThrow(HesapHatasi);
    expect(() => gecikmeAyariDogrula({ yontem: "TAM_AY", yontemDayanak: "   " })).toThrow(HesapHatasi);
    expect(() => gecikmeAyariDogrula({ yontem: "TAM_AY" })).toThrow(HesapHatasi);
    expect(() => gecikmeAyariDogrula({ yontem: "TAM_AY", yontemDayanak: "Yönetim planı m.12" })).not.toThrow();
    expect(() => gecikmeAyariDogrula({ yontem: "GUN_BAZLI" })).not.toThrow();
  });
  it("HS-30: dayanak doluyken HS-01 çalışır (50,00)", () => {
    gecikmeAyariDogrula({ yontem: "TAM_AY", yontemDayanak: "Yönetim planı m.12" });
    expect(gecikmeHesapla({ anaparaKurus: 100000, vade: "2026-01-31", odeme: "2026-02-28", yontem: "TAM_AY" }).tazminatKurus).toBe(5000);
  });
});

describe("HS-31 kiracı sorumluluğu dönemle sınırlı (KR-16)", () => {
  const donemler = ["2026-01", "2026-02", "2026-03"].map((donem) => ({ donem, kalanAnaparaKurus: 100000 }));
  it("HS-31: kira 2026-02-15 -> 2026-12-31: malik 3.000, kiracı en çok 2.000, toplam tahsil 3.000", () => {
    const r = kiraciSorumluluk(donemler, "2026-02-15", "2026-12-31");
    expect(r.malikSorumluKurus).toBe(300000);
    expect(r.kiraciEnCokKurus).toBe(200000);
    expect(r.toplamTahsilEdilebilirKurus).toBe(300000);
    expect(r.kesisenDonemler).toEqual(["2026-02", "2026-03"]);
  });
  it("HS-31: sıfır ve sınır: kira kesişmiyorsa 0; ödenmiş dönem sayılmaz; tutar toplamı aşamaz", () => {
    expect(kiraciSorumluluk(donemler, "2027-01-01", null).kiraciEnCokKurus).toBe(0);
    expect(kiraciSorumluluk([{ donem: "2026-02", kalanAnaparaKurus: 0 }], "2026-01-01", null).kiraciEnCokKurus).toBe(0);
    expect(kiraciSorumluluk(donemler, "2025-01-01", null).kiraciEnCokKurus).toBe(300000);
  });
});

describe("HS-32 kiracı kısmi ödemesi (KR-17)", () => {
  // Tazminat yok sayılır: oran 0. Kira 2026-02-15 -> 2026-12-31 => Şubat ve Mart kira dönemi.
  const borclar = [
    { id: "2026-01", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-01-01" },
    { id: "2026-02", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-02-01", kiraDonemi: true },
    { id: "2026-03", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-03-01", kiraDonemi: true },
  ];
  const kiraci = (r: ReturnType<typeof bakiyeHesapla>) =>
    kiraciSorumluluk(r.borclar.map((b) => ({ donem: b.id, kalanAnaparaKurus: b.anaparaKurus })), "2026-02-15", "2026-12-31");
  const hesap = (odeme: { borcId?: string }, ayar = {}) =>
    bakiyeHesapla(borclar, [{ tarih: "2026-04-01", tutarKurus: 80000, sifat: "KIRACI", ...odeme }], "2026-04-01", { gecikmeOraniAylik: "0", ...ayar });

  it("HS-32 eski değer (ayar kiraciOdemeMahsup=CARI_SIRASI, beyan yok): ESKI_BORC_ONCE -> Ocak 200,00 kalır; malik 2.200; kiracı 2.000", () => {
    const r = hesap({}, { kiraciOdemeMahsup: "CARI_SIRASI" });
    expect(r.borcBakiyesiKurus).toBe(220000);
    expect(r.borclar.find((b) => b.id === "2026-01")!.anaparaKurus).toBe(20000);
    expect(kiraci(r).kiraciEnCokKurus).toBe(200000);
  });
  it("HS-32 (b): kiracı Şubat'a yaptığını beyan eder -> Şubat 200,00 kalır; malik 2.200; kiracı 1.200", () => {
    const r = hesap({ borcId: "2026-02" }, { kiraciOdemeMahsup: "CARI_SIRASI" });
    expect(r.borcBakiyesiKurus).toBe(220000);
    expect(r.borclar.find((b) => b.id === "2026-02")!.anaparaKurus).toBe(20000);
    expect(kiraci(r).kiraciEnCokKurus).toBe(120000);
  });
  it("HS-32 (a) varsayılan (ONAY-18, 2026-12-04, KIRA_DONEMI_ONCE): beyan yok -> Şubat 200,00 kalır; malik 2.200; kiracı 1.200", () => {
    const r = hesap({});
    expect(r.borcBakiyesiKurus).toBe(220000);
    expect(r.borclar.find((b) => b.id === "2026-02")!.anaparaKurus).toBe(20000);
    expect(kiraci(r).kiraciEnCokKurus).toBe(120000);
  });
  it("HS-32: ödeme malik carisine işlenir (borç malik toplamından düşer), kiracı sorumluluğu toplamı aşmaz", () => {
    const r = hesap({}, { kiraciOdemeMahsup: "CARI_SIRASI" });
    expect(kiraci(r).kiraciEnCokKurus).toBeLessThanOrEqual(kiraci(r).malikSorumluKurus);
    expect(r.mahsuplar.every((m) => m.tutarKurus > 0)).toBe(true);
  });
});

describe("HS-33 yakıt sorumlusu (KR-18)", () => {
  it("HS-33 (a): ayar yok -> MALIK", () => { expect(giderSorumlusu("YAKIT").birincil).toBe("MALIK"); });
  it("HS-33 (b): KIRACI_BIRINCIL dayanak boş -> doğrulama hatası", () => {
    expect(() => giderSorumlusu("YAKIT", { yakitSorumlusu: "KIRACI_BIRINCIL", dayanak: "" })).toThrow(HesapHatasi);
  });
  it("HS-33 (c): dayanak 'Kurul kararı 2026/3' -> KIRACI_BIRINCIL, malik ikincil; aidat yine MALIK", () => {
    const a = { yakitSorumlusu: "KIRACI_BIRINCIL", dayanak: "Kurul kararı 2026/3" } as const;
    expect(giderSorumlusu("YAKIT", a)).toEqual({ birincil: "KIRACI_BIRINCIL", ikincil: "MALIK" });
    expect(giderSorumlusu("AIDAT", a).birincil).toBe("MALIK");
  });
});

describe("HS-34 devirde eski borç yansımaz (KR-15)", () => {
  it("HS-34: eski malik 1.200,00 kalır; yeni malik 0; uyarı kodu", () => {
    const r = devirIsle({ eskiMalikBorcKurus: 120000, devirTarihi: "2026-06-15" });
    expect(r.eskiMalikCariKurus).toBe(120000);
    expect(r.yeniMalikCariKurus).toBe(0);
    expect(r.eskiMalikEtiketi).toBe("eski malik");
    expect(r.uyariKodlari).toContain("DEVIR_ESKI_BORC_AVUKAT");
  });
  it("HS-34: negatif/kuruş olmayan tutar reddedilir", () => {
    expect(() => devirIsle({ eskiMalikBorcKurus: -1, devirTarihi: "2026-06-15" })).toThrow(HesapHatasi);
    expect(() => devirIsle({ eskiMalikBorcKurus: 1.5, devirTarihi: "2026-06-15" })).toThrow(HesapHatasi);
  });
});

const dn = (vade: string, kalan = 100000): IhtarDonem => ({ vade, tutarKurus: 100000, kalanAnaparaKurus: kalan });
const OCAK_MART = [dn("2026-01-01"), dn("2026-02-01"), dn("2026-03-01")];
const AYAR = { k1Gun: 7, k2Ay: 2, k3Ay: 3, ihtarEsikTutarKurus: 200000 };
const kad = (donemler: IhtarDonem[], hesap: string, tazminat = 0) =>
  ihtarKademesi({ donemler, kalanTazminatKurus: tazminat, hesapTarihi: hesap, ayar: AYAR });

describe("HS-35 ihtar önerisi (KR-20)", () => {
  it("HS-35: 3 başlamış ay, kalan 3.000 >= 2.000 -> K-3; düğme etkin", () => {
    const r = kad(OCAK_MART, "2026-03-02");
    expect(r.baslamisAy).toBe(3); expect(r.kademe).toBe("K3"); expect(r.ihtarDugmesiAktif).toBe(true);
  });
  it("HS-35: varsayılan eşik = 2 x son dönem aidatı (Q-5 ONAY-18)", () => {
    expect(ihtarEsikVarsayilan(OCAK_MART)).toBe(200000);
    expect(ihtarKademesi({ donemler: OCAK_MART, kalanTazminatKurus: 0, hesapTarihi: "2026-03-02" }).kademe).toBe("K3");
    expect(ihtarEsikVarsayilan([])).toBe(0);
  });
});

describe("HS-36 başlamış ay sınırları (KR-19, KR-20)", () => {
  it("HS-36: 2026-01-01 -> yok (vade günü gecikme sayılmaz)", () => { expect(kad(OCAK_MART, "2026-01-01").kademe).toBe("YOK"); expect(baslamisAySayisi(OCAK_MART, "2026-01-01")).toBe(0); });
  it("HS-36: 2026-01-05 -> 1 ay, vade+7 gelmedi -> yok", () => { const r = kad(OCAK_MART, "2026-01-05"); expect(r.baslamisAy).toBe(1); expect(r.kademe).toBe("YOK"); });
  it("HS-36: 2026-01-09 -> K-1", () => { expect(kad(OCAK_MART, "2026-01-09").kademe).toBe("K1"); });
  it("HS-36: 2026-03-01 -> 2 ay -> K-2", () => { const r = kad(OCAK_MART, "2026-03-01"); expect(r.baslamisAy).toBe(2); expect(r.kademe).toBe("K2"); });
  it("HS-36: 2026-03-02 -> 3 ay -> K-3", () => { expect(kad(OCAK_MART, "2026-03-02").kademe).toBe("K3"); });
  it("HS-36: K-1'den 30 gün sonra hâlâ açık -> K-2 (k2KaldiGun)", () => {
    const r = ihtarKademesi({ donemler: [dn("2026-01-01")], kalanTazminatKurus: 0, hesapTarihi: "2026-02-10", ayar: AYAR, k1GonderimTarihi: "2026-01-10" });
    expect(r.kademe).toBe("K2");
  });
});

describe("HS-37 tutar eşiği altında (KR-20)", () => {
  it("HS-37: 3 ay açık, kalan 300,00 < 2.000 -> K-2, 'yine de hazırlanabilir' notu, düğme etkin", () => {
    const r = kad(OCAK_MART.map((d) => dn(d.vade, 10000)), "2026-03-02");
    expect(r.baslamisAy).toBe(3); expect(r.toplamKalanAnaparaKurus).toBe(30000);
    expect(r.kademe).toBe("K2"); expect(r.notlar.join(" ")).toMatch(/yine de hazırlanabilir/); expect(r.ihtarDugmesiAktif).toBe(true);
  });
});

describe("HS-38 yalnız tazminat borcu (KR-22)", () => {
  it("HS-38: anapara 0, tazminat 120,00, 4 dönem -> öneri yok, bilgi notu, düğme etkin", () => {
    const d = ["2026-01-01", "2026-02-01", "2026-03-01", "2026-04-01"].map((v) => dn(v, 0));
    const r = kad(d, "2026-05-01", 12000);
    // Not: 4 dönem vadesi geçmiş ama kalan anapara 0 -> motor tanımına göre "başlamış (açık) ay" 0; belgedeki "açık ay 4" ifadesi tutarsız (Müdür'e not).
    expect(r.baslamisAy).toBe(0); expect(r.toplamKalanAnaparaKurus).toBe(0);
    expect(r.kademe).toBe("YOK"); expect(r.notlar.join(" ")).toMatch(/yalnızca gecikme tazminatı/i); expect(r.ihtarDugmesiAktif).toBe(true);
  });
});

describe("HS-39 muhatap ve kiracıya kopya (KR-23)", () => {
  it("HS-39: kiracı sorumlu bölüm: K-1 KIRACI, K-2 KIRACI, K-3 yalnız MALIK; kiraciyaKopya=false", () => {
    expect(ihtarMuhatabi("K1", true)).toEqual({ muhatap: "KIRACI", kiraciyaKopya: false });
    expect(ihtarMuhatabi("K2", true)).toEqual({ muhatap: "KIRACI", kiraciyaKopya: false });
    expect(ihtarMuhatabi("K3", true)).toEqual({ muhatap: "MALIK", kiraciyaKopya: false });
  });
  it("HS-39: kiracı yoksa her kademe MALIK", () => { expect(ihtarMuhatabi("K1", false).muhatap).toBe("MALIK"); });
});

describe("HS-40 zamanaşımı uyarısı (KR-24)", () => {
  it("HS-40: vade 2022-03-01, 4 yıl: 2026-02-28 yok; 2026-03-01 var", () => {
    expect(zamanasimiUyarisi("2022-03-01", "2026-02-28", 4)).toBe(false);
    expect(zamanasimiUyarisi("2022-03-01", "2026-03-01", 4)).toBe(true);
  });
  it("HS-40: yalnız uyarı: hesap engellenmez (bakiye yine hesaplanır)", () => {
    const r = bakiyeHesapla([{ id: "x", kalem: "AIDAT", anaparaKurus: 100000, vade: "2022-03-01" }], [], "2026-03-01");
    expect(r.borcBakiyesiKurus).toBeGreaterThan(100000);
  });
});

describe("HS-49 işletme projesi itiraz süresi (KR-36)", () => {
  it("HS-49: tebliğ 2026-12-01: 7 gün -> 2026-12-08; 15 gün -> 2026-12-16", () => {
    expect(itirazSonTarihi("2026-12-01", 7)).toBe("2026-12-08");
    expect(itirazSonTarihi("2026-12-01", 15)).toBe("2026-12-16");
    expect(itirazSonTarihi("2026-12-28", 7)).toBe("2027-01-04");
  });
});

describe("HS-50 saklama bitişi (KR-37)", () => {
  it("HS-50: gider belgesi 2026-05-10 -> 2036-12-31; karar defteri süresiz", () => {
    expect(saklamaBitisi("2026-05-10", "MALI", 10)).toBe("2036-12-31");
    expect(saklamaBitisi("2026-05-10", "KARAR_DEFTERI")).toBeNull();
  });
});
