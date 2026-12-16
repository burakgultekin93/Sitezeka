// HS-41..HS-48 (docs/hukuk/kesin-kurallar.md bölüm 6) + Q-3/Q-4 ayar parametreleri (ONAY-18 (2026-12-04) onaylı varsayılan).
import { describe, expect, it } from "vitest";
import {
  cagriKontrol, iptalDavaSuresi, nisapHesapla, olaganToplantiKontrol, vekilSiniri,
  type Daire, type Katilim, type Oy, type ToplantiBilgisi,
} from "../src/index.js";

function bol(n: number, toplam: number): number[] {
  if (n === 0) { if (toplam !== 0) throw new Error("n=0 iken pay 0 olmalı"); return []; }
  const t = Math.floor(toplam / n), r = toplam % n;
  return Array.from({ length: n }, (_, i) => t + (i < r ? 1 : 0));
}
type G = [oy: number, pay: number];
/** N ve T toplamlı yapı; gruplar sırayla kabul/ret/hazır-oysuz katılım/yok. */
function yapi(N: number, T: number, g: { kabul?: G; ret?: G; yok?: G }) {
  const daireler: Daire[] = [], katilimlar: Katilim[] = [], oylar: Oy[] = [];
  let n = 0;
  const ekle = (grup: G | undefined, deger: "KABUL" | "RET" | null) => {
    const [oy, pay] = grup ?? [0, 0];
    for (const p of bol(oy, pay)) {
      const id = `D${++n}`;
      daireler.push({ id, arsaPayi: p, malikSayisi: 1 });
      if (deger) { katilimlar.push({ daireId: id }); oylar.push({ gundemId: "G1", daireId: id, deger }); }
    }
  };
  ekle(g.kabul, "KABUL"); ekle(g.ret, "RET"); ekle(g.yok, null);
  expect(daireler.length).toBe(N);
  expect(daireler.reduce((s, d) => s + d.arsaPayi, 0)).toBe(T);
  return { daireler, katilimlar, oylar };
}
const top = (nisapTuru: "BASIT" | "NITELIKLI" | "OYBIRLIGI", sira: 1 | 2 = 1): ToplantiBilgisi => ({ sira, gundem: [{ id: "G1", nisapTuru }] });

describe("HS-41 çağrı süresi (KR-25)", () => {
  it("HS-41 varsayılan (ONAY-18, 2026-12-04, TAM_GUN_HARIC fark >= 16): 11-29 uygun; 11-30 uyarı (fark 15); 12-01 uyarı (fark 14, engel değil)", () => {
    const a = cagriKontrol("2026-11-29", "2026-12-15", "2026-12-22");
    expect(a.cagriGun).toBe(16); expect(a.cagriSaglandi).toBe(true);
    const b = cagriKontrol("2026-11-30", "2026-12-15", "2026-12-22");
    expect(b.cagriGun).toBe(15); expect(b.cagriSaglandi).toBe(false); expect(b.uyarilar.length).toBeGreaterThan(0);
    const c = cagriKontrol("2026-12-01", "2026-12-15", "2026-12-22");
    expect(c.cagriGun).toBe(14); expect(c.cagriSaglandi).toBe(false); expect(c.uyarilar.length).toBeGreaterThan(0);
  });
  it("HS-41 eski değer (ayar cagriSayim=FARK, fark >= 15): 11-30 uygun; 12-01 uyarı", () => {
    const a = cagriKontrol("2026-11-30", "2026-12-15", "2026-12-22", { cagriSayim: "FARK" });
    expect(a.cagriGun).toBe(15); expect(a.cagriSaglandi).toBe(true);
    const b = cagriKontrol("2026-12-01", "2026-12-15", "2026-12-22", { cagriSayim: "FARK" });
    expect(b.cagriGun).toBe(14); expect(b.cagriSaglandi).toBe(false); expect(b.uyarilar.length).toBeGreaterThan(0);
  });
});

describe("HS-42 ikinci toplantı aralığı (KR-26)", () => {
  it("HS-42: 12-21 fark 6 uyarı; 12-22 fark 7 uygun; boş -> zorunlu alan uyarısı", () => {
    const a = cagriKontrol("2026-11-01", "2026-12-15", "2026-12-21");
    expect(a.ikinciAralikGun).toBe(6); expect(a.ikinciSaglandi).toBe(false);
    const b = cagriKontrol("2026-11-01", "2026-12-15", "2026-12-22");
    expect(b.ikinciAralikGun).toBe(7); expect(b.ikinciSaglandi).toBe(true);
    const c = cagriKontrol("2026-11-01", "2026-12-15", null);
    expect(c.ikinciSaglandi).toBeNull(); expect(c.uyarilar.join(" ")).toMatch(/belirtilmelidir/);
  });
});

describe("HS-43 toplantı nisabında eşitlik (KR-27)", () => {
  const ayarsiz = (k: G) => {
    const s = yapi(48, 12000, { kabul: k, yok: [48 - k[0], 12000 - k[1]] });
    return nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, top("BASIT")).toplanti;
  };
  it("HS-43: 24 oy / 6001 pay: oy sağlanmadı", () => { const t = ayarsiz([24, 6001]); expect(t.oy!.saglandi).toBe(false); expect(t.saglandi).toBe(false); });
  it("HS-43: 25 oy / 6000 pay: pay sağlanmadı", () => { const t = ayarsiz([25, 6000]); expect(t.pay!.saglandi).toBe(false); expect(t.saglandi).toBe(false); });
  it("HS-43: 25 oy / 6001 pay: sağlandı", () => { expect(ayarsiz([25, 6001]).saglandi).toBe(true); });
});

describe("HS-44 vekâlet sınırı tablosu (KR-32)", () => {
  it("HS-44: N -> vekilSiniri", () => {
    const beklenen: [number, number][] = [[30, 2], [40, 2], [41, 2], [48, 2], [100, 5], [159, 7], [160, 8]];
    for (const [n, s] of beklenen) expect(vekilSiniri(n)).toBe(s);
  });
});

describe("HS-45 nitelikli çoğunluk N=41 (KR-30)", () => {
  const r = (k: G) => {
    const s = yapi(41, 12000, { kabul: k, yok: [41 - k[0], 12000 - k[1]] });
    const sonuc = nisapHesapla(s.daireler, s.katilimlar, s.oylar, {}, top("NITELIKLI"));
    return sonuc.gundem[0]!;
  };
  it("HS-45: 33 oy / 9600 pay KABUL; eşikler 33 ve 9600", () => {
    const g = r([33, 9600]); expect(g.sonuc).toBe("KABUL"); expect(g.sayi!.gereken).toBe(33); expect(g.pay!.gereken).toBe(9600);
  });
  it("HS-45: 32 oy / 9700 pay KABUL EDİLMEDİ", () => { expect(r([32, 9700]).sonuc).toBe("RET"); });
  it("HS-45: 33 oy / 9599 pay KABUL EDİLMEDİ", () => { expect(r([33, 9599]).sonuc).toBe("RET"); });
});

describe("HS-46 ikinci toplantıda karar, eşitlik (KR-29)", () => {
  const r = (kabul: G, ret: G, ayar = {}) => {
    const s = yapi(48, 12000, { kabul, ret, yok: [38, 9600] });
    return nisapHesapla(s.daireler, s.katilimlar, s.oylar, ayar, top("BASIT", 2));
  };
  it("HS-46: kabul 5/1200 (katılan 10/2400): oy eşitliği -> KABUL EDİLMEDİ", () => {
    const x = r([5, 1200], [5, 1200]); expect(x.hazirOy).toBe(10); expect(x.hazirPay).toBe(2400); expect(x.gundem[0]!.sonuc).toBe("RET");
  });
  it("HS-46: kabul 6/1300 -> KABUL", () => { expect(r([6, 1300], [4, 1100]).gundem[0]!.sonuc).toBe("KABUL"); });
  it("HS-46: kabul 6/1200 -> pay eşitliği KABUL EDİLMEDİ", () => { expect(r([6, 1200], [4, 1200]).gundem[0]!.sonuc).toBe("RET"); });
  it("Q-4 ayarı (ONAY-18 (2026-12-04) onaylı varsayılan): YALNIZ_SAYI ile kabul 6/1200 KABUL; varsayılan SAYI_VE_PAY RET", () => {
    expect(r([6, 1200], [4, 1200], { ikinciToplantiOlcut: "YALNIZ_SAYI" }).gundem[0]!.sonuc).toBe("KABUL");
  });
});

describe("HS-47 olağan toplantı ayı (KR-34)", () => {
  it("HS-47: Mart uyarı; Ocak uyarı yok", () => {
    expect(olaganToplantiKontrol("2026-03-10", 1).uyarilar.length).toBeGreaterThan(0);
    expect(olaganToplantiKontrol("2027-01-20", 1).uyarilar).toHaveLength(0);
  });
});

describe("HS-48 iptal davası süresi (KR-35)", () => {
  it("HS-48: 2026-12-15 -> 2027-01-15 / 2027-06-15; 2026-08-31 -> 2026-09-30 / 2027-02-28; etiket", () => {
    const a = iptalDavaSuresi("2026-12-15", 1, 6);
    expect(a.iptalSonTarih).toBe("2027-01-15"); expect(a.azamiSure).toBe("2027-06-15"); expect(a.etiket).toBe("hukuki hesap değildir");
    const b = iptalDavaSuresi("2026-08-31", 1, 6);
    expect(b.iptalSonTarih).toBe("2026-09-30"); expect(b.azamiSure).toBe("2027-02-28");
  });
});
