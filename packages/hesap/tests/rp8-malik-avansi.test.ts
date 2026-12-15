// RP-8 (ONAY-80 A, Burak 2026-12-15): malik devir (açılış) alacağı yalnız malikin sorumlu olduğu borca otomatik mahsup edilir;
// kiracının sorumlu olduğu borca YÖNETİCİ ONAYI olmadan düşmez (avans olarak bekler). HS-65 (TASLAK — AVUKAT ONAYI BEKLİYOR).
//  HS-65a malik devir alacağı + kiracı dönem borcu -> otomatik mahsup yok; bekleyen / uygulanabilir tutar
//  HS-65b aynı alacak + malik kalemi (demirbaş) borcu -> mahsup var; kiracı borcu aynı vadede olsa bile dokunulmaz
//  HS-65c onaylı uygulama sonrası bakiye (kısmi, tam, fazlası malikte kalır, kuruş yuvarlama)
//  HS-65d kısıtsız ödemeler eski davranış; kısıtlı avans diğer avansı engellemez
import { describe, expect, it } from "vitest";
import { bakiyeHesapla, type Borc, type Odeme } from "../src";

const AYAR = { gecikmeYontemi: "GUN_BAZLI", gecikmeOraniAylik: "0.05", gecikmeBolen: 30, mahsupSirasi: "ESKI_BORC_ONCE", tazminatSirasi: "TAZMINAT_ONCE", tazminatsizKalemler: ["DEVIR"] };
const hesap = (b: Borc[], o: Odeme[], t: string) => bakiyeHesapla(b, o, t, AYAR as never);
const KIRACI_AIDAT: Borc = { id: "k-aidat", kalem: "AIDAT", anaparaKurus: 80000, vade: "2026-02-01", sorumlu: "KIRACI" };
const MALIK_DEMIRBAS: Borc = { id: "m-demirbas", kalem: "DEMIRBAS", anaparaKurus: 60000, vade: "2026-02-01" };
const DEVIR_ALACAK: Odeme = { tarih: "2026-01-01", tutarKurus: 100000, kapsam: "MALIK_BORCU" };
const kalan = (r: ReturnType<typeof hesap>, id: string) => r.borclar.find((b) => b.id === id)!;
const mahsupToplam = (r: ReturnType<typeof hesap>, id: string) => r.mahsuplar.filter((m) => m.borcId === id).reduce((s, m) => s + m.tutarKurus, 0);

describe("HS-65a malik devir alacağı + kiracı dönem borcu: otomatik mahsup yok", () => {
  it("vade günü (02-01): alacak 1.000,00 durur, kiracı borcu 800,00 açık, mahsup yok; uygulanabilir 800,00", () => {
    const r = hesap([KIRACI_AIDAT], [DEVIR_ALACAK], "2026-02-01");
    expect(r.mahsuplar).toEqual([]);
    expect(r.alacakBakiyesiKurus).toBe(100000);
    expect(r.borcBakiyesiKurus).toBe(80000);
    expect(r.vadesiGelmisKurus).toBe(80000);
    expect(r.malikAvansiBekleyenKurus).toBe(100000);
    expect(r.malikAvansiUygulanabilirKurus).toBe(80000);
    expect(r.malikAvansiKalanlari).toEqual([{ odemeSira: 0, kalanKurus: 100000 }]);
  });
  it("02-10 (9 gün): tazminat 80000 x 0,05 / 30 x 9 = 1.200 kuruş işler; uygulanabilir 812,00 (tazminat dahil), alacak yine 1.000,00", () => {
    const r = hesap([KIRACI_AIDAT], [DEVIR_ALACAK], "2026-02-10");
    expect(kalan(r, "k-aidat").tazminatKurus).toBe(1200);
    expect(r.borcBakiyesiKurus).toBe(81200);
    expect(r.alacakBakiyesiKurus).toBe(100000);
    expect(r.malikAvansiUygulanabilirKurus).toBe(81200);
  });
  it("vadesi gelmemiş kiracı borcu varken (01-20) uygulanabilir 0; alacak durur (HS-60 ile aynı)", () => {
    const r = hesap([KIRACI_AIDAT], [DEVIR_ALACAK], "2026-01-20");
    expect(r.alacakBakiyesiKurus).toBe(100000);
    expect(r.malikAvansiUygulanabilirKurus).toBe(0);
  });
  it("kapsamsız (eski davranış) aynı veri: avans vade gününde kiracı borcuna OTOMATİK düşer", () => {
    const r = hesap([KIRACI_AIDAT], [{ tarih: "2026-01-01", tutarKurus: 100000 }], "2026-02-01");
    expect(mahsupToplam(r, "k-aidat")).toBe(80000);
    expect(r.alacakBakiyesiKurus).toBe(20000);
  });
  it("ödeme günü: kısıtlı ödeme vadesi gelmiş kiracı borcuna da düşmez", () => {
    const r = hesap([KIRACI_AIDAT], [{ tarih: "2026-03-01", tutarKurus: 50000, kapsam: "MALIK_BORCU" }], "2026-03-01");
    expect(r.mahsuplar).toEqual([]);
    expect(r.alacakBakiyesiKurus).toBe(50000);
  });
});

describe("HS-65b malik kalemi borcu: mahsup var", () => {
  it("demirbaş (malik) 600,00 vade günü avanstan düşer; kalan avans 400,00 kiracı borcuna gitmez", () => {
    const r = hesap([MALIK_DEMIRBAS], [DEVIR_ALACAK], "2026-02-01");
    expect(mahsupToplam(r, "m-demirbas")).toBe(60000);
    expect(r.alacakBakiyesiKurus).toBe(40000);
    expect(r.borcBakiyesiKurus).toBe(0);
    expect(r.malikAvansiBekleyenKurus).toBe(40000);
    expect(r.malikAvansiUygulanabilirKurus).toBe(0); // kiracı borcu yok
  });
  it("aynı vadede kiracı aidatı (kalem sırasında önce) ve malik demirbaşı: avans demirbaşa düşer, aidata dokunulmaz", () => {
    const r = hesap([KIRACI_AIDAT, MALIK_DEMIRBAS], [DEVIR_ALACAK], "2026-02-01");
    expect(mahsupToplam(r, "m-demirbas")).toBe(60000);
    expect(mahsupToplam(r, "k-aidat")).toBe(0);
    expect(r.alacakBakiyesiKurus).toBe(40000);
    expect(r.borcBakiyesiKurus).toBe(80000);
    expect(r.malikAvansiUygulanabilirKurus).toBe(40000);
    // kapsamsız karşılaştırma: aidat önce (kalem sırası) 800,00, demirbaşa 200,00
    const eski = hesap([KIRACI_AIDAT, MALIK_DEMIRBAS], [{ tarih: "2026-01-01", tutarKurus: 100000 }], "2026-02-01");
    expect(mahsupToplam(eski, "k-aidat")).toBe(80000);
    expect(mahsupToplam(eski, "m-demirbas")).toBe(20000);
  });
  it("devir borcu (malik, tazminatsız) avanstan düşer: devir ESKI_BORC_ONCE", () => {
    const devir: Borc = { id: "devir", kalem: "DEVIR", anaparaKurus: 30000, vade: "2026-01-01" };
    const r = hesap([devir, KIRACI_AIDAT], [{ ...DEVIR_ALACAK, tutarKurus: 50000 }], "2026-02-01");
    // aynı gün (01-01) ödeme + devir borcu vadesi: ödeme günü vadesi gelen borca düşer
    expect(mahsupToplam(r, "devir")).toBe(30000);
    expect(r.alacakBakiyesiKurus).toBe(20000);
    expect(mahsupToplam(r, "k-aidat")).toBe(0);
  });
});

describe("HS-65c onaylı uygulama: malik avansının kiracı borcuna uygulanan parçası", () => {
  // Uygulama = DEVIR alacağının bölünmesi: kalan (MALIK_BORCU) + uygulanan (KIRACI_BORCU, onay tarihi). Toplam değişmez.
  it("300,00 uygula (vade günü): kiracı borcu 500,00, malik avansı 700,00 bekler; uygulanabilir 500,00", () => {
    const o: Odeme[] = [{ ...DEVIR_ALACAK, tutarKurus: 70000 }, { tarih: "2026-02-01", tutarKurus: 30000, kapsam: "KIRACI_BORCU" }];
    const r = hesap([KIRACI_AIDAT], o, "2026-02-01");
    expect(mahsupToplam(r, "k-aidat")).toBe(30000);
    expect(r.borcBakiyesiKurus).toBe(50000);
    expect(r.alacakBakiyesiKurus).toBe(70000);
    expect(r.malikAvansiBekleyenKurus).toBe(70000);
    expect(r.malikAvansiUygulanabilirKurus).toBe(50000);
    // toplam net: uygulamadan önce alacak 1.000 - borç 800 = 200; sonra 700 - 500 = 200 (net değişmez)
    expect(r.alacakBakiyesiKurus - r.borcBakiyesiKurus).toBe(20000);
  });
  it("tam uygulama (800,00): kiracı borcu 0; malik avansı 200,00 kalır", () => {
    const o: Odeme[] = [{ ...DEVIR_ALACAK, tutarKurus: 20000 }, { tarih: "2026-02-01", tutarKurus: 80000, kapsam: "KIRACI_BORCU" }];
    const r = hesap([KIRACI_AIDAT], o, "2026-02-01");
    expect(r.borcBakiyesiKurus).toBe(0);
    expect(r.alacakBakiyesiKurus).toBe(20000);
    expect(r.malikAvansiUygulanabilirKurus).toBe(0);
  });
  it("gecikmeli uygulama (02-10), kuruş yuvarlama: 12.345 x 0,05 / 30 x 9 = 185,175 -> 185; uygulama 125,30 ile borç sıfırlanır", () => {
    const b: Borc = { id: "k", kalem: "AIDAT", anaparaKurus: 12345, vade: "2026-02-01", sorumlu: "KIRACI" };
    const once = hesap([b], [{ ...DEVIR_ALACAK, tutarKurus: 20000 }], "2026-02-10");
    expect(once.malikAvansiUygulanabilirKurus).toBe(12530);
    const o: Odeme[] = [{ ...DEVIR_ALACAK, tutarKurus: 20000 - 12530 }, { tarih: "2026-02-10", tutarKurus: 12530, kapsam: "KIRACI_BORCU" }];
    const r = hesap([b], o, "2026-02-10");
    expect(r.borcBakiyesiKurus).toBe(0);
    expect(r.alacakBakiyesiKurus).toBe(7470);
    expect(r.mahsuplar.map((m) => `${m.tur}:${m.tutarKurus}`)).toEqual(["TAZMINAT:185", "ANAPARA:12345"]);
  });
  it("uygulanan parça kiracı borcundan fazlaysa fazlası kiracı kapsamlı avansta bekler; malik borcuna GİTMEZ", () => {
    const o: Odeme[] = [{ tarih: "2026-02-01", tutarKurus: 100000, kapsam: "KIRACI_BORCU" }];
    const r = hesap([KIRACI_AIDAT, MALIK_DEMIRBAS], o, "2026-02-01");
    expect(mahsupToplam(r, "k-aidat")).toBe(80000);
    expect(mahsupToplam(r, "m-demirbas")).toBe(0);
    expect(r.alacakBakiyesiKurus).toBe(20000);
    expect(r.malikAvansiBekleyenKurus).toBe(0); // bu parça MALIK_BORCU değil
  });
  it("sıfır tutarlı ödeme/borç: bakiye 0, uygulanabilir 0", () => {
    const r = hesap([], [], "2026-02-01");
    expect(r.malikAvansiBekleyenKurus).toBe(0);
    expect(r.malikAvansiUygulanabilirKurus).toBe(0);
  });
});

describe("HS-65d kısıtsız ödemeler etkilenmez; kısıtlı avans diğer avansı engellemez", () => {
  it("kısıtlı devir avansı (01-01) + kapsamsız normal ödeme (01-05): vade günü normal avans kiracı borcuna düşer", () => {
    const o: Odeme[] = [{ ...DEVIR_ALACAK, tutarKurus: 70000 }, { tarih: "2026-01-05", tutarKurus: 50000 }];
    const r = hesap([KIRACI_AIDAT], o, "2026-02-01");
    expect(mahsupToplam(r, "k-aidat")).toBe(50000);
    expect(kalan(r, "k-aidat").anaparaKurus).toBe(30000);
    expect(r.alacakBakiyesiKurus).toBe(70000);
    expect(r.malikAvansiBekleyenKurus).toBe(70000);
    expect(r.malikAvansiUygulanabilirKurus).toBe(30000);
  });
  it("sorumlu/kapsam verilmeyen eski girdi: sonuç aynı, yeni alanlar 0", () => {
    const r = hesap([{ id: "a", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-02-01" }], [{ tarih: "2026-02-01", tutarKurus: 100000 }], "2026-02-01");
    expect(r.borcBakiyesiKurus).toBe(0);
    expect(r.malikAvansiBekleyenKurus).toBe(0);
    expect(r.malikAvansiKalanlari).toEqual([]);
  });
});
