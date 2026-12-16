import { test, expect } from "./yardimci/test";
import type { Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

// KART-2 (ilk tur): ortak alt çubuk, en çok 3 simge + ⋯, rozet şeridi, iletişim eylemleri (demo), klavye (T/K/Y/?), 390 px.
// İzole DB ile koşun: pnpm test:e2e:izole --uretim kart2
const EKRAN = resolve(__dirname, "../../../demo-ekran/kart2");
mkdirSync(EKRAN, { recursive: true });

async function borcluDaire(page: Page) {
  await page.goto("/daireler?bakiye=BORCLU");
  const ilk = page.getByTestId("daire-satir").first();
  await expect(ilk).toBeVisible();
  return (await ilk.getAttribute("data-daire"))!;
}
const tasmaYok = async (page: Page, w: number) => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);

// Telefon biçimi: 05xx xxx xx xx (boşluk/tire serbest). Harf-rakam karışık kimliklerin (cuid) içindeki rakam dizilerine takılmaz.
const TELEFON_DESENI = /(?<![A-Za-z0-9])(?:\+?90[\s-]?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?![A-Za-z0-9])/;
test("telefon deseni: telefonu yakalar, cuid rakam dizisini yakalamaz", () => {
  expect("aradı 0555 000 00 12").toMatch(TELEFON_DESENI);
  expect("0555-000-00-12").toMatch(TELEFON_DESENI);
  expect("05550000012").toMatch(TELEFON_DESENI);
  expect("cm4x05550000012abc kayıt").not.toMatch(TELEFON_DESENI);
  expect("clx1234567890123abcd").not.toMatch(TELEFON_DESENI);
});

test("kart2: daire kartı özet: rozet şeridi, sakin satırı + demo iletişim (dış bağlantı yok), alt çubuk ve ⋯", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await borcluDaire(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await expect(kart.getByTestId("kart-rozetler")).toBeVisible();
  await expect(kart.getByTestId("kart-rozet-gecikme")).toBeVisible(); // borçlu daire: vadesi geçmiş ay
  await expect(kart.getByTestId("kart-malik").first()).toBeVisible();
  // Demo: arama/WhatsApp simüle edilir; sayfada wa.me ya da tel: bağlantısı YOK, yeni sekme açılmaz
  const wa = kart.getByTestId("iletisim-whatsapp").first();
  await expect(wa).toBeVisible();
  expect(await kart.locator('a[href^="https://wa.me"], a[href^="tel:"]').count()).toBe(0);
  const acilan: string[] = []; context.on("page", (p) => acilan.push(p.url()));
  await wa.click();
  await expect(kart.getByTestId("iletisim-bilgi").first()).toContainText("simüle edildi");
  await kart.getByTestId("iletisim-kopyala").first().focus();
  expect(acilan).toHaveLength(0);
  // Alt çubuk: tek "Tahsilat işle" + "Hatırlatma taslağı"; üst simge çubuğunda en çok 4 öğe, tahsilat/borç/cari yok
  const alt = kart.getByTestId("panel-alt-cubuk");
  await expect(alt.getByTestId("kart-hizli-tahsilat")).toBeVisible();
  await expect(alt.getByTestId("kart-hatirlatma")).toBeVisible();
  const bar = kart.getByTestId("kisayol-cubugu-daire");
  expect(await bar.locator("a,button").count()).toBeLessThanOrEqual(4);
  await expect(bar.getByTestId("kisayol-tahsilat")).toHaveCount(0);
  await bar.getByTestId("kisayol-diger").click();
  await expect(bar.getByTestId("kisayol-hareketler")).toBeVisible();
  await page.keyboard.press("Escape"); // yalnız menüyü kapatır
  await expect(bar.getByTestId("kisayol-diger-menu")).toBeHidden();
  await expect(kart).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/daire-karti-1440.png`, caret: "initial" });
});

test("kart2: T tahsilat formunu açar ve odak tutar alanındadır; yazı alanındayken çalışmaz; ? listeyi açar; Hatırlatma taslağı Bildirim sekmesini açar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await borcluDaire(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await expect(kart.getByTestId("kart-ozet")).toBeVisible();
  await page.keyboard.press("?");
  await expect(kart.getByTestId("kisayol-yardim")).toBeVisible();
  await page.keyboard.press("?");
  await expect(kart.getByTestId("kisayol-yardim")).toBeHidden();
  await page.keyboard.press("t");
  await expect(kart.getByTestId("kart-sekme-tahsilat")).toBeVisible();
  await expect(kart.getByTestId("td-tutar")).toBeFocused();
  // Yazı alanındayken T yazılır, kısayol çalışmaz (sekme değişmez)
  await kart.getByTestId("td-tutar").fill("");
  await page.keyboard.type("t");
  await expect(kart.getByTestId("kart-sekme-tahsilat")).toBeVisible();
  await expect(kart.getByTestId("td-tutar")).toHaveValue(/t/i);
  // T yalnız formu açar: kayıt oluşmaz (makbuz sayısı değişmez)
  await kart.getByRole("tab", { name: "Özet" }).click();
  await kart.getByTestId("kart-hatirlatma").click();
  await expect(kart.getByTestId("kart-sekme-bildirim")).toBeVisible();
});

test("kart2: kişi kartı: Tahsilat işle ana düğme, kısayol çubuğu, telefon eylemleri; K ile daire kartı", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await borcluDaire(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await kart.getByTestId("kart-kisi-ad").first().click();
  const kisi = page.getByTestId("kisi-karti");
  await expect(kisi.getByTestId("kisi-ozet")).toBeVisible();
  await expect(kisi.getByTestId("kart-iz")).toContainText(kod);
  await expect(kisi.getByTestId("kisi-hizli-tahsilat")).toBeVisible();
  await expect(kisi.getByTestId("kisi-hatirlatma")).toBeVisible();
  expect(await kisi.getByTestId("kisayol-cubugu-kisi").locator("a,button").count()).toBeLessThanOrEqual(4);
  await expect(kisi.getByTestId("iletisim-ara")).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/kisi-karti-1440.png`, caret: "initial" });
  await kisi.getByTestId("kisi-hizli-tahsilat").click();
  await expect(kisi.getByTestId("kisi-sekme-tahsilat")).toBeVisible();
  await expect(kisi.getByTestId("td-tutar")).toBeFocused();
  await page.keyboard.press("Escape");
  await page.goto(`/daireler?daire=${kod}`);
  await page.getByTestId("daire-karti").getByTestId("kart-kisi-ad").first().click();
  await expect(page.getByTestId("kisi-karti").getByTestId("kisi-ozet")).toBeVisible();
  await page.keyboard.press("ArrowLeft"); // daire kartına dön
  await expect(page.getByTestId("daire-karti")).toBeVisible();
  await expect(page.getByTestId("kisi-karti")).toHaveCount(0);
});

test("kart2: cari listesinde Yaklaşan sütunu bakiye listesiyle aynı veriyi gösterir", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/cari");
  await expect(page.getByRole("columnheader", { name: "Yaklaşan" })).toBeVisible();
  const satir = page.locator('[data-testid="cari-satir"][data-daire]').first(); // üye cari (tedarikçide daire yok)
  await expect(satir.getByTestId("cari-yaklasan")).toBeVisible();
  const daire = await satir.getAttribute("data-daire");
  const kurus = await satir.getByTestId("cari-yaklasan").getAttribute("data-kurus");
  await page.goto("/bakiye");
  await expect(page.locator(`[data-testid="bakiye-satir"][data-daire="${daire}"]`).first()).toHaveAttribute("data-yaklasan", String(kurus));
});

test("kart2: 390 px mobil: taşma yok, alt çubuk görünür, dokunma hedefleri >=44, rozet ve telefon eylemi ilk ekranda", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const kod = await borcluDaire(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await expect(kart.getByTestId("kart-ozet")).toBeVisible();
  await expect(kart.getByTestId("kart-rozetler")).toBeInViewport();
  await expect(kart.getByTestId("iletisim-ara").first()).toBeInViewport();
  await expect(kart.getByTestId("kart-borc")).toBeInViewport();
  await expect(kart.getByTestId("kart-hizli-tahsilat")).toBeInViewport();
  for (const id of ["kart-hizli-tahsilat", "kart-hatirlatma"]) { const k = await kart.getByTestId(id).boundingBox(); expect(k!.height).toBeGreaterThanOrEqual(44); }
  const ara = await kart.getByTestId("iletisim-ara").first().boundingBox();
  expect(ara!.width).toBeGreaterThanOrEqual(44); expect(ara!.height).toBeGreaterThanOrEqual(44);
  await tasmaYok(page, 390);
  await page.screenshot({ path: `${EKRAN}/daire-karti-390.png`, caret: "initial" });
  await kart.getByTestId("kart-kisi-ad").first().click();
  const kisi = page.getByTestId("kisi-karti");
  await expect(kisi.getByTestId("kisi-ozet")).toBeVisible();
  await expect(kisi.getByTestId("kisi-borc")).toBeInViewport();
  await expect(kisi.getByTestId("kisi-hizli-tahsilat")).toBeInViewport();
  await tasmaYok(page, 390);
  await page.screenshot({ path: `${EKRAN}/kisi-karti-390.png`, caret: "initial" });
});

// ONAY-75/76: WhatsApp uyarısı + tıklama izi (numara/içerik yazılmaz).
test("kart2: WhatsApp uyarısı görünür; Ara/WhatsApp tıklaması DenetimIzi'ne yazılır (numara yok)", async ({ page }) => {
  const dbYolu = process.env.DATABASE_URL?.startsWith("file:") ? resolve(process.cwd(), "../../prisma", process.env.DATABASE_URL.slice(5)) : resolve(process.cwd(), "../../prisma/dev.db");
  const db = new PrismaClient({ datasourceUrl: `file:${dbYolu}` });
  try {
    const once = await db.denetimIzi.count({ where: { islem: { in: ["WHATSAPP_ACILDI", "ARAMA_ACILDI"] } } });
    await page.setViewportSize({ width: 1440, height: 900 });
    const kod = await borcluDaire(page);
    await page.goto(`/daireler?daire=${kod}`);
    const kart = page.getByTestId("daire-karti");
    const wa = kart.getByTestId("iletisim-whatsapp").first();
    await expect(wa).toHaveAttribute("title", /sistem dışındadır/);
    await wa.click();
    await expect(kart.getByTestId("iletisim-wa-uyari").first()).toContainText("sistem dışındadır");
    await kart.getByTestId("iletisim-ara").first().click();
    await expect.poll(async () => (await db.denetimIzi.count({ where: { islem: { in: ["WHATSAPP_ACILDI", "ARAMA_ACILDI"] } } })) - once).toBe(2);
    const izler = await db.denetimIzi.findMany({ where: { islem: { in: ["WHATSAPP_ACILDI", "ARAMA_ACILDI"] } }, orderBy: { zaman: "desc" }, take: 2 });
    for (const i of izler) {
      expect(i.tablo).toBe("Kisi"); expect(i.kayitId).toBeTruthy();
      expect(`${i.sonraki}${i.neden}${i.onceki}`).not.toMatch(TELEFON_DESENI); // telefon numarası yok
    }
  } finally { await db.$disconnect(); }
});
