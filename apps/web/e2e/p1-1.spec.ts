import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// P1-1-F: sakin portalı v2a. Veri: seed B-3 davet jetonu DEMOJETONBUC (kullanılmamış), B-7 kullanılmış, B-9 ONAYLANDI, B-11/B-12/B-1 TASLAK.
const EKRAN = "../../demo-ekran/p1-1";

test("A1-A5 davet bağlantısı -> kod -> giriş -> ana ekran -> ekstre -> belge; başka daire erişilemez", async ({ page, browser }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/d/DEMOJETONBUC");
  await expect(page.getByTestId("davet-site")).toContainText("Kalevar");
  await expect(page.getByTestId("davet-telefon")).toHaveText("0555 *** ** 27");
  await ekranKaydet(page, { path: `${EKRAN}/mobil-davet-1.png` });
  await page.getByTestId("kod-gonder").click();
  const demoKod = (await page.getByTestId("demo-kod").locator("strong").textContent())?.trim() ?? "";
  expect(demoKod).toMatch(/^\d{6}$/);
  // yanlış daire kodu: genel hata, giriş yok
  await page.getByTestId("daire-kod").fill("B-7");
  await page.getByTestId("giris-kodu").fill(demoKod);
  await page.getByTestId("giris-yap").click();
  await expect(page.locator("p[role=alert]")).toContainText("doğrulanamadı");
  await expect(page).toHaveURL(/\/d\//);
  await ekranKaydet(page, { path: `${EKRAN}/mobil-davet-2.png` });
  await page.getByTestId("daire-kod").fill("b-3");
  await page.getByTestId("giris-yap").click();

  // B-3 aydınlatmayı okumadı (seed): tam ekran Okudum kapısı çıkar, geçilmeden borç kartı yok
  await expect(page).toHaveURL(/\/sakin\/B-3$/);
  await expect(page.getByTestId("okudum-kapisi")).toBeVisible();
  await expect(page.getByTestId("borc-karti")).toHaveCount(0);
  await page.getByTestId("kapi-okudum").click();
  await expect(page.getByTestId("okudum-kapisi")).toHaveCount(0);

  // A2 ana ekran
  await expect(page.getByTestId("borc-karti")).toBeVisible();
  await expect(page.getByTestId("guncel-borc")).toContainText("18.241,33 ₺");
  await expect(page.getByRole("link", { name: /Daire değiştir/ })).toHaveCount(0);
  await expect(page.getByTestId("duyuru-karti").locator("article")).toHaveCount(2);
  await expect(page.getByTestId("talep-yakinda")).toContainText("Yakında");
  await ekranKaydet(page, { path: `${EKRAN}/mobil-ana-ekran.png`, fullPage: true });
  // kapı tekrar çıkmaz (yenileme)
  await page.reload();
  await expect(page.getByTestId("okudum-kapisi")).toHaveCount(0);
  await expect(page.getByTestId("borc-karti")).toBeVisible();

  // A3 ekstre
  await page.getByTestId("gezinme-ekstre").click();
  await expect(page).toHaveURL(/\/sakin\/B-3\/ekstre/);
  await expect(page.getByRole("heading", { name: "Hesap ekstresi" })).toBeVisible();
  await expect(page.getByTestId("kalem-ozeti")).toContainText("18.241,33 ₺"); // güncel borç = ana ekranla aynı
  await expect(page.getByTestId("ekstre-kartlar")).toBeVisible();
  await expect(page.getByTestId("ekstre-alt-not")).toContainText("bilgi amaçlıdır");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true); // yatay kaydırma yok
  await ekranKaydet(page, { path: `${EKRAN}/mobil-ekstre.png`, fullPage: true });
  await page.getByRole("checkbox", { name: "Aidat" }).check();
  await page.getByTestId("ekstre-uygula").click();
  await expect(page).toHaveURL(/kalem=AIDAT/);
  await expect(page.getByTestId("kalem-ozeti")).toContainText("Aidat");
  await expect(page.getByTestId("kalem-ozeti")).not.toContainText("Yakıt");
  const yazdir = page.getByTestId("ekstre-yazdir");
  await expect(yazdir).toContainText("Yazdır / PDF olarak kaydet");
  const href = (await yazdir.getAttribute("href"))!;
  expect(href).toContain("/sakin/B-3/ekstre/pdf");
  expect(href).toContain("kalem=AIDAT");
  const pdf = await page.request.get(href);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("text/html");
  expect(await pdf.text()).toContain("Hesap ekstresi: B-3");

  // A4 belgeler: yalnız açık belge
  await page.goto("/sakin/B-3/belgeler");
  await expect(page.getByTestId("belge-satir")).toHaveCount(1);
  await ekranKaydet(page, { path: `${EKRAN}/mobil-belgeler.png` });
  const belgeYol = (await page.getByTestId("belge-gor").getAttribute("href"))!;
  expect(belgeYol).toMatch(/^\/sakin\/B-3\/belgeler\/.+\/indir$/);
  const belge = await page.request.get(belgeYol);
  expect(belge.status()).toBe(200);
  expect(await belge.text()).toContain("bilgi amacıyla");

  // başka daire: sakin kendi dairesine geri yönlendirilir, başka dairenin verisi görünmez; indirme uçları da aynı
  await page.goto("/sakin/B-7");
  await expect(page).toHaveURL(/\/sakin\/B-3$/);
  await expect(page.getByText("4.589,78 ₺")).toHaveCount(0);
  const baskaPdf = await page.request.get("/sakin/B-7/ekstre/pdf", { maxRedirects: 0 });
  expect(baskaPdf.status()).toBe(307);
  expect(baskaPdf.headers()["location"]).toContain("/sakin/B-3");

  // kullanılmış jeton tekrar çalışmaz
  const yeni = await browser.newPage();
  await yeni.goto("http://localhost:" + (process.env.PORT ?? "3000") + "/d/DEMOJETONBUC");
  await expect(yeni.getByTestId("davet-gecersiz")).toBeVisible();
  await yeni.close();
});

test("oturumsuz demo: olmayan daire 404, kapalı belge 404, sahte jeton genel hata", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await page.request.get("/sakin/Z-99/ekstre/pdf")).status()).toBe(404);
  expect((await page.request.get("/sakin/B-7/belgeler/yok-boyle-bir-belge/indir")).status()).toBe(404);
  await page.goto("/d/ABCDEFGHJKLM");
  await expect(page.getByTestId("davet-gecersiz")).toContainText("geçersiz");
  await page.goto("/sakin/B-7/belgeler");
  await expect(page.getByTestId("belge-satir")).toHaveCount(1);
  // manifest
  const m = await (await page.request.get("/manifest.webmanifest")).json();
  expect(m.display).toBe("standalone");
  expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect((await page.request.get("/ikon-192.png")).status()).toBe(200);
});

test("A6 yönetici: davet listesi, onay, SMS önizleme, Gönder (demo) gerçek SMS göndermez; sakin girişi + Okudum kapısı; belge anahtarı", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const dis: string[] = [];
  page.on("request", (r) => { if (!r.url().startsWith("http://localhost")) dis.push(r.url()); });
  await page.goto("/ayarlar/davet");
  await expect(page.getByTestId("davet-liste")).toBeVisible();
  await expect(page.getByTestId("davet-satir")).toHaveCount(6);
  await expect(page.locator('[data-testid="davet-satir"][data-daire="B-9"]')).toContainText("0555 *** ** 34");
  await ekranKaydet(page, { path: `${EKRAN}/masaustu-davet-liste.png` });
  // tek tıkla tüm daireler için taslak; zaten davetli olanlar nedeniyle atlananlar listelenir
  await page.getByTestId("davet-olustur").click();
  await expect.poll(() => page.getByTestId("davet-satir").count()).toBeGreaterThan(40);
  await expect(page.getByTestId("davet-atlanan")).toContainText("B-7");
  await expect(page.getByTestId("davet-mesaj")).toContainText("yeni davet taslağı");
  await ekranKaydet(page, { path: `${EKRAN}/masaustu-davet-48.png` });

  // TASLAK onayla
  await page.getByRole("checkbox", { name: "B-11 dairesini seç" }).check();
  await page.getByTestId("davet-onayla").click();
  await expect(page.locator('[data-testid="davet-satir"][data-daire="B-11"]')).toContainText("Onaylandı");

  // önizleme
  await page.getByTestId("davet-onizle").click();
  await expect(page.getByTestId("sms-metin")).toContainText("sakin portali daveti");
  const kr = Number(await page.getByTestId("sms-karakter").textContent());
  expect(kr).toBeGreaterThan(30);
  expect(kr).toBeLessThanOrEqual(160);
  await ekranKaydet(page, { path: `${EKRAN}/masaustu-davet-onizleme.png` });

  // gönder (demo)
  await page.getByRole("checkbox", { name: "B-9 dairesini seç" }).check();
  await page.getByRole("checkbox", { name: "B-11 dairesini seç" }).check();
  await page.getByTestId("davet-gonder").click();
  await expect(page.getByTestId("gercek-sms-yok")).toContainText("Gerçek SMS gönderilmedi");
  await expect(page.getByTestId("demo-baglanti")).toHaveCount(2);
  await expect(page.locator('[data-testid="davet-satir"][data-daire="B-9"]')).toContainText("Bağlantı hazırlandı");
  await ekranKaydet(page, { path: `${EKRAN}/masaustu-davet-gonderildi.png`, fullPage: true });
  const demoYol = (await page.getByTestId("demo-baglanti").filter({ hasText: "B-11" }).getByRole("link").getAttribute("href"))!;
  expect(demoYol).toMatch(/^\/d\/[A-Z2-9]{12}$/);
  expect(dis, "dış istek yok").toEqual([]);

  // sakin tarafı: B-11 davet bağlantısıyla girer; aydınlatmayı okumadığı için "Okudum" kapısı çıkar, içerik görünmez
  const sakin = await (await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR" })).newPage();
  await sakin.goto(`http://localhost:${process.env.PORT ?? "3000"}${demoYol}`);
  await expect(sakin.getByTestId("davet-telefon")).toContainText("0555 ***");
  await sakin.getByTestId("kod-gonder").click();
  const kod = (await sakin.getByTestId("demo-kod").locator("strong").textContent())?.trim() ?? "";
  await sakin.getByTestId("daire-kod").fill("B-11");
  await sakin.getByTestId("giris-kodu").fill(kod);
  await sakin.getByTestId("giris-yap").click();
  await expect(sakin).toHaveURL(/\/sakin\/B-11$/);
  await expect(sakin.getByTestId("okudum-kapisi")).toBeVisible();
  await expect(sakin.getByTestId("borc-karti")).toHaveCount(0);
  await expect(sakin.getByTestId("kapi-metin")).toHaveAttribute("href", "/giris/kvkk/aydinlatma");
  await ekranKaydet(sakin, { path: `${EKRAN}/mobil-okudum-kapisi.png` });
  await sakin.getByTestId("kapi-okudum").click();
  await expect(sakin.getByTestId("borc-karti")).toBeVisible();
  await expect(sakin.getByTestId("okudum-kapisi")).toHaveCount(0);
  await sakin.reload();
  await expect(sakin.getByTestId("okudum-kapisi")).toHaveCount(0);
  await sakin.context().close();

  // yönetici belgeler: aç/kapat kalıcı
  await page.goto("/ayarlar/belgeler");
  const anahtarlar = page.getByTestId("belge-anahtar");
  await expect(anahtarlar).toHaveCount(3);
  await ekranKaydet(page, { path: `${EKRAN}/masaustu-belgeler.png` });
  const ilk = anahtarlar.nth(0);
  const once = await ilk.getAttribute("aria-checked");
  await ilk.click();
  await expect(ilk).toHaveAttribute("aria-checked", once === "true" ? "false" : "true");
  await page.reload();
  await expect(page.getByTestId("belge-anahtar").nth(0)).toHaveAttribute("aria-checked", once === "true" ? "false" : "true");
});

test("1440px sakin ekstre tablosu", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/sakin/B-7/ekstre");
  await expect(page.getByTestId("ekstre-tablo")).toBeVisible();
  await expect(page.getByTestId("kalem-ozeti")).toContainText("4.589,78 ₺");
  await ekranKaydet(page, { path: `${EKRAN}/masaustu-ekstre.png`, fullPage: true });
  await page.goto("/sakin/B-7");
  await ekranKaydet(page, { path: `${EKRAN}/masaustu-ana-ekran.png` });
});

test("cila: 390px davet kartları yatay kaymaz; sakin ana ekranı katlanır bölümler + ana ekrana ekle ipucu kapanır", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ayarlar/davet");
  await expect(page.getByTestId("davet-kartlar")).toBeVisible();
  await expect(page.getByTestId("davet-liste")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await ekranKaydet(page, { path: `${EKRAN}/mobil-davet-liste.png` });

  await page.goto("/sakin/B-7");
  await expect(page.getByTestId("ana-ekrana-ekle")).toBeVisible();
  await expect(page.getByTestId("nereye-gitti").locator("summary")).toBeVisible();
  await expect(page.getByTestId("nereye-gitti").getByText("Ortak giderlerden")).toBeVisible();
  expect(await page.getByTestId("nereye-gitti").evaluate((e) => (e as HTMLDetailsElement).open)).toBe(false);
  await page.getByTestId("site-ozeti").locator("summary").click();
  await expect(page.getByTestId("site-ozeti").getByText(/Aidat toplama oranı/)).toBeVisible();
  await page.getByTestId("ana-ekrana-kapat").click();
  await expect(page.getByTestId("ana-ekrana-ekle")).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("borc-karti")).toBeVisible();
  await expect(page.getByTestId("ana-ekrana-ekle")).toHaveCount(0);
  await ekranKaydet(page, { path: `${EKRAN}/mobil-ana-ekran.png`, fullPage: true });
});

test("cila: 390px KVKK başvuru talep türü kesilmez", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/giris/kvkk/basvuru");
  const t = page.getByTestId("talep-turu");
  await expect(t).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await ekranKaydet(t, { path: `${EKRAN}/mobil-kvkk-talep-turu.png` });
});
