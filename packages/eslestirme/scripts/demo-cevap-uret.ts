/**
 * demo-cevaplar.json üretici (deterministik). Kaynak: banka-ekstresi-cevap.json.
 * Çalıştır: pnpm --filter @sitezeka/eslestirme exec tsx scripts/demo-cevap-uret.ts
 * Not: demo AI cevabı cevap anahtarından türetilir; gerçek AI başarısını ÖLÇMEZ.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { demoAnahtar } from "../src/anahtar.js";
import { ekstreOku } from "../src/ekstre.js";
import { AI_GUVEN_TAVANI } from "../src/tipler.js";

const kok = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const veri = join(kok, "demo-dosyalar/demo-veri");
const satirlar = ekstreOku(readFileSync(join(veri, "banka-ekstresi.csv"), "utf8"));
const cevap = JSON.parse(readFileSync(join(veri, "banka-ekstresi-cevap.json"), "utf8")).satirlar as Array<{
  satir: number; tur: string; beklenenDaireId: string | null; beklenenGuven: number; neden: string;
}>;

function metin(neden: string, d: string, i: number): string {
  const v = (a: string[]) => a[i % a.length]!;
  if (neden.startsWith("Açıklamada daire kodu ve ay")) return `Açıklamadaki daire kodu ${d} dairesini gösteriyor; ay ve tutar açık aidatla uyumlu.`;
  // AI'ya isim gitmez (ONAY-05): AI nedenleri yalnızca maskeli açıklama, tutar, tarih ve açık borçtan çıkarılabilen şeyleri söyler.
  if (neden.startsWith("Açıklamada ad-soyad")) return v([
    `Açıklamada daire kodu yok; tutar ve ödeme tarihi ${d} dairesinin açık aidat borcuyla uyumlu.`,
    `Açıklamadaki "aidat" ifadesi ve tutar ${d} dairesinin açık borcunu destekliyor; daire kodu belirtilmemiş.`,
  ]);
  if (neden.startsWith("Daire kodu var ama yazım hatalı")) return `Açıklamada yazım hatalı ama ${d} koduna benzeyen bir ifade var; tutar bu dairenin aidatıyla uyumlu.`;
  if (neden.startsWith("Yalnızca ad ve soyad baş harfi") || neden.startsWith("Ad ve soyad baş harfi")) return `Açıklamada daire kodu yok; tutar ${d} dairesinin açık aidatına yakın ama başka dairelerle de örtüşebilir. Elle doğrulayın.`;
  if (neden.startsWith("Açıklamadaki daire kodu ile tutar")) return `Açıklamadaki daire kodu ile tutar çelişiyor; tutar ${d} dairesinin açık borcuna daha çok uyuyor. Elle doğrulayın.`;
  if (neden.startsWith("Referans numarası")) return `Açıklamada kimlik bilgisi yok; yalnızca tutar ${d} dairesinin aidatına benziyor. Düşük güven.`;
  return `${d} dairesi için zayıf bir eşleşme bulundu; elle doğrulayın.`;
}

const cevaplar: Record<string, unknown> = {};
satirlar.forEach((s, i) => {
  const c = cevap[i]!;
  if (c.tur !== "aidat" || !c.beklenenDaireId) return;
  const k = demoAnahtar(s);
  const kayit = {
    daire: c.beklenenDaireId, kalem: "AIDAT",
    guven: Math.min(AI_GUVEN_TAVANI, Math.round(c.beklenenGuven * 100)),
    neden: metin(c.neden, c.beklenenDaireId, i),
  };
  const onceki = cevaplar[k] as typeof kayit | undefined;
  if (onceki && onceki.daire !== kayit.daire) throw new Error(`Anahtar çakışması: ${k}`);
  cevaplar[k] = kayit;
});
const cikti = { uyari: "TÜM VERİ SAHTEDİR. Demo amaçlı hazır AI cevapları (deterministik).", cevaplar };
writeFileSync(join(kok, "packages/eslestirme/demo-cevaplar.json"), JSON.stringify(cikti, null, 1) + "\n");
console.log(Object.keys(cevaplar).length, "demo cevap yazıldı");
