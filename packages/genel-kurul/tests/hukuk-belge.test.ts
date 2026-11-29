import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { belgeUretDetay, metindenDocx, TASLAK_BASLIK, type BelgeVeri } from "../src/index.js";

function docXml(b: Buffer): string {
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  const n = b.readUInt16LE(e + 10);
  let p = b.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) {
    const yontem = b.readUInt16LE(p + 10), csize = b.readUInt32LE(p + 20);
    const ad = b.toString("utf8", p + 46, p + 46 + b.readUInt16LE(p + 28));
    const lh = b.readUInt32LE(p + 42);
    const basla = lh + 30 + b.readUInt16LE(lh + 26) + b.readUInt16LE(lh + 28);
    if (ad === "word/document.xml") return (yontem === 8 ? inflateRawSync(b.subarray(basla, basla + csize)) : b.subarray(basla, basla + csize)).toString("utf8");
    p += 46 + b.readUInt16LE(p + 28) + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  throw new Error("document.xml yok");
}
const duz = (xml: string) => [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(" ");

const ihtar = (daire: string): BelgeVeri => ({
  site_adi: "Demo Site", site_adres: "Adres", ihtar_tarihi: "28.11.2026", ihtar_no: "IHT-2026-0001", gonderim_yontemi: "taahhütlü mektup", muhatap_ad: "Demo Malik", muhatap_sifat: "Kat Maliki",
  blok: "B", daire_kodu: daire, malik_hitap: "Kat Maliki", kiraciya_kopya: false, kiraci_ad: "", borc_dayanagi: "yönetim planı", dayanak_tarih_sayi: "—",
  kalemler: [{ donem: "2026-06", kalem_ad: "Aidat", vade: "05.06.2026", anapara: "1.000,00", gecikme_gun: "176", tazminat: "290,00", satir_toplam: "1.290,00" }],
  toplam_anapara: "1.000,00", toplam_tazminat: "290,00", genel_toplam: "1.290,00", hesap_tarihi: "28.11.2026", tazminat_yontemi_aciklama: "gün bazlı (KMK m.20)",
  kismi_odeme_var: false, kismi_odeme_toplam: "0,00", odeme_suresi_gun: "15", hesap_sahibi: "Demo Site", iban: "TR00 (sahte)", iletisim: "x@ornek.test",
  yonetici_ad: "Y", yonetici_unvan: "Yönetici", ekler: "borç dökümü",
});

describe("V2-10 hukuk şablonları", () => {
  it("ihtar: TASLAK başlığı, kiracı kopya bloğu basılmaz, boş alan yok", async () => {
    const r = await belgeUretDetay("IHTAR", ihtar("B-3"));
    expect(r.metin.startsWith(TASLAK_BASLIK)).toBe(true);
    expect(r.metin).not.toContain("Bilgi (kopya)");
    expect(r.uyarilar).toEqual([]);
    expect(r.metin).toContain("1.290,00");
    expect(r.buffer.length).toBeGreaterThan(1000);
  });
  it("birleşik docx: her metin ayrı sayfa, TASLAK başlığı her sayfada", async () => {
    const a = await belgeUretDetay("IHTAR", ihtar("B-3")), b = await belgeUretDetay("IHTAR", ihtar("B-7"));
    const xml = docXml(await metindenDocx([a.metin, b.metin], "Toplu"));
    expect((xml.match(/w:pageBreakBefore/g) ?? []).length).toBe(1);
    expect((duz(xml).match(/TASLAK — AVUKAT ONAYI BEKLİYOR/g) ?? []).length).toBe(2);
    expect(duz(xml)).toContain("B-3");
    expect(duz(xml)).toContain("B-7");
  });
  it("icra ön bilgi ve vekâletname şablonları yüklenir (avukat alanları boş kalır)", async () => {
    const v = await belgeUretDetay("VEKALETNAME", { site_adi: "S", site_adres: "A", toplanti_tarihi: "01.12.2026", toplanti_saati: "19:00", toplanti_yeri: "Salon", toplanti_turu: "Olağan", toplanti_sirasi_2: false, cagri_karar_tarih_sayi: "—", malik_ad: "M", blok: "B", daire_kodu: "B-7", arsa_payi: "250/12000", malik_adres: "—", malik_iletisim: "—", vekil_ad: "V", vekil_iletisim: "—", vekil_sifat: "Kat maliki", yetki_kapsami: "tüm gündem", gundem_maddeleri: "—", oy_talimati: "—", gecerlilik: "01.12.2026", vekalet_tarihi: "—" });
    expect(v.metin).toContain("VEKÂLETNAMESİ");
    expect(v.metin).not.toContain("toplantı, ikinci toplantı");
  });
});
