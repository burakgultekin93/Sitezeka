import { describe, it, expect } from "vitest";
import {
  acilisFisi, bilanco, borcluListesi, borclandirmaFisi, butceGerceklesen, cariEkstreRaporu, denetimRaporuVerisi, faaliyetRaporuVerisi, giderArtisAciklamasi,
  giderOdemeFisi, giderRaporu, giderTahakkukFisi, gelirGiderTablosu, hariciGelirFisi, isletmeDefteriRaporu, kasaDefteri, kasaDefteriRaporu, mizan, mizanRaporu,
  oncekiDonem, tahsilatFisi, tahsilatRaporu, tazminatFarkFisi, tersFis, virmanFisi, yaslandirma, yuzdeDegisim, tlYaz, MuhasebeHatasi,
  type Fis, type KasaRef, type BorcluGirdi, type RaporBaglam, type MotorBakiye,
} from "../src";

const NAKIT: KasaRef = { kasaHesapId: "K1", hesapKod: "100" };
const BANKA: KasaRef = { kasaHesapId: "B1", hesapKod: "102" };

// Sabit senaryo: 2 daire (c1, c2), 2 tedarikçi (t1, t2); Eylül-Kasım 2026.
function fisler(): Fis[] {
  const l: Fis[] = [
    acilisFisi({ tarih: "2026-09-01", kasalar: [{ ...NAKIT, tutarKurus: 250000 }], devirBorclari: [{ cariId: "c1", tutarKurus: 100000 }] }),
    borclandirmaFisi({ tarih: "2026-09-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 150000 }, { cariId: "c2", tutarKurus: 150000 }] }),
    giderTahakkukFisi({ tarih: "2026-09-10", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 80000, belgeNo: "E-1", karsiTaraf: "Elektrik A.Ş." }),
    giderOdemeFisi({ tarih: "2026-09-15", kasa: NAKIT, tedarikciCariId: "t1", tutarKurus: 80000, belgeNo: "E-1", karsiTaraf: "Elektrik A.Ş." }),
    borclandirmaFisi({ tarih: "2026-10-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 150000 }, { cariId: "c2", tutarKurus: 150000 }] }),
    virmanFisi({ tarih: "2026-10-02", kaynak: NAKIT, hedef: BANKA, tutarKurus: 100000 }),
    tahsilatFisi({ tarih: "2026-10-05", kasa: NAKIT, cariId: "c1", tutarKurus: 300000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 250000 }], avansKurus: 50000, aciklama: "Tahsilat" }),
    giderTahakkukFisi({ tarih: "2026-10-12", giderHesapKod: "730", tedarikciCariId: "t2", tutarKurus: 50000, belgeNo: "A-1", karsiTaraf: "Asansör Ltd." }),
    giderOdemeFisi({ tarih: "2026-10-20", kasa: BANKA, tedarikciCariId: "t2", tutarKurus: 20000, belgeNo: "A-1", karsiTaraf: "Asansör Ltd." }),
    borclandirmaFisi({ tarih: "2026-11-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 150000 }, { cariId: "c2", tutarKurus: 150000 }] }),
    borclandirmaFisi({ tarih: "2026-11-01", kalem: "YAKIT", paylar: [{ cariId: "c2", tutarKurus: 40000 }] }),
    giderTahakkukFisi({ tarih: "2026-11-05", giderHesapKod: "730", tedarikciCariId: "t2", tutarKurus: 90000, belgeNo: "A-2", karsiTaraf: "Asansör Ltd." }),
    giderTahakkukFisi({ tarih: "2026-11-06", giderHesapKod: "720", tedarikciCariId: "t1", tutarKurus: 130000, belgeNo: "E-2", karsiTaraf: "Elektrik A.Ş." }),
    tahsilatFisi({ tarih: "2026-11-10", kasa: NAKIT, cariId: "c2", tutarKurus: 100000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 100000 }] }),
    tahsilatFisi({ tarih: "2026-11-12", kasa: BANKA, cariId: "c1", tutarKurus: 30000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 30000 }] }),
    giderOdemeFisi({ tarih: "2026-11-20", kasa: NAKIT, tedarikciCariId: "t1", tutarKurus: 130000, belgeNo: "E-2", karsiTaraf: "Elektrik A.Ş." }),
    hariciGelirFisi({ tarih: "2026-11-15", kasa: NAKIT, tutarKurus: 25000, grup: "Otopark" }),
    tazminatFarkFisi({ tarih: "2026-11-28", cariId: "c2", motorToplamTazminatKurus: 4500, yazilmisTazminatKurus: 0 }),
  ];
  const n: Fis[] = l.map((f, i) => ({ ...f, id: `F${i + 1}`, no: i + 1 }));
  // 11-12 tahsilatı (F15) iptal: ters fişi 11-13
  const { orijinal, ters } = tersFis(n[14]!, "yanlış hesap", "2026-11-13");
  n[14] = orijinal;
  n.push({ ...ters, id: `F${n.length + 1}`, no: n.length + 1 });
  return n;
}

const CARILER = [
  { cariId: "c1", ad: "Ayşe Örnek", daireKod: "A-1" },
  { cariId: "c2", ad: "Mehmet Örnek", daireKod: "A-2" },
  { cariId: "t1", ad: "Elektrik A.Ş." },
  { cariId: "t2", ad: "Asansör Ltd." },
];
function baglam(fl: Fis[] = fisler()): RaporBaglam {
  const net = (c: string, k: string) => fl.flatMap((f) => f.satirlar).filter((s) => s.cariId === c && s.hesapKod === k).reduce((t, s) => t + s.borcKurus - s.alacakKurus, 0);
  const motor: MotorBakiye[] = ["c1", "c2"].map((c) => ({ cariId: c, borcBakiyesiKurus: Math.max(0, net(c, "120")), alacakBakiyesiKurus: Math.max(0, -net(c, "340")) }));
  return {
    siteAdi: "Test Sitesi", uretimTarihi: "2026-11-28", hazirlayanYonetici: "Yönetici Örnek", yoneticiUnvan: "Site Yöneticisi",
    fisler: fl, kasalar: [{ id: "K1", ad: "Nakit Kasa", hesapKod: "100" }, { id: "B1", ad: "Banka", hesapKod: "102" }], cariler: CARILER, motorBakiyeleri: motor,
  };
}
const KASIM = { baslangic: "2026-11-01", bitis: "2026-11-30" };
const hepsi = { baslangic: "2026-01-01", bitis: "2026-11-30" };

describe("yardımcılar", () => {
  it("önceki dönem: tam ay -> önceki ay; Şubat 28/29 gün", () => {
    expect(oncekiDonem(KASIM)).toEqual({ baslangic: "2026-10-01", bitis: "2026-10-31" });
    expect(oncekiDonem({ baslangic: "2026-03-01", bitis: "2026-03-31" })).toEqual({ baslangic: "2026-02-01", bitis: "2026-02-28" });
    expect(oncekiDonem({ baslangic: "2028-03-01", bitis: "2028-03-31" })).toEqual({ baslangic: "2028-02-01", bitis: "2028-02-29" });
    expect(oncekiDonem({ baslangic: "2026-01-01", bitis: "2026-03-31" })).toEqual({ baslangic: "2025-10-01", bitis: "2025-12-31" });
    expect(oncekiDonem({ baslangic: "2026-11-10", bitis: "2026-11-19" })).toEqual({ baslangic: "2026-10-31", bitis: "2026-11-09" });
  });
  it("yüzde: yarım yukarı, sıfır payda null, sıfır fark", () => {
    expect(yuzdeDegisim(118, 100)).toBe(18);
    expect(yuzdeDegisim(100, 0)).toBeNull();
    expect(yuzdeDegisim(1_100_000, 1_000)).toBeNull(); // %109.900: anlamsız, "ilk dönem"
    expect(yuzdeDegisim(10_000, 1_000)).toBe(900);

    expect(yuzdeDegisim(100, 100)).toBe(0);
    expect(yuzdeDegisim(1005, 1000)).toBe(0.5);
    expect(yuzdeDegisim(50, 100)).toBe(-50);
    expect(tlYaz(123456)).toBe("1.234,56 ₺");
    expect(tlYaz(-5)).toBe("-0,05 ₺");
    expect(tlYaz(0)).toBe("0,00 ₺");
  });
  it("ters/eksik dönem açıklayıcı hata", () => {
    expect(() => mizanRaporu(baglam(), { baslangic: "2026-11-30", bitis: "2026-11-01" })).toThrow(MuhasebeHatasi);
    expect(() => mizanRaporu(baglam(), { baslangic: "2026-11-01" })).toThrow(/zorunlu/);
  });
});

describe("R5 mizan + kanıt", () => {
  it("Σborç = Σalacak, rozetler true, satır toplamı = toplam satırı", () => {
    const r = mizanRaporu(baglam(), hepsi);
    expect(r.ozet.toplamBorc).toBe(r.ozet.toplamAlacak);
    expect(r.kanit).toEqual({ mizanDengeli: true, defterMotorEsit: true });
    expect(r.satirlar.reduce((s, x) => s + (x.borc as number), 0)).toBe(r.toplamlar!.borc);
    expect(r.ozet.toplamBorc).toBe(mizan(fisler(), hepsi).toplamBorcKurus);
  });
  it("dönem boşsa satır yok (0,00 satırı üretilmez)", () => {
    const r = mizanRaporu(baglam(), { baslangic: "2027-01-01", bitis: "2027-01-31" });
    expect(r.satirlar).toHaveLength(0);
  });
  it("defter-motor farkı kanıtı false yapar", () => {
    const b = baglam();
    b.motorBakiyeleri = [{ cariId: "c1", borcBakiyesiKurus: 1, alacakBakiyesiKurus: 0 }, ...b.motorBakiyeleri!.slice(1)];
    expect(mizanRaporu(b, KASIM).kanit.defterMotorEsit).toBe(false);
  });
});

describe("R4 gelir-gider = mizan 6xx − 7xx", () => {
  it("Kasım gelir/gider/fazla ve karşılaştırma", () => {
    const r = gelirGiderTablosu(baglam(), KASIM);
    const m = mizan(fisler(), KASIM);
    const gelir = m.satirlar.filter((x) => x.hesapKod.startsWith("6")).reduce((s, x) => s + x.alacakToplamKurus - x.borcToplamKurus, 0);
    const gider = m.satirlar.filter((x) => x.hesapKod.startsWith("7")).reduce((s, x) => s + x.borcToplamKurus - x.alacakToplamKurus, 0);
    expect(r.ozet.toplamGelir).toBe(gelir);
    expect(r.ozet.toplamGider).toBe(gider);
    expect(r.ozet.fazla).toBe(gelir - gider);
    // Kasım: aidat 300000 + yakıt 40000 + otopark 25000; gider 130000 + 90000. ONAY-65: tazminat (4500) tahsil edilmediği için gelir DEĞİL (380 ertelenmiş).
    expect(gelir).toBe(300000 + 40000 + 25000);
    expect(gider).toBe(220000);
    expect(r.ozet.oncekiGider).toBe(50000);
    expect(r.toplamlar!.donem).toBe(r.ozet.fazla);
  });
  it("satır toplamları ara toplam satırlarıyla uyumlu", () => {
    const r = gelirGiderTablosu(baglam(), KASIM);
    const gelirSatirlari = r.satirlar.filter((s) => s.grup === "Gelir").reduce((t, s) => t + (s.donem as number), 0);
    expect(gelirSatirlari).toBe(r.ozet.toplamGelir);
  });
  it("tek ay ve şubat: boş dönem sıfır, hata yok", () => {
    const r = gelirGiderTablosu(baglam(), { baslangic: "2027-02-01", bitis: "2027-02-28" });
    expect(r.ozet.fazla).toBe(0);
    expect(r.satirlar).toHaveLength(0);
  });
});

describe("R7 bilanço aktif = pasif", () => {
  it("her tarihte eşit; 500 devir fonu ve dönem sonucu pasifte", () => {
    for (const t of ["2026-09-01", "2026-09-30", "2026-10-31", "2026-11-30"]) {
      const r = bilanco(baglam(), t);
      expect(r.ozet.aktifToplam).toBe(r.ozet.pasifToplam);
      expect(r.toplamlar!.tutar).toBe(r.ozet.aktifToplam);
    }
    const r = bilanco(baglam(), "2026-11-30");
    const gg = gelirGiderTablosu(baglam(), hepsi);
    expect(r.ozet.donemSonucu).toBe(gg.ozet.fazla);
    expect(r.satirlar.some((s) => s.kod === "500")).toBe(true);
  });
  it("aktif kasa+banka satırları kasa defteriyle uyumlu", () => {
    const r = bilanco(baglam(), "2026-11-30");
    const kasaBanka = r.satirlar.filter((s) => s.bolum === "AKTİF" && (s.kod === "100" || s.kod === "102")).reduce((t, s) => t + (s.tutar as number), 0);
    const kd = kasaDefteri(fisler(), "K1", { bitis: "2026-11-30" }).kapanisBakiyeKurus + kasaDefteri(fisler(), "B1", { bitis: "2026-11-30" }).kapanisBakiyeKurus;
    expect(kasaBanka).toBe(kd);
  });
});

describe("R3 kasa defteri", () => {
  it("kapanış = açılış + giriş − çıkış = kasa bakiyesi; genel = hesap toplamı", () => {
    const r = kasaDefteriRaporu(baglam(), KASIM);
    expect(r.ozet.kapanis).toBe(r.ozet.acilis! + r.ozet.toplamGiris! - r.ozet.toplamCikis!);
    const tum = kasaDefteri(fisler(), "K1", { bitis: "2026-11-30" }).kapanisBakiyeKurus + kasaDefteri(fisler(), "B1", { bitis: "2026-11-30" }).kapanisBakiyeKurus;
    expect(r.ozet.kapanis).toBe(tum);
    expect(r.ozet["kasa:Nakit Kasa:kapanis"]! + r.ozet["kasa:Banka:kapanis"]!).toBe(r.ozet.kapanis);
  });
  it("tek hesap süzgeci", () => {
    const r = kasaDefteriRaporu(baglam(), KASIM, "B1");
    expect(r.ozet.kapanis).toBe(kasaDefteri(fisler(), "B1", { bitis: "2026-11-30" }).kapanisBakiyeKurus);
  });
});

describe("R1 tahsilat ↔ R6 işletme defteri tutarlılığı", () => {
  it("Kasım: iptal edilen tahsilat net sıfır; toplam = işletme defteri tahsilatı", () => {
    const t = tahsilatRaporu(baglam(), KASIM);
    expect(t.ozet.toplam).toBe(100000); // 100000 + 30000 − 30000
    expect(t.satirlar).toHaveLength(3);
    const i = isletmeDefteriRaporu(baglam(), KASIM);
    expect(i.ozet.tahsilat).toBe(t.ozet.toplam);
    expect(t.ozet["kalem:AIDAT"]).toBe(100000);
    expect(t.ozet["kasa:Nakit Kasa"]! + t.ozet["kasa:Banka"]!).toBe(t.ozet.toplam);
  });
  it("Ekim: avans kalemi ayrı", () => {
    const t = tahsilatRaporu(baglam(), { baslangic: "2026-10-01", bitis: "2026-10-31" });
    expect(t.ozet["kalem:AVANS"]).toBe(50000);
    expect(t.ozet["kalem:AIDAT"]).toBe(250000);
    expect(t.satirlar[0]!.kalem).toBe("AIDAT + AVANS");
  });
});

describe("R6 işletme defteri", () => {
  it("kapanış = Σ kasa/banka bakiyeleri; dipnot nakit/tahakkuk farkını açıklar", () => {
    const r = isletmeDefteriRaporu(baglam(), KASIM);
    expect(r.ozet.kapanis).toBe(r.ozet.kasaBankaToplam);
    expect(r.ozet.kapanis).toBe(r.ozet.acilis! + r.ozet.donemGelir! - r.ozet.donemGider!);
    expect(r.dipnotlar.join(" ")).toMatch(/Nakit esaslı/);
    expect(r.dipnotlar.join(" ")).toMatch(/Nakit esaslı/);
    expect(r.dipnotlar.some((d) => d.startsWith("Yönetici imzası"))).toBe(true);
    expect(r.toplamlar!.tutar).toBe(r.ozet.kapanis);
  });
  it("gelir satırları toplamı = donemGelir (kuruş tam)", () => {
    const r = isletmeDefteriRaporu(baglam(), KASIM);
    const g = r.satirlar.filter((s) => s.bolum === "GELİR").reduce((t, s) => t + (s.tutar as number), 0);
    const gi = r.satirlar.filter((s) => s.bolum === "GİDER").reduce((t, s) => t + (s.tutar as number), 0);
    expect(g).toBe(r.ozet.donemGelir);
    expect(gi).toBe(r.ozet.donemGider);
    expect(gi).toBe(130000);
  });
});

describe("R2 gider", () => {
  it("Kasım: toplam = mizan 7xx; ödenen/kalan belge eşleşmesiyle", () => {
    const r = giderRaporu(baglam(), KASIM);
    expect(r.ozet.toplam).toBe(220000);
    expect(r.ozet.odenen).toBe(130000);
    expect(r.ozet.kalan).toBe(90000);
    expect(r.satirlar.reduce((s, x) => s + (x.tutar as number), 0)).toBe(r.toplamlar!.tutar);
    expect(r.ozet["grup:Enerji ve su giderleri"]).toBe(130000);
    expect(r.ozet["grup:Bakım-onarım giderleri"]).toBe(90000);
  });
  it("giderOdenen girdisi belge eşleşmesini ezer", () => {
    const b = baglam();
    const f = b.fisler.find((x) => x.belgeNo === "A-2" && x.tur === "GIDER_TAHAKKUK")!;
    b.giderOdenen = { [f.id!]: 5000 };
    expect(giderRaporu(b, KASIM).ozet.odenen).toBe(130000 + 5000);
  });
  it("açıklama paragrafı üretir", () => {
    const r = giderRaporu(baglam(), KASIM);
    expect(r.aciklama![0]).toMatch(/arttı/);
  });
});

describe("neden gider arttı (kural tabanlı)", () => {
  const b = baglam();
  const a = giderArtisAciklamasi(b.fisler, KASIM as { baslangic: string; bitis: string }, oncekiDonem(KASIM));
  it("doğru toplam, yüzde, en büyük 2 katkı sırayla", () => {
    expect(a.oncekiToplamKurus).toBe(50000);
    expect(a.simdiToplamKurus).toBe(220000);
    expect(a.farkKurus).toBe(170000);
    expect(a.yuzde).toBe(340);
    expect(a.yon).toBe("ARTTI");
    expect(a.katkilar.map((k) => k.hesapKod)).toEqual(["720", "730"]);
    expect(a.katkilar[0]!.farkKurus).toBe(130000);
    expect(a.katkilar[0]!.oncekiKurus).toBe(0);
    expect(a.katkilar[1]!.farkKurus).toBe(40000);
    expect(a.katkilar[1]!.yuzde).toBe(80);
  });
  it("en büyük kalem ve tek seferlik etiketi; metindeki her tutar girdiden", () => {
    expect(a.katkilar[0]!.enBuyukKalem).toEqual({ tedarikci: "Elektrik A.Ş.", belgeNo: "E-2", tutarKurus: 130000 });
    expect(a.katkilar[0]!.tekSeferlik).toBe(false); // Elektrik A.Ş. Eylül'de de var
    const izinli = new Set([50000, 220000, 170000, 0, 130000, 90000, 40000].map((k) => tlYaz(k)));
    for (const m of a.metin) for (const s of m.match(/\d{1,3}(?:\.\d{3})*,\d{2} ₺/g) ?? []) expect(izinli.has(s)).toBe(true);
    expect(a.metin[0]).toMatch(/%340,0 arttı/);
  });
  it("artış yoksa belirgin değişim yok; hiç gider yoksa bilgi", () => {
    const sabit = giderArtisAciklamasi(b.fisler, { baslangic: "2026-10-01", bitis: "2026-10-31" }, { baslangic: "2026-10-01", bitis: "2026-10-31" });
    expect(sabit.metin[0]).toMatch(/belirgin değişim göstermedi/);
    const bos = giderArtisAciklamasi(b.fisler, { baslangic: "2027-01-01", bitis: "2027-01-31" }, { baslangic: "2026-12-01", bitis: "2026-12-31" });
    expect(bos.metin[0]).toMatch(/gider kaydı yok/);
  });
  it("azalış: 'azaldı'", () => {
    const az = giderArtisAciklamasi(b.fisler, { baslangic: "2026-12-01", bitis: "2026-12-31" }, KASIM as { baslangic: string; bitis: string });
    expect(az.yon).toBe("AZALDI");
    expect(az.metin[0]).toMatch(/azaldı/);
  });
  it("tek seferlik: yeni tedarikçi", () => {
    const fl = [...b.fisler, giderTahakkukFisi({ tarih: "2026-11-20", giderHesapKod: "730", tedarikciCariId: "t3", tutarKurus: 500000, belgeNo: "X-1", karsiTaraf: "Yeni Firma" })];
    const x = giderArtisAciklamasi(fl, KASIM as { baslangic: string; bitis: string }, oncekiDonem(KASIM));
    const k = x.katkilar.find((c) => c.hesapKod === "730")!;
    expect(k.enBuyukKalem!.tedarikci).toBe("Yeni Firma");
    expect(k.tekSeferlik).toBe(true);
    expect(x.metin.join(" ")).toMatch(/Tek seferlik olabilir/);
  });
  it("mevsimsel not: Aralık enerji artışı", () => {
    const fl = [
      giderTahakkukFisi({ tarih: "2026-11-10", giderHesapKod: "721", tedarikciCariId: "t1", tutarKurus: 100000, belgeNo: "Y1", karsiTaraf: "Yakıt A" }),
      giderTahakkukFisi({ tarih: "2026-12-10", giderHesapKod: "721", tedarikciCariId: "t1", tutarKurus: 300000, belgeNo: "Y2", karsiTaraf: "Yakıt A" }),
    ];
    const x = giderArtisAciklamasi(fl, { baslangic: "2026-12-01", bitis: "2026-12-31" }, { baslangic: "2026-11-01", bitis: "2026-11-30" });
    expect(x.katkilar[0]!.mevsimNotu).toMatch(/mevsimsel/);
  });
});

describe("R8 bütçe / tahmin", () => {
  it("bütçe girilirse yıllık/aylık dönem payı, aşım uyarısı", () => {
    const r = butceGerceklesen(baglam(), KASIM, [
      { hesapKod: "720", tutarKurus: 1200000, periyot: "YILLIK" }, // 100000 / ay
      { hesapKod: "730", tutarKurus: 100000, periyot: "AYLIK" },
    ]);
    expect(r.ozet.butce).toBe(200000);
    expect(r.ozet.gerceklesen).toBe(220000);
    expect(r.satirlar.find((s) => s.grup === "Enerji ve su giderleri")!.uyari).toBe("Bütçe aşıldı");
    expect(r.satirlar.find((s) => s.grup === "Bakım-onarım giderleri")!.uyari).toBe("");
    expect(r.toplamlar!.butce).toBe(200000);
  });
  it("bütçe yoksa son 12 ay ortalaması tahmin (dipnot belirtir)", () => {
    const r = butceGerceklesen(baglam(), KASIM);
    // Pencere: Ekim 2025 başlangıcı .. 31 Ekim 2026; ilk gider Eylül 2026 -> 2 ay veri, toplam gider 130000
    expect(r.ozet.tahmin).toBe(1);
    expect(r.dipnotlar[0]).toMatch(/TAHMİN/);
    expect(r.ozet.butce).toBe(65000);
  });
  it("veri yoksa tahmin üretilmez", () => {
    const r = butceGerceklesen(baglam(), { baslangic: "2026-01-01", bitis: "2026-01-31" });
    expect(r.ozet.butce).toBe(0);
    expect(r.dipnotlar[0]).toMatch(/tahmin üretilemedi/);
  });
});

describe("R9 borçlu listesi", () => {
  const girdi: BorcluGirdi[] = [
    { daireKod: "A-1", blok: "A", cariAd: "Ayşe Örnek", rol: "MALIK", kalemler: { AIDAT: { anaparaKurus: 100000, tazminatKurus: 500 }, DEVIR: { anaparaKurus: 20000, tazminatKurus: 0 } } },
    { daireKod: "A-2", blok: "A", cariAd: "Mehmet Örnek", rol: "MALIK", kalemler: { AIDAT: { anaparaKurus: 50000, tazminatKurus: 4500 }, YAKIT: { anaparaKurus: 40000, tazminatKurus: 0 }, ELEKTRIK: { anaparaKurus: 100, tazminatKurus: 0 } } },
    { daireKod: "B-1", blok: "B", cariAd: "Temiz", rol: "MALIK", kalemler: {} },
  ];
  it("kalem sütunları ve toplam", () => {
    const r = borcluListesi(baglam(), KASIM, girdi);
    expect(r.satirlar).toHaveLength(2);
    const a2 = r.satirlar.find((s) => s.daire === "A-2")!;
    expect(a2).toMatchObject({ aidat: 50000, yakit: 40000, diger: 100, tazminat: 4500, toplam: 94600 });
    const a1 = r.satirlar.find((s) => s.daire === "A-1")!;
    expect(a1).toMatchObject({ devreden: 20000, aidat: 100000, tazminat: 500, toplam: 120500 });
    expect(r.ozet.toplam).toBe(120500 + 94600);
    expect(r.satirlar.reduce((s, x) => s + (x.toplam as number), 0)).toBe(r.toplamlar!.toplam);
    expect(r.satirlar[0]!.daire).toBe("A-1"); // büyük borç önce
  });
  it("süzgeçler: tazminatsız, min borç, blok", () => {
    expect(borcluListesi(baglam(), KASIM, girdi, { tazminatDahil: false }).ozet.toplam).toBe(120000 + 90100);
    expect(borcluListesi(baglam(), KASIM, girdi, { minBorcKurus: 100000 }).satirlar).toHaveLength(1);
    expect(borcluListesi(baglam(), KASIM, girdi, { blok: "B" }).satirlar).toHaveLength(0);
  });
  it("toplam = defter 120 bakiyesi kanıtı (eşitse true, farklıysa false + uyarı)", () => {
    const b = baglam();
    const d120 = b.fisler.flatMap((f) => f.satirlar).filter((s) => s.hesapKod === "120").reduce((t, s) => t + s.borcKurus - s.alacakKurus, 0);
    const esit = borcluListesi(b, KASIM, [{ daireKod: "A-1", blok: "A", cariAd: "x", rol: "MALIK", kalemler: { AIDAT: { anaparaKurus: d120, tazminatKurus: 0 } } }]);
    expect(esit.ozet.defter120).toBe(d120);
    expect(esit.kanit.defterMotorEsit).toBe(true);
    const farkli = borcluListesi(b, KASIM, girdi);
    expect(farkli.kanit.defterMotorEsit).toBe(false);
    expect(farkli.dipnotlar[0]).toMatch(/UYARI/);
  });
});

describe("R11 yaşlandırma", () => {
  const borclar = [
    { daireKod: "A-1", anaparaKurus: 1000, vade: "2026-12-05" },
    { daireKod: "A-1", anaparaKurus: 2000, vade: "2026-11-28" },
    { daireKod: "A-2", anaparaKurus: 3000, vade: "2026-10-29" }, // 30 gün
    { daireKod: "A-2", anaparaKurus: 4000, vade: "2026-10-28" }, // 31 gün
    { daireKod: "A-3", anaparaKurus: 5000, vade: "2026-09-29" }, // 60
    { daireKod: "A-3", anaparaKurus: 6000, vade: "2026-08-29" }, // 91 -> 90+? 91
    { daireKod: "A-4", anaparaKurus: 7000, vade: "2026-08-30" }, // 90 -> 61-90
    { daireKod: "A-4", anaparaKurus: 0, vade: "2026-01-01" },
  ];
  it("dilim sınırları ve toplam", () => {
    const r = yaslandirma(baglam(), KASIM, borclar, "2026-11-28");
    expect(r.ozet["dilim:GELMEMIS"]).toBe(1000);
    expect(r.ozet["dilim:0-30"]).toBe(2000 + 3000);
    expect(r.ozet["dilim:31-60"]).toBe(4000 + 5000);
    expect(r.ozet["dilim:61-90"]).toBe(7000);
    expect(r.ozet["dilim:90+"]).toBe(6000);
    expect(r.ozet.toplam).toBe(28000);
    expect(r.satirlar.reduce((s, x) => s + (x.tutar as number), 0)).toBe(28000);
    expect(r.toplamlar!.daire).toBe(4);
  });
  it("boş girdi", () => {
    const r = yaslandirma(baglam(), KASIM, [], "2026-11-28");
    expect(r.ozet.toplam).toBe(0);
    expect(r.toplamlar!.yuzde).toBe(0);
  });
});

describe("R10 cari ekstre (toplu)", () => {
  it("net bakiye toplamı = 120+340 net", () => {
    const r = cariEkstreRaporu(baglam(), KASIM, ["c1", "c2"]);
    expect(r.ozet["cari:c2"]).toBe(150000 * 3 + 40000 + 4500 - 100000);
  });
});

describe("R12/R13 belge verisi", () => {
  it("denetim: otomatik alanlar sayılarla, elle alanlar [eksik: …]", () => {
    const r = denetimRaporuVerisi(baglam(), KASIM);
    const v = r.ek!.belgeVeri as Record<string, unknown>;
    expect(v.donem_gider).toBe("2.200,00");
    expect(v.donem_tahsilat).toBe("1.000,00");
    expect(v.belge_sayisi).toBe("2");
    expect(v.eksik_belge_sayisi).toBe("0");
    expect(String(v.denetci_ad)).toBe("[eksik: denetçi adı]");
    expect(String(v.sonuc_cumlesi)).toMatch(/^\[eksik:/);
    expect((r.ek!.eksikAlanlar as string[]).length).toBeGreaterThan(5);
    expect(r.baslik).toMatch(/Raporu$/);
    const kasa = r.ozet.kasa!, banka = r.ozet.banka!;
    expect(r.ozet.kapanis).toBe(kasa + banka);
    expect((v.gider_kalemleri as unknown[]).length).toBe(2);
  });
  it("denetçi alanları verilirse eksik listesinden düşer", () => {
    const r = denetimRaporuVerisi(baglam(), KASIM, { denetciAd: "Denetçi Örnek", defterBelgeUyumu: "Uygun", sayimMutabakatNotu: "x", bulgular: "yok", oneriler: "yok", sonucCumlesi: "Uygun bulunmuştur", gonderimYontemi: "elden", gonderimTarihi: "2026-12-01", kararDefteriDurum: "Mevcut", icraDosyaSayisi: 0, icraTutarKurus: 0 });
    expect(r.ek!.eksikAlanlar).toEqual([]);
    expect((r.ek!.belgeVeri as Record<string, unknown>).denetci_ad).toBe("Denetçi Örnek");
  });
  it("faaliyet: mali özet ve kalem proje/sapma", () => {
    const r = faaliyetRaporuVerisi(baglam(), KASIM, { butce: [{ hesapKod: "720", tutarKurus: 100000, periyot: "AYLIK" }] });
    const v = r.ek!.belgeVeri as Record<string, unknown>;
    expect(v.toplam_tahakkuk).toBe("3.400,00");
    expect(v.tazminat_tahakkuk).toBe("45,00");
    const k = (v.gider_kalemleri as Record<string, string>[]).find((x) => x.kalem_ad === "Enerji ve su giderleri")!;
    expect(k.kalem_proje).toBe("1.000,00");
    expect(k.kalem_sapma).toBe("300,00");
    expect(String(v.yonetici_notlari)).toMatch(/^\[eksik:/);
    expect(v.toplam_oy).toBe("2");
  });
});

describe("kanıt: her rapor aynı rozeti taşır", () => {
  it("tüm raporlarda kanıt true", () => {
    const b = baglam();
    const hepsiR = [
      tahsilatRaporu(b, KASIM), giderRaporu(b, KASIM), kasaDefteriRaporu(b, KASIM), gelirGiderTablosu(b, KASIM), mizanRaporu(b, KASIM),
      isletmeDefteriRaporu(b, KASIM), bilanco(b, "2026-11-30"), butceGerceklesen(b, KASIM), yaslandirma(b, KASIM, [], "2026-11-28"),
      cariEkstreRaporu(b, KASIM, ["c1"]), denetimRaporuVerisi(b, KASIM), faaliyetRaporuVerisi(b, KASIM),
    ];
    for (const r of hepsiR) {
      expect(r.kanit).toEqual({ mizanDengeli: true, defterMotorEsit: true });
      expect(r.dipnotlar.join(" ")).toMatch(/resmî veya noter onaylı defter yerine geçmez/);
    }
  });
});
