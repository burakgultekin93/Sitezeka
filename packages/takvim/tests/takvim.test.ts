import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  donemleriUret, eksikListesi, sablondanOlustur, dogrulanmamisSablonlar, VARSAYILAN_YUKUMLULUKLER,
  type Kategori, type Kayit, type Yukumluluk,
} from "../src/index.js";

const y = (p: Partial<Yukumluluk>): Yukumluluk => ({
  id: "T", ad: "Test", kategori: "BAKIM", periyot: "AYLIK", baslangic: "2026-01-01", vadeGunu: 15, ...p,
});
const vadeler = (yk: Yukumluluk, b: string, s: string) => donemleriUret(yk, b, s).map((o) => o.vade);

describe("donemleriUret", () => {
  it("aylık: her ay vade günü", () => {
    expect(vadeler(y({}), "2026-01-01", "2026-04-30")).toEqual(["2026-01-15", "2026-02-15", "2026-03-15", "2026-04-15"]);
  });
  it("ay sonu taşması: 31 -> şubat 28, artık yıl 29, 30 günlük aylar", () => {
    const yk = y({ vadeGunu: 31, baslangic: "2027-01-01" });
    expect(vadeler(yk, "2027-01-01", "2027-04-30")).toEqual(["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"]);
    expect(vadeler(y({ vadeGunu: 31, baslangic: "2028-01-01" }), "2028-02-01", "2028-02-29")).toEqual(["2028-02-29"]);
    expect(vadeler(y({ vadeGunu: 30, baslangic: "2028-01-01" }), "2028-02-01", "2028-02-29")).toEqual(["2028-02-29"]);
  });
  it("SON_GUN", () => {
    expect(vadeler(y({ vadeGunu: "SON_GUN" }), "2026-02-01", "2026-04-30")).toEqual(["2026-02-28", "2026-03-31", "2026-04-30"]);
  });
  it("6 aylık: başlangıç ayına sabitli, yıl sınırını geçer", () => {
    const yk = y({ periyot: "ALTI_AYLIK", baslangic: "2026-05-01" });
    expect(vadeler(yk, "2026-01-01", "2028-01-31")).toEqual(["2026-05-15", "2026-11-15", "2027-05-15", "2027-11-15"]);
  });
  it("2 aylık, 3 aylık, yıllık", () => {
    expect(vadeler(y({ periyot: "IKI_AYLIK", baslangic: "2026-01-01" }), "2026-01-01", "2026-12-31").length).toBe(6);
    expect(vadeler(y({ periyot: "UC_AYLIK", baslangic: "2026-02-01" }), "2026-01-01", "2026-12-31")).toEqual(["2026-02-15", "2026-05-15", "2026-08-15", "2026-11-15"]);
    expect(vadeler(y({ periyot: "YILLIK", baslangic: "2026-03-10", vadeGunu: "SON_GUN" }), "2026-01-01", "2028-12-31"))
      .toEqual(["2026-03-31", "2027-03-31", "2028-03-31"]);
  });
  it("mevsimlik: belirtilen aylar, yıllar arası", () => {
    const yk = y({ periyot: "MEVSIMLIK", aylar: [6, 11], baslangic: "2026-06-01" });
    expect(vadeler(yk, "2026-01-01", "2027-12-31")).toEqual(["2026-06-15", "2026-11-15", "2027-06-15", "2027-11-15"]);
  });
  it("mevsimlik aylar eksik/geçersizse hata", () => {
    expect(() => donemleriUret(y({ periyot: "MEVSIMLIK" }), "2026-01-01", "2026-12-31")).toThrow();
    expect(() => donemleriUret(y({ periyot: "MEVSIMLIK", aylar: [13] }), "2026-01-01", "2026-12-31")).toThrow();
  });
  it("başlangıçtan önce ve bitişten sonra üretilmez; aktif=false boş; aralık ters boş", () => {
    expect(vadeler(y({ baslangic: "2026-03-01" }), "2026-01-01", "2026-03-31")).toEqual(["2026-03-15"]);
    expect(vadeler(y({ bitis: "2026-02-20" }), "2026-01-01", "2026-12-31")).toEqual(["2026-01-15", "2026-02-15"]);
    expect(donemleriUret(y({ aktif: false }), "2026-01-01", "2026-12-31")).toEqual([]);
    expect(donemleriUret(y({}), "2026-12-31", "2026-01-01")).toEqual([]);
  });
  it("vade, aralık sınırında dahil", () => {
    expect(vadeler(y({}), "2026-03-15", "2026-03-15")).toEqual(["2026-03-15"]);
    expect(vadeler(y({}), "2026-03-16", "2026-04-14")).toEqual([]);
  });
  it("geçersiz tarih hata verir", () => {
    expect(() => donemleriUret(y({}), "2026-02-30", "2026-12-31")).toThrow();
  });
});

describe("eksikListesi - durumlar", () => {
  const yk = y({ id: "A", ad: "Asansör bakımı", baslangic: "2026-11-01", vadeGunu: 15 });
  const durumu = (bugun: string, kayitlar: Kayit[] = []) => eksikListesi([yk], kayitlar, bugun).olaylar.find((o) => o.donem === "2026-11")!;
  it("BEKLIYOR (8 gün kala), YAKLASIYOR (7 gün kala ve vade günü), GECIKTI (vade+1)", () => {
    expect(durumu("2026-11-07").durum).toBe("BEKLIYOR");
    expect(durumu("2026-11-08")).toMatchObject({ durum: "YAKLASIYOR", kalanGun: 7 });
    expect(durumu("2026-11-15")).toMatchObject({ durum: "YAKLASIYOR", kalanGun: 0 });
    expect(durumu("2026-11-16")).toMatchObject({ durum: "GECIKTI", gecikmeGun: 1 });
  });
  it("YAPILDI kaydı olayı kapatır; BEKLIYOR/GECIKTI kaydı kapatmaz", () => {
    expect(durumu("2026-11-28", [{ yukumlulukId: "A", donem: "2026-11", durum: "YAPILDI" }]).durum).toBe("YAPILDI");
    expect(durumu("2026-11-28", [{ yukumlulukId: "A", donem: "2026-11", durum: "BEKLIYOR" }]).durum).toBe("GECIKTI");
    expect(durumu("2026-11-28", [{ yukumlulukId: "B", donem: "2026-11", durum: "YAPILDI" }]).durum).toBe("GECIKTI");
  });
  it("gecikme günü ay/yıl sınırında doğru", () => {
    const yy = y({ baslangic: "2026-12-01", vadeGunu: 15 });
    const o = eksikListesi([yy], [], "2027-01-10").eksikler[0]!;
    expect(o.gecikmeGun).toBe(26);
  });
  it("geç yapılan (kayıt sonradan) eksik olmaz", () => {
    expect(eksikListesi([yk], [{ yukumlulukId: "A", donem: "2026-11", durum: "YAPILDI", tamamlanma: "2026-11-20" }], "2026-11-28").eksikler).toEqual([]);
  });
  it("öneri metni: bakım", () => {
    expect(durumu("2026-11-28").oneri).toBe("Asansör bakımı yapılmadı (13 gün gecikti) — firmayı arayın, bakım formunu yükleyin.");
  });
  it("öneri her kategori için dolu, yapılanda null", () => {
    const kat: Kategori[] = ["BAKIM", "FATURA", "MAAS", "YASAL", "HIZMET"];
    const yk5 = kat.map((k) => y({ id: k, kategori: k, baslangic: "2026-11-01" }));
    const r = eksikListesi(yk5, [], "2026-11-28");
    expect(r.eksikler.every((e) => e.oneri && e.oneri.includes("—"))).toBe(true);
    const yapildi = eksikListesi(yk5, kat.map((k) => ({ yukumlulukId: k, donem: "2026-11", durum: "YAPILDI" as const })), "2026-11-28");
    expect(yapildi.olaylar.every((o) => o.oneri === null)).toBe(true);
  });
  it("boş girdi", () => {
    const r = eksikListesi([], [], "2026-11-28");
    expect(r).toMatchObject({ olaylar: [], eksikler: [], aylikOzet: [] });
  });
  it("ay özeti: sıfır eksik ve kategori kırılımı", () => {
    const r = eksikListesi([yk, y({ id: "F", kategori: "FATURA", baslangic: "2026-11-01", vadeGunu: 20 })], [], "2026-11-28");
    expect(r.aylikOzet).toEqual([{ donem: "2026-11", baslik: "Kasım 2026: 2 eksik", eksik: 2, kategoriBazli: { BAKIM: 1, FATURA: 1 } }]);
    const tam = eksikListesi([yk], [{ yukumlulukId: "A", donem: "2026-11", durum: "YAPILDI" }], "2026-11-28");
    expect(tam.aylikOzet[0]!.baslik).toBe("Kasım 2026: 0 eksik");
  });
  it("bitis seçeneği ilerideki olayları BEKLIYOR olarak getirir", () => {
    const r = eksikListesi([y({ baslangic: "2026-11-01" })], [], "2026-11-28", { bitis: "2027-01-31" });
    expect(r.olaylar.map((o) => [o.donem, o.durum])).toEqual([["2026-11", "GECIKTI"], ["2026-12", "BEKLIYOR"], ["2027-01", "BEKLIYOR"]]);
  });
});

interface DemoYk { id: string; ad: string; tur: string; periyot: string; vadeGun: number }
interface DemoOlay { yukumlulukId: string; donem: string; durum: string; tamamlanmaTarihi: string | null }
const demo = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../../demo-dosyalar/demo-veri/yukumlulukler.json"), "utf8")) as {
  referansTarih: string; yukumlulukler: DemoYk[]; olaylar: DemoOlay[];
};

describe("demo verisi (28.11.2026)", () => {
  const kategori: Record<string, Kategori> = { bakim: "BAKIM", fatura: "FATURA", maas: "MAAS", hizmet: "HIZMET" };
  const baslangic: Record<string, string> = { "YK-03": "2026-05-01" };
  const yukler: Yukumluluk[] = demo.yukumlulukler.map((d) => ({
    id: d.id, ad: d.ad, kategori: kategori[d.tur]!, vadeGunu: d.vadeGun, baslangic: baslangic[d.id] ?? "2026-06-01",
    periyot: d.periyot === "aylik" ? "AYLIK" : d.periyot === "6ay" ? "ALTI_AYLIK" : "MEVSIMLIK",
    ...(d.periyot === "yaz-kis" ? { aylar: [6, 11] } : {}),
  }));
  const kayitlar: Kayit[] = demo.olaylar.map((o) => ({
    yukumlulukId: o.yukumlulukId, donem: o.donem, durum: o.durum === "yapildi" ? "YAPILDI" : "BEKLIYOR", tamamlanma: o.tamamlanmaTarihi,
  }));

  it("beklenen olaylar demo olaylarıyla birebir aynı küme", () => {
    const r = eksikListesi(yukler, kayitlar, demo.referansTarih);
    const bek = r.olaylar.map((o) => `${o.yukumlulukId}|${o.donem}|${o.vade}`).sort();
    const dem = demo.olaylar.map((o) => `${o.yukumlulukId}|${o.donem}|${(o as unknown as { vade: string }).vade}`).sort();
    expect(bek).toEqual(dem);
  });
  it("eksikler: YK-01, YK-02, YK-03, YK-07 (4 eksik)", () => {
    const r = eksikListesi(yukler, kayitlar, demo.referansTarih);
    expect(r.eksikler.map((e) => e.yukumlulukId).sort()).toEqual(["YK-01", "YK-02", "YK-03", "YK-07"]);
    expect(r.aylikOzet.find((a) => a.donem === "2026-11")).toMatchObject({ baslik: "Kasım 2026: 4 eksik", eksik: 4, kategoriBazli: { BAKIM: 3, FATURA: 1 } });
    expect(r.eksikler.filter((e) => e.yukumlulukId === "YK-07")[0]).toMatchObject({ gecikmeGun: 8, kategori: "FATURA" });
    expect(r.eksikler.filter((e) => e.yukumlulukId === "YK-01")[0]).toMatchObject({ gecikmeGun: 13 });
  });
  it("çıktıdaki dönem eksiği olmayan ayların özeti 0 eksik", () => {
    const r = eksikListesi(yukler, kayitlar, demo.referansTarih);
    expect(r.aylikOzet.filter((a) => a.donem !== "2026-11").every((a) => a.eksik === 0)).toBe(true);
  });
});

describe("varsayılan şablonlar", () => {
  it("yasal periyotlar doğrulanmadı işaretli; şablondan yükümlülük üretilir", () => {
    const yasal = VARSAYILAN_YUKUMLULUKLER.filter((s) => s.kategori === "YASAL");
    expect(yasal.length).toBeGreaterThan(0);
    expect(yasal.every((s) => !s.dogrulandi && s.not.includes("kaynağını kontrol edin"))).toBe(true);
    expect(dogrulanmamisSablonlar().length).toBeGreaterThanOrEqual(yasal.length);
    const k = sablondanOlustur("kazan-bakim", "K1", "2026-06-01");
    expect(vadeler(k, "2026-01-01", "2026-12-31")).toEqual(["2026-06-15", "2026-11-15"]);
    expect(() => sablondanOlustur("yok", "X", "2026-01-01")).toThrow();
  });
});

import { donemleriUret as _du, genelKurulPeriyodu, VARSAYILAN_YUKUMLULUKLER as _V, GENEL_KURUL_ANAHTARI } from "../src/index.js";
describe("P6-B olağan genel kurul periyodu", () => {
  const yuk = (periyot: "YILLIK" | "IKI_YILLIK") => ({ id: "gk", ad: "Olağan genel kurul toplantısı", kategori: "YASAL" as const, periyot, baslangic: "2027-03-01", vadeGunu: "SON_GUN" as const });
  it("her yıl: 2027, 2028, 2029 Mart sonu", () => {
    expect(_du(yuk("YILLIK"), "2027-01-01", "2029-12-31").map((o) => o.vade)).toEqual(["2027-03-31", "2028-03-31", "2029-03-31"]);
  });
  it("2 yılda bir: 2027 ve 2029", () => {
    expect(_du(yuk("IKI_YILLIK"), "2027-01-01", "2030-12-31").map((o) => o.vade)).toEqual(["2027-03-31", "2029-03-31"]);
  });
  it("2 yılda bir: şubat sonu (artık yıl) ve bitiş sınırı", () => {
    const y = { ...yuk("IKI_YILLIK"), baslangic: "2026-02-01" };
    expect(_du(y, "2026-01-01", "2030-12-31").map((o) => o.vade)).toEqual(["2026-02-28", "2028-02-29", "2030-02-28"]);
    expect(_du({ ...y, bitis: "2027-12-31" }, "2026-01-01", "2030-12-31").map((o) => o.vade)).toEqual(["2026-02-28"]);
  });
  it("ayar çevirisi ve şablon varlığı", () => {
    expect(genelKurulPeriyodu("IKI_YILLIK")).toBe("IKI_YILLIK");
    expect(genelKurulPeriyodu("YILLIK")).toBe("YILLIK");
    expect(genelKurulPeriyodu("saçma")).toBe("YILLIK");
    expect(genelKurulPeriyodu(null)).toBe("YILLIK");
    expect(_V.find((s) => s.anahtar === GENEL_KURUL_ANAHTARI)?.dogrulandi).toBe(false);
  });
});
