// Demo verisiyle 4 genel kurul belgesini demo-ekran/g29/ altına yazar: pnpm exec tsx scripts/g29-belgeler.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { belgeUretDetay, type BelgeTuru } from "../packages/genel-kurul/src/index";
import { demoBelgeVerisi } from "../packages/genel-kurul/tests/demo-veri";

const DIR = resolve(__dirname, "../demo-ekran/g29");
const AD: Record<BelgeTuru, string> = { CAGRI: "cagri", HAZIRUN: "hazirun", TUTANAK: "tutanak", KARAR_DEFTERI: "karar-defteri" };

async function main() {
  mkdirSync(DIR, { recursive: true });
  const veri = demoBelgeVerisi();
  for (const tur of Object.keys(AD) as BelgeTuru[]) {
    const r = await belgeUretDetay(tur, veri);
    writeFileSync(resolve(DIR, `${AD[tur]}.docx`), r.buffer);
    console.log(`${AD[tur]}.docx ${r.buffer.length} bayt, uyarı: ${r.uyarilar.length ? r.uyarilar.join("; ") : "yok"}`);
  }
}
main();
