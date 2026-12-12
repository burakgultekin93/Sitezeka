import type { Page } from "@playwright/test";
import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";
import * as fs from "node:fs";
import * as path from "node:path";

// QA2 / G-35 demo provası. Kaynak: docs/pazar/demo-senaryosu.md + docs/DEMO-NASIL.md.
// Her adım 1440px ekran görüntüsü alır, kilit rakamı kontrol eder, süreyi ve konsol hatalarını toplar.
// Sonuç: demo-ekran/prova/sonuc.json

const PROVA = path.resolve(__dirname, "../../../demo-ekran/prova");
fs.mkdirSync(PROVA, { recursive: true });

type Satir = { no: string; adim: string; beklenen: string; gercek: string; durum: "GEÇTİ" | "KALDI"; sure_ms: number; not: string };
const satirlar: Satir[] = [];
const konsol: { adim: string; tip: string; metin: string }[] = [];
const gorsel: { adim: string; bulgu: string }[] = [];
let aktifAdim = "baslangic";

async function gorselKontrol(page: Page, adim: string) {
  const govde = await page.locator("body").innerText();
  const kontroller: [RegExp, string][] = [
    [/\b(undefined|NaN|null)\b/, "undefined/NaN/null"],
    [/\b\d{1,2}\/\d{1,2}\/\d{4}\b/, "slash tarih (ABD/TR belirsiz)"],
    [/(?<![\d.])\d{1,3}(?:,\d{3})+\.\d{2}(?!\d)|%\d+\.\d/, "nokta ondalıklı para/yüzde (ABD biçimi)"],
    [/\b(Save|Cancel|Loading|Submit|Download|Upload|Search|Error|Dashboard)\b/, "İngilizce UI metni"],
  ];
  for (const [re, ad] of kontroller) {
    const m = govde.match(re);
    if (m) gorsel.push({ adim, bulgu: `${ad}: "${m[0]}"` });
  }
  const demo = await page.getByText("DEMO · sahte veri").first().isVisible().catch(() => false);
  if (!demo) gorsel.push({ adim, bulgu: "DEMO rozeti görünmüyor" });
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (tasma > 0) gorsel.push({ adim, bulgu: `yatay taşma: ${tasma}px` });
}

async function adim(no: string, ad: string, beklenen: string, fn: () => Promise<string>, opts: { shot?: string; kontrol?: boolean } = {}) {
  aktifAdim = `${no} ${ad}`;
  const t0 = Date.now();
  let gercek = "";
  let durum: "GEÇTİ" | "KALDI" = "GEÇTİ";
  let not = "";
  try {
    gercek = await fn();
  } catch (e) {
    durum = "KALDI";
    const mesaj = String((e as Error).message ?? e).split("\n").filter((x) => x.trim()).slice(0, 2).join(" | ");
    gercek = `HATA: ${mesaj.slice(0, 200)}`;
    not = mesaj.slice(0, 400);
  }
  const sure = Date.now() - t0;
  if (sure > 3000) not = `${not ? not + " · " : ""}YAVAŞ (${(sure / 1000).toFixed(1)} sn)`;
  satirlar.push({ no, adim: ad, beklenen, gercek, durum, sure_ms: sure, not });
  if (opts.shot) {
    await (globalThis as unknown as { __page: Page }).__page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet((globalThis as unknown as { __page: Page }).__page, { path: path.join(PROVA, `${opts.shot}.png`), fullPage: true }).catch(() => {});
  }
}

const sayfaTeslim = (page: Page) => page.waitForLoadState("load");

/** Sıfırlama seed'i yeniden kurar (birkaç sn, arka planda): bitiş bildirimi gelmeden sayfa gezilirse yarım veri görünür ve tıklamalar sonsuza dek bekler. */
async function sifirlaTikla(page: Page) {
  await page.getByRole("button", { name: "Demo verisini sıfırla" }).click({ timeout: 30000 });
  await expect(page.getByRole("status").filter({ hasText: /sıfırlandı|yoktu/ })).toBeVisible({ timeout: 60000 });
}

async function bekleyenBanka(page: Page): Promise<string> {
  await page.goto("/panel");
  return (await page.getByText("banka hareketi eşleşmeyi bekliyor").locator("xpath=preceding-sibling::p").textContent())?.trim() ?? "";
}

test("G-35 demo provası", async ({ page }) => {
  test.setTimeout(900000);
  (globalThis as unknown as { __page: Page }).__page = page;
  await page.setViewportSize({ width: 1440, height: 900 });

  page.on("console", (m) => { if (m.type() === "error") konsol.push({ adim: aktifAdim, tip: "console.error", metin: m.text().slice(0, 300) }); });
  page.on("pageerror", (e) => konsol.push({ adim: aktifAdim, tip: "pageerror", metin: e.message.slice(0, 300) }));
  page.on("response", (r) => { if (r.status() >= 400) konsol.push({ adim: aktifAdim, tip: `HTTP ${r.status()}`, metin: r.url().slice(0, 200) }); });
  page.on("requestfailed", (r) => konsol.push({ adim: aktifAdim, tip: "requestfailed", metin: `${r.url().slice(0, 200)} ${r.failure()?.errorText ?? ""}` }));

  // 0. Panel açılış (kilit rakam: 16 gecikmiş, tahsilat %88,7)
  await adim("01", "Panel açılış: 16 gecikmiş", "16 gecikmiş · tahsilat %88,7", async () => {
    await page.goto("/panel"); await sayfaTeslim(page);
    await expect(page.getByText("dairenin ödemesi gecikmiş")).toBeVisible();
    const gec = await page.getByText("dairenin ödemesi gecikmiş").locator("xpath=preceding-sibling::p").textContent();
    expect(gec?.trim()).toBe("16");
    // Panel sayaç animasyonu 600 ms (SayacDeger): ara değer okunmasın diye son değere oturmasını bekle (üretimde hidrasyon sonrası oynar).
    const oranKutu = page.getByTestId("panel-oran");
    await expect(oranKutu).toHaveText(/%88,7/, { timeout: 10000 }).catch(() => {});
    const oran = (await oranKutu.textContent())?.trim() ?? "";
    await gorselKontrol(page, "01");
    if (!/%88,7/.test(oran)) throw new Error(`tahsilat oranı beklenen "%88,7", gerçek "${oran}"`);
    return `16 gecikmiş · tahsilat ${oran}`;
  }, { shot: "01-panel-acilis" });

  // 1. Asistan ana soru
  await adim("02", "AI Asistan: B blok 3+ ay borç", "4 daire · 32.227,79 ₺ · 4 taslak", async () => {
    await page.goto("/asistan"); await sayfaTeslim(page);
    await expect(page.getByRole("heading", { name: "AI Asistan" })).toBeVisible();
    const t0 = Date.now();
    await page.getByRole("button", { name: /B blokta 3 aydan fazla borcu olanları/ }).first().click();
    await expect(page.getByTestId("asistan-tablo")).toBeVisible({ timeout: 10000 });
    const cevapSn = ((Date.now() - t0) / 1000).toFixed(1);
    await expect(page.getByTestId("asistan-tablo-satir")).toHaveCount(4);
    await expect(page.getByTestId("asistan-tablo-toplam")).toContainText("32.227,79 ₺");
    await expect(page.getByTestId("taslak-karti")).toHaveCount(4);
    await expect(page.getByTestId("taslak-karti").first()).toContainText("TASLAK — YÖNETİCİ ONAYI BEKLİYOR");
    await gorselKontrol(page, "02");
    return `4 satır · 32.227,79 ₺ · 4 taslak · cevap ${cevapSn} sn`;
  }, { shot: "02-asistan-ana-soru" });

  // 2. Bakiye B-7
  await adim("03", "Bakiye B-7 (birleşik ve kalem bazlı)", "B-7 4.589,78 ₺", async () => {
    await page.goto("/bakiye/B-7"); await sayfaTeslim(page);
    const birlesik = page.getByRole("tab", { name: "Birleşik" });
    await birlesik.click();
    const toplam = (await page.getByText("Toplam güncel borç").locator("xpath=following-sibling::p").first().textContent())?.trim() ?? "";
    const kalemVar = (await page.getByRole("tab", { name: /Kalem/ }).count()) > 0;
    await gorselKontrol(page, "03");
    if (toplam !== "4.589,78 ₺") throw new Error(`Birleşik toplam beklenen "4.589,78 ₺", gerçek "${toplam}"`);
    return `Birleşik toplam ${toplam} · kalem sekmesi ${kalemVar ? "var" : "YOK"}`;
  }, { shot: "03-bakiye-b7" });

  // 3. Ayarlar tahsilat önizleme
  await adim("04", "Ayarlar > Tahsilat önizleme", "önizleme ve 1.000,00 ₺ dağılımı", async () => {
    await page.goto("/ayarlar/tahsilat"); await sayfaTeslim(page);
    await expect(page.getByText(/önizleme/i).first()).toBeVisible();
    await gorselKontrol(page, "04");
    return "önizleme alanı görüldü";
  }, { shot: "04-ayarlar-tahsilat" });

  // 4. Banka
  await adim("05", "Banka: sıfırla, 200 bekleyen, 131 yüksek", "200 satır · 131 yüksek · 63 kontrol · 6 eşleşmedi", async () => {
    await page.goto("/banka"); await sayfaTeslim(page);
    await sifirlaTikla(page);
    await expect(page.getByTestId("ozet-serit")).toBeVisible();
    const serit = page.getByTestId("ozet-serit");
    await expect(serit).toContainText("200 satır");
    await expect(serit).toContainText("131 yüksek güvenli");
    await expect(serit).toContainText("63 kontrol gerekli");
    await expect(serit).toContainText("6 eşleşmedi");
    expect(await bekleyenBanka(page)).toBe("200");
    await page.goto("/banka"); await sayfaTeslim(page);
    await page.getByRole("tab", { name: /Kontrol gerekli/ }).click();
    const ai = page.getByTestId("banka-satiri").filter({ hasText: "AI önerisi" }).first();
    await ai.getByRole("button", { name: /Neden/ }).click();
    await expect(ai.getByRole("list")).toBeVisible();
    await gorselKontrol(page, "05");
    await page.getByRole("tab", { name: /Yüksek güven/ }).click();
    return "200 satır · 131/63/6 · neden açıldı · bekleyen 200";
  }, { shot: "05-banka-ekstre-neden" });

  await adim("06", "Banka: 131 toplu onay", "onay penceresi 131 · bekleyen 69", async () => {
    await page.getByTestId("toplu-onay").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByTestId("onay-adet")).toHaveText("131");
    await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: path.join(PROVA, "06-banka-toplu-onay-penceresi.png"), fullPage: true });
    await page.getByTestId("onayi-bitir").click();
    await expect(page.getByRole("status").filter({ hasText: "ödeme kaydedildi" })).toBeVisible({ timeout: 30000 });
    await expect(page.getByTestId("ozet-serit")).toContainText("69 satır");
    await gorselKontrol(page, "06");
    return "onay 131 · özet 69 satır";
  }, { shot: "06-banka-toplu-onay-sonrasi" });

  await adim("07", "Panel: bekleyen düşer", "banka bekleyen 69", async () => {
    const b = await bekleyenBanka(page);
    expect(b).toBe("69");
    await gorselKontrol(page, "07");
    return `bekleyen ${b}`;
  }, { shot: "07-panel-bekleyen-dustu" });

  await adim("08", "Banka: sıfırla geri getirir", "200 satır · bekleyen 200", async () => {
    await page.goto("/banka"); await sayfaTeslim(page);
    await sifirlaTikla(page);
    await expect(page.getByTestId("ozet-serit")).toContainText("200 satır");
    const b = await bekleyenBanka(page);
    expect(b).toBe("200");
    return `bekleyen ${b}`;
  });

  // 5. Fatura: elektrik dağıt
  await adim("09", "Fatura: elektrik 4.872,35 ₺ oku ve dağıt", "4.872,35 ₺ · 48 daireye dağıtıldı", async () => {
    await page.goto("/faturalar"); await sayfaTeslim(page);
    await sifirlaTikla(page);
    await expect(page.getByText("Henüz fatura girilmedi")).toBeVisible();
    await page.getByTestId("ornek-elektrik-ortak-alan").click();
    await expect(page.getByLabel("Tutar (₺)")).toHaveValue("4.872,35", { timeout: 15000 });
    await page.getByRole("radio", { name: /Arsa payı/ }).click();
    await expect(page.getByTestId("dagitim-toplam")).toHaveText("4.872,35 ₺");
    await page.getByTestId("onayla-dagit").click();
    await expect(page.getByTestId("onay-tutar")).toHaveText("4.872,35 ₺");
    await page.getByTestId("onayi-bitir").click();
    await expect(page.getByRole("status").filter({ hasText: "48 daireye dağıtıldı" })).toBeVisible({ timeout: 30000 });
    await gorselKontrol(page, "09");
    return "4.872,35 ₺ · 48 daireye dağıtıldı";
  }, { shot: "09-fatura-elektrik-dagitim" });

  await adim("10", "Fatura: asansör sarı alanlar", "faturaTuru ve aboneNo sarı (data-dusuk=evet)", async () => {
    await page.goto("/faturalar"); await sayfaTeslim(page);
    await page.getByTestId("ornek-asansor-bakim").click();
    await expect(page.getByTestId("alan-faturaTuru")).toHaveAttribute("data-dusuk", "evet", { timeout: 15000 });
    await expect(page.getByTestId("alan-aboneNo")).toHaveAttribute("data-dusuk", "evet");
    await expect(page.getByTestId("uyarilar")).toBeVisible();
    const govde = (await page.locator("body").innerText()).replace(/\s+/g, " ");
    const notVar = /AI notu:?\s*fatura türü listede yok/i.test(govde);
    await gorselKontrol(page, "10");
    if (!notVar) throw new Error("'AI notu: fatura türü listede yok' metni bulunamadı");
    return "sarı: fatura türü + abone no · AI notu görüldü";
  }, { shot: "10-fatura-asansor-sari-alanlar" });

  await adim("11", "Fatura: sıfırla", "Henüz fatura girilmedi", async () => {
    await page.goto("/faturalar"); await sayfaTeslim(page);
    await sifirlaTikla(page);
    await expect(page.getByText("Henüz fatura girilmedi")).toBeVisible();
    return "sıfırlandı";
  });

  // 6. Takvim
  await adim("12", "Takvim: 4 eksik", "Kasım 2026: 4 eksik (Bakım 3, Fatura 1)", async () => {
    await page.goto("/takvim"); await sayfaTeslim(page);
    await sifirlaTikla(page);
    await expect(page.getByRole("status").filter({ hasText: /sıfırlandı|yoktu/ })).toBeVisible();
    await expect(page.getByTestId("eksik-ozet")).toHaveText("4 eksik iş");
    await expect(page.getByLabel("Kategoriye göre eksikler")).toContainText("Bakım 3");
    await expect(page.getByLabel("Kategoriye göre eksikler")).toContainText("Fatura 1");
    await gorselKontrol(page, "12");
    return "Kasım 2026: 4 eksik";
  }, { shot: "12-takvim-eksik" });

  // 7. Genel kurul
  await adim("13", "Genel kurul: hazırlık ve çağrı kontrolü", "kaynak kontrol rozeti · 48 malik", async () => {
    await page.goto("/genel-kurul"); await sayfaTeslim(page);
    await sifirlaTikla(page);
    await expect(page.getByRole("status").filter({ hasText: "sıfırlandı" })).toBeVisible();
    await expect(page.getByTestId("cagri-kontrol")).toContainText("kontrol edin");
    await gorselKontrol(page, "13");
    return "kaynak kontrol rozeti görüldü";
  }, { shot: "13-genel-kurul-hazirlik" });

  await adim("14", "Genel kurul: hızlı katılım, nisap", "32/48 hazır · SAĞLANDI", async () => {
    await page.getByTestId("adim-2").click();
    await page.getByTestId("hizli-katilim").click();
    await expect(page.getByTestId("nisap-hazir")).toContainText("Hazır: 32/48 bölüm");
    await expect(page.getByTestId("nisap-durum")).toContainText("SAĞLANDI");
    const satir = ((await page.locator("body").innerText()).replace(/\s+/g, " ")).match(/.{0,60}\b3[24]\b.{0,40}/g) ?? [];
    const hazirOzet = (await page.getByTestId("nisap-hazir").innerText()).replace(/\s+/g, " ");
    await gorselKontrol(page, "14");
    return `${hazirOzet} · '32/34' geçen yerler: ${satir.length} (ör: ${satir[0]?.slice(0, 90) ?? "-"})`;
  }, { shot: "14-genel-kurul-hazirun" });

  await adim("15", "Genel kurul: hızlı oylama, madde 4 RET", "madde 4 KABUL değil · sayı var/pay yok", async () => {
    await page.getByTestId("adim-3").click();
    await page.getByTestId("hizli-oylama").click();
    await expect(page.getByTestId("oylama-listesi")).toBeVisible();
    await expect(page.getByTestId("madde-1").getByTestId("sonuc-rozeti")).toHaveText("KABUL");
    await expect(page.getByTestId("madde-4").getByTestId("sonuc-rozeti")).not.toHaveText("KABUL");
    const m4 = (await page.getByTestId("madde-4").getByTestId("sonuc-rozeti").innerText()).trim();
    const uyariVar = (await page.getByTestId("madde-4").getByTestId("sayi-var-pay-yok").count()) > 0;
    await page.getByTestId("madde-4").locator("summary").click();
    const aciklama = (await page.getByTestId("madde-4").locator("details p").first().innerText()).replace(/\s+/g, " ");
    await gorselKontrol(page, "15");
    const m4Metin = await page.getByTestId("madde-4").innerText();
    if (!/sayı çoğunluğu var/i.test(m4Metin)) throw new Error(`madde 4 kartında "sayı çoğunluğu var" metni yok: ${m4Metin.slice(0, 200)}`);
    if (!uyariVar) throw new Error(`madde 4 rozet ${m4}; 'sayı var / pay yok' uyarısı YOK. Açıklama: ${aciklama.slice(0, 160)}`);
    return `madde 1 KABUL · madde 4 ${m4} · uyarı var`;
  }, { shot: "15-genel-kurul-oylama" });

  await adim("16", "Genel kurul: 4 belge .docx 200", "4 link · 200 · wordprocessingml", async () => {
    await page.getByTestId("adim-4").click();
    await expect(page.getByTestId("taslak-uyari")).toContainText("şablondan hazırlanır");
    await page.getByTestId("kararlari-olustur").click();
    await expect(page.getByTestId("belge-kartlari")).toBeVisible();
    const durumlar: string[] = [];
    for (const tur of ["cagri", "hazirun", "tutanak", "karar-defteri"]) {
      const href = await page.getByTestId(`indir-${tur}`).getAttribute("href");
      const r = await page.request.get(href!);
      expect(r.status(), tur).toBe(200);
      expect(r.headers()["content-type"], tur).toContain("wordprocessingml.document");
      durumlar.push(`${tur}:${r.status()}`);
    }
    await gorselKontrol(page, "16");
    return durumlar.join(" ");
  }, { shot: "16-genel-kurul-belgeler" });

  await adim("17", "Genel kurul: sıfırla", "Hazır: 0/48", async () => {
    await page.goto("/genel-kurul"); await sayfaTeslim(page);
    await sifirlaTikla(page);
    await expect(page.getByRole("status").filter({ hasText: "sıfırlandı" })).toBeVisible();
    await page.getByTestId("adim-2").click();
    await expect(page.getByTestId("nisap-hazir")).toContainText("Hazır: 0/48");
    return "Hazır: 0/48";
  });

  // 8. Sakin B-7
  await adim("18", "Sakin: B-7 borç ve 'Paranız nereye gitti'", "4.589,78 ₺ · 'Paranız nereye gitti?'", async () => {
    await page.goto("/sakin"); await sayfaTeslim(page);
    await expect(page.getByRole("heading", { name: "Dairenizi seçin" })).toBeVisible();
    await page.getByRole("link", { name: "B Blok" }).click();
    await page.getByRole("link", { name: "B-7", exact: true }).click();
    await expect(page.getByTestId("guncel-borc")).toContainText("4.589,78 ₺");
    await expect(page.getByText("Paranız nereye gitti?")).toBeVisible();
    const sakinOran = (await page.getByTestId("site-ozeti").getByText(/Aidat toplama oranı/).locator("xpath=following-sibling::p").first().textContent())?.trim() ?? "";
    await gorselKontrol(page, "18");
    return `4.589,78 ₺ · site aidat oranı ${sakinOran}`;
  }, { shot: "18-sakin-b7" });

  // 9. Mobil 390px
  for (const [no, yol, ad] of [["19", "/panel", "panel"], ["20", "/sakin/B-7", "sakin-b7"], ["21", "/banka", "banka"]] as const) {
    await adim(no, `Mobil 390px: ${yol}`, "yatay taşma yok", async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(yol); await sayfaTeslim(page);
      await page.waitForTimeout(300);
      const tasma = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: path.join(PROVA, `${no}-mobil-${ad}.png`), fullPage: true });
      await page.setViewportSize({ width: 1440, height: 900 });
      if (tasma > 0) throw new Error(`yatay taşma ${tasma}px`);
      return "taşma yok";
    });
  }

  // Son durum: demo verisi sıfırlanır (sonraki gösterim için)
  await page.setViewportSize({ width: 1440, height: 900 });
  fs.writeFileSync(path.join(PROVA, "sonuc.json"), JSON.stringify({ satirlar, konsol, gorsel }, null, 2));
  const kalan = satirlar.filter((s) => s.durum === "KALDI");
  expect(kalan.map((k) => `${k.no} ${k.adim}: ${k.not}`), "kalan adımlar").toEqual([]);
});
