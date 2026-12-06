import { describe, expect, it } from "vitest";
import { cagriKontrol, nisapHesapla, vekaletKontrol, vekilSiniri, type Daire, type Katilim, type Oy, type OyDegeri } from "../src/index.js";

/** n daireye toplam payı tam sayı olarak böler (artık ilk dairelere). */
function bol(n: number, toplam: number): number[] {
  if (n === 0) { if (toplam !== 0) throw new Error("n=0 iken pay 0 olmalı"); return []; }
  const t = Math.floor(toplam / n), r = toplam % n;
  return Array.from({ length: n }, (_, i) => t + (i < r ? 1 : 0));
}

type G = [oy: number, pay: number];
/** N=48, T=12000 yapısı: kabul + ret + çekimser = hazır; yok = hazır olmayan. Pay toplamı 12000 olmalı. */
function senaryo(g: { kabul?: G; ret?: G; cekimser?: G; yok?: G }) {
  const daireler: Daire[] = [], katilimlar: Katilim[] = [], oylar: Oy[] = [];
  let n = 0;
  const ekle = (grup: G | undefined, deger: OyDegeri | null) => {
    const [oy, pay] = grup ?? [0, 0];
    for (const p of bol(oy, pay)) {
      const id = `D${++n}`;
      daireler.push({ id, arsaPayi: p, malikSayisi: 1 });
      if (deger) { katilimlar.push({ daireId: id }); oylar.push({ gundemId: "G1", daireId: id, deger }); }
    }
  };
  ekle(g.kabul, "KABUL"); ekle(g.ret, "RET"); ekle(g.cekimser, "CEKIMSER"); ekle(g.yok, null);
  expect(daireler.length).toBe(48);
  expect(daireler.reduce((s, d) => s + d.arsaPayi, 0)).toBe(12000);
  return { daireler, katilimlar, oylar };
}
const g1 = (nisapTuru: "BASIT" | "NITELIKLI" | "OYBIRLIGI" = "BASIT", sira: 1 | 2 = 1) => ({ sira, gundem: [{ id: "G1", nisapTuru }] });

describe("GK-01 ilk toplantı, kabul", () => {
  const s = senaryo({ kabul: [26, 6600], ret: [4, 1200], yok: [18, 4200] });
  it("TOPLAM (varsayılan)", () => {
    const r = nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, g1());
    expect(r.hazirOy).toBe(30); expect(r.hazirPay).toBe(7800);
    expect(r.toplanti.oy!.gereken).toBe(25); expect(r.toplanti.pay!.gereken).toBe(6001);
    expect(r.toplanti.saglandi).toBe(true);
    const g = r.gundem[0]!;
    expect(g.sonuc).toBe("KABUL"); expect(g.sayi!.saglandi).toBe(true); expect(g.pay!.saglandi).toBe(true);
    expect(g.modeller).toEqual({ TOPLAM: true, KATILAN: true });
    expect(g.uyarilar).toHaveLength(0);
    expect(g.aciklama).toContain("kaynağını kontrol edin");
  });
  it("KATILAN: 26 > 15, 6600 > 3900", () => {
    const g = nisapHesapla(s.daireler, s.katilimlar, s.oylar, { kararNisabiTabani: "KATILAN" }, g1()).gundem[0]!;
    expect(g.sonuc).toBe("KABUL"); expect(g.uygulananModel).toBe("KATILAN"); expect(g.sayi!.taban).toBe(30);
  });
});

describe("GK-02 sayı var, pay yok", () => {
  it("(a) 26 oy / 5400: toplantı nisabı YOK", () => {
    const s = senaryo({ cekimser: [26, 5400], yok: [22, 6600] });
    const r = nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, g1());
    expect(r.toplanti.oy!.saglandi).toBe(true);
    expect(r.toplanti.pay!.saglandi).toBe(false);
    expect(r.toplanti.saglandi).toBe(false);
    expect(r.gundem[0]!.sonuc).toBe("NISAP_YOK");
  });
  const s = senaryo({ kabul: [25, 5800], ret: [5, 1200], yok: [18, 5000] });
  it("(b) TOPLAM: kabul edilmedi", () => {
    const r = nisapHesapla(s.daireler, s.katilimlar, s.oylar, { kararNisabiTabani: "TOPLAM" }, g1());
    expect(r.hazirOy).toBe(30); expect(r.hazirPay).toBe(7000); expect(r.toplanti.saglandi).toBe(true);
    const g = r.gundem[0]!;
    expect(g.sayi!.saglandi).toBe(true); expect(g.pay!.saglandi).toBe(false);
    expect(g.sonuc).toBe("RET");
    expect(g.modeller).toEqual({ TOPLAM: false, KATILAN: true });
    expect(g.uyarilar.join(" ")).toContain("ONAY-GK-3");
  });
  it("(b) KATILAN: 25 > 15 ve 5800 > 3500 -> kabul; modeller farklı uyarısı", () => {
    const g = nisapHesapla(s.daireler, s.katilimlar, s.oylar, { kararNisabiTabani: "KATILAN" }, g1()).gundem[0]!;
    expect(g.sonuc).toBe("KABUL"); expect(g.pay!.taban).toBe(7000);
    expect(g.uyarilar.join(" ")).toContain("ONAY-GK-3");
  });
});

describe("GK-03 paylı mülkiyet", () => {
  // 25 bölüm temsil: B-5 (250, iki paydaş) + 24 bölüm toplam 5800; diğer 23 bölüm kalan pay.
  const kur = (temsilci: boolean, paydasSatiri: number) => {
    const daireler: Daire[] = [{ id: "B-5", arsaPayi: 250, malikSayisi: 2 }];
    const katilimlar: Katilim[] = [];
    for (let i = 0; i < paydasSatiri; i++) katilimlar.push({ daireId: "B-5", temsilciVar: temsilci });
    bol(24, 5800).forEach((p, i) => { daireler.push({ id: `D${i}`, arsaPayi: p, malikSayisi: 1 }); katilimlar.push({ daireId: `D${i}` }); });
    bol(23, 12000 - 250 - 5800).forEach((p, i) => daireler.push({ id: `Y${i}`, arsaPayi: p, malikSayisi: 1 }));
    return { daireler, katilimlar };
  };
  it("(a) iki paydaş + temsilci: oy 25 (26 malik kaydı değil), pay 6050", () => {
    const s = kur(true, 2);
    expect(s.katilimlar.length).toBe(26);
    const r = nisapHesapla(s.daireler, s.katilimlar, []);
    expect(r.toplamOy).toBe(48); expect(r.toplamPay).toBe(12000);
    expect(r.hazirOy).toBe(25); expect(r.hazirPay).toBe(6050);
    expect(r.toplanti.saglandi).toBe(true);
  });
  it("(b) tek paydaş, yetki yok: oy sayılmaz + uyarı, oy 24, pay 5800, nisap YOK", () => {
    const s = kur(false, 1);
    const r = nisapHesapla(s.daireler, s.katilimlar, []);
    expect(r.hazirOy).toBe(24); expect(r.hazirPay).toBe(5800);
    expect(r.toplanti.saglandi).toBe(false);
    expect(r.uyarilar.join(" ")).toContain("B-5");
  });
});

describe("GK-04 vekâlet sınırı", () => {
  const dr = (n: number): Daire[] => Array.from({ length: n }, (_, i) => ({ id: `B-${i + 1}`, arsaPayi: 250, malikSayisi: 1 }));
  const vk = (vekilId: string, ids: string[]): Katilim[] => ids.map((daireId) => ({ daireId, vekilId }));
  it("sınırlar: 48 -> 2 (floor(48*5/100)), 30 -> 2", () => {
    expect(vekilSiniri(48)).toBe(2); expect(vekilSiniri(30)).toBe(2); expect(vekilSiniri(40)).toBe(2);
    expect(vekilSiniri(200)).toBe(10);
  });
  it("(a) N=48, V1 3 bölüm: sayılan 2, aşan 1; katılan oy 1 azalır", () => {
    const k = vk("V1", ["B-1", "B-2", "B-3"]);
    const v = vekaletKontrol(k, 48);
    expect(v.sinir).toBe(2);
    expect(v.vekiller[0]).toMatchObject({ vekilId: "V1", toplam: 3, sayilan: 2, asan: 1, dusenDaireler: ["B-3"] });
    expect(v.hatalar).toHaveLength(1);
    const r = nisapHesapla(dr(48), k, []);
    expect(r.hazirOy).toBe(2); expect(r.hazirPay).toBe(500);
    expect(r.uyarilar.join(" ")).toContain("V1");
  });
  it("(b) N=30: sınır 2, sayılan 2, aşan 1", () => {
    const v = vekaletKontrol(vk("V2", ["B-1", "B-2", "B-3"]), 30);
    expect(v.sinir).toBe(2);
    expect(v.vekiller[0]).toMatchObject({ sayilan: 2, asan: 1 });
  });
  it("(c) N=48, V3 2 bölüm: aşım yok", () => {
    const v = vekaletKontrol(vk("V3", ["B-1", "B-2"]), 48);
    expect(v.vekiller[0]).toMatchObject({ sayilan: 2, asan: 0 });
    expect(v.hatalar).toHaveLength(0); expect(v.dusenDaireler).toHaveLength(0);
  });
  it("vekilsiz katılım hata üretmez; farklı vekiller ayrı sayılır", () => {
    const k = [...vk("A", ["B-1", "B-2"]), ...vk("B", ["B-3", "B-4"]), { daireId: "B-5" }];
    expect(vekaletKontrol(k, 48).hatalar).toHaveLength(0);
  });
});

describe("GK-05 ikinci toplantı", () => {
  it("çağrı 15 gün, ikinci toplantı 7 gün", () => {
    const c = cagriKontrol("2026-11-30", "2026-12-15", "2026-12-22", { cagriSayim: "FARK" }); // Q-3 ONAY-18: FARK sayımı (varsayılan TAM_GUN_HARIC)
    expect(c.cagriGun).toBe(15); expect(c.cagriSaglandi).toBe(true);
    expect(c.ikinciAralikGun).toBe(7); expect(c.ikinciSaglandi).toBe(true); expect(c.uyarilar).toHaveLength(0);
  });
  it("ilk toplantı: 20 oy / 5000 -> nisap sağlanamadı", () => {
    const s = senaryo({ cekimser: [20, 5000], yok: [28, 7000] });
    const r = nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, g1("BASIT", 1));
    expect(r.toplanti.saglandi).toBe(false);
  });
  const s = senaryo({ kabul: [9, 2100], ret: [6, 1500], yok: [33, 8400] });
  it("ikinci toplantı: nisap aranmaz, KATILAN: kabul", () => {
    const r = nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, g1("BASIT", 2));
    expect(r.hazirOy).toBe(15); expect(r.hazirPay).toBe(3600);
    expect(r.toplanti.aranir).toBe(false); expect(r.toplanti.saglandi).toBe(true);
    const g = r.gundem[0]!;
    expect(g.uygulananModel).toBe("KATILAN"); expect(g.sonuc).toBe("KABUL");
    expect(g.modeller).toEqual({ TOPLAM: false, KATILAN: true });
  });
  it("ILK_TOPLANTI_GIBI alternatifi: nisap aranır, 15 oy yetmez", () => {
    const r = nisapHesapla(s.daireler, s.katilimlar, s.oylar, { ikinciToplantiKurali: "ILK_TOPLANTI_GIBI" }, g1("BASIT", 2));
    expect(r.toplanti.saglandi).toBe(false);
    expect(r.gundem[0]!.sonuc).toBe("NISAP_YOK");
  });
});

describe("GK-06 nitelikli çoğunluk (4/5)", () => {
  it("(a) 40 oy / 9500: pay yetmez", () => {
    const s = senaryo({ kabul: [40, 9500], yok: [8, 2500] });
    const g = nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, g1("NITELIKLI")).gundem[0]!;
    expect(g.sayi!.gereken).toBe(39); expect(g.pay!.gereken).toBe(9600);
    expect(g.sayi!.saglandi).toBe(true); expect(g.pay!.saglandi).toBe(false); expect(g.sonuc).toBe("RET");
  });
  it("(b) 39 oy / 9600: eşitlik sağlar", () => {
    const s = senaryo({ kabul: [39, 9600], yok: [9, 2400] });
    expect(nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, g1("NITELIKLI")).gundem[0]!.sonuc).toBe("KABUL");
  });
  it("(c) ikinci toplantı, 20 oy / 5000: kolaylık yok -> kabul edilmedi", () => {
    const s = senaryo({ kabul: [20, 5000], yok: [28, 7000] });
    const r = nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, g1("NITELIKLI", 2));
    expect(r.gundem[0]!.sonuc).toBe("RET"); expect(r.gundem[0]!.gecti).toBe(false);
  });
});

describe("ek durumlar", () => {
  it("tam yarı = sağlanmaz (24 oy, 6000 pay)", () => {
    const s = senaryo({ cekimser: [24, 6000], yok: [24, 6000] });
    const r = nisapHesapla(s.daireler, s.katilimlar, s.oylar);
    expect(r.toplanti.oy!.saglandi).toBe(false); expect(r.toplanti.pay!.saglandi).toBe(false);
  });
  it("katılım yok: hazır 0, nisap yok", () => {
    const s = senaryo({ yok: [48, 12000] });
    const r = nisapHesapla(s.daireler, [], []);
    expect(r.hazirOy).toBe(0); expect(r.toplanti.saglandi).toBe(false);
  });
  it("oybirliği: tek ret yeter", () => {
    const s = senaryo({ kabul: [47, 11900], ret: [1, 100] });
    expect(nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, g1("OYBIRLIGI")).gundem[0]!.sonuc).toBe("RET");
  });
  it("katılmayan dairenin oyu yok sayılır", () => {
    const s = senaryo({ kabul: [30, 7800], yok: [18, 4200] });
    const r = nisapHesapla(s.daireler, s.katilimlar, [...s.oylar, { gundemId: "G1", daireId: "D48", deger: "KABUL" }], {}, g1());
    expect(r.gundem[0]!.kabulOy).toBe(30);
    expect(r.uyarilar.join(" ")).toContain("D48");
  });
  it("çağrı süresi kısa: uyarı", () => {
    const c = cagriKontrol("2026-12-05", "2026-12-15", null);
    expect(c.cagriSaglandi).toBe(false); expect(c.uyarilar).toHaveLength(2);
  });
  it("ay sonu/şubat gün farkı", () => {
    expect(cagriKontrol("2027-02-15", "2027-03-02", "2027-03-09").cagriGun).toBe(15);
  });
});
