// RP-3b: nakit ana görünüm (ONAY-64), tazminat geliri tahsilde (ONAY-65), 602 alt hesapları (ONAY-66), rapor meta alanları (K6), borç/yaklaşan (K3).
import { describe, it, expect } from "vitest";
import {
  bilanco, borcluListesi, borclandirmaFisi, gelirGiderTablosu, hariciGelirFisi, hariciGelirHesabi, isletmeDefteri, kasaDefteriRaporu, mizan, tahsilatFisi, tahsilatRaporu,
  tazminatFarkFisi, tazminatGelirFarkFisi, tersFis, virmanFisi, yaslandirma, fisHatalari, VARSAYILAN_HESAP_PLANI, hesapTuru,
  type BorcluGirdi, type Fis, type KasaRef, type RaporBaglam,
} from "../src";

const NAKIT: KasaRef = { kasaHesapId: "K1", hesapKod: "100" };
const BANKA: KasaRef = { kasaHesapId: "B1", hesapKod: "102" };
const KASIM = { baslangic: "2026-11-01", bitis: "2026-11-30" };
const ARALIK = { baslangic: "2026-12-01", bitis: "2026-12-31" };

const numarala = (l: Fis[]): Fis[] => l.map((f, i) => ({ ...f, id: `F${i + 1}`, no: i + 1 }));
const baglam = (fisler: Fis[], ek: Partial<RaporBaglam> = {}): RaporBaglam => ({
  siteAdi: "Test", uretimTarihi: "2026-12-31", veriZamani: "2026-12-31T10:00:00.000Z", fisler,
  kasalar: [{ id: "K1", ad: "Kasa", hesapKod: "100" }, { id: "B1", ad: "Banka", hesapKod: "102" }],
  cariler: [{ cariId: "c1", ad: "Ayşe", daireKod: "A-1", tur: "UYE_MALIK" }, { cariId: "c2", ad: "Can", daireKod: "A-2", tur: "UYE_MALIK" }],
  ...ek,
});
const satir = (r: ReturnType<typeof gelirGiderTablosu>, kod: string) => r.satirlar.find((s) => s.kod === kod);

/** Kasım: aidat borçlandırma 1.000,00; tazminat 20,00 tahakkuk; Aralık: 120,00 anapara + 15,00 tazminat tahsilat. */
function tazminatSenaryosu(): Fis[] {
  return numarala([
    borclandirmaFisi({ tarih: "2026-11-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 100_000 }] }),
    tazminatFarkFisi({ tarih: "2026-11-30", cariId: "c1", motorToplamTazminatKurus: 2_000, yazilmisTazminatKurus: 0 }),
    tahsilatFisi({ tarih: "2026-12-05", kasa: BANKA, cariId: "c1", tutarKurus: 13_500, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 12_000, tazminat: false }, { kalemKodu: "AIDAT", tutarKurus: 1_500, tazminat: true }] }),
  ]);
}

describe("ONAY-65 tazminat geliri tahsilde", () => {
  it("tahakkuk anında gelir DEĞİL: 120 B / 380 A; 642 yok", () => {
    const f = tazminatFarkFisi({ tarih: "2026-11-30", cariId: "c1", motorToplamTazminatKurus: 2_000, yazilmisTazminatKurus: 0 });
    expect(f.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus])).toEqual([["120", 2_000, 0], ["380", 0, 2_000]]);
    const r = gelirGiderTablosu(baglam(tazminatSenaryosu()), KASIM);
    expect(satir(r, "642")).toBeUndefined();
    expect(r.ozet.doganGelir).toBe(100_000); // yalnız aidat
  });
  it("tahsilatta tazminat payı kadar 380 B / 642 A; doğan 642 = tahsil edilen tazminat; nakit 642 aynı", () => {
    const l = tazminatSenaryosu();
    const r = gelirGiderTablosu(baglam(l), ARALIK);
    expect(satir(r, "642")).toMatchObject({ donem: 1_500, nakit: 1_500 });
    expect(r.ozet.nakitGelir).toBe(13_500); // kasa/banka girişi
    expect(r.ozet.nakitGelir).toBe(isletmeDefteri(l, ARALIK).donemGelirToplamKurus); // K2: tek kaynak, tahsilat fişindeki 380/642 satırları ikinci kez sayılmaz
    expect(fisHatalari(l[2]!)).toEqual([]);
    const m = mizan(l);
    const net = (k: string) => { const s = m.satirlar.find((x) => x.hesapKod === k); return s ? s.alacakBakiyeKurus - s.borcBakiyeKurus : 0; };
    expect(net("642")).toBe(1_500);
    expect(net("380")).toBe(500); // kalan tazminat = 20,00 − 15,00
  });
  it("tahsilat iptali (sonraki ay, ters fiş): 642 ve nakit ters fiş tarihinde net düşer", () => {
    const l = tazminatSenaryosu();
    const t = tersFis(l[2]!, "yanlış kayıt", "2027-01-08");
    const hepsi = [l[0]!, l[1]!, t.orijinal, { ...t.ters, id: "T1", no: 4 }];
    const aralik = gelirGiderTablosu(baglam(hepsi), ARALIK);
    expect(satir(aralik, "642")).toMatchObject({ donem: 1_500 }); // Aralık raporu değişmez
    const ocak = gelirGiderTablosu(baglam(hepsi), { baslangic: "2027-01-01", bitis: "2027-01-31" });
    expect(satir(ocak, "642")).toMatchObject({ donem: -1_500, nakit: -1_500 });
    expect(ocak.ozet.nakitGelir).toBe(-13_500);
    expect(tahsilatRaporu(baglam(hepsi), { baslangic: "2027-01-01", bitis: "2027-01-31" }).ozet.toplam).toBe(-13_500);
  });
  it("tazminatGelirFarkFisi: pozitif = 380 B / 642 A, negatif ters, sıfır boş", () => {
    const p = tazminatGelirFarkFisi({ tarih: "2026-12-01", farkKurus: 300 });
    expect(p.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus])).toEqual([["380", 300, 0], ["642", 0, 300]]);
    const n = tazminatGelirFarkFisi({ tarih: "2026-12-01", farkKurus: -300 });
    expect(n.satirlar.map((s) => [s.hesapKod, s.borcKurus, s.alacakKurus])).toEqual([["380", 0, 300], ["642", 300, 0]]);
    expect(tazminatGelirFarkFisi({ tarih: "2026-12-01", farkKurus: 0 }).satirlar).toEqual([]);
  });
  it("geçiş düzeltmesi (kaynakTur Onay65Gecis) dönemde varsa dipnot düşer", () => {
    const g = { ...tazminatGelirFarkFisi({ tarih: "2026-12-10", farkKurus: -700, kaynakTur: "Onay65Gecis" }), id: "G", no: 9 };
    const r = gelirGiderTablosu(baglam([g]), ARALIK);
    expect(r.dipnotlar.some((x) => x.includes("geçiş"))).toBe(true);
    expect(satir(r, "642")).toMatchObject({ donem: -700 });
  });
});

describe("ONAY-66 602 alt hesapları", () => {
  it("tür -> hesap; boş/bilinmeyen = 602 (eski kayıtlar 'diğer')", () => {
    expect(["KIRA", "REKLAM", "FAIZ", "DIGER", undefined, "X"].map((t) => hariciGelirHesabi(t))).toEqual(["6021", "6022", "6023", "602", "602", "602"]);
    for (const k of ["380", "6021", "6022", "6023"]) expect(VARSAYILAN_HESAP_PLANI.some((h) => h.kod === k)).toBe(true);
    expect(hesapTuru("6021")).toBe("GELIR");
    expect(hesapTuru("380")).toBe("PASIF");
  });
  it("harici gelir türleri ayrı satır; nakit = doğan; toplam korunur", () => {
    const l = numarala([
      hariciGelirFisi({ tarih: "2026-11-04", kasa: NAKIT, tutarKurus: 50_000, grup: "Kira", tur: "KIRA" }),
      hariciGelirFisi({ tarih: "2026-11-05", kasa: NAKIT, tutarKurus: 20_000, grup: "Reklam", tur: "REKLAM" }),
      hariciGelirFisi({ tarih: "2026-11-06", kasa: BANKA, tutarKurus: 700, grup: "Faiz", tur: "FAIZ" }),
      hariciGelirFisi({ tarih: "2026-11-07", kasa: BANKA, tutarKurus: 1_000, grup: "Diğer" }),
    ]);
    const r = gelirGiderTablosu(baglam(l), KASIM);
    expect(satir(r, "6021")).toMatchObject({ donem: 50_000, nakit: 50_000 });
    expect(satir(r, "6022")).toMatchObject({ donem: 20_000, nakit: 20_000 });
    expect(satir(r, "6023")).toMatchObject({ donem: 700, nakit: 700 });
    expect(satir(r, "602")).toMatchObject({ donem: 1_000, nakit: 1_000 });
    expect(r.ozet.nakitGelir).toBe(71_700);
    expect(r.ozet.doganGelir).toBe(71_700);
  });
});

describe("ONAY-64 nakit ana, doğan ayrı; K2 virman/iptal", () => {
  const l = numarala([
    borclandirmaFisi({ tarih: "2026-11-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 100_000 }, { cariId: "c2", tutarKurus: 100_000 }] }),
    tahsilatFisi({ tarih: "2026-11-03", kasa: NAKIT, cariId: "c1", tutarKurus: 130_000, kirilim: [{ kalemKodu: "AIDAT", tutarKurus: 100_000 }], avansKurus: 30_000 }),
    virmanFisi({ tarih: "2026-11-04", kaynak: NAKIT, hedef: BANKA, tutarKurus: 60_000 }),
  ]);
  it("her esas için tek sonuç; sütun sırası nakit önce; kalan = doğan − nakit", () => {
    const r = gelirGiderTablosu(baglam(l), KASIM);
    expect(r.esas).toBe("NAKIT");
    expect(r.sutunlar.map((c) => c.anahtar).slice(3, 5)).toEqual(["nakit", "donem"]);
    expect(satir(r, "600")).toMatchObject({ nakit: 100_000, donem: 200_000, kalan: 100_000 });
    expect(satir(r, "340")).toMatchObject({ nakit: 30_000, donem: 0 }); // avans: gelir dışı giriş
    expect(r.ozet).toMatchObject({ nakitGelir: 130_000, nakitFazla: 130_000, doganGelir: 200_000, doganFazla: 200_000 });
    expect(r.dipnotlar.filter((x) => x.includes("Nakit esaslı sonuç"))).toHaveLength(1);
  });
  it("virman nakit gelir/gideri değiştirmez; kasa defterinde ayrı satır (özet)", () => {
    const kd = kasaDefteriRaporu(baglam(l), KASIM);
    expect(kd.ozet.virmanGiris).toBe(60_000);
    expect(kd.ozet.virmanCikis).toBe(60_000);
    expect(kd.ozet.toplamGiris).toBe(130_000 + 60_000);
    expect(kd.ozet.gercekGiris).toBe(130_000);
    expect(kd.ozet.gercekCikis).toBe(0);
  });
  it("sıfır dönem: nakit ve doğan 0", () => {
    const r = gelirGiderTablosu(baglam([]), KASIM);
    expect(r.ozet).toMatchObject({ nakitGelir: 0, nakitGider: 0, nakitFazla: 0, doganFazla: 0 });
  });
});

describe("K5 bilanço 590 etiketi, K6 rapor meta alanları", () => {
  const l = numarala([
    hariciGelirFisi({ tarih: "2025-12-05", kasa: NAKIT, tutarKurus: 10_000, grup: "Diğer" }),
    hariciGelirFisi({ tarih: "2026-03-05", kasa: NAKIT, tutarKurus: 2_500, grup: "Diğer" }),
  ]);
  it("590 'Birikmiş sonuç (kuruluştan)'; bu yılın sonucu ayrı bilgi satırı", () => {
    const r = bilanco(baglam(l), "2026-11-30");
    expect(r.satirlar.find((s) => s.kod === "590")!.ad).toMatch(/Birikmiş sonuç \(kuruluştan/);
    expect(r.ozet).toMatchObject({ birikmisSonuc: 12_500, yilSonucu: 2_500, oncekiYillarSonucu: 10_000, donemSonucu: 12_500 });
    expect(r.satirlar.some((s) => s.bolum === "BİLGİ" && s.tutar === 2_500)).toBe(true);
    expect(r.ozet.aktifToplam).toBe(r.ozet.pasifToplam);
  });
  it("esas / veriZamani / donemDisiSonKayit", () => {
    const b = baglam(l);
    const g = gelirGiderTablosu(b, { baslangic: "2026-01-01", bitis: "2026-02-28" });
    expect(g.esas).toBe("NAKIT");
    expect(g.esasEtiketi).toMatch(/Nakit/);
    expect(g.veriZamani).toBe("2026-12-31T10:00:00.000Z");
    expect(g.donemDisiSonKayit).toBe("2026-03-05"); // seçili dönemden sonra girilmiş en son kayıt
    expect(gelirGiderTablosu(b, { baslangic: "2026-01-01", bitis: "2026-03-31" }).donemDisiSonKayit).toBeUndefined();
    expect(bilanco(b, "2026-11-30").esas).toBe("ANLIK");
    expect(yaslandirma(b, KASIM, [], "2026-11-28").esas).toBe("ANLIK");
  });
});

describe("K3 borçlu listesi: Borç (vadesi gelmiş) / Yaklaşan ayrı; Borç + Yaklaşan = defter 120", () => {
  it("toplam yalnız vadesi gelmiş; yaklaşan ayrı sütun; yalnız yaklaşanı olan borçlu sayılmaz", () => {
    const l = numarala([borclandirmaFisi({ tarih: "2026-11-01", kalem: "AIDAT", paylar: [{ cariId: "c1", tutarKurus: 150_000 }, { cariId: "c2", tutarKurus: 30_000 }] })]);
    const girdi: BorcluGirdi[] = [
      { daireKod: "A-1", blok: "A", cariAd: "Ayşe", rol: "MALIK", kalemler: { AIDAT: { anaparaKurus: 100_000, tazminatKurus: 700 } }, yaklasanKurus: 50_000 },
      { daireKod: "A-2", blok: "A", cariAd: "Can", rol: "MALIK", kalemler: {}, yaklasanKurus: 30_000 },
    ];
    const r = borcluListesi(baglam(l), KASIM, girdi);
    expect(r.satirlar).toHaveLength(1);
    expect(r.ozet).toMatchObject({ toplam: 100_700, yaklasan: 50_000, tumVadesiGelmis: 100_700, tumYaklasan: 80_000, tumBorcToplam: 180_700 });
    expect(r.satirlar[0]).toMatchObject({ toplam: 100_700, yaklasan: 50_000 });
    expect(r.esas).toBe("ANLIK");
  });
  it("yaşlandırma: vadesi gelmiş / yaklaşan özeti", () => {
    const r = yaslandirma(baglam([]), KASIM, [{ daireKod: "A-1", anaparaKurus: 1_000, vade: "2026-10-30" }, { daireKod: "A-1", anaparaKurus: 400, vade: "2026-12-15" }], "2026-11-28");
    expect(r.ozet).toMatchObject({ toplam: 1_400, vadesiGelmisAnapara: 1_000, yaklasan: 400 });
  });
});
