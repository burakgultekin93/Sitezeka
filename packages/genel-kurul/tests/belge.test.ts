import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { belgeUret, belgeUretDetay, nisapAlanlari, nisapHesapla, TASLAK_BASLIK, type BelgeVeri } from "../src/index.js";
import { demoBelgeVerisi } from "./demo-veri.js";

/** Minimal zip okuyucu (merkezi dizin): dosya adı -> içerik. Ek paket yok. */
function zipOku(b: Buffer): Map<string, string> {
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  expect(e).toBeGreaterThan(0);
  const n = b.readUInt16LE(e + 10);
  let p = b.readUInt32LE(e + 16);
  const out = new Map<string, string>();
  for (let i = 0; i < n; i++) {
    const yontem = b.readUInt16LE(p + 10), csize = b.readUInt32LE(p + 20);
    const ad = b.toString("utf8", p + 46, p + 46 + b.readUInt16LE(p + 28));
    const lh = b.readUInt32LE(p + 42);
    const basla = lh + 30 + b.readUInt16LE(lh + 26) + b.readUInt16LE(lh + 28);
    const ham = b.subarray(basla, basla + csize);
    out.set(ad, (yontem === 8 ? inflateRawSync(ham) : ham).toString("utf8"));
    p += 46 + b.readUInt16LE(p + 28) + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}

const TURLER = ["CAGRI", "HAZIRUN", "TUTANAK", "KARAR_DEFTERI"] as const;

describe("belgeUret", () => {
  const veri = demoBelgeVerisi();
  for (const tur of TURLER) {
    it(`${tur}: geçerli zip, TASLAK ilk paragraf kalın, Türkçe karakter`, async () => {
      const buf = await belgeUret(tur, veri);
      expect(buf.subarray(0, 2).toString()).toBe("PK");
      expect(buf.length).toBeGreaterThan(2000);
      const doc = zipOku(buf).get("word/document.xml")!;
      expect(doc).toBeDefined();
      expect(doc.indexOf(TASLAK_BASLIK)).toBeGreaterThan(-1);
      const ilk = doc.slice(doc.indexOf("<w:p>"), doc.indexOf("</w:p>"));
      expect(ilk).toContain("<w:b/>");
      expect(ilk).toContain(TASLAK_BASLIK);
      expect(doc).toContain("Kalevar Demo Sitesi");
      expect(doc).toMatch(/[ğüşıöçĞÜŞİÖÇ]/);
    });
  }

  it("HAZIRUN: tablo, alt toplam ve nisap durumu, uyarısız", async () => {
    const r = await belgeUretDetay("HAZIRUN", veri);
    const doc = zipOku(r.buffer).get("word/document.xml")!;
    expect(doc).toContain("<w:tbl>");
    expect(r.metin).toContain("Toplantı nisabı:");
    expect(r.metin).toContain("| 1 | A-1 |");
    expect(r.metin).toMatch(/Arsa payı \| 12000 \|/);
    expect(r.metin).not.toContain("{{");
    expect(r.uyarilar).toEqual([]);
    expect(r.metin).not.toContain("AVUKAT NOTU");
  });

  it("boş alan: — basar ve uyarı listesine yazar", async () => {
    const r = await belgeUretDetay("CAGRI", { ...veri, site_adres: "" });
    expect(r.uyarilar).toContain("Boş alan: site_adres");
    expect(r.metin).toContain("**Adres:** —");
  });

  it("hazirun: malik arsa payı toplamı toplam_pay ile eşit değilse üretim durur", async () => {
    await expect(belgeUret("HAZIRUN", { ...veri, toplam_pay: "11000" })).rejects.toThrow(/arsa payı toplamı/);
  });

  it("olağanüstü blok yalnızca doluysa; ikinci toplantı bloğu", async () => {
    const a = await belgeUretDetay("CAGRI", veri);
    expect(a.metin).not.toContain("Olağanüstü toplantı gerekçesi");
    expect(a.metin).toContain("## İkinci toplantı");
    const b = await belgeUretDetay("CAGRI", { ...veri, olaganustu: true, talep_eden: "Denetçi", olaganustu_gerekce: "Acil onarım" });
    expect(b.metin).toContain("Gerekçe: Acil onarım");
  });

  it("karar defteri: karar no, dilek maddesi yok", async () => {
    const r = await belgeUretDetay("KARAR_DEFTERI", veri);
    expect(r.metin).toContain("Karar No: 2027/1");
    expect(r.metin).not.toContain("Dilek ve temenniler");
  });

  it("nisapAlanlari: oran biçimi %xx,x", () => {
    const f = nisapAlanlari(nisapHesapla([{ id: "a", arsaPayi: 1, malikSayisi: 1 }, { id: "b", arsaPayi: 2, malikSayisi: 1 }, { id: "c", arsaPayi: 0, malikSayisi: 1 }], [{ daireId: "a" }], []));
    expect(f.hazir_oy_oran).toBe("%33,3");
    expect(f.hazir_pay_oran).toBe("%33,3");
    expect(f.nisap_durumu).toBe("Sağlanmadı");
  });
});
