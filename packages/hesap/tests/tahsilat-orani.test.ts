import { describe, it, expect } from "vitest";
import { tahsilatOrani, bakiyeHesapla } from "../src";

const T = (id: string, anaparaKurus: number, vade: string) => ({ id, anaparaKurus, vade });
const M = (borcId: string, tutarKurus: number, tur: "ANAPARA" | "TAZMINAT" = "ANAPARA") => ({ borcId, tur, tutarKurus });
const BUGUN = "2026-11-28";

describe("tahsilatOrani (tek tanım)", () => {
  it("normal: %75", () => {
    expect(tahsilatOrani([T("a", 100000, "2026-11-15"), T("b", 100000, "2026-10-15")], [M("a", 100000), M("b", 50000)], BUGUN).oran).toBe(75);
  });
  it("sıfır: vadesi gelen yok -> 100; boş girdi -> 100", () => {
    expect(tahsilatOrani([], [], BUGUN)).toEqual({ oran: 100, vadesiGelenKurus: 0, tahsilEdilenKurus: 0 });
    expect(tahsilatOrani([T("a", 100000, "2026-12-15")], [], BUGUN).oran).toBe(100);
  });
  it("vadesi gelmemiş (vade > bugün) hariç; vade günü dahil", () => {
    expect(tahsilatOrani([T("a", 100000, "2026-11-28"), T("b", 100000, "2026-11-29")], [], BUGUN).vadesiGelenKurus).toBe(100000);
  });
  it("pencere: 6 ay (Haziran dahil, Mayıs hariç), ay sınırı", () => {
    const r = tahsilatOrani([T("m", 100, "2026-05-31"), T("h", 200, "2026-06-01")], [], BUGUN);
    expect(r.vadesiGelenKurus).toBe(200);
    expect(tahsilatOrani([T("m", 100, "2026-05-31")], [], BUGUN, 7).vadesiGelenKurus).toBe(100);
  });
  it("yıl başı penceresi (Şubat, 6 ay -> Eylül önceki yıl)", () => {
    const r = tahsilatOrani([T("e", 100, "2025-09-01"), T("d", 100, "2025-08-31")], [], "2026-02-28");
    expect(r.vadesiGelenKurus).toBe(100);
  });
  it("tazminat hariç: TAZMINAT mahsubu sayılmaz", () => {
    expect(tahsilatOrani([T("a", 100000, "2026-10-15")], [M("a", 5000, "TAZMINAT")], BUGUN).tahsilEdilenKurus).toBe(0);
  });
  it("fazla ödeme (mahsup > anapara) borçta kırpılır", () => {
    expect(tahsilatOrani([T("a", 100000, "2026-10-15")], [M("a", 120000)], BUGUN).oran).toBe(100);
  });
  it("kuruş yuvarlama: 1/3 = 33,3; 2/3 = 66,7; 201/1600 = 12,5625 -> 12,6", () => {
    expect(tahsilatOrani([T("a", 3, "2026-10-15")], [M("a", 1)], BUGUN).oran).toBe(33.3);
    expect(tahsilatOrani([T("a", 3, "2026-10-15")], [M("a", 2)], BUGUN).oran).toBe(66.7);
    expect(tahsilatOrani([T("a", 1600, "2026-10-15")], [M("a", 201)], BUGUN).oran).toBe(12.6);
  });
  it("kısmi ödeme + motor mahsubu birlikte: tazminat mahsubu ana oranı etkilemez", () => {
    const borclar = [{ id: "a", kalem: "AIDAT", anaparaKurus: 100000, vade: "2026-09-10" }];
    const r = bakiyeHesapla(borclar, [{ tarih: "2026-11-01", tutarKurus: 60000 }], BUGUN);
    const o = tahsilatOrani(borclar, r.mahsuplar, BUGUN);
    const anapara = r.mahsuplar.filter((x) => x.tur === "ANAPARA").reduce((s, x) => s + x.tutarKurus, 0);
    expect(o.tahsilEdilenKurus).toBe(anapara);
    expect(o.tahsilEdilenKurus).toBeLessThan(60000); // bir kısmı tazminata gitti
  });
  it("geçersiz girdi", () => {
    expect(() => tahsilatOrani([], [], "2026-02-30")).toThrow();
    expect(() => tahsilatOrani([], [], BUGUN, 0)).toThrow();
    expect(() => tahsilatOrani([T("a", 1.5, "2026-10-01")], [], BUGUN)).toThrow();
  });
});
