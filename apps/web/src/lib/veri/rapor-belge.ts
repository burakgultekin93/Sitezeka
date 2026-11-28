// Denetim / faaliyet raporu -> .docx (packages/genel-kurul belgeUret altyapısı; şablon docs/hukuk/sablonlar). Başlık: TASLAK — AVUKAT ONAYI BEKLİYOR.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { belgeUretDetay, type BelgeVeri } from "@sitezeka/genel-kurul";
import type { Rapor } from "@sitezeka/muhasebe";

export type BelgeRaporTuru = "denetim" | "faaliyet";

/**
 * Şablonlardaki tek satırlık döngü blokları ({{#x}}- ...{{/x}}) kapanışta satır sonu bırakmadığından öğeler yan yana basılıyor.
 * Şablon dosyalarını (hukuk ajanı sahibi) değiştirmeden, geçici kopyada blok etiketlerinin çevresine satır sonu ekleriz.
 */
function sablonDizini(): string {
  const kaynak = path.resolve(process.cwd(), "../../docs/hukuk/sablonlar");
  const hedef = path.join(tmpdir(), "sitezeka-rapor-sablon");
  mkdirSync(hedef, { recursive: true });
  for (const ad of ["denetim-raporu.md", "faaliyet-raporu.md"]) {
    const m = readFileSync(path.join(kaynak, ad), "utf8").replace(/(\{\{[#^]\w+\}\})/g, "$1\n").replace(/(\{\{\/\w+\}\})/g, "\n$1\n");
    writeFileSync(path.join(hedef, ad), m);
  }
  return hedef;
}

export async function raporuDocx(tur: BelgeRaporTuru, r: Rapor): Promise<{ buffer: Buffer; metin: string; uyarilar: string[]; eksikAlanlar: string[] }> {
  const veri = r.ek?.belgeVeri as BelgeVeri | undefined;
  if (!veri) throw new Error(`${tur} raporu belge verisi içermiyor.`);
  const sonuc = await belgeUretDetay(tur === "denetim" ? "DENETIM_RAPORU" : "FAALIYET_RAPORU", veri, {
    sablonDizini: sablonDizini(),
  });
  return { ...sonuc, eksikAlanlar: (r.ek?.eksikAlanlar as string[] | undefined) ?? [] };
}
