import { describe, expect, it } from "vitest";
import {
  aiEslestir, daireKodlariBul, durumBelirle, ekstreOku, eslestir, kuralEslestir, maskele, tutarKurusaCevir,
  type Baglam, type DaireBilgi, type EkstreSatiri, EkstreHatasi,
} from "../src/index.js";
import { normalize } from "../src/normalize.js";

const baglam: Baglam = {
  daireler: [
    { kod: "A-5", blok: "A", no: "5", kisiler: [{ ad: "Ahmet", soyad: "Yalkın", rol: "malik" }] },
    { kod: "A-6", blok: "A", no: "6", kisiler: [{ ad: "Ayşe", soyad: "Çelik", rol: "malik" }, { ad: "Can", soyad: "Çelik", rol: "kiraci" }] },
    { kod: "B-12", blok: "B", no: "12", kisiler: [{ ad: "Özlem", soyad: "Şahin", rol: "malik" }] },
    { kod: "C-1", blok: "C", no: "1", kisiler: [{ ad: "Ahmet", soyad: "Yıldız", rol: "malik" }] },
  ],
  acikTahakkuklar: [
    { daire: "A-5", kalem: "AIDAT", donem: "2026-11", tutarKurus: 150000 },
    { daire: "A-5", kalem: "YAKIT", donem: "2026-11", tutarKurus: 40000 },
    { daire: "A-6", kalem: "AIDAT", donem: "2026-10", tutarKurus: 123400 },
    { daire: "A-6", kalem: "AIDAT", donem: "2026-11", tutarKurus: 123400 },
    { daire: "B-12", kalem: "AIDAT", donem: "2026-11", tutarKurus: 99900 },
    { daire: "C-1", kalem: "AIDAT", donem: "2026-11", tutarKurus: 87700 },
  ],
};
const sat = (aciklama: string, tutarKurus: number, sira = 1): EkstreSatiri => ({
  sira, tarih: "2026-11-20", aciklama, tutarKurus, bakiyeKurus: null,
});

describe("ekstreOku / tutar", () => {
  it("Türkçe sayı biçimleri", () => {
    expect(tutarKurusaCevir("1.234,56")).toBe(123456);
    expect(tutarKurusaCevir("1500,00")).toBe(150000);
    expect(tutarKurusaCevir("-2,75")).toBe(-275);
    expect(tutarKurusaCevir("0,5")).toBe(50);
    expect(tutarKurusaCevir("12")).toBe(1200);
    expect(tutarKurusaCevir("0,00")).toBe(0);
    expect(tutarKurusaCevir("1.000.000,01")).toBe(100000001);
  });
  it("geçersiz tutar hata verir", () => {
    expect(() => tutarKurusaCevir("12,345")).toThrow(EkstreHatasi);
    expect(() => tutarKurusaCevir("abc")).toThrow();
    expect(() => tutarKurusaCevir("")).toThrow();
  });
  it("CSV: başlık, BOM, tırnaklı alan, negatif, geçersiz tarih", () => {
    const csv = '﻿tarih;aciklama;tutar;bakiye\r\n01.09.2026;"A5; AIDAT ""EYLUL""";1.204,00;413554,80\r\n29.02.2028;EFT MASRAFI;-2,75;10,00\r\n';
    const r = ekstreOku(csv);
    expect(r).toHaveLength(2);
    expect(r[0]).toEqual({ sira: 1, tarih: "2026-09-01", aciklama: 'A5; AIDAT "EYLUL"', tutarKurus: 120400, bakiyeKurus: 41355480 });
    expect(r[1]!.tarih).toBe("2028-02-29");
    expect(r[1]!.tutarKurus).toBe(-275);
    expect(() => ekstreOku("tarih;aciklama;tutar\n29.02.2027;x;1,00")).toThrow(/Satır 2/);
    expect(ekstreOku("")).toEqual([]);
    expect(() => ekstreOku("a;b;c\n1;2;3")).toThrow();
  });
});

describe("normalize / daire kodu", () => {
  it("Türkçe karakter", () => expect(normalize("Şahin Çelik ığüö İ")).toBe("SAHIN CELIK IGUO I"));
  it.each(["A-5 AIDAT", "A5 AIDAT", "A 5 AIDAT", "a-5", "A BLOK 5", "BLOK A DAIRE 5", "A Blok No:5"])("kod: %s", (t) => {
    expect(daireKodlariBul(t, baglam.daireler)).toEqual(["A-5"]);
  });
  it("olmayan daire ve uzun sayı kod sayılmaz", () => {
    expect(daireKodlariBul("Z-99 EFT 817143", baglam.daireler)).toEqual([]);
    expect(daireKodlariBul("B12 ve C1", baglam.daireler).sort()).toEqual(["B-12", "C-1"]);
  });
});

describe("kuralEslestir tahsilat", () => {
  it("kod + ay + kalem + tutar -> yüksek", () => {
    const o = kuralEslestir(sat("A5 KASIM AIDAT", 150000), baglam)!;
    expect(o.tur).toBe("TAHSILAT");
    expect(o.daire).toBe("A-5");
    expect(o.kalem).toBe("AIDAT");
    expect(o.donem).toBe("2026-11");
    expect(o.guven).toBeGreaterThanOrEqual(85);
    expect(o.nedenler.length).toBeGreaterThan(2);
    expect(o.kaynak).toBe("KURAL");
  });
  it("yazım hatası: AIDTA / ODMEE", () => {
    const o = kuralEslestir(sat("KASIM AIDTA A-5", 150000), baglam)!;
    expect(o.daire).toBe("A-5");
    expect(o.guven).toBeGreaterThanOrEqual(85);
  });
  it("tam ad benzerliği, kod yok -> düşük ama doğru", () => {
    const o = kuralEslestir(sat("ayse celik aidat", 123400), baglam)!;
    expect(o.daire).toBe("A-6");
    expect(o.guven).toBeLessThan(85);
    expect(o.nedenler.join(" ")).toMatch(/birebir uyuşuyor/);
  });
  it("kısaltma 'AHMET Y.' ve aynı ada sahip başka daire -> düşük güven", () => {
    const o = kuralEslestir(sat("AHMET Y. ODEME", 150000), baglam)!;
    expect(o.daire).toBe("A-5");
    expect(o.guven).toBeLessThan(85);
  });
  it("yalnız ad (Ahmet) iki dairede -> belirsizlik notu, yüksek değil", () => {
    const o = kuralEslestir(sat("AHMET ODEME", 87700), baglam)!;
    expect(o.guven).toBeLessThan(85);
  });
  it("yanlış daire kodu + uyuşmayan tutar yüksek güven alamaz", () => {
    const o = kuralEslestir(sat("A-5 ODEME", 500000), baglam)!;
    expect(o.guven).toBeLessThan(85);
    expect(o.nedenler.join(" ")).toMatch(/uyuşmuyor/);
  });
  it("kod bir daireyi, ad başka daireyi gösteriyorsa güven <= 60", () => {
    const o = kuralEslestir(sat("A-5 OZLEM SAHIN AIDAT", 150000), baglam)!;
    expect(o.guven).toBeLessThanOrEqual(60);
  });
  it("yalnız tutar: tek daire örtüşürse düşük öneri; birden çok daire ise null", () => {
    const o = kuralEslestir(sat("EFT 999111 GONDEREN", 99900), baglam)!;
    expect(o.daire).toBe("B-12");
    expect(o.guven).toBeLessThan(60);
    const bg2: Baglam = { ...baglam, acikTahakkuklar: [...baglam.acikTahakkuklar, { daire: "C-1", kalem: "AIDAT", donem: "2026-10", tutarKurus: 99900 }] };
    expect(kuralEslestir(sat("EFT 999111 GONDEREN", 99900), bg2)).toBeNull();
  });
  it("tutar hiçbir şeye uymuyor ve ipucu yok -> null", () => {
    expect(kuralEslestir(sat("HAVALE 49444 GELEN", 77700), baglam)).toBeNull();
  });
  it("kısmi ödeme: tutar tek dönem borcundan düşük", () => {
    const o = kuralEslestir(sat("A-5 AIDAT KASIM", 50000), baglam)!;
    expect(o.daire).toBe("A-5");
    expect(o.nedenler.join(" ")).toMatch(/kısmi/);
  });
  it("fazla ödeme / gecikme tazminatı: tutar borçtan biraz fazla", () => {
    const o = kuralEslestir(sat("A-5 KASIM AIDAT", 152000), baglam)!;
    expect(o.daire).toBe("A-5");
    expect(o.nedenler.join(" ")).toMatch(/tazminat/);
  });
  it("açık borcu olmayan daire: uyarı", () => {
    const bg: Baglam = { ...baglam, acikTahakkuklar: [] };
    const o = kuralEslestir(sat("A-5 KASIM AIDAT", 150000), bg)!;
    expect(o.nedenler.join(" ")).toMatch(/açık borcu görünmüyor/);
    expect(o.guven).toBeLessThan(85);
  });
  it("dönem toplamı ve en eski borçtan toplam tutar eşleşir", () => {
    const o1 = kuralEslestir(sat("A-5 KASIM AIDAT YAKIT", 190000), baglam)!;
    expect(o1.guven).toBeGreaterThanOrEqual(85);
    const o2 = kuralEslestir(sat("A-6 AIDAT EKIM KASIM", 246800), baglam)!;
    expect(o2.guven).toBeGreaterThanOrEqual(85);
  });
  it("sıfır tutar kural dışı", () => expect(kuralEslestir(sat("A-5", 0), baglam)).toBeNull());
});

describe("kuralEslestir gider/faiz", () => {
  it.each([
    ["DEMO ELEKTRIK A.S. FATURA", "elektrik"], ["DEMO DOGALGAZ A.S. FATURA", "dogalgaz"],
    ["DEMO SU IDARESI FATURA", "su"], ["DEMO ASANSOR BAKIM LTD.", "asansor"],
    ["PERSONEL MAAS ODEMESI", "personel"], ["EFT MASRAFI", "banka-masrafi"], ["DEMO TEMIZLIK HIZMETI", "temizlik"],
  ])("%s", (a, kat) => {
    const o = kuralEslestir(sat(a, -10000), baglam)!;
    expect(o.tur).toBe("GIDER");
    expect(o.kategori).toBe(kat);
    expect(o.guven).toBeGreaterThanOrEqual(85);
    expect(o.daire).toBeUndefined();
  });
  it("tanınmayan gider düşük güven", () => {
    const o = kuralEslestir(sat("XYZ", -100), baglam)!;
    expect(o.kategori).toBe("diger");
    expect(o.guven).toBeLessThan(85);
  });
  it("faiz geliri", () => expect(kuralEslestir(sat("HESAP FAIZ GELIRI", 23974), baglam)!.tur).toBe("FAIZ_GELIRI"));
});

describe("maskeleme (KVKK)", () => {
  it("isim, IBAN, TCKN, telefon, e-posta, referans temizlenir; daire kodu kalır", () => {
    const m = maskele("AHMET Y. A-5 TR33 0006 1005 1978 6457 8413 26 12345678901 0555 000 00 01 x@ornek.test EFT 817143 KASIM", baglam);
    expect(m).not.toMatch(/AHMET|YALKIN|0006|12345678901|0555|ornek|817143/);
    expect(m).toContain("A-5");
    expect(m).toContain("KASIM");
    expect(m).toContain("[AD]");
    expect(m).toContain("[IBAN]");
    expect(m).toContain("[TCKN]");
    expect(m).toContain("[REF]");
    expect(m).not.toContain("[AD] Y");
  });
  it("AI isteği isim içermez", async () => {
    const gonderilen: string[] = [];
    await aiEslestir([sat("ayse celik aidat", 123400)], baglam, {
      demoMode: false,
      istemci: async (istekler) => { gonderilen.push(JSON.stringify(istekler)); return []; },
    });
    const j = gonderilen[0]!;
    expect(j).not.toMatch(/celik|CELIK|Ayşe|Çelik|ayse/i);
    expect(j).toContain("A-6");
  });
});

describe("eslestir: AI yoksa kural önerisine düşer (RP4-7)", () => {
  it("demoMode=false ve istemci yok: hata atmaz, kural sonucu döner", async () => {
    const r = await eslestir([sat("BILINMEYEN BIR ACIKLAMA", 777, 1)], baglam, { demoMode: false });
    expect(r).toHaveLength(1);
    expect(r[0]!.durum).toBe("ESLESMEDI");
  });
  it("istemci hata verirse kural sonucu döner", async () => {
    const r = await eslestir([sat("BILINMEYEN BIR ACIKLAMA", 777, 1)], baglam, { demoMode: false, istemci: async () => { throw new Error("ağ"); } });
    expect(r[0]!.durum).toBe("ESLESMEDI");
  });
});

describe("aiEslestir", () => {
  it("demoMode olmadan istemcisiz hata", async () => {
    await expect(aiEslestir([sat("x", 1)], baglam, { demoMode: false })).rejects.toThrow();
  });
  it("demo bilinmeyen satır için cevap vermez", async () => {
    expect((await aiEslestir([sat("BILINMEYEN", 100)], baglam, { demoMode: true })).size).toBe(0);
  });
  it("gerçek istemci güveni 84'e kırpar, bilinmeyen daireyi atar", async () => {
    const r = await aiEslestir([sat("a", 1, 1), sat("b", 1, 2)], baglam, {
      demoMode: false,
      istemci: async () => [
        { sira: 1, daire: "A-5", guven: 99, neden: "x" },
        { sira: 2, daire: "Z-1", guven: 90, neden: "y" },
      ],
    });
    expect(r.get(1)!.guven).toBe(84);
    expect(r.get(1)!.kaynak).toBe("AI");
    expect(r.has(2)).toBe(false);
  });
});

describe("eslestir (kural + AI)", () => {
  it("durum sınıfları ve AI düşük güvenliyi yükseltemez", async () => {
    const satirlar = [
      sat("A5 KASIM AIDAT", 150000, 1),
      sat("ayse celik aidat", 123400, 2),
      sat("HAVALE 49444 GELEN", 77700, 3),
      sat("DEMO ELEKTRIK A.S. FATURA", -9000, 4),
    ];
    const r = await eslestir(satirlar, baglam, {
      demoMode: false,
      istemci: async () => [{ sira: 3, daire: "C-1", guven: 97, neden: "AI tahmini" }],
    });
    expect(r.map((x) => x.durum)).toEqual(["ONERI_YUKSEK", "ONERI_DUSUK", "ONERI_DUSUK", "ONERI_YUKSEK"]);
    expect(r[2]!.oneri!.guven).toBe(84);
    expect(r[2]!.oneri!.kaynak).toBe("AI");
  });
  it("hiçbir öneri yoksa ESLESMEDI; girdi değişmez", async () => {
    const s = [sat("HAVALE 1 GELEN", 77700)];
    const kopya = JSON.stringify(s);
    const r = await eslestir(s, baglam, { demoMode: true });
    expect(r[0]!.durum).toBe("ESLESMEDI");
    expect(r[0]!.oneri).toBeNull();
    expect(JSON.stringify(s)).toBe(kopya);
    expect(durumBelirle(null)).toBe("ESLESMEDI");
  });
});

describe("AI nedenlerinde kişi adı geçmez (ONAY-05)", () => {
  it("demo-cevaplar.json nedenleri kisiler.json adlarını içermez", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const kok = join(process.cwd(), "../..");
    const kisiler = JSON.parse(readFileSync(join(kok, "demo-dosyalar/demo-veri/kisiler.json"), "utf8")).kisiler as Array<{ ad: string; soyad: string }>;
    const cevaplar = JSON.parse(readFileSync(join(kok, "packages/eslestirme/demo-cevaplar.json"), "utf8")).cevaplar as Record<string, { neden: string } | null>;
    const adlar = new Set<string>();
    for (const k of kisiler) for (const t of [k.ad, k.soyad]) if (t.length >= 3) adlar.add(normalize(t));
    for (const c of Object.values(cevaplar)) {
      if (!c) continue;
      const n = ` ${normalize(c.neden)} `;
      for (const ad of adlar) expect(n.includes(` ${ad} `), `${ad}: ${c.neden}`).toBe(false);
      expect(c.neden).not.toMatch(/kayıtlı kişi|ad-soyad|ad \+ soyad|Gönderen adı/i);
    }
  });
});

describe("daire kodu: sayısal blok / bölüm (F)", () => {
  const dk = (kod: string): DaireBilgi => { const [blok, no] = kod.split("-"); return { kod, blok: blok!, no: no!, kisiler: [] }; };
  const tek = ["1-4", "1-5", "1-12", "2-4"].map(dk); // iki blok, 4 numaralı bölüm iki blokta
  const bir = ["A-4", "A-7"].map(dk); // tek blok
  it.each(["1-4", "1/4", "1 / 4", "BLOK 1/4 AIDAT", "Ahmet 1-4 aidat"])("sayısal kod: %s", (t) => {
    expect(daireKodlariBul(t, tek)).toContain("1-4");
    expect(daireKodlariBul(t, tek)).not.toContain("2-4");
  });
  it("tarih, dönem ve tutar sayısal kod sayılmaz", () => {
    expect(daireKodlariBul("12-11-2026 AIDAT", [dk("12-11"), dk("11-20")])).toEqual([]);
    expect(daireKodlariBul("AIDAT 2026-11", [dk("26-11"), dk("20-26")])).toEqual([]);
    expect(daireKodlariBul("1.234,56 TL 1/4", [dk("1-23"), dk("1-4")])).toEqual(["1-4"]);
    expect(daireKodlariBul("01/04/2026", [dk("1-4")])).toEqual([]);
  });
  it.each(["no 4", "NO:4", "bölüm 4", "Dükkan 4", "daire 4 aidat"])("etiketli numara, tek bölüm: %s", (t) => {
    expect(daireKodlariBul(t, bir)).toEqual(["A-4"]);
  });
  it("etiketli numara belirsizse (birden çok blokta var) tahmin edilmez; yok olan numara bulunmaz", () => {
    expect(daireKodlariBul("dükkan 4", tek)).toEqual([]);
    expect(daireKodlariBul("bölüm 5", tek)).toEqual(["1-5"]);
    expect(daireKodlariBul("no 9", bir)).toEqual([]);
    expect(daireKodlariBul("FATURA NO 4567", bir)).toEqual([]);
  });
});
