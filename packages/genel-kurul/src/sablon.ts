/**
 * Mustache benzeri küçük şablon motoru (docs/hukuk/sablonlar/README.md sözleşmesi).
 * Desteklenen: {{ad}}, {{#x}}...{{/x}} (dizi = tekrar, nesne/true = koşullu). HTML yorumları atılır.
 * Değer yoksa "—" basılır ve uyarı listesine yazılır.
 */
export type Deger = string | number | boolean | null | undefined | Deger[] | { [k: string]: Deger };
export type BelgeVeri = { [k: string]: Deger };

const ETIKET = /\{\{([#^/]?)\s*(\w+)\s*\}\}/g;

function bul(ad: string, yigin: BelgeVeri[]): Deger {
  for (const f of yigin) if (Object.prototype.hasOwnProperty.call(f, ad)) return f[ad];
  return undefined;
}

function dolu(v: Deger): boolean {
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "string") return v.length > 0;
  return !!v;
}

function ic(tpl: string, yigin: BelgeVeri[], uyarilar: Set<string>): string {
  let cikti = "";
  let i = 0;
  const re = new RegExp(ETIKET.source, "g");
  for (;;) {
    re.lastIndex = i;
    const m = re.exec(tpl);
    if (!m) { cikti += tpl.slice(i); break; }
    cikti += tpl.slice(i, m.index);
    const [tam, isaret, ad] = m as unknown as [string, string, string];
    const sonra = m.index + tam.length;
    if (isaret === "/") throw new Error(`Şablon hatası: eşleşmeyen kapanış {{/${ad}}}`);
    if (isaret === "#" || isaret === "^") {
      // Aynı adlı iç içe blok derinliğini say
      let derinlik = 1;
      const re2 = new RegExp(ETIKET.source, "g");
      re2.lastIndex = sonra;
      let kapanis: RegExpExecArray | null = null;
      for (let n = re2.exec(tpl); n; n = re2.exec(tpl)) {
        if (n[2] !== ad) continue;
        if (n[1] === "#" || n[1] === "^") derinlik++;
        else if (n[1] === "/" && --derinlik === 0) { kapanis = n; break; }
      }
      if (!kapanis) throw new Error(`Şablon hatası: {{#${ad}}} kapanmıyor`);
      const govde = tpl.slice(sonra, kapanis.index);
      const v = bul(ad, yigin);
      if (isaret === "^") {
        if (!dolu(v)) cikti += ic(govde, yigin, uyarilar);
      } else if (Array.isArray(v)) {
        for (const oge of v) {
          cikti += ic(govde, typeof oge === "object" && oge ? [oge as BelgeVeri, ...yigin] : yigin, uyarilar);
        }
      } else if (dolu(v)) {
        cikti += ic(govde, typeof v === "object" && v ? [v as BelgeVeri, ...yigin] : yigin, uyarilar);
      }
      i = kapanis.index + kapanis[0].length;
      continue;
    }
    const v = bul(ad, yigin);
    if (v === undefined || v === null || v === "" || typeof v === "object") {
      uyarilar.add(`Boş alan: ${ad}`);
      cikti += "—";
    } else {
      cikti += String(v);
    }
    i = sonra;
  }
  return cikti;
}

export function sablonDoldur(sablon: string, veri: BelgeVeri): { metin: string; uyarilar: string[] } {
  const uyarilar = new Set<string>();
  let t = sablon.replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
  if (!t.endsWith("\n")) t += "\n";
  // Tek başına satırdaki blok etiketinin satır sonunu yut (etiket kalır).
  t = t.replace(/^[ \t]*(\{\{[#^/]\w+\}\})[ \t]*\n/gm, "$1");
  const metin = ic(t, [veri], uyarilar).replace(/\n{3,}/g, "\n\n");
  return { metin, uyarilar: [...uyarilar] };
}
