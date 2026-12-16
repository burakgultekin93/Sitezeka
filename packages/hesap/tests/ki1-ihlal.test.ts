// KI-1 testleri. Test adlarındaki T-xx numaraları docs/spec/kural-ihlali.md Bölüm 7 senaryolarıdır (R-xx kuralları).
import { describe, expect, it } from "vitest";
import {
  aktarimHatasi, bakiyeHesapla, cezaKarariKontrol, gunEkle, ihlalTuruDogrula, cezaItirazKalanGun, cezaItirazSonTarihi, cezaItirazSuredeMi,
  kesinlesmeHatasi, muhatapSec, ustSinirKurus, VARSAYILAN_CEZA_AYAR, type CezaGirdisi,
} from "../src";

const temel = (o: Partial<CezaGirdisi> = {}): CezaGirdisi => ({
  tutarKurus: 50000, dayanakTuru: "YP_MADDESI", ypMadde: "12", tutanakNo: "IHL-2026-0001", aktifCezaVar: false, uyariSayisi: 1,
  ayar: { ...VARSAYILAN_CEZA_AYAR }, ...o,
});

describe("KI-1 ceza kararı kuralları", () => {
  it("T-01: dayanak KURUL_KARARI, 500,00 TL, tutanak var -> kabul (dayanaksız sayılır, ek onay kutusu yok)", () => {
    expect(cezaKarariKontrol(temel({ dayanakTuru: "KURUL_KARARI", ypMadde: null })).hatalar).toEqual([]);
  });
  it("T-02: dayanak YP maddesi 12 -> kabul", () => {
    expect(cezaKarariKontrol(temel()).hatalar).toEqual([]);
  });
  it("T-03: YP maddesi seçili, madde boş -> reddedilir (R-02)", () => {
    for (const m of [null, "", "  "]) expect(cezaKarariKontrol(temel({ ypMadde: m })).hatalar.join()).toContain("madde numarası zorunlu");
  });
  it("T-04: aynı ihlale ikinci ceza (ilk aktif) -> reddedilir (R-03)", () => {
    expect(cezaKarariKontrol(temel({ aktifCezaVar: true })).hatalar.join()).toContain("ikinci ceza");
  });
  it("T-05: ilk ceza iptal (aktif ceza yok) -> ikinci karar kabul (R-03)", () => {
    expect(cezaKarariKontrol(temel({ aktifCezaVar: false })).hatalar).toEqual([]);
  });
  it("T-06: tutanak no boş -> reddedilir (R-04)", () => {
    for (const t of [null, undefined, "", " "]) expect(cezaKarariKontrol(temel({ tutanakNo: t })).hatalar.join()).toContain("Tutanak olmadan");
  });
  it("T-07: cezaUstSinirKurus=100000; 1.000,01 TL reddedilir, 1.000,00 kabul (R-06)", () => {
    const ayar = { uyariZorunlu: true, cezaUstSinirKurus: 100000 };
    expect(cezaKarariKontrol(temel({ ayar, tutarKurus: 100001 })).hatalar.join()).toContain("üst sınırı aşıyor");
    expect(cezaKarariKontrol(temel({ ayar, tutarKurus: 100000 })).hatalar).toEqual([]);
    expect(cezaKarariKontrol(temel({ tutarKurus: 99_999_999 })).hatalar).toEqual([]); // sınır boş = sınır yok
  });
  it("R-06: plan tutarı varsa üst sınır plan tutarıdır (ayar daha büyükse bile)", () => {
    expect(ustSinirKurus({ uyariZorunlu: true, cezaUstSinirKurus: 100000 }, 30000)).toBe(30000);
    expect(ustSinirKurus({ uyariZorunlu: true, cezaUstSinirKurus: null }, null)).toBeNull();
    expect(cezaKarariKontrol(temel({ planTutarKurus: 40000, tutarKurus: 40001 })).hatalar.join()).toContain("üst sınırı");
  });
  it("T-15: uyarısız ceza, uyariZorunlu açık -> reddedilir; gerekçeli atlama ile kabul + iz bayrağı (R-09)", () => {
    expect(cezaKarariKontrol(temel({ uyariSayisi: 0 })).hatalar.join()).toContain("yazılı uyarı");
    const a = cezaKarariKontrol(temel({ uyariSayisi: 0, uyariAtlaGerekce: "Ağır ihlal, ilk seferde" }));
    expect(a.hatalar).toEqual([]);
    expect(a.uyariAtlandi).toBe(true);
    expect(cezaKarariKontrol(temel({ uyariSayisi: 0, ayar: { uyariZorunlu: false, cezaUstSinirKurus: null } })).hatalar).toEqual([]);
    expect(cezaKarariKontrol(temel({ uyariSayisi: 1 })).uyariAtlandi).toBe(false);
  });
  it("T-16: aidat gecikmesi için ceza açma denemesi -> reddedilir (tür yok, R-05)", () => {
    expect(() => ihlalTuruDogrula("AIDAT_GECIKMESI")).toThrow(/gecikme tazminatı/);
    expect(() => ihlalTuruDogrula("AVANS_GECIKME")).toThrow(/gecikme tazminatı/);
    expect(() => ihlalTuruDogrula("BILINMEYEN")).toThrow(/Geçersiz ihlal türü/);
    expect(ihlalTuruDogrula("GURULTU")).toBe("GURULTU");
  });
  it("sıfır/negatif/kesirli tutar reddedilir", () => {
    for (const t of [0, -1, 10.5]) expect(cezaKarariKontrol(temel({ tutarKurus: t })).hatalar.join()).toContain("tam sayı");
  });
});

describe("KI-1 mahsup ve tazminat (R-10)", () => {
  const aidat = { id: "a", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-01-01" };
  const ceza = { id: "c", kalem: "CEZAI_SART", anaparaKurus: 30000, vade: "2026-01-01" };
  it("T-08: aidat 1.000 (vadesi geçmiş) + ceza 300; ödeme 1.000 -> aidata gider, ceza 300 açık", () => {
    const r = bakiyeHesapla([ceza, aidat], [{ tarih: "2026-01-01", tutarKurus: 100000 }], "2026-01-01");
    expect(r.kalemBakiyeleri.AIDAT!.toplamKurus).toBe(0);
    expect(r.kalemBakiyeleri.CEZAI_SART!.toplamKurus).toBe(30000);
  });
  it("T-08b: ceza vadesi daha eski olsa da (ESKI_BORC_ONCE) ve KALEM_SIRASI ile de en sonda", () => {
    const eskiCeza = { ...ceza, vade: "2025-06-01" };
    for (const mahsupSirasi of ["ESKI_BORC_ONCE", "KALEM_SIRASI"] as const) {
      const r = bakiyeHesapla([eskiCeza, aidat], [{ tarih: "2026-01-01", tutarKurus: 100000 }], "2026-01-01", { mahsupSirasi });
      expect(r.kalemBakiyeleri.AIDAT!.toplamKurus).toBe(0);
      expect(r.kalemBakiyeleri.CEZAI_SART!.toplamKurus).toBe(30000);
    }
  });
  it("T-08c: kiracı ödemesi (kira dönemi önceliği) cezayı öne alamaz", () => {
    const kiraCeza = { ...ceza, kiraDonemi: true };
    const r = bakiyeHesapla([kiraCeza, aidat], [{ tarih: "2026-01-01", tutarKurus: 100000, sifat: "KIRACI" }], "2026-01-01");
    expect(r.kalemBakiyeleri.AIDAT!.toplamKurus).toBe(0);
    expect(r.kalemBakiyeleri.CEZAI_SART!.toplamKurus).toBe(30000);
  });
  it("T-09: ceza 300 TL, vadesi 60 gün geçti -> tazminat 0,00; ayrı kalem satırı", () => {
    const r = bakiyeHesapla([{ ...ceza, vade: "2026-01-01" }], [], "2026-03-02");
    expect(r.toplamTazminatTahakkukKurus).toBe(0);
    expect(r.tazminatKalanToplamKurus).toBe(0);
    expect(r.kalemBakiyeleri.CEZAI_SART).toEqual({ anaparaKurus: 30000, tazminatKurus: 0, toplamKurus: 30000 });
  });
  it("T-09b: tazminatsizKalemler=[] ayarında bile ceza tazminat işletmez (ayardan bağımsız)", () => {
    const r = bakiyeHesapla([ceza], [], "2026-06-30", { tazminatsizKalemler: [] });
    expect(r.toplamTazminatTahakkukKurus).toBe(0);
  });
  it("T-10: ödeme 1.200; borç aidat 1.000 + tazminat 50 + ceza 300 -> aidat+tazminat kapanır, ceza 150 açık", () => {
    // Aidat tazminatı tam 50,00 olsun: 1.000 TL, 30 gün, %5 aylık = 50,00 (gün bazlı, bölen 30).
    const a = { id: "a", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-01-01" };
    const c = { id: "c", kalem: "CEZAI_SART", anaparaKurus: 30000, vade: "2026-01-01" };
    const r = bakiyeHesapla([c, a], [{ tarih: "2026-01-31", tutarKurus: 120000 }], "2026-01-31");
    const aidatB = r.borclar.find((b) => b.id === "a")!;
    expect(aidatB.toplamTazminatTahakkuku).toBe(5000);
    expect(aidatB.toplamKurus).toBe(0);
    expect(r.kalemBakiyeleri.CEZAI_SART!.toplamKurus).toBe(15000);
    expect(r.borcBakiyesiKurus).toBe(15000);
    expect(r.alacakBakiyesiKurus).toBe(0);
  });
  it("kısmi ödeme ve fazla ödeme: ödeme yalnız ceza kalemine yetiyorsa ceza kapanır, fazlası avans", () => {
    const r = bakiyeHesapla([ceza], [{ tarih: "2026-02-01", tutarKurus: 50000 }], "2026-02-01");
    expect(r.borcBakiyesiKurus).toBe(0);
    expect(r.alacakBakiyesiKurus).toBe(20000);
  });
  it("sıfır: borç yok -> bakiye 0", () => {
    expect(bakiyeHesapla([], [], "2026-02-01").borcBakiyesiKurus).toBe(0);
  });
});

describe("KI-1 muhatap (R-07 güncel: malik ya da kiracı; varsayılan malik)", () => {
  it("T-11: varsayılan malik; kiracı seçilirse kiracı + bildirim kiracıya ve malike", () => {
    expect(muhatapSec({ malikCariVar: true, kiraciCariVar: true })).toEqual({ muhatap: "MALIK", bildirimAlicilari: ["MALIK"] });
    expect(muhatapSec({ muhatap: "KIRACI", malikCariVar: true, kiraciCariVar: true })).toEqual({ muhatap: "KIRACI", bildirimAlicilari: ["KIRACI", "MALIK"] });
  });
  it("kiracı carisi yoksa kiracı muhatap reddedilir", () => {
    expect(() => muhatapSec({ muhatap: "KIRACI", malikCariVar: true, kiraciCariVar: false })).toThrow(/kiracı/);
    expect(() => muhatapSec({ malikCariVar: false, kiraciCariVar: true })).toThrow(/malik/);
  });
});

describe("KI-1 itiraz süresi ve aktarım (R-11)", () => {
  it("gün ekleme: ay sonu, şubat, artık yıl, yıl sonu", () => {
    expect(gunEkle("2026-01-31", 15)).toBe("2026-02-15");
    expect(gunEkle("2026-02-20", 15)).toBe("2026-03-07");
    expect(gunEkle("2028-02-20", 15)).toBe("2028-03-06");
    expect(gunEkle("2026-12-25", 15)).toBe("2027-01-09");
  });
  it("itiraz süresi 15 gün: son gün dahil, sonrası dışarıda; ayar değişirse süre değişir", () => {
    expect(cezaItirazSonTarihi("2026-12-10")).toBe("2026-12-25");
    expect(cezaItirazSuredeMi("2026-12-10", "2026-12-25")).toBe(true);
    expect(cezaItirazSuredeMi("2026-12-10", "2026-12-26")).toBe(false);
    expect(cezaItirazSuredeMi("2026-12-10", "2026-12-09")).toBe(false);
    expect(cezaItirazSuredeMi("2026-12-10", "2026-12-26", 30)).toBe(true);
    expect(cezaItirazKalanGun("2026-12-10", "2026-12-20")).toBe(5);
    expect(cezaItirazKalanGun("2026-12-10", "2027-01-20")).toBe(0);
    expect(() => cezaItirazSonTarihi("2026-12-10", 0)).toThrow();
    expect(() => cezaItirazSonTarihi("2026-13-10")).toThrow();
  });
  it("kesinleştirme: itirazsız süre dolmadan olmaz; itirazlıysa gerekçe zorunlu", () => {
    const g = { bildirimTarihi: "2026-12-10", itirazGun: 15 };
    expect(kesinlesmeHatasi({ ...g, bugun: "2026-12-25", itirazVar: false })).toContain("süresi dolmadı");
    expect(kesinlesmeHatasi({ ...g, bugun: "2026-12-26", itirazVar: false })).toBeNull();
    expect(kesinlesmeHatasi({ ...g, bugun: "2026-12-11", itirazVar: true })).toContain("gerekçe");
    expect(kesinlesmeHatasi({ ...g, bugun: "2026-12-11", itirazVar: true, sonucGerekce: "Gerekçesiz bulundu" })).toBeNull();
  });
  it("T-12: itiraz açıkken aktarım pasif; yalnız KESINLESTI aktarılır", () => {
    expect(aktarimHatasi("ITIRAZLI")).toContain("İtiraz açıkken");
    expect(aktarimHatasi("AKTIF")).toContain("kesinleşmiş");
    expect(aktarimHatasi("IPTAL")).toContain("kesinleşmiş");
    expect(aktarimHatasi("KESINLESTI")).toBeNull();
  });
});

describe("ONAY-63: kesinleşmemiş ceza avanstan otomatik düşmez", () => {
  const aidat = { id: "a", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-01-10" };
  const ceza = (mahsupDisi: boolean) => ({ id: "c", kalem: "CEZAI_SART", anaparaKurus: 50000, vade: "2026-03-01", mahsupDisi });
  const od = [{ tarih: "2026-02-01", tutarKurus: 130000 }];
  it("avanslı dairede ceza kesilince avans aynen kalır, ceza açık görünür", () => {
    const r = bakiyeHesapla([aidat, ceza(true)], od, "2026-04-01");
    expect(r.alacakBakiyesiKurus).toBeGreaterThan(0);
    expect(r.borclar.find((b) => b.id === "c")!.toplamKurus).toBe(50000);
    expect(r.mahsuplar.some((m) => m.borcId === "c")).toBe(false);
  });
  it("kesinleşince (bayrak kalkar) avans cezaya mahsup edilir", () => {
    const a = bakiyeHesapla([aidat, ceza(true)], od, "2026-04-01");
    const b = bakiyeHesapla([aidat, ceza(false)], od, "2026-04-01");
    const avans = a.alacakBakiyesiKurus;
    expect(b.alacakBakiyesiKurus).toBe(0);
    expect(b.borclar.find((x) => x.id === "c")!.toplamKurus).toBe(50000 - avans);
  });
  it("açık borcId ile seçilen ceza kesinleşmeden de mahsup edilir", () => {
    const r = bakiyeHesapla([aidat, ceza(true)], [{ ...od[0]!, borcId: "c" }], "2026-04-01");
    expect(r.mahsuplar.some((m) => m.borcId === "c")).toBe(true);
  });
});
