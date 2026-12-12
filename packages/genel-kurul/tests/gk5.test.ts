// GK-5 testleri. Test adlarındaki GKT numaraları docs/hukuk/genel-kurul-guclendirme.md senaryolarıdır.
import { describe, expect, it } from "vitest";
import {
  bilgiAmacliCiktiNotu, bilgiAmacliSerit, belgeUretDetay, cagriYontemiSecilebilir, genelKurulAyariDogrula, gundemDisiOneri, gundemeBagliMi,
  ibraMaddesiMi, iptalHatirlatma, katMulkiyetiDurumuCoz, nisapHesapla, oyKullanabilirMi, tebligEksikleri, tebligKaydiDogrula,
  BILGI_AMACLI_SERIT, GUNDEM_DISI_HATA, type Daire, type Katilim, type Oy,
} from "../src/index.js";
import { demoBelgeVerisi } from "./demo-veri.js";

const daireler = (n: number): Daire[] => Array.from({ length: n }, (_, i) => ({ id: `D${i + 1}`, arsaPayi: 100, malikSayisi: 1 }));
const hepsi = (n: number): Katilim[] => daireler(n).map((d) => ({ daireId: d.id }));

describe("GK-5 kural 1: çağrı tebliğ kanıtı", () => {
  it("GKT-23: elektronik yöntem plan hükmü işaretsizse seçilemez (kırmızı uyarı metni)", () => {
    const r = cagriYontemiSecilebilir("EPOSTA", false);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.hata).toContain("elektronik çağrı hükmü");
  });
  it("GKT-23: plan hükmü işaretliyse e-posta seçilebilir; diğer yöntemler her zaman", () => {
    expect(cagriYontemiSecilebilir("EPOSTA", true).ok).toBe(true);
    for (const y of ["ELDEN_IMZALI", "IADELI_TAAHHUTLU", "DIGER"]) expect(cagriYontemiSecilebilir(y, false).ok).toBe(true);
    expect(cagriYontemiSecilebilir("SMS", true).ok).toBe(false);
  });
  it("kayıt: tarih geçerli olmalı; ekler isteğe bağlı; geç tebliğ uyarı", () => {
    expect(tebligKaydiDogrula({ malikId: "A", yontem: "ELDEN_IMZALI", tarih: "2026-02-30" }, false).ok).toBe(false);
    const k = tebligKaydiDogrula({ malikId: "A", yontem: "IADELI_TAAHHUTLU", tarih: "2026-12-20", ekler: ["ptt.pdf"] }, false, "2026-12-20");
    expect(k.ok && k.uyarilar.length).toBe(1);
  });
  it("GK-04: tebliği eksik malik listesi uyarıdır, engel değildir", () => {
    const r = tebligEksikleri(["A-1", "A-2", "A-3"], [{ malikId: "A-2", yontem: "ELDEN_IMZALI", tarih: "2026-12-01" }]);
    expect(r.eksik).toEqual(["A-1", "A-3"]);
    expect(r.engel).toBe(false);
    expect(r.uyarilar[0]).toContain("engellemez");
    expect(tebligEksikleri(["A-1"], [{ malikId: "A-1", yontem: "DIGER", tarih: "2026-12-01" }]).uyarilar).toEqual([]);
  });
});

describe("GK-5 kural 2: gündem dışı karar engeli", () => {
  it("GKT-15: gündemde olmayan madde (kamera alımı) engellenir", () => {
    const r = gundemeBagliMi("kamera-alimi", ["g1", "g2"]);
    expect(r).toEqual({ ok: false, hata: GUNDEM_DISI_HATA });
    expect(r.ok === false && r.hata).toContain("Gündem dışı karar alınamaz");
    expect(gundemeBagliMi(null, ["g1"]).ok).toBe(false);
    expect(gundemeBagliMi("g1", ["g1"]).ok).toBe(true);
  });
  it("GKT-15: gündem dışı öneri dilek-temenni olur, karar üretmez", () => {
    const o = gundemDisiOneri("  Kamera alınsın  ");
    expect(o).toMatchObject({ tur: "DILEK_TEMENNI", metin: "Kamera alınsın", kararUretir: false });
    expect("hata" in gundemDisiOneri("  ")).toBe(true);
  });
});

describe("GK-5 kural 3: ibrada oy yasağı", () => {
  const d = daireler(10);
  const k = hepsi(10);
  const oy = (g: string, kabulIds: string[]): Oy[] => d.map((x) => ({ gundemId: g, daireId: x.id, deger: kabulIds.includes(x.id) ? "KABUL" : "RET" }));
  it("ibra maddesi tespiti", () => {
    expect(ibraMaddesiMi("Yönetici ve denetçinin ibrası")).toBe(true);
    expect(ibraMaddesiMi("Bütçe")).toBe(false);
  });
  it("GKT-21: ibra edilen oyu sayılmaz; payda dışı tutulur; uyarı görünür", () => {
    // 10 bölüm; D1 ibra edilen. D1 dahil 5 KABUL: dahil sayılsa 5/10 -> yarıdan fazla DEĞİL (RET). Dışarıda: D2..D5 kabul = 4/9 -> RET.
    // D1 + D2..D6 kabul (6 oy): dışarıda 5/9 -> KABUL; ibra yok sayımı yoksa 6/10 -> KABUL.
    const ibraOylar = oy("g", ["D1", "D2", "D3", "D4", "D5"]);
    const normal = nisapHesapla(d, k, ibraOylar, {}, { sira: 1, gundem: [{ id: "g", nisapTuru: "BASIT" }] });
    expect(normal.gundem[0]!.kabulOy).toBe(5);
    const ibra = nisapHesapla(d, k, ibraOylar, {}, { sira: 1, gundem: [{ id: "g", nisapTuru: "BASIT", ibra: true, ibraEdilenDaireler: ["D1"] }] });
    const g = ibra.gundem[0]!;
    expect(g.kabulOy).toBe(4);
    expect(g.sayi!.taban).toBe(9);
    expect(g.pay!.taban).toBe(900);
    expect(g.oyDisiDaireler).toEqual(["D1"]);
    expect(g.sonuc).toBe("RET");
    expect(g.uyarilar.some((u) => u.includes("DOĞRULANMADI"))).toBe(true);
    // toplantı nisabı etkilenmez
    expect(ibra.toplamOy).toBe(10);
    expect(ibra.toplanti.oy!.taban).toBe(10);
  });
  it("ibra edilenin oyu sayılmayınca sonuç değişebilir: 5/9 KABUL", () => {
    const o = oy("g", ["D1", "D2", "D3", "D4", "D5", "D6"]);
    const r = nisapHesapla(d, k, o, {}, { sira: 1, gundem: [{ id: "g", nisapTuru: "BASIT", ibra: true, ibraEdilenDaireler: ["D1"] }] }).gundem[0]!;
    expect(r.kabulOy).toBe(5);
    expect(r.sonuc).toBe("KABUL");
  });
  it("ibra olmayan maddede aynı bölümün oyu sayılır; ibra bayrağı olmadan liste etkisiz", () => {
    const o = oy("g", ["D1"]);
    const r = nisapHesapla(d, k, o, {}, { sira: 1, gundem: [{ id: "g", nisapTuru: "BASIT", ibraEdilenDaireler: ["D1"] }] }).gundem[0]!;
    expect(r.kabulOy).toBe(1);
    expect(r.oyDisiDaireler).toBeUndefined();
  });
  it("oy ekranı yazısı", () => {
    expect(oyKullanabilirMi({ ibra: true, ibraEdilenDaireler: ["D1"] }, "D1")).toEqual({ ok: false, yazi: "Bu maddede oy kullanamaz" });
    expect(oyKullanabilirMi({ ibra: true, ibraEdilenDaireler: ["D1"] }, "D2").ok).toBe(true);
    expect(oyKullanabilirMi({ ibra: false, ibraEdilenDaireler: ["D1"] }, "D1").ok).toBe(true);
  });
});

describe("GK-5 kural 4: iptal süresi hatırlatıcısı (bilgi)", () => {
  it("GKT-18: aykırı oy; karar 2026-03-10 -> 2026-04-10, azami 2026-09-10", () => {
    const r = iptalHatirlatma("2026-03-10");
    expect(r.tarih).toBe("2026-04-10");
    expect(r.azami).toBe("2026-09-10");
    expect(r.bilgiSatiri).toContain("bilgi");
  });
  it("GKT-19: katılmayan malik, öğrenme 2026-09-01 -> min(2026-10-01, 2026-09-10) = 2026-09-10", () => {
    const r = iptalHatirlatma("2026-03-10", "2026-09-01");
    expect(r.birAy).toBe("2026-10-01");
    expect(r.tarih).toBe("2026-09-10");
    expect(r.neye).toBe("OGRENME_TARIHI");
  });
  it("GKT-20: 31 Ocak + 1 ay = 28 Şubat (artık yılda 29)", () => {
    expect(iptalHatirlatma("2026-01-31").tarih).toBe("2026-02-28");
    expect(iptalHatirlatma("2028-01-31").tarih).toBe("2028-02-29");
  });
  it("her durumda en geç karar+6 ay", () => {
    expect(iptalHatirlatma("2026-03-10", "2026-12-01").tarih).toBe("2026-09-10");
  });
});

describe("GK-5 kural 5: bilgi amaçlı mod", () => {
  it("varsayılan KAT_MULKIYETI: şerit ve not yok", () => {
    expect(katMulkiyetiDurumuCoz(undefined)).toBe("KAT_MULKIYETI");
    expect(bilgiAmacliSerit(undefined)).toBeNull();
    expect(bilgiAmacliCiktiNotu("KAT_MULKIYETI")).toBeNull();
  });
  it("KAT_IRTIFAKI ve PAYLI_BILINMIYOR: şerit + çıktı notu", () => {
    for (const d of ["KAT_IRTIFAKI", "PAYLI_BILINMIYOR"]) {
      expect(bilgiAmacliSerit(d)).toBe(BILGI_AMACLI_SERIT);
      expect(bilgiAmacliCiktiNotu(d)).toContain("bilgi amaçlıdır");
    }
  });
  it("ayar doğrulaması: varsayılanlar ve geçersiz değer", () => {
    const b = { genelKurulPeriyot: "YILLIK", nisapModu: "KANUNI" } as const;
    const r = genelKurulAyariDogrula(b, 10);
    expect(r.ok && r.ayar).toMatchObject({ katMulkiyetiDurumu: "KAT_MULKIYETI", planElektronikCagri: false });
    const r2 = genelKurulAyariDogrula({ ...b, katMulkiyetiDurumu: "KAT_IRTIFAKI", planElektronikCagri: true }, 10);
    expect(r2.ok && r2.ayar).toMatchObject({ katMulkiyetiDurumu: "KAT_IRTIFAKI", planElektronikCagri: true });
    expect(genelKurulAyariDogrula({ ...b, katMulkiyetiDurumu: "X" as never }, 10).ok).toBe(false);
  });
  it("tutanak ve karar defteri çıktısına bilgi amaçlı notu eklenir; KAT_MULKIYETI'nde eklenmez", async () => {
    const veri = demoBelgeVerisi();
    const not = bilgiAmacliCiktiNotu("KAT_IRTIFAKI")!;
    for (const tur of ["TUTANAK", "KARAR_DEFTERI"] as const) {
      expect((await belgeUretDetay(tur, { ...veri, bilgi_amacli_notu: not })).metin).toContain("bilgi amaçlıdır");
      expect((await belgeUretDetay(tur, veri)).metin).not.toContain("bilgi amaçlıdır");
    }
  });
});
