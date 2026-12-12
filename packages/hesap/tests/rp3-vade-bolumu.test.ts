// RP-3b K3: bakiyeHesapla tek sakin borcu tanımı: vadesi gelmiş / yaklaşan / tazminat / avans.
import { describe, expect, it } from "vitest";
import { bakiyeHesapla } from "../src";

const AYAR = { gecikmeYontemi: "GUN_BAZLI", gecikmeOraniAylik: "0.05", gecikmeBolen: 30, mahsupSirasi: "ESKI_BORC_ONCE", tazminatSirasi: "TAZMINAT_ONCE" } as never;
const B = (id: string, vade: string, tutar: number, kalem = "AIDAT") => ({ id, kalem, anaparaKurus: tutar, vade });
const BUGUN = "2026-11-28";

describe("RP-3b K3 vade bölümü", () => {
  it("normal: vadesi gelmiş anapara + tazminat = Borç; gelmemiş = Yaklaşan; toplam = borcBakiyesi", () => {
    const r = bakiyeHesapla([B("a", "2026-10-28", 100000), B("b", "2026-12-15", 20834, "ELEKTRIK")], [], BUGUN, AYAR);
    expect(r.vadesiGelmisAnaparaKurus).toBe(100000);
    expect(r.yaklasanKurus).toBe(20834);
    expect(r.vadesiGelmisKurus).toBe(100000 + r.tazminatKalanToplamKurus);
    expect(r.tazminatKalanToplamKurus).toBeGreaterThan(0);
    expect(r.vadesiGelmisKurus + r.yaklasanKurus).toBe(r.borcBakiyesiKurus);
  });
  it("sıfır: borç yok", () => {
    const r = bakiyeHesapla([], [], BUGUN, AYAR);
    expect([r.vadesiGelmisKurus, r.yaklasanKurus, r.vadesiGelmisAnaparaKurus, r.alacakBakiyesiKurus]).toEqual([0, 0, 0, 0]);
  });
  it("vade günü Borç'a geçer (ONAY-25 S-2), ertesi gün Yaklaşan değil; tazminat vade günü işlemez", () => {
    const r = bakiyeHesapla([B("a", BUGUN, 5000)], [], BUGUN, AYAR);
    expect(r.vadesiGelmisKurus).toBe(5000);
    expect(r.yaklasanKurus).toBe(0);
    expect(r.tazminatKalanToplamKurus).toBe(0);
    const y = bakiyeHesapla([B("a", "2026-11-29", 5000)], [], BUGUN, AYAR);
    expect([y.vadesiGelmisKurus, y.yaklasanKurus]).toEqual([0, 5000]);
  });
  it("YK-B (HS-53): fazla ödeme vadesi gelmemiş borca OTOMATİK mahsup edilmez; alacak olarak durur, yaklaşan aynen", () => {
    // 1 vadesi gelmiş 1542,00 + yaklaşan 208,34; ödeme 2746,00: vadesi gelmiş kapanır, kalan 1204,00 avans, yaklaşan 208,34 dokunulmaz
    const r = bakiyeHesapla([B("a", "2026-11-05", 154200), B("b", "2026-12-15", 20834, "ELEKTRIK")], [{ tarih: "2026-11-05", tutarKurus: 274600 }], BUGUN, AYAR);
    expect(r.vadesiGelmisKurus).toBe(0);
    expect(r.yaklasanKurus).toBe(20834);
    expect(r.alacakBakiyesiKurus).toBe(274600 - 154200);
    // vade günü gelince avans otomatik mahsup edilir (S-7): yaklaşan 0, alacak = fazla
    const v = bakiyeHesapla([B("a", "2026-11-05", 154200), B("b", "2026-12-15", 20834, "ELEKTRIK")], [{ tarih: "2026-11-05", tutarKurus: 274600 }], "2026-12-15", AYAR);
    expect([v.vadesiGelmisKurus, v.yaklasanKurus]).toEqual([0, 0]);
    expect(v.alacakBakiyesiKurus).toBe(274600 - 154200 - 20834);
  });
  it("kısmi ödeme: önce eski borç; kalan vadesi gelmiş anapara doğru; yaklaşan dokunulmaz", () => {
    const r = bakiyeHesapla([B("a", "2026-11-05", 100000), B("b", "2026-12-05", 100000)], [{ tarih: "2026-11-28", tutarKurus: 30000 }], BUGUN, ({ ...(AYAR as object), tazminatSirasi: "ANAPARA_ONCE" }) as never);
    expect(r.yaklasanKurus).toBe(100000);
    expect(r.vadesiGelmisKurus + r.yaklasanKurus).toBe(r.borcBakiyesiKurus);
    expect(r.vadesiGelmisAnaparaKurus).toBe(70000);
  });
  it("ay sonu/şubat: 28 Şubat vadesi 28 Şubat hesap tarihinde vadesi gelmiş", () => {
    const r = bakiyeHesapla([B("a", "2027-02-28", 1000)], [], "2027-02-28", AYAR);
    expect(r.vadesiGelmisKurus).toBe(1000);
  });
});
