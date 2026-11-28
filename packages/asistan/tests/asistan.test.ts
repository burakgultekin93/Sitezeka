import { describe, expect, it, vi } from "vitest";
import {
  ARAC_SEMALARI, bankaBekleyen, borcluDaireler, cevapUret, claudeFetchIstemcisi, daireBorclari, daireOzeti, eksikYukumlulukler,
  genelKurulDurumu, genelTahsilatOrani, hatirlatmaTaslagi, smsMetni, istekGovdesiOlustur, niyetCoz, ONERI_SORULARI, soruMaskele, tahsilatOzeti, tl, type ClaudeIstemci,
} from "../src/index.js";
import { demoVeri } from "./veri.js";

const veri = demoVeri();
const ANA = "B blokta 3 aydan fazla borcu olanları listele ve hatırlatma yazısı hazırla";
// demo-dosyalar/demo-veri/borc-ozeti.md ile birebir (kuruş)
const BEKLENEN = [
  { d: "B-3", ay: 6, ana: 1585073, taz: 239060, top: 1824133 },
  { d: "B-7", ay: 4, ana: 426829, taz: 32149, top: 458978 },
  { d: "B-11", ay: 3, ana: 315592, taz: 17970, top: 333562 },
  { d: "B-14", ay: 3, ana: 574525, taz: 31581, top: 606106 },
];

describe("ana soru (demo senaryosu An 1)", () => {
  it("B-3, B-7, B-11, B-14 ve tutarlar borc-ozeti.md ile birebir", async () => {
    const c = await cevapUret(ANA, veri, { demoMode: true });
    expect(c.desteklenmiyor).toBeUndefined();
    expect(c.adimlar.map((a) => a.arac)).toEqual(["borclu_daireler", "hatirlatma_taslagi"]);
    expect(c.adimlar[0]!.girdi).toEqual({ blok: "B", minAy: 3 });
    expect(c.tablo!.satirlar.map((s) => s[0])).toEqual(["B-3", "B-7", "B-11", "B-14"]);
    for (const b of BEKLENEN) {
      const s = c.tablo!.satirlar.find((x) => x[0] === b.d)!;
      expect(s[2]).toBe(String(b.ay));
      expect(s[3]).toBe(tl(b.ana));
      expect(s[4]).toBe(tl(b.taz));
      expect(s[5]).toBe(tl(b.top));
    }
    expect(c.tablo!.toplam![5]).toBe(tl(BEKLENEN.reduce((s, b) => s + b.top, 0)));
    expect(tl(1824133)).toBe("18.241,33 TL");
    expect(c.kaynaklar).toEqual(["hesap motoru 28.11.2026"]);
    expect(c.filtre).toContain("B blok");
    expect(c.filtre).toContain("en az 3 aylık");
  });

  it("4 AYRI taslak; her biri TASLAK ile başlar, gönderilmez", async () => {
    const c = await cevapUret(ANA, veri, { demoMode: true });
    expect(c.taslaklar!.map((t) => t.daire)).toEqual(["B-3", "B-7", "B-11", "B-14"]);
    for (const t of c.taslaklar!) {
      expect(t.metin.startsWith("TASLAK")).toBe(true);
      expect(t.durum).toBe("taslak");
    }
    expect(c.cevapMetni).toContain("hiçbir şey göndermiyorum");
  });

  it("taslakta kalemler ANAPARA: toplamı anapara satırı; anapara + tazminat = toplam", () => {
    const kodlar = ["B-3", "B-7", "B-11", "B-14"];
    const borclar = daireBorclari(veri).filter((b) => kodlar.includes(b.daire));
    const r = hatirlatmaTaslagi(veri, { daireler: kodlar, demoMode: true });
    for (const b of borclar) {
      expect(b.kalemler.reduce((s, k) => s + k.anaparaKurus, 0)).toBe(b.anaparaKurus);
      expect(b.anaparaKurus + b.tazminatKurus).toBe(b.toplamKurus);
      const m = r.taslaklar!.find((x) => x.daire === b.daire)!.metin;
      expect(m).toContain(`Anapara: ${tl(b.anaparaKurus)}`);
      expect(m).toContain(`Toplam: ${tl(b.toplamKurus)}`);
      for (const k of b.kalemler) expect(m).toContain(tl(k.anaparaKurus));
      expect(m.indexOf("Kalemler")).toBeLessThan(m.indexOf("Anapara:"));
      expect(m.indexOf("Anapara:")).toBeLessThan(m.indexOf("Gecikme tazminatı:"));
      expect(m.indexOf("Gecikme tazminatı:")).toBeLessThan(m.indexOf("Toplam:"));
    }
  });

  it("site ayarı uyarısı yalnız gerçek modda", () => {
    const v = { ...veri, siteAyar: undefined };
    expect(hatirlatmaTaslagi(v, { daireler: ["B-3"], demoMode: true }).taslaklar![0]!.uyari?.join(" ") ?? "").not.toContain("demo varsayılanı");
    expect(hatirlatmaTaslagi(v, { daireler: ["B-3"] }).taslaklar![0]!.uyari?.join(" ") ?? "").toContain("demo varsayılanı");
  });

  it("tablo toplamı hesap motoru çıktısıyla kuruşu kuruşuna aynı", () => {
    const r = borcluDaireler(veri, { blok: "B", minAy: 3 });
    const motor = daireBorclari(veri).filter((b) => ["B-3", "B-7", "B-11", "B-14"].includes(b.daire)).reduce((s, b) => s + b.toplamKurus, 0);
    expect(r.tablo!.toplam![5]).toBe(tl(motor));
  });
});

describe("KVKK", () => {
  it("taslakta başka dairenin kodu, adı veya tutarı yok", async () => {
    const c = await cevapUret(ANA, veri, { demoMode: true });
    for (const t of c.taslaklar!) {
      for (const b of BEKLENEN.filter((x) => x.d !== t.daire)) {
        expect(t.metin).not.toContain(b.d);
        expect(t.metin).not.toContain(tl(b.top));
      }
      const baskalari = veri.daireler.filter((d) => d.kod !== t.daire && d.malikAd && d.malikAd !== t.alici);
      for (const d of baskalari) expect(t.metin).not.toContain(d.malikAd!);
      expect(t.metin).toContain(t.daire);
    }
  });

  it("LLM isteğinde isim/telefon/e-posta yok; yalnız daire kodu + tutar", async () => {
    const adlar = veri.daireler.flatMap((d) => (d.malikAd ?? "").split(" ")).filter((x) => x.length > 2);
    const b3 = veri.daireler.find((d) => d.kod === "B-3")!;
    const soru = `${b3.malikAd} 0555 000 00 03 kisi03@ornek.test için B-3 borcu ne kadar?`;
    const govde = istekGovdesiOlustur(soru, veri, { model: "test-model" });
    const json = JSON.stringify(govde);
    for (const a of b3.malikAd!.split(" ")) expect(json).not.toContain(a);
    expect(json).not.toContain("0555");
    expect(json).not.toContain("ornek.test");
    expect(json).toContain("B-3");
    expect(govde.model).toBe("test-model");

    // Gerçek mod: araç sonucu LLM'e giderken isimsiz
    const gonderilen: string[] = [];
    const istemci: ClaudeIstemci = vi.fn(async (g) => {
      gonderilen.push(JSON.stringify(g));
      if (g.messages.length === 1) return { content: [{ type: "tool_use", id: "t1", name: "borclu_daireler", input: { blok: "B", minAy: 3 } }], stop_reason: "tool_use" };
      return { content: [{ type: "text", text: "B blokta 4 daire var." }] };
    });
    const c = await cevapUret(ANA, veri, { demoMode: false, istemci, model: "test-model" });
    expect(c.tablo!.satirlar).toHaveLength(4);
    const tum = gonderilen.join("");
    for (const a of adlar) expect(tum).not.toContain(a);
    expect(tum).toContain("B-3");
    expect(c.cevapMetni).toBe("B blokta 4 daire var.");
  });

  it("LLM uydurma rakam yazarsa metin atılır, motor özeti kullanılır", async () => {
    const istemci: ClaudeIstemci = async (g) =>
      g.messages.length === 1
        ? { content: [{ type: "tool_use", id: "t1", name: "borclu_daireler", input: { blok: "B", minAy: 3 } }] }
        : { content: [{ type: "text", text: "Toplam borç 99.999,99 TL." }] };
    const c = await cevapUret(ANA, veri, { demoMode: false, istemci, model: "m" });
    expect(c.cevapMetni).not.toContain("99.999,99");
    expect(c.cevapMetni).toContain("4 daire bulundu");
  });

  it("gerçek mod hata/istemci yoksa kural tabanlı yanıta düşer", async () => {
    const c1 = await cevapUret(ANA, veri, { demoMode: false });
    expect(c1.tablo!.satirlar).toHaveLength(4);
    expect(c1.not).toBeDefined();
    const c2 = await cevapUret(ANA, veri, { demoMode: false, istemci: async () => { throw new Error("ağ"); }, model: "m" });
    expect(c2.taslaklar).toHaveLength(4);
  });

  it("soruMaskele ad ve ek almış adı (ör. Murat'ın) maskeler", () => {
    const m = soruMaskele("Murat'ın borcu ve Mutlu bey", veri);
    expect(m).not.toContain("Murat");
    expect(m).not.toContain("Mutlu");
  });

  it("DEMO_MODE'da ağ çağrısı yapılmaz", async () => {
    const f = vi.spyOn(globalThis, "fetch");
    await cevapUret(ANA, veri, { demoMode: true });
    expect(f).not.toHaveBeenCalled();
    f.mockRestore();
  });

  it("fetch istemcisi doğru başlık ve gövde ile çağırır (sahte fetch)", async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify({ content: [] }), { status: 200 })) as unknown as typeof fetch;
    await claudeFetchIstemcisi({ apiKey: "test-anahtar", fetchFn })(istekGovdesiOlustur("merhaba", veri, { model: "m" }));
    const [url, init] = (fetchFn as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0]!;
    expect(url).toContain("/v1/messages");
    expect((init.headers as Record<string, string>)["anthropic-version"]).toBeDefined();
  });
});

describe("soru kalıpları", () => {
  const plan = (s: string) => niyetCoz(s, "2026-11-28").adimlar.map((a) => a.arac);

  it("en çok borcu olan 5 daire", async () => {
    const c = await cevapUret("En çok borcu olan 5 daire hangileri?", veri, { demoMode: true });
    expect(c.adimlar[0]!.girdi).toEqual({ enCok: 5 });
    expect(c.tablo!.satirlar).toHaveLength(5);
    expect(c.tablo!.satirlar[0]![0]).toBe("B-3");
    const t = c.tablo!.satirlar.map((s) => s[5]);
    const kurus = daireBorclari(veri).map((b) => b.toplamKurus).sort((a, b) => b - a).slice(0, 5).map(tl);
    expect(t).toEqual(kurus);
    expect(c.taslaklar).toBeUndefined();
  });

  it("bu ay ne eksik (takvim motoru)", async () => {
    const c = await cevapUret("Bu ay ne eksik?", veri, { demoMode: true });
    expect(c.adimlar[0]!.arac).toBe("eksik_yukumlulukler");
    expect(c.adimlar[0]!.girdi).toEqual({ ay: "2026-11" });
    expect(c.kaynaklar).toEqual(["takvim motoru 28.11.2026"]);
    expect(c.cevapMetni).toContain("Kasım 2026");
    // seed: bugunYapilmayanlar = asansör, jeneratör, hidrofor (Haziran), su
    expect(c.tablo!.satirlar.map((s) => s[0]).sort()).toEqual(["Asansör bakımı", "Hidrofor bakımı", "Jeneratör bakımı", "Su faturası"]);
  });

  it("tahsilat nasıl", async () => {
    const c = await cevapUret("Tahsilat nasıl?", veri, { demoMode: true });
    expect(c.adimlar[0]!.arac).toBe("tahsilat_ozeti");
    const r = tahsilatOzeti(veri, { donem: "2026-11" }).veri as { tahakkukKurus: number; acikBorcKurus: number };
    const toplamAidatYakit = veri.tahakkuklar.filter((t) => t.donem === "2026-11").reduce((s, t) => s + t.tutarKurus, 0);
    expect(r.tahakkukKurus).toBe(toplamAidatYakit);
    expect(r.acikBorcKurus).toBe(daireBorclari(veri).reduce((s, b) => s + b.toplamKurus, 0));
  });

  it("tek daire: B-3 ne kadar borçlu, B3 yazımı, hatırlatma", async () => {
    const c = await cevapUret("b3 ne kadar borçlu?", veri, { demoMode: true });
    expect(c.adimlar[0]!.arac).toBe("daire_ozeti");
    expect(c.cevapMetni).toContain(tl(1824133));
    const c2 = await cevapUret("B-7 için resmi hatırlatma yaz", veri, { demoMode: true });
    expect(c2.taslaklar).toHaveLength(1);
    expect(c2.taslaklar![0]!.ton).toBe("RESMI");
    expect(c2.taslaklar![0]!.metin).not.toContain("B-3");
  });

  it("tutar eşiği ve 'A blok' kalıpları", async () => {
    const c = await cevapUret("A blokta 3000 TL üstü borcu olanlar", veri, { demoMode: true });
    expect(c.adimlar[0]!.girdi).toEqual({ blok: "A", minTutarKurus: 300000 });
    for (const s of c.tablo!.satirlar) expect(s[0]!.startsWith("A-")).toBe(true);
  });

  it("banka bekleyen ve genel kurul", async () => {
    const b = await cevapUret("Eşleşmeyi bekleyen banka hareketleri neler?", veri, { demoMode: true });
    expect(b.adimlar[0]!.arac).toBe("banka_bekleyen");
    expect(b.tablo!.toplam![2]).toBe(tl(248000));
    const g = await cevapUret("Genel kurul durumu ne?", veri, { demoMode: true });
    expect(g.adimlar[0]!.arac).toBe("genel_kurul_durumu");
    expect(g.cevapMetni).toContain("20.12.2026");
  });

  it("tahsilat ana rakamı panel ile aynı tanım (son 6 ay) ve Kasım ikinci satırda", async () => {
    const c = await cevapUret("Tahsilat nasıl gidiyor?", veri, { demoMode: true });
    const o = genelTahsilatOrani(veri).oran;
    const str = `%${o.toFixed(1).replace(".", ",")}`;
    expect(c.cevapMetni).toContain(`Tahsilat oranı ${str} (son 6 ay`);
    expect(c.cevapMetni.indexOf("son 6 ay")).toBeLessThan(c.cevapMetni.indexOf("Kasım 2026"));
    expect(c.tablo!.satirlar[0]).toEqual(["Tahsilat oranı (son 6 ay)", str]);
  });

  it("genel kurul: hazirun alınmadı / nisap + madde sonuçları", () => {
    const g0 = { planliToplantiTarihi: "2026-12-20", cagriGonderildi: true, cagri: { gun: 22, saglandi: true, uyarilar: [] },
      hazirun: { alindi: false, hazirOy: 0, toplamOy: 48, hazirPay: 0, toplamPay: 1000, nisapAranir: true, nisapSaglandi: false, aciklama: "" } };
    expect(genelKurulDurumu({ ...veri, genelKurul: g0 }).ozet).toContain("Hazirun henüz alınmadı; Genel Kurul sayfasından başlatabilirsiniz.");
    expect(genelKurulDurumu({ ...veri, genelKurul: g0 }).ozet).toContain("22 gün");
    const g1 = { ...g0, hazirun: { ...g0.hazirun, alindi: true, hazirOy: 32, hazirPay: 700, nisapSaglandi: true },
      maddeler: [
        { sira: 1, baslik: "Bütçe", sonuc: "KABUL" as const, kabulOy: 30, retOy: 2, cekimserOy: 0 },
        { sira: 2, baslik: "Yakıt", sonuc: "RET" as const, kabulOy: 10, retOy: 22, cekimserOy: 0 },
        { sira: 3, baslik: "Dilek ve temenniler", sonuc: "KARAR_ALINMAZ" as const, kabulOy: 0, retOy: 0, cekimserOy: 0 },
      ] };
    const r = genelKurulDurumu({ ...veri, genelKurul: g1 });
    expect(r.ozet).toContain("32/48");
    expect(r.ozet).toContain("toplantı nisabı sağlandı");
    expect(r.ozet).toContain("1 madde kabul, 1 ret, 0 nisap sağlanamadı, 1 maddede karar alınmaz");
    expect(r.tablo!.satirlar.some((x) => x[0] === "Madde 3" && x[1]!.includes("karar alınmaz"))).toBe(true);
  });

  it("öneri çiplerinin hepsi desteklenir", async () => {
    for (const s of ONERI_SORULARI) {
      const c = await cevapUret(s, veri, { demoMode: true });
      expect(c.desteklenmiyor, s).toBeUndefined();
    }
    expect(plan(ONERI_SORULARI[0]!)).toEqual(["borclu_daireler", "hatirlatma_taslagi"]);
  });

  it("desteklenmeyen soru: kibar red + öneriler, uydurma rakam yok", async () => {
    for (const s of ["Yarın hava nasıl olacak?", "Bütün borçluları icraya ver", "B-3 e SMS gönder", ""]) {
      const c = await cevapUret(s, veri, { demoMode: true });
      expect(c.desteklenmiyor).toBe(true);
      expect(c.cevapMetni).toContain("henüz yapamıyorum");
      expect(c.oneriler!.length).toBeGreaterThan(3);
      expect(c.adimlar).toEqual([]);
      expect(c.cevapMetni).not.toMatch(/\d/);
    }
  });

  it("olmayan blok / borcu olmayan kriter", async () => {
    const c = await cevapUret("Z blokta borcu olanlar", veri, { demoMode: true });
    expect(c.desteklenmiyor).toBe(true);
    expect(c.cevapMetni).toContain("Z bloğu bu sitede yok");
    const c2 = await cevapUret("B blokta 20 aydan fazla borcu olanlar ve hatırlatma yaz", veri, { demoMode: true });
    expect(c2.tablo!.satirlar).toHaveLength(0);
    expect(c2.taslaklar).toBeUndefined();
  });
});

describe("araçlar", () => {
  it("sıfır borç: borcu olmayan daire için taslak üretilmez", () => {
    const sifir = veri.daireler.map((d) => d.kod).find((k) => !daireBorclari(veri).find((b) => b.daire === k && b.toplamKurus > 0))!;
    expect(daireOzeti(veri, { daire: sifir }).ozet).toContain("açık borç yok");
    expect(hatirlatmaTaslagi(veri, { daireler: [sifir] }).taslaklar).toHaveLength(0);
  });
  it("tahsilat aracı kuruş tamsayı; araç şemaları ve araç adları tutarlı", () => {
    expect(Number.isInteger((tahsilatOzeti(veri).veri as { tahsilatKurus: number }).tahsilatKurus)).toBe(true);
    expect(ARAC_SEMALARI.map((s) => s.name).sort()).toEqual(
      ["banka_bekleyen", "borclu_daireler", "daire_ozeti", "eksik_yukumlulukler", "genel_kurul_durumu", "hatirlatma_taslagi", "tahsilat_ozeti"],
    );
    expect(bankaBekleyen({ ...veri, bankaBekleyen: [] }).ozet).toContain("yok");
    expect(genelKurulDurumu({ ...veri, genelKurul: undefined }).ozet).toContain("yok");
    expect(eksikYukumlulukler(veri, { ay: "2026-02" }).tablo).toBeDefined();
  });
  it("tl biçimi", () => {
    expect(tl(5)).toBe("0,05 TL");
    expect(tl(123456789)).toBe("1.234.567,89 TL");
    expect(tl(0)).toBe("0,00 TL");
  });
  it("NAZIK ve RESMI tonda tehdit/icra dili yok", () => {
    for (const ton of ["NAZIK", "RESMI"] as const) {
      const t = hatirlatmaTaslagi(veri, { daireler: ["B-3"], ton }).taslaklar![0]!;
      expect(t.metin).not.toMatch(/icra|haciz|dava|ihtar|yasal yol|hukuki işlem|son uyarı|derhal|tahsil|sonuçlarına katlan|\bilan\b|\bpano\b|diğer sakin/i);
      expect(t.metin).toContain("Kat Mülkiyeti Kanunu m.20 uyarınca");
      expect(t.metin).not.toMatch(/DOĞRULANMADI/);
      expect(t.metin).toMatch(/bilgilendirme amaçlıdır, ödeme tarihine göre değişebilir/);
      expect(t.metin).not.toContain("{{");
      expect(t.metin).not.toMatch(/TR\d{2}/);
      expect(t.metin).toContain("Site yönetim ofisi, hafta içi 09.00-17.00");
      expect(t.metin).not.toMatch(/aylık aidat ödemeniz/);
      expect(t.ortakAlanUyarisi).toMatch(/pano\/WhatsApp/);
      expect(t.kanal).toBe("EPOSTA");
      for (const baska of ["B-7", "B-11", "B-14"]) expect(t.metin).not.toContain(baska);
    }
  });
  it("malik adı yoksa genel hitap + uyarı; SMS şablonunda tutar yok", () => {
    const v2 = { ...veri, daireler: veri.daireler.map((d) => (d.kod === "B-3" ? { ...d, malikAd: undefined } : d)) };
    const t = hatirlatmaTaslagi(v2, { daireler: ["B-3"] }).taslaklar![0]!;
    expect(t.metin).toContain("Sayın B-3 sakini,");
    expect(t.metin).not.toMatch(/maliki\/kiracısı/);
    expect(t.uyari!.join(" ")).toMatch(/malik adı/);
    expect(smsMetni("B-3", veri)).not.toMatch(/\d+,\d{2}|TL/);
  });
});
