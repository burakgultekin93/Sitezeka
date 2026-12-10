// KI-1 metin testleri (docs/spec/kural-ihlali.md Bölüm 4 ve test senaryoları T-01, T-02, T-14).
import { describe, expect, it } from "vitest";
import {
  basvuruTaslagi, bilgiMetni, cezaBildirimi, idariCezaTerimiSadeceSabitCumlede, IHLAL_TASLAK_BASLIK, ihtarYazisi, itirazCevabi, kisaEtiket,
  tutanakBelgesi, uyariYazisi, IhlalMetinHatasi, YARGI_YOLU_CUMLESI_DAYANAKLI, YARGI_YOLU_CUMLESI_DAYANAKSIZ, type BilgiMetniGirdi, type IhlalBelgeVeri,
} from "../src/index.js";

const bg = (o: Partial<BilgiMetniGirdi> = {}): BilgiMetniGirdi => ({
  siteAdi: "Demo Sitesi", dayanakTuru: "KURUL_KARARI", ypMadde: null, kararTarihi: "2026-12-10", ihlalTarihi: "2026-12-08",
  ihlalYeri: "A Blok girişi", ihlalAciklamasi: "gece 02:00'de yüksek sesli müzik", tutarKurus: 50000, ...o,
});
const bv = (o: Partial<IhlalBelgeVeri> = {}): IhlalBelgeVeri => ({
  tarih: "2026-12-10", siteAdi: "Demo Sitesi", daireKodu: "A-4", ihlalTarihi: "2026-12-08", ihlalYeri: "A Blok girişi", ihlalAciklamasi: "yüksek sesli müzik",
  tutanakNo: "IHL-2026-0001", dayanakTuru: "KURUL_KARARI", kararTarihi: "2026-12-10", kararNo: "K-5", tutarKurus: 50000, ...o,
});

describe("KI-1 bilgi metinleri", () => {
  it("T-01: KURUL_KARARI -> 4.1-b metni, 'dayanak yok' etiketi, yargı yolu cümlesi", () => {
    const m = bilgiMetni(bg());
    expect(m).toContain("10.12.2026 tarihli kat malikleri kurulu kararıyla");
    expect(m).toContain("500,00 TL tahakkuk ettirilmiştir");
    expect(m).toContain("⚠️");
    expect(m).toContain(YARGI_YOLU_CUMLESI_DAYANAKSIZ);
    expect(m).not.toContain(YARGI_YOLU_CUMLESI_DAYANAKLI);
    expect(kisaEtiket("KURUL_KARARI")).toBe("Dayanak yok; dava yolu açık, iptal edilebilir");
    expect(kisaEtiket("YONETIM_KARARI")).toBe(kisaEtiket("YOK"));
  });
  it("T-01b: yazdırma biçimi ⚠️ yerine 'UYARI:'; yönetim/YOK kararı 'yönetim'", () => {
    const m = bilgiMetni(bg({ dayanakTuru: "YONETIM_KARARI" }), { yazdirma: true });
    expect(m).toContain("yönetim kararıyla");
    expect(m).toContain("UYARI: Bilgi:");
    expect(m).not.toContain("⚠️");
    const y = bilgiMetni(bg({ dayanakTuru: "YOK" }));
    expect(y).toContain("tarihli yönetim kararıyla");
    expect(y).toContain("⚠️ " + YARGI_YOLU_CUMLESI_DAYANAKSIZ);
    // karar tarihi yoksa kesim tarihi
    expect(bilgiMetni(bg({ dayanakTuru: "YOK", kararTarihi: "", kesimTarihi: "2026-12-09" }))).toContain("09.12.2026 tarihli yönetim kararıyla");
  });
  it("T-02: YP maddesi 12 -> 4.1-a metni, 'Yargı yolu açık' etiketi, 4.1-b yok", () => {
    const m = bilgiMetni(bg({ dayanakTuru: "YP_MADDESI", ypMadde: "12" }));
    expect(m).toContain("Demo Sitesi Yönetim Planı'nın 12 maddesi uyarınca kararlaştırılmış cezai şart olarak");
    expect(m).toContain(YARGI_YOLU_CUMLESI_DAYANAKLI);
    expect(m).not.toContain("açık bir dayanağa sahip değildir");
    expect(kisaEtiket("YP_MADDESI")).toBe("Yargı yolu açık");
  });
  it("R-01/R-02: YP maddesi no boşken metin üretilmez", () => {
    expect(() => bilgiMetni(bg({ dayanakTuru: "YP_MADDESI", ypMadde: " " }))).toThrow(IhlalMetinHatasi);
  });
  it("T-14: 'idari para cezası' yalnız sabit cümlede; başka yerde geçerse denetim başarısız", () => {
    for (const d of ["YP_MADDESI", "KURUL_KARARI", "YONETIM_KARARI", "YOK"] as const) {
      expect(idariCezaTerimiSadeceSabitCumlede(bilgiMetni(bg({ dayanakTuru: d, ypMadde: "3" })))).toBe(true);
    }
    expect(idariCezaTerimiSadeceSabitCumlede("Konu: İdari para cezası bildirimi")).toBe(false);
    expect(idariCezaTerimiSadeceSabitCumlede("İşbu ceza, idari para cezası niteliğinde değildir. Ayrıca idari para cezası kesildi.")).toBe(false);
  });
});

describe("KI-1 belgeler: TASLAK başlığı, yer tutucular, R-13/R-18", () => {
  const hepsi = (): [string, string][] => [
    ["uyarı", uyariYazisi(bv({ ypMadde: "12" }))],
    ["ihtar", ihtarYazisi(bv({ uyariTarihi: "2026-12-01", sureGun: 10 }))],
    ["ceza (dayanaksız)", cezaBildirimi(bv())],
    ["ceza (dayanaklı)", cezaBildirimi(bv({ dayanakTuru: "YP_MADDESI", ypMadde: "12" }))],
    ["itiraz kabul", itirazCevabi(bv(), { sonuc: "KABUL", gerekce: "tutanak eksik" })],
    ["itiraz ret", itirazCevabi(bv(), { sonuc: "RET", gerekce: "delil yeterli" })],
    ["tutanak", tutanakBelgesi(bv({ ihlalTuruAdi: "Gürültü", fotoSayisi: 2, tanikSayisi: 1, gorevli: "Yönetici" }))],
    ["başvuru", basvuruTaslagi(bv({ ihlalTuruAdi: "Gürültü" }), "Zabıta Müdürlüğü")],
  ];
  it("her belge TASLAK — AVUKAT ONAYI BEKLİYOR ile başlar", () => {
    for (const [ad, m] of hepsi()) expect(m.startsWith(`${IHLAL_TASLAK_BASLIK}\n`), ad).toBe(true);
  });
  it("T-14: hiçbir belgede 'idari para cezası' sabit cümle dışında geçmez; kalem adı/başlıkta yok", () => {
    for (const [ad, m] of hepsi()) expect(idariCezaTerimiSadeceSabitCumlede(m), ad).toBe(true);
  });
  it("ceza bildirimi: tam bilgi metni, tazminat uygulanmaz ifadesi, itiraz süresi ayarı", () => {
    const m = cezaBildirimi(bv({ itirazGun: 20 }));
    expect(m).toContain(bilgiMetni(bg({ ihlalAciklamasi: "yüksek sesli müzik" }), { yazdirma: true }));
    expect(m).toContain("bu tutara gecikme tazminatı uygulanmaz");
    expect(m).toContain("20 gün içinde");
    expect(m).toContain("Konu: Kural ihlali ve cezai şart bildirimi");
  });
  it("ceza bildirimi: bilgi metni üretilemiyorsa (madde no yok) belge de üretilmez (R-01)", () => {
    expect(() => cezaBildirimi(bv({ dayanakTuru: "YP_MADDESI", ypMadde: "" }))).toThrow(IhlalMetinHatasi);
  });
  it("itiraz reti yargı yolu cümlesini tekrar eder; kabul ters kayıt der", () => {
    expect(itirazCevabi(bv(), { sonuc: "RET", gerekce: "g" })).toContain(YARGI_YOLU_CUMLESI_DAYANAKSIZ);
    expect(itirazCevabi(bv({ dayanakTuru: "YP_MADDESI", ypMadde: "1" }), { sonuc: "RET", gerekce: "g" })).toContain(YARGI_YOLU_CUMLESI_DAYANAKLI);
    expect(itirazCevabi(bv(), { sonuc: "KABUL", gerekce: "g" })).toContain("ters kayıtla iptal edilmiştir");
    expect(() => itirazCevabi(bv(), { sonuc: "KABUL", gerekce: " " })).toThrow(IhlalMetinHatasi);
  });
  it("ihtar sonucu dayanağa göre değişir; belgelerde ad yok, daire kodu var (R-18); başvuruda kişi adı yok", () => {
    expect(ihtarYazisi(bv({ dayanakTuru: "YP_MADDESI", ypMadde: "12" }))).toContain("cezai şart hükmünün uygulanması gündeme gelebilecektir");
    expect(ihtarYazisi(bv())).toContain("kat malikleri kuruluna ve gerekirse hukuki yollara taşınacaktır");
    expect(uyariYazisi(bv())).toContain("A-4 sayılı bağımsız bölüm — Sayın Sakin");
    expect(basvuruTaslagi(bv(), "Zabıta")).not.toContain("A-4");
  });
});
