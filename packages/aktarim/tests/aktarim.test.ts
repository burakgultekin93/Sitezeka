import { describe, expect, it } from "vitest";
import {
  aktarimOnizle, arsaPayiAyristir, baslikSatiriTahmin, bankaAnahtar, daireCoz, eslemeSozlugu, kurusTL, LIMITLER, limitKontrol,
  paraAyristir, satirDogrula, sutunTahmin, tarihAyristir, telefonNormalle, type MevcutVeri, type SatirGirdi,
} from "../src/index";

const bos: MevcutVeri = { bloklar: [], daireler: [] };
const mevcut = (n = 3, ekstra: Partial<MevcutVeri["daireler"][number]> = {}): MevcutVeri => ({
  bloklar: ["A Blok", "B Blok"],
  daireler: Array.from({ length: n }, (_, i) => ({ blok: "A Blok", no: String(i + 1), m2: 0, arsaPayi: 0, arsaPayiPayda: 1, malikVar: false, kiraciVar: false, ...ekstra })),
});
const satirlar = (...r: unknown[][]): SatirGirdi[] => r.map((h, i) => ({ no: i + 2, hucreler: h }));

describe("paraAyristir", () => {
  it.each([
    ["1.234,56", 123456, 1, null], ["1234.56", 123456, 1, null], ["₺ 1.234,56 (B)", 123456, 1, "B"], ["100,00 ₺ (A)", 10000, 1, "A"],
    ["-5", 500, -1, "A"], ["0", 0, 1, null], ["1.234", 123400, 1, null], ["1,234.56", 123456, 1, null], ["0,5", 50, 1, null],
  ])("%s", (g, k, i, y) => {
    expect(paraAyristir(g)).toEqual({ ok: true, kurus: k, isaret: i, yon: y });
  });
  it("sayı hücresi ve kuruş yuvarlama yok (3+ hane hata)", () => {
    expect(paraAyristir(1234.5)).toMatchObject({ ok: true, kurus: 123450 });
    expect(paraAyristir("10,0051")).toMatchObject({ ok: false });
    expect(paraAyristir("10,000")).toMatchObject({ ok: true, kurus: 1000000 }); // 3 hane = binlik ayracı
  });
  it("hatalar", () => {
    expect(paraAyristir("abc")).toMatchObject({ ok: false });
    expect(paraAyristir("-100 (B)")).toMatchObject({ ok: false });
    expect(paraAyristir("99999999999")).toMatchObject({ ok: false });
    expect(paraAyristir("")).toMatchObject({ ok: false });
  });
});

describe("tarihAyristir / arsa payı / telefon", () => {
  it("tarih biçimleri", () => {
    expect(tarihAyristir("15.11.2026")).toEqual({ ok: true, tarih: "2026-11-15" });
    expect(tarihAyristir("2026-02-28")).toEqual({ ok: true, tarih: "2026-02-28" });
    expect(tarihAyristir(46327)).toEqual({ ok: true, tarih: "2026-11-01" });
    expect(tarihAyristir(new Date(Date.UTC(2026, 10, 3)))).toEqual({ ok: true, tarih: "2026-11-03" });
    expect(tarihAyristir("31.02.2026")).toMatchObject({ ok: false });
    expect(tarihAyristir("29.02.2028")).toMatchObject({ ok: true });
    expect(tarihAyristir("dün")).toMatchObject({ ok: false });
  });
  it("arsa payı: kesir varsayılan hata + öneri; kesirOku ile pay/payda", () => {
    expect(arsaPayiAyristir("1/48")).toEqual({ ok: false, neden: "sayı değil", oneri: "kesir olarak oku (pay=1, payda=48)" });
    expect(arsaPayiAyristir("1/48", { kesirOku: true })).toEqual({ ok: true, pay: 1, payda: 48, kesirdenOkundu: true });
    expect(arsaPayiAyristir(125)).toMatchObject({ ok: true, pay: 125 });
    expect(arsaPayiAyristir("1.250")).toMatchObject({ ok: true, pay: 1250 });
    expect(arsaPayiAyristir("2,5")).toMatchObject({ ok: false });
    expect(arsaPayiAyristir("0")).toMatchObject({ ok: false });
  });
  it("telefon", () => {
    expect(telefonNormalle("+90 (555) 000 00 01")).toEqual({ deger: "5550000001", gecerli: true });
    expect(telefonNormalle("0555 000 00 01").gecerli).toBe(true);
    expect(telefonNormalle("123").gecerli).toBe(false);
  });
  it("kurusTL", () => { expect(kurusTL(1824133)).toBe("18.241,33"); expect(kurusTL(5)).toBe("0,05"); });
});

describe("sutunTahmin", () => {
  it("Doku Yönetim şablonu başlıkları %100", () => {
    const t = sutunTahmin(["Blok", "Daire No", "Malik Adı", "Kiracı Adı", "Arsa Payı", "m²", "Kişi Sayısı", "Telefon"], "DAIRE_MALIK", "SITEZEKA_SABLONU");
    const e = eslemeSozlugu(t);
    expect(e).toEqual({ blok: 0, daire: 1, malikAdi: 2, kiraciAdi: 3, arsaPayi: 4, m2: 5, kisiSayisi: 6, telefon: 7 });
    expect(t.eslemeler.every((x) => x.guven >= 0.8 && x.gerekce.length > 0)).toBe(true);
    expect(t.eksikZorunlu).toEqual([]);
  });
  it("Yönetimcell tahmini başlıkları + TCKN yok sayma + etiket", () => {
    const t = sutunTahmin(["Blok", "Kapı No", "Ad Soyad", "Durumu", "Telefon 1", "Telefon 2", "E-Posta 1", "E-Posta 2", "TC Kimlik No"], "DAIRE_MALIK", "YONETIMCELL_TAHMINI");
    expect(eslemeSozlugu(t)).toEqual({ blok: 0, daire: 1, adSoyad: 2, rol: 3, telefon: 4, eposta: 6 });
    expect(t.yoksayilan).toEqual([{ sutun: 8, baslik: "TC Kimlik No", neden: expect.stringContaining("alınmaz") }]);
    expect(t.uyarilar.some((u) => u.includes("TC Kimlik No"))).toBe(true);
    expect(t.bicimEtiketi).toBe("doğrulanmadı");
  });
  it("Yönetimcell devir: Bakiye -> bakiye, Kapı No -> daire", () => {
    expect(eslemeSozlugu(sutunTahmin(["Blok", "Kapı No", "Ad Soyad", "Bakiye"], "DEVIR", "YONETIMCELL_TAHMINI"))).toEqual({ blok: 0, daire: 1, bakiye: 3 });
  });
  it("10 farklı yazım (Türkçe karakter/boşluk/büyük harf) >= %90", () => {
    const vaka: [string, string][] = [
      ["DAIRE NO", "daire"], ["  kapi no ", "daire"], ["Bağımsız Bölüm", "daire"], ["BB No", "daire"], ["ARSA PAYI", "arsaPayi"],
      ["Brüt Alan", "m2"], ["M2", "m2"], ["MALİK", "malikAdi"], ["Kişi  Sayisi", "kisiSayisi"], ["Cep Telefonu", "telefon"], ["Ev Sahibi", "malikAdi"],
    ];
    let dogru = 0;
    for (const [b, alan] of vaka) {
      const t = sutunTahmin([b], "DAIRE_MALIK");
      if (t.eslemeler[0]?.alan === alan) dogru++;
    }
    expect(dogru / vaka.length).toBeGreaterThanOrEqual(0.9);
  });
  it("benzer yazım düşük güvenle eşleşir; alakasız eşleşmez", () => {
    const t = sutunTahmin(["Arsapayi", "Renk"], "DAIRE_MALIK");
    expect(t.eslemeler).toHaveLength(1);
    expect(t.eslemeler[0]).toMatchObject({ alan: "arsaPayi", guven: 0.6, gerekce: "benzer yazım" });
  });
  it("banka ve zorunlu eksik", () => {
    const t = sutunTahmin(["İşlem Tarihi", "Açıklama"], "BANKA");
    expect(t.eksikZorunlu).toEqual(["Tutar"]);
  });
  it("başlık satırı tahmini (üstte logo/boş satır)", () => {
    expect(baslikSatiriTahmin([[null], ["Site Listesi"], ["Blok", "Daire No", "m²"], ["A", "1", "85"]], "DAIRE_MALIK")).toBe(2);
  });
});

describe("satirDogrula", () => {
  const e = { daire: 0, m2: 1, arsaPayi: 2 };
  it("1/48: birebir mesaj + öneri", () => {
    const r = satirDogrula("DAIRE_MALIK", ["12", 85, "1/48"], e, { satirNo: 14 });
    expect(r.durum).toBe("HATA");
    expect(r.hatalar[0]!.mesaj).toBe("Satır 14: arsa payı sayı değil: '1/48'");
    expect(r.hatalar[0]!.oneri).toContain("pay=1, payda=48");
  });
  it("kesirOku: geçerli, pay/payda gelir", () => {
    const r = satirDogrula("DAIRE_MALIK", ["12", 85, "1/48"], e, { satirNo: 14, kesirOku: true });
    expect(r.durum).toBe("GECERLI");
    expect(r.deger).toMatchObject({ arsaPayi: 1, arsaPayiPayda: 48, m2: 85 });
  });
  it("zorunlu boş ve m² mesajları (başlık adıyla)", () => {
    expect(satirDogrula("DAIRE_MALIK", ["", 85, ""], e, { satirNo: 7, basliklar: ["No", "m²", "Pay"] }).hatalar[0]!.mesaj).toBe("Satır 7: 'No' boş");
    const r = satirDogrula("DAIRE_MALIK", ["1", "85 m2", ""], e, { satirNo: 9, basliklar: ["No", "m²", "Pay"] });
    expect(r.hatalar[0]!.mesaj).toBe("Satır 9: m² sayı olmalı: '85 m2'");
    expect(r.hatalar[0]!.oneri).toBe("85");
    expect(satirDogrula("DAIRE_MALIK", ["1", 0, ""], e, { satirNo: 3 }).hatalar[0]!.kod).toBe("M2_SIFIR");
    expect(satirDogrula("DAIRE_MALIK", ["1", -5, ""], e, { satirNo: 3 }).durum).toBe("HATA");
  });
  it("m² küsuratı yarım yukarı yuvarlanır (uyarı)", () => {
    const r = satirDogrula("DAIRE_MALIK", ["1", "85,5", ""], e, { satirNo: 3 });
    expect(r.durum).toBe("UYARI");
    expect(r.deger).toMatchObject({ m2: 86 });
  });
  it("TCKN sütunu eşlemede yoksa değer okunmaz; rol bilinmiyor; telefon uyarısı", () => {
    const es = { daire: 0, adSoyad: 1, rol: 2, telefon: 3 };
    const r = satirDogrula("DAIRE_MALIK", ["1", "Deneme Kisi", "Sahibi", "123"], es, { satirNo: 5, basliklar: ["No", "Ad", "Durumu", "Tel"] });
    expect(r.hatalar[0]!.mesaj).toBe("Satır 5: 'Durumu' malik/kiracı olmalı: 'Sahibi'");
    const r2 = satirDogrula("DAIRE_MALIK", ["1", "Deneme Kisi", "Kiracı", "123"], es, { satirNo: 5 });
    expect(r2.durum).toBe("UYARI");
    expect(JSON.stringify(r2.deger)).not.toMatch(/tc|kimlik/i);
    expect((r2.deger as { kisiler: { rol: string }[] }).kisiler[0]!.rol).toBe("KIRACI");
  });
  it("boş satır BOS", () => { expect(satirDogrula("DAIRE_MALIK", [null, "", null], e, { satirNo: 20 }).durum).toBe("BOS"); });
  it("devir: yön, çelişki, tutar hatası", () => {
    const es = { daire: 0, bakiye: 1, yon: 2, tarih: 3 };
    expect(satirDogrula("DEVIR", ["B-3", "1.250,50 ₺ (A)", "", "01.01.2026"], es, { satirNo: 2 }).deger).toMatchObject({ kurus: 125050, yon: "A", tarih: "2026-01-01" });
    expect(satirDogrula("DEVIR", ["B-3", "-100,00", "", ""], es, { satirNo: 2, acilisTarihi: "2026-01-01" }).deger).toMatchObject({ kurus: 10000, yon: "A", tarih: "2026-01-01" });
    expect(satirDogrula("DEVIR", ["B-3", "100", "A", ""], es, { satirNo: 2 }).deger).toMatchObject({ yon: "A" });
    expect(satirDogrula("DEVIR", ["B-3", "100 (B)", "A", ""], es, { satirNo: 4 }).hatalar[0]!.kod).toBe("YON_CAKISMA");
    expect(satirDogrula("DEVIR", ["B-3", "-100", "B", ""], es, { satirNo: 4 }).hatalar[0]!.kod).toBe("YON_CAKISMA");
    expect(satirDogrula("DEVIR", ["B-3", "yüz", "", ""], es, { satirNo: 6 }).hatalar[0]!.mesaj).toBe("Satır 6: devir tutarı sayı değil: 'yüz'");
  });
  it("banka: işaretli tutar, tarih hatası", () => {
    const es = { tarih: 0, aciklama: 1, tutar: 2 };
    expect(satirDogrula("BANKA", ["03.11.2026", "AIDAT", "-1.500,00"], es, { satirNo: 2 }).deger).toEqual({ tarih: "2026-11-03", aciklama: "AIDAT", tutarKurus: -150000 });
    expect(satirDogrula("BANKA", ["32.11.2026", "x", "10"], es, { satirNo: 2 }).hatalar[0]!.kod).toBe("TARIH");
    expect(satirDogrula("BANKA", ["03.11.2026", "x", "0"], es, { satirNo: 2 }).hatalar[0]!.kod).toBe("TUTAR_SIFIR");
  });
});

describe("daireCoz", () => {
  it("biçimler", () => {
    expect(daireCoz("B-3", "", ["A Blok"])).toEqual({ blok: "B", no: "3" });
    expect(daireCoz("B Blok 3", "", [])).toEqual({ blok: "B", no: "3" });
    expect(daireCoz("3", "B", [])).toEqual({ blok: "B", no: "3" });
    expect(daireCoz("3", "", ["A Blok"])).toMatchObject({ blok: "A Blok", no: "3" });
    expect(daireCoz("3", "", ["A Blok", "B Blok"])).toHaveProperty("hata");
  });
});

describe("aktarimOnizle", () => {
  const es = { blok: 0, daire: 1, malikAdi: 2, arsaPayi: 3, m2: 4 };
  it("yeni daireler: sayılar, tümü-ya-hiç engeli, satır ofseti", () => {
    const s = satirlar(["A", "1", "Ali Deneme", 100, 85], ["A", "2", "Veli Deneme", "1/48", 90], ["A", "3", "", 100, 90]);
    const o = aktarimOnizle("DAIRE_MALIK", s, es, bos);
    expect(o.eklenecek).toBe(2);
    expect(o.hatali).toBe(1);
    expect(o.hatalar[0]!.mesaj).toBe("Satır 3: arsa payı sayı değil: '1/48'");
    expect(o.uygulanabilir).toBe(false);
    expect(aktarimOnizle("DAIRE_MALIK", s, es, bos, { hataliAtla: true }).uygulanabilir).toBe(true);
    expect(o.daireler![0]).toMatchObject({ islem: "EKLE", blok: "A Blok", blokYeni: true, no: "1", arsaPayi: 100, arsaPayiPayda: 200 });
  });
  it("hatasız dosya: uygulanabilir; arsa payı toplamı uyarısı", () => {
    const s = satirlar(["A", "1", "x", 500, 85], ["A", "2", "y", 480, 90]);
    const o = aktarimOnizle("DAIRE_MALIK", s, es, bos, { arsaPayiPayda: 1000 });
    expect(o.uygulanabilir).toBe(true);
    expect(o.genelUyarilar.some((u) => u.includes("0,98"))).toBe(true);
    const ok = aktarimOnizle("DAIRE_MALIK", satirlar(["A", "1", "x", 500, 85], ["A", "2", "y", 500, 90]), es, bos, { arsaPayiPayda: 1000 });
    expect(ok.genelUyarilar.filter((u) => u.startsWith("Arsa"))).toHaveLength(0);
  });
  it("dosyada tekrarlı daire hata; mevcut daire GUNCELLE (yalnız boş) / ATLA", () => {
    const tekrar = aktarimOnizle("DAIRE_MALIK", satirlar(["A", "1", "x", 1, 85], ["A", "01", "y", 1, 85]), es, bos);
    expect(tekrar.hatalar[0]!.mesaj).toContain("tekrarlı (ilk geçtiği satır 2)");
    const m = mevcut(2, {});
    m.daireler[0]!.m2 = 70; // dolu: ezilmez
    const g = aktarimOnizle("DAIRE_MALIK", satirlar(["A", "1", "x", 100, 85], ["A", "2", "y", 100, 90], ["A", "9", "z", 100, 90]), es, m, { arsaPayiPayda: 1000 });
    expect(g.guncellenecek).toBe(2); expect(g.eklenecek).toBe(1);
    expect(g.daireler![0]!.m2).toBeUndefined(); // 70 korunur
    expect(g.daireler![0]!.doldurulacak).toEqual(["arsa payı", "1 kişi"]);
    const a = aktarimOnizle("DAIRE_MALIK", satirlar(["A", "1", "x", 100, 85]), es, m, { mod: "ATLA" });
    expect(a.atlanan).toBe(1); expect(a.eklenecek).toBe(0); expect(a.uygulanabilir).toBe(false);
  });
  it("arsa payı dolu (eşit 1/N) dairelerde dosyadaki arsa payı atlanır: sayılı uyarı", () => {
    const m = mevcut(2, {});
    m.daireler[0]!.arsaPayi = 1; m.daireler[0]!.arsaPayiPayda = 2; m.daireler[1]!.arsaPayi = 1; m.daireler[1]!.arsaPayiPayda = 2;
    const o = aktarimOnizle("DAIRE_MALIK", satirlar(["A", "1", "x", 100, 85], ["A", "2", "y", 100, 90]), es, m, { arsaPayiPayda: 1000 });
    expect(o.genelUyarilar.some((u) => u.includes("2 satırın arsa payı atlanacak"))).toBe(true);
    const a = aktarimOnizle("DAIRE_MALIK", satirlar(["A", "1", "x", 100, 85]), es, m, { mod: "ATLA" });
    expect(a.genelUyarilar.some((u) => u.includes("1 satırın arsa payı atlanacak"))).toBe(true);
  });
  it("rol bazlı satırlar (Yönetimcell) aynı daireyi birleştirir", () => {
    const e2 = { blok: 0, daire: 1, adSoyad: 2, rol: 3 };
    const o = aktarimOnizle("DAIRE_MALIK", satirlar(["A", "1", "Ali D.", "Malik"], ["A", "1", "Veli D.", "Kiracı"], ["A", "2", "Ayşe D.", "Malik"]), e2, bos);
    expect(o.eklenecek).toBe(2); expect(o.kisiEklenecek).toBe(3); expect(o.hatali).toBe(0);
  });
  it("TCKN sütunu eşlenmez: önizleme verisi kimlik içermez", () => {
    const t = sutunTahmin(["Blok", "No", "Ad Soyad", "TC Kimlik No"], "DAIRE_MALIK");
    const s = satirlar(["A", "1", "Ali D.", "11111111111"]);
    const o = aktarimOnizle("DAIRE_MALIK", s, eslemeSozlugu(t), bos);
    expect(JSON.stringify(o)).not.toContain("11111111111");
  });
  it("devir: B/A toplamları, daire yok, tekrar, devirVar, sıfır", () => {
    const m = mevcut(4); m.daireler[3]!.devirVar = true;
    const e2 = { blok: 0, daire: 1, bakiye: 2, tarih: 3 };
    const s = satirlar(["A", "1", "1.000,00 ₺ (B)", "01.01.2026"], ["A", "2", "250,50 (A)", "01.01.2026"], ["A", "9", "100", ""], ["A", "1", "5", ""], ["A", "3", "0", ""], ["A", "4", "10", ""]);
    const o = aktarimOnizle("DEVIR", s, e2, m);
    expect(o.hatalar.map((h) => h.mesaj)).toEqual([
      "Satır 4: daire bulunamadı: 'A-9'".replace("A-9", "9") + " (blok 'A'). Önce daireleri aktarın.",
      "Satır 5: 'A Blok-1' için devir dosyada tekrarlı (ilk geçtiği satır 2)",
      "Satır 7: 'A Blok-4' için devir bakiyesi daha önce aktarılmış",
    ]);
    expect(o.devirFisi).toEqual({ borcSatir: 1, alacakSatir: 1, borcToplamKurus: 100000, alacakToplamKurus: 25050, tarih: "2026-01-01" });
    expect(o.atlanan).toBe(1);
    expect(aktarimOnizle("DEVIR", s.slice(0, 2), e2, m).uygulanabilir).toBe(true);
    const tarihsiz = aktarimOnizle("DEVIR", satirlar(["A", "1", "5", ""]), e2, m);
    expect(tarihsiz.uygulanabilir).toBe(false); expect(tarihsiz.engel).toContain("Açılış tarihi");
    expect(aktarimOnizle("DEVIR", satirlar(["A", "1", "5", ""]), e2, m, { acilisTarihi: "2026-01-01" }).uygulanabilir).toBe(true);
  });
  it("banka: mükerrer atlanır, işaretli tutar", () => {
    const e2 = { tarih: 0, aciklama: 1, tutar: 2 };
    const m: MevcutVeri = { ...bos, bankaAnahtarlari: [bankaAnahtar("2026-11-03", 150000, "AIDAT B-3")] };
    const o = aktarimOnizle("BANKA", satirlar(["03.11.2026", "Aidat B-3", "1.500,00"], ["04.11.2026", "Elektrik", "-300,00"]), e2, m);
    expect(o.eklenecek).toBe(1); expect(o.atlanan).toBe(1);
    expect(o.banka![1]!.tutarKurus).toBe(-30000);
  });
  it("limitler: 5.000 satır ve 5 MB", () => {
    expect(limitKontrol(5000, 1000)).toBeNull();
    expect(limitKontrol(5001)).toContain("5000");
    expect(limitKontrol(10, LIMITLER.maxBayt + 1)).toContain("5 MB");
    const cok = Array.from({ length: 5001 }, (_, i) => ({ no: i + 2, hucreler: ["03.11.2026", "x", "1"] }));
    const o = aktarimOnizle("BANKA", cok, { tarih: 0, aciklama: 1, tutar: 2 }, bos);
    expect(o.uygulanabilir).toBe(false); expect(o.engel).toContain("5000");
    const bes = cok.slice(0, 5000).map((s, i) => ({ ...s, hucreler: ["03.11.2026", `x${i}`, "1"] }));
    const t0 = Date.now();
    const o2 = aktarimOnizle("BANKA", bes, { tarih: 0, aciklama: 1, tutar: 2 }, bos);
    expect(o2.eklenecek).toBe(5000); expect(Date.now() - t0).toBeLessThan(10_000);
  });
});

describe("BT-1: Tür sütunu", () => {
  const es = { daire: 0, blok: 1, tur: 2 };
  it("Türkçe/ASCII yazımlar okunur; boş = değiştirme; geçersiz = hata", () => {
    const d = (t: unknown) => satirDogrula("DAIRE_MALIK", ["1", "A Blok", t], es, { satirNo: 2 });
    expect(d("İşyeri").deger).toMatchObject({ tur: "ISYERI" });
    expect(d("isyeri").deger).toMatchObject({ tur: "ISYERI" });
    expect(d("Konut").deger).toMatchObject({ tur: "KONUT" });
    expect(d("Otopark").deger).toMatchObject({ tur: "OTOPARK" });
    expect(d("Diğer").deger).toMatchObject({ tur: "DIGER" });
    expect((d("").deger as { tur?: string }).tur).toBeUndefined();
    const h = d("Villa");
    expect(h.durum).toBe("HATA");
    expect(h.hatalar[0]!.kod).toBe("TUR");
  });
  it("yeni bölümde boş tür site varsayılanını alır; mevcutta boş = dokunma; mevcutta farklı tür güncellenir; aynı tür atlanır", () => {
    const m: MevcutVeri = { bloklar: ["A Blok"], varsayilanTur: "ISYERI", daireler: [
      { blok: "A Blok", no: "1", m2: 10, arsaPayi: 1, arsaPayiPayda: 10, tur: "KONUT", malikVar: true, kiraciVar: true },
      { blok: "A Blok", no: "2", m2: 10, arsaPayi: 1, arsaPayiPayda: 10, tur: "ISYERI", malikVar: true, kiraciVar: true },
      { blok: "A Blok", no: "3", m2: 10, arsaPayi: 1, arsaPayiPayda: 10, tur: "KONUT", malikVar: true, kiraciVar: true },
    ] };
    const s = satirlar(["1", "A Blok", "İşyeri"], ["2", "A Blok", "İşyeri"], ["3", "A Blok", ""], ["4", "A Blok", ""], ["5", "A Blok", "Depo"]);
    const o = aktarimOnizle("DAIRE_MALIK", s, es, m);
    const p = (no: string) => o.daireler!.find((x) => x.no === no)!;
    expect(p("1")).toMatchObject({ islem: "GUNCELLE", tur: "ISYERI" });
    expect(p("2").islem).toBe("ATLA");
    expect(p("3").islem).toBe("ATLA"); // boş tür: değişiklik yok
    expect(p("4")).toMatchObject({ islem: "EKLE", tur: "ISYERI" });
    expect(p("5")).toMatchObject({ islem: "EKLE", tur: "DEPO" });
    expect(o.ozet).toContain("tür:");
  });
});
