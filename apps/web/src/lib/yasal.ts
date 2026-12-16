// B4: yasal sayfa içeriği (apps/web/content/yasal/*.md; Docker'da COPY . . ile imaja girer, çalışma dizini apps/web).
// Yer tutucular ({{UNVAN}} vb.) ortamdan doldurulur (ticari-ayar.ts yasalAyar). Yayın: YASAL_YAYIN=true VE zorunlu alanlar dolu; yoksa sayfa "hazırlanıyor" gösterir.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { yasalAyar, YASAL_ISTEGE_BAGLI, type YasalAyar } from "@/lib/ticari-ayar";
import { markdownHtml } from "@/lib/markdown-html";

export const YASAL_SAYFALAR: Record<string, { baslik: string }> = {
  "kullanim-kosullari": { baslik: "Kullanım koşulları" },
  kvkk: { baslik: "KVKK aydınlatma metni" },
  cerez: { baslik: "Çerez politikası" },
  "mesafeli-satis": { baslik: "Mesafeli satış ve ön bilgilendirme" },
};

function icerikDizini(): string | null {
  for (const a of [path.join(process.cwd(), "content/yasal"), path.join(process.cwd(), "apps/web/content/yasal")]) if (existsSync(a)) return a;
  return null;
}

/** Şablondaki yer tutucuları doldurur. İsteğe bağlı boş değerde ilgili " · ...{{X}}..." parçası ya da cümle çıkarılır. */
export function yerTutucuDoldur(sablon: string, ayar: YasalAyar): string {
  let s = sablon.replace(/info@dokuyonetim\.com/g, ayar.eposta);
  for (const k of YASAL_ISTEGE_BAGLI) {
    if (ayar.degerler[k]) continue;
    s = k === "IBAN"
      ? s.replace(/, IBAN: \{\{IBAN\}\}/g, " (IBAN bilgisi hesabınızdaki Abonelik ekranında gösterilir)")
      : s.replace(new RegExp(`\\s*·\\s*[^·\\n]*\\{\\{${k}\\}\\}[^·\\n]*`, "g"), "");
  }
  return s.replace(/\{\{([A-Z]+)\}\}/g, (_m, k: string) => ayar.degerler[k] ?? "");
}

export type YasalSonuc = { durum: "yok" } | { durum: "hazirlaniyor"; baslik: string } | { durum: "yayinda"; baslik: string; html: string };

export function yasalSayfaGetir(slug: string, env: Record<string, string | undefined> = process.env): YasalSonuc {
  const sayfa = YASAL_SAYFALAR[slug];
  if (!sayfa) return { durum: "yok" };
  const ayar = yasalAyar(env);
  const dizin = icerikDizini();
  const dosya = dizin ? path.join(dizin, `${slug}.md`) : null;
  if (!ayar.yayin || !dosya || !existsSync(dosya)) return { durum: "hazirlaniyor", baslik: sayfa.baslik };
  const dolu = yerTutucuDoldur(readFileSync(dosya, "utf8"), ayar);
  if (/\{\{|\[__|\[_/.test(dolu)) return { durum: "hazirlaniyor", baslik: sayfa.baslik }; // doldurulmamış yer tutucu: yayınlama
  return { durum: "yayinda", baslik: sayfa.baslik, html: markdownHtml(dolu) };
}
