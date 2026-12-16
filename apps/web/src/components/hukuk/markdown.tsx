import * as React from "react";

/**
 * Küçük, güvenli markdown çizici (yalnız bilgi bankası belgelerinin biçimi): başlık, kalın, kod, liste, numaralı liste, alıntı, tablo, paragraf.
 * HTML üretmez; her şey React düğümüdür (XSS yok). Dış paket kullanılmaz.
 */
function satirIci(metin: string): React.ReactNode[] {
  const parcalar: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let son = 0, i = 0;
  for (const m of metin.matchAll(re)) {
    if (m.index > son) parcalar.push(metin.slice(son, m.index));
    const t = m[0];
    parcalar.push(t.startsWith("**") ? <strong key={i++}>{t.slice(2, -2)}</strong> : <code key={i++} className="rounded bg-muted px-1 py-0.5 text-[0.85em]">{t.slice(1, -1)}</code>);
    son = m.index + t.length;
  }
  if (son < metin.length) parcalar.push(metin.slice(son));
  return parcalar;
}

export function Markdown({ metin }: { metin: string }) {
  const satirlar = metin.split(/\r?\n/);
  const cikti: React.ReactNode[] = [];
  let k = 0;
  for (let i = 0; i < satirlar.length; ) {
    const s = satirlar[i]!;
    const t = s.trim();
    if (!t || /^---+$/.test(t)) { i++; continue; }
    const b = /^(#{1,4})\s+(.*)$/.exec(t);
    if (b) {
      const d = b[1]!.length;
      const sinif = d === 1 ? "mt-2 text-xl font-semibold" : d === 2 ? "mt-6 text-lg font-semibold" : "mt-4 text-base font-semibold";
      cikti.push(React.createElement(d === 1 ? "h2" : "h3", { key: k++, className: sinif }, satirIci(b[2]!)));
      i++; continue;
    }
    if (t.startsWith("|")) {
      const tablo: string[] = [];
      while (i < satirlar.length && satirlar[i]!.trim().startsWith("|")) tablo.push(satirlar[i++]!.trim());
      const hucreler = (x: string) => x.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const [baslik, , ...govde] = tablo;
      cikti.push(
        <div key={k++} className="mt-3 overflow-x-auto"><table className="w-full text-sm">
          <thead><tr>{hucreler(baslik ?? "").map((c, j) => <th key={j} scope="col" className="border-b border-border px-2 py-1.5 text-left font-medium">{c}</th>)}</tr></thead>
          <tbody>{govde.map((r, j) => <tr key={j}>{hucreler(r).map((c, x) => <td key={x} className="border-b border-border px-2 py-1.5">{satirIci(c)}</td>)}</tr>)}</tbody>
        </table></div>,
      );
      continue;
    }
    if (/^[-*]\s+/.test(t) || /^\d+\.\s+/.test(t)) {
      const sirali = /^\d+\.\s+/.test(t);
      const oge: string[] = [];
      while (i < satirlar.length && (sirali ? /^\d+\.\s+/ : /^[-*]\s+/).test(satirlar[i]!.trim())) oge.push(satirlar[i++]!.trim().replace(sirali ? /^\d+\.\s+/ : /^[-*]\s+/, ""));
      const Etiket = sirali ? "ol" : "ul";
      cikti.push(<Etiket key={k++} className={`mt-2 space-y-1 pl-5 ${sirali ? "list-decimal" : "list-disc"}`}>{oge.map((o, j) => <li key={j}>{satirIci(o)}</li>)}</Etiket>);
      continue;
    }
    if (t.startsWith(">")) {
      const q: string[] = [];
      while (i < satirlar.length && satirlar[i]!.trim().startsWith(">")) q.push(satirlar[i++]!.trim().replace(/^>\s?/, ""));
      cikti.push(<blockquote key={k++} className="mt-3 border-l-4 border-border pl-3 text-muted-foreground">{satirIci(q.join(" "))}</blockquote>);
      continue;
    }
    const p: string[] = [];
    while (i < satirlar.length && satirlar[i]!.trim() && !/^(#{1,4}\s|\||[-*]\s|\d+\.\s|>|---)/.test(satirlar[i]!.trim())) p.push(satirlar[i++]!.trim());
    if (!p.length) { i++; continue; }
    cikti.push(<p key={k++} className="mt-3">{satirIci(p.join(" "))}</p>);
  }
  return <div className="text-[0.95rem] leading-relaxed" data-testid="madde-metin">{cikti}</div>;
}
