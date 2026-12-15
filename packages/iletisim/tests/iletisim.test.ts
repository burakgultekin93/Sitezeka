import { describe, it, expect } from "vitest";
import {
  BILINEN_PARAMETRELER, IletisimHatasi, ParametreHatasi, SISTEM_SABLONLARI, bilinmeyenParametreler, epostaMaskele, kanaladaGonderilebilir, kitleSec,
  mesajlariUret, parametreDoldur, parametreler, smsSay, telefonMaskele, telefonNormalle, tlMetin, turkceSadelestir, yasakliIfadeDenetimi, yonetimcellDonustur,
  type KitleDaire,
} from "../src";

describe("smsSay", () => {
  it("160 GSM-7 = 1 SMS, 161 = 2 SMS (153/parça)", () => {
    expect(smsSay("a".repeat(160))).toMatchObject({ kodlama: "GSM7", parca: 1, karakter: 160, kalanKarakter: 0 });
    expect(smsSay("a".repeat(161))).toMatchObject({ parca: 2, kalanKarakter: 306 - 161 });
    expect(smsSay("a".repeat(306)).parca).toBe(2);
    expect(smsSay("a".repeat(307)).parca).toBe(3);
  });
  it("Türkçe karakter UCS-2: 70 = 1, 71 = 2 (67/parça)", () => {
    expect(smsSay("ş".repeat(70))).toMatchObject({ kodlama: "UCS2", parca: 1 });
    expect(smsSay("ş".repeat(71)).parca).toBe(2);
    expect(smsSay("ğ".repeat(134)).parca).toBe(2);
    expect(smsSay("ı".repeat(135)).parca).toBe(3);
  });
  it("her Türkçe harf UCS-2'ye düşürür: ş ğ ı İ ç", () => {
    for (const c of ["ş", "ğ", "ı", "İ", "ç"]) expect(smsSay(`abc ${c}`).kodlama).toBe("UCS2");
    expect(smsSay("ü ö Ü Ö Ç").kodlama).toBe("GSM7");
  });
  it("GSM-7 genişletilmiş karakter 2 birim (€ { })", () => {
    expect(smsSay("€").karakter).toBe(2);
    expect(smsSay("a".repeat(159) + "€").parca).toBe(2);
  });
  it("emoji UCS-2, 2 birim", () => {
    const s = smsSay("😀");
    expect(s).toMatchObject({ kodlama: "UCS2", karakter: 2, parca: 1 });
    expect(smsSay("😀".repeat(36)).parca).toBe(2); // 72 birim
  });
  it("boş metin hata", () => {
    expect(() => smsSay("")).toThrow(IletisimHatasi);
  });
  it("sadeleştirme UCS-2'yi GSM-7'ye çevirir", () => {
    const m = turkceSadelestir("İşçi ığ şç");
    expect(m).toBe("Isci ig sc");
    expect(smsSay(m).kodlama).toBe("GSM7");
  });
});

describe("parametreDoldur", () => {
  it("tüm bilinen parametreler doldurulur", () => {
    const veri = Object.fromEntries(BILINEN_PARAMETRELER.map((p) => [p, `<${p}>`]));
    const sablon = BILINEN_PARAMETRELER.map((p) => `{${p}}`).join(" ");
    expect(parametreDoldur(sablon, veri)).toBe(BILINEN_PARAMETRELER.map((p) => `<${p}>`).join(" "));
  });
  it("aynı parametre iki kez", () => expect(parametreDoldur("{ad} {ad}", { ad: "X" })).toBe("X X"));
  it("bilinmeyen parametre hata", () => {
    expect(() => parametreDoldur("Merhaba {foo}", { ad: "x" })).toThrow(ParametreHatasi);
    expect(bilinmeyenParametreler("{ad} {foo} {bar}")).toEqual(["foo", "bar"]);
  });
  it("eksik veri hata (eksik listesi)", () => {
    try {
      parametreDoldur("{ad} {borc}", { ad: "A" });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ParametreHatasi);
      expect((e as ParametreHatasi).eksik).toEqual(["borc"]);
    }
    expect(() => parametreDoldur("{ad}", { ad: "  " })).toThrow(ParametreHatasi);
  });
  it("parametresiz metin olduğu gibi", () => expect(parametreDoldur("merhaba", {})).toBe("merhaba"));
  it("Yönetimcell <adsoyad> dönüşümü", () => {
    expect(yonetimcellDonustur("Sn. <adsoyad>, <daire>")).toBe("Sn. {ad}, {daire}");
    expect(parametreler("{ad} {daire}")).toEqual(["ad", "daire"]);
  });
});

describe("yasakliIfadeDenetimi", () => {
  it("icra / haciz / ihtar / yasal yollara / reklam uyarı", () => {
    for (const m of ["icraya verilecektir", "Haciz işlemi", "İhtarname", "yasal yollara başvurulur", "hukuki işlem başlatılır", "son uyarı", "derhal ödeyin", "tahsilat takibi", "ilan panosu", "kampanya fırsatı", "SiteZeka ile", "bit.ly/abc"]) {
      expect(yasakliIfadeDenetimi(m).temiz, m).toBe(false);
    }
  });
  it("büyük harf / Türkçe İ-ı farkı: İCRA, IHTAR, SON UYARI, TANITIM", () => {
    for (const m of ["İCRA", "IHTAR", "SON UYARI", "TANITIM", "Yasal Yollara", "HUKUKİ İŞLEM"]) expect(yasakliIfadeDenetimi(m).temiz, m).toBe(false);
  });
  it("tür bilgisi", () => {
    expect(yasakliIfadeDenetimi("icra").uyarilar[0]!.tur).toBe("HUKUKI");
    expect(yasakliIfadeDenetimi("kampanya").uyarilar[0]!.tur).toBe("REKLAM");
  });
  it("masum metin temiz; sözcük içinde eşleşme yok (bilanço, cilan)", () => {
    expect(yasakliIfadeDenetimi("bilanço ve cilan raporu hazır").temiz).toBe(true);
  });
  it("tüm hazır şablonlar temiz (SMS + e-posta)", () => {
    for (const s of SISTEM_SABLONLARI) {
      expect(yasakliIfadeDenetimi(s.sms).uyarilar, `${s.kod} sms`).toEqual([]);
      if (s.eposta) expect(yasakliIfadeDenetimi(s.eposta.govde).uyarilar, `${s.kod} eposta`).toEqual([]);
    }
  });
});

describe("telefon / e-posta", () => {
  it("normalle + maskele", () => {
    expect(telefonNormalle("0555 123 45 67")).toBe("5551234567");
    expect(telefonNormalle("+90 555 123 45 67")).toBe("5551234567");
    expect(telefonNormalle("12345")).toBeNull();
    expect(telefonMaskele("0555 123 45 67")).toBe("05xx xxx 45 67");
    expect(epostaMaskele("kisi01@ornek.test")).toBe("k***@ornek.test");
  });
  it("tlMetin kuruş doğru", () => {
    expect(tlMetin(1824133)).toBe("18.241,33 TL");
    expect(tlMetin(5)).toBe("0,05 TL");
  });
});

const kisi = (id: string, tel: string | null, ek: object = {}) => ({ kisiId: id, ad: `Kişi ${id}`, telefon: tel, eposta: `${id}@ornek.test`, ...ek });
const D = (kod: string, o: Partial<KitleDaire> = {}): KitleDaire => ({
  daireKod: kod, blok: kod[0]!, malik: kisi(`m-${kod}`, `0555 000 00 ${kod.length}${kod.charCodeAt(0) % 10}`), borcKurus: 0, anaparaKurus: 0, tazminatKurus: 0, kiraciBorcKurus: 0, yasDilimleri: [], ...o,
});
const daireler: KitleDaire[] = [
  D("A-1", { borcKurus: 150_000, anaparaKurus: 140_000, tazminatKurus: 10_000, yasDilimleri: ["0-30"] }),
  D("A-2", { kiraci: kisi("k-A2", "0555 111 11 11"), kiraciBorcKurus: 70_000 }),
  D("B-1", { borcKurus: 300_000, anaparaKurus: 290_000, tazminatKurus: 10_000, yasDilimleri: ["61-90", "90+"], kiraci: kisi("k-B1", "0555 222 22 22") }),
  D("B-2", { borcKurus: 80_000, anaparaKurus: 80_000, yasDilimleri: ["61-90"] }),
  D("B-3"),
];

describe("kitleSec", () => {
  const kod = (a: { daireler: { daireKod: string }[] }[]) => a.map((x) => x.daireler.map((d) => d.daireKod).join("+"));
  it("TUMU: malikler + kiracılar", () => expect(kitleSec({ tur: "TUMU" }, daireler)).toHaveLength(7));
  it("BLOK", () => expect(kod(kitleSec({ tur: "BLOK", bloklar: ["B Blok"] }, daireler))).toEqual(["B-1", "B-2", "B-3"]));
  it("BORCLULAR (min borç)", () => {
    expect(kod(kitleSec({ tur: "BORCLULAR" }, daireler))).toEqual(["A-1", "B-1", "B-2"]);
    expect(kod(kitleSec({ tur: "BORCLULAR", minBorcKurus: 100_000 }, daireler))).toEqual(["A-1", "B-1"]);
  });
  it("YAS_DILIMI: yaşlandırma dilimi kümesiyle aynı daireler", () => {
    expect(kod(kitleSec({ tur: "YAS_DILIMI", dilimler: ["61-90"] }, daireler))).toEqual(["B-1", "B-2"]);
    expect(kod(kitleSec({ tur: "YAS_DILIMI", dilimler: ["90+"] }, daireler))).toEqual(["B-1"]);
    expect(() => kitleSec({ tur: "YAS_DILIMI", dilimler: [] }, daireler)).toThrow(IletisimHatasi);
  });
  it("KIRACILAR yalnız aktif kiracılar; MALIKLER yalnız malikler", () => {
    expect(kitleSec({ tur: "KIRACILAR" }, daireler).map((a) => a.rol)).toEqual(["KIRACI", "KIRACI"]);
    expect(kitleSec({ tur: "MALIKLER" }, daireler).every((a) => a.rol === "MALIK")).toBe(true);
  });
  it("kiracı borcu yalnız malike (T2): alıcı malik, tutar kiracı borcu", () => {
    const r = kitleSec({ tur: "KIRACI_BORCLU_MALIKLER" }, daireler);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ rol: "MALIK", kiraciAd: "Kişi k-A2", borcKurus: 70_000 });
    expect(r[0]!.kisiId).toBe("m-A-2");
  });
  it("borçlu kitlesinde kiracı alıcı yok (K3)", () => {
    expect(kitleSec({ tur: "BORCLULAR" }, daireler).some((a) => a.rol === "KIRACI")).toBe(false);
  });
  it("birleştir: aynı telefon -> tek alıcı, tutarlar toplanır (kuruş doğru)", () => {
    const ayni = [
      D("A-1", { borcKurus: 100_001, anaparaKurus: 100_001, malik: kisi("x", "0555 999 88 77") }),
      D("A-2", { borcKurus: 50_002, anaparaKurus: 50_000, tazminatKurus: 2, malik: kisi("y", "05559998877") }),
      D("A-3", { borcKurus: 10, anaparaKurus: 10, malik: kisi("z", "0555 000 00 00") }),
    ];
    const bir = kitleSec({ tur: "BORCLULAR" }, ayni, { birlestir: true });
    expect(bir).toHaveLength(2);
    expect(bir[0]).toMatchObject({ borcKurus: 150_003, anaparaKurus: 150_001, tazminatKurus: 2 });
    expect(bir[0]!.daireler.map((d) => d.daireKod)).toEqual(["A-1", "A-2"]);
    expect(kitleSec({ tur: "BORCLULAR" }, ayni)).toHaveLength(3);
  });
  it("birleştirmede malik ile kiracı karışmaz", () => {
    const k = kisi("m", "0555 777 66 55");
    const r = kitleSec({ tur: "TUMU" }, [D("A-1", { malik: k, kiraci: { ...kisi("k", "0555 777 66 55") } })], { birlestir: true });
    expect(r).toHaveLength(2);
  });
});

describe("kanaladaGonderilebilir", () => {
  it("telefon yok, tercih YOK atlanır; e-posta kredi harcamaz", () => {
    const a = kitleSec({ tur: "MALIKLER" }, [
      D("A-1"), D("A-2", { malik: kisi("n", null) }), D("A-3", { malik: kisi("y", "0555 000 00 03", { tercih: "YOK" }) }), D("A-4", { malik: kisi("e", "0555 000 00 04", { tercih: "EPOSTA" }) }),
    ]);
    const s = kanaladaGonderilebilir(a, "SMS");
    expect(s.uygun.map((x) => x.kisiId)).toEqual(["m-A-1"]);
    expect(s.atlanan.map((x) => x.neden)).toEqual(["telefon yok/geçersiz", "iletişim izni yok", "yalnız e-posta tercih etmiş"]);
    expect(kanaladaGonderilebilir(a, "EPOSTA").uygun.map((x) => x.kisiId)).toEqual(["m-A-1", "n", "e"]);
  });
});

describe("mesajlariUret", () => {
  const ortak = { tarih: "29.11.2026", portal_linki: "portal.ornek.test/b", site: "Kalevar Demo Sitesi", son_odeme: "10.12.2026", iletisim: "yonetim@ornek.test", odeme_yolu: "havale/EFT", aydinlatma_linki: "ornek.test/kvkk" };
  const borclular = () => kitleSec({ tur: "BORCLULAR" }, daireler);
  const borcSablon = SISTEM_SABLONLARI.find((s) => s.kod === "BORC_NAZIK")!;

  it("SMS: her mesaj yalnız kendi dairesinin tutarını içerir (K2), kredi = parça", () => {
    const r = mesajlariUret(borcSablon.sms, borclular(), ortak, { kanal: "SMS" });
    expect(r.mesajlar).toHaveLength(3);
    for (const m of r.mesajlar) {
      const kendi = m.alici.daireler[0]!;
      expect(m.metin).toContain(tlMetin(kendi.borcKurus));
      expect(m.metin).toContain(kendi.daireKod);
      for (const baska of daireler.filter((d) => d.daireKod !== kendi.daireKod)) expect(m.metin).not.toContain(baska.daireKod);
      expect(m.sms!.kodlama).toBe("UCS2"); // "ş" (Kişi)
      expect(m.kredi).toBe(m.sms!.parca);
    }
    expect(r.toplamKredi).toBe(r.mesajlar.reduce((s, m) => s + m.sms!.parca, 0));
  });
  it("borcu olmayan alıcı atlandı: borç yok", () => {
    const hepsi = kitleSec({ tur: "MALIKLER" }, daireler);
    const r = mesajlariUret(borcSablon.sms, hepsi, ortak, { kanal: "SMS" });
    expect(r.mesajlar).toHaveLength(3);
    expect(r.atlananlar.map((a) => a.neden)).toEqual(["borç yok", "borç yok"]);
  });
  it("e-posta: kredi 0, konu doldurulur", () => {
    const r = mesajlariUret(borcSablon.eposta!.govde, borclular(), ortak, { kanal: "EPOSTA", konu: borcSablon.eposta!.konu });
    expect(r.toplamKredi).toBe(0);
    expect(r.mesajlar[0]!.konu).toBe("Kalevar Demo Sitesi — A-1 bakiye bilgilendirmesi");
    expect(r.mesajlar[0]!.metin).toContain("Anapara: 1.400,00 TL");
    expect(r.mesajlar[0]!.metin).toContain("Toplam: 1.500,00 TL");
    expect(r.mesajlar[0]!.metin).not.toMatch(/\{[a-z_]+\}/);
  });
  it("T2: malike kiracı adı ve kiracı borcu; kiracıya gitmez", () => {
    const t2 = SISTEM_SABLONLARI.find((s) => s.kod === "KIRACI_BORCU_MALIKE")!;
    const r = mesajlariUret(t2.sms, kitleSec(t2.varsayilanKitle, daireler), ortak, { kanal: "SMS" });
    expect(r.mesajlar).toHaveLength(1);
    expect(r.mesajlar[0]!.metin).toContain("Kişi k-A2");
    expect(r.mesajlar[0]!.metin).toContain("700,00 TL");
    expect(r.mesajlar[0]!.alici.rol).toBe("MALIK");
  });
  it("bilinmeyen parametre: hiç üretilmez", () => {
    expect(() => mesajlariUret("Sn. {ad} {yok}", borclular(), ortak, { kanal: "SMS" })).toThrow(ParametreHatasi);
  });
  it("sadeleştir: ASCII ise GSM-7", () => {
    const r = mesajlariUret("Sn. {ad}, bakiye: {borc}", borclular(), ortak, { kanal: "SMS", sadelestir: true });
    expect(r.mesajlar[0]!.sms!.kodlama).toBe("GSM7");
  });
  it("şablon parametreleri bilinen kümede", () => {
    for (const s of SISTEM_SABLONLARI) {
      expect(bilinmeyenParametreler(s.sms), s.kod).toEqual([]);
      if (s.eposta) expect(bilinmeyenParametreler(s.eposta.govde + s.eposta.konu), s.kod).toEqual([]);
    }
  });
  it("hazır şablonlar: SMS gövdesi tam borç dökümü içermez (anapara/tazminat yok)", () => {
    for (const s of SISTEM_SABLONLARI) expect(parametreler(s.sms)).not.toContain("tazminat");
  });
});

describe("kitleSec SECILI (UY-1)", () => {
  const k = (id: string, ad: string) => ({ kisiId: id, ad, telefon: "05321234567", eposta: null });
  const ds: KitleDaire[] = [
    D("A-1", { malik: k("m1", "Ayşe"), kiraci: k("k1", "Burcu"), kiraciBorcKurus: 5000 }),
    D("A-2", { malik: k("m2", "Cem") }),
  ];
  it("yalnız seçilen kişi+rol alıcı olur", () => {
    const r = kitleSec({ tur: "SECILI", kisiler: [{ kisiId: "k1", rol: "KIRACI" }, { kisiId: "m2", rol: "MALIK" }] }, ds);
    expect(r.map((a) => `${a.rol}:${a.kisiId}`).sort()).toEqual(["KIRACI:k1", "MALIK:m2"]);
  });
  it("rol uyuşmazsa alınmaz (kiracı kimliği malik olarak seçilirse yok)", () => {
    expect(kitleSec({ tur: "SECILI", kisiler: [{ kisiId: "k1", rol: "MALIK" }] }, ds)).toHaveLength(0);
  });
  it("boş seçim hata verir", () => {
    expect(() => kitleSec({ tur: "SECILI", kisiler: [] }, ds)).toThrow(IletisimHatasi);
  });
});
