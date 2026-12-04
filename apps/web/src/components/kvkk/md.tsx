import * as React from "react";

// Küçük, güvenli markdown çizici (başlık, liste, tablo, alıntı, kalın). HTML basmaz; yorum satırları gizlenir.
function satirIci(s: string, k: string): React.ReactNode[] {
  s = s.replace(/\{\{#[^}]+\}\}.*?\{\{\/[^}]+\}\}/g, "");
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\{\{[^}]+\}\})/g;
  let son = 0, i = 0, m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > son) out.push(s.slice(son, m.index));
    const p = m[0];
    if (p.startsWith("**")) out.push(<strong key={`${k}-${i++}`}>{p.slice(2, -2)}</strong>);
    else out.push(<mark key={`${k}-${i++}`} className="rounded bg-warning-soft px-1 text-foreground" title="Site ayarlarından dolacak alan">[{p.slice(2, -2).replace(/_/g, " ")}]</mark>);
    son = m.index + p.length;
  }
  if (son < s.length) out.push(s.slice(son));
  return out;
}

export function Markdown({ kaynak }: { kaynak: string }) {
  const satirlar = kaynak.replace(/<!--[\s\S]*?-->/g, "").split("\n");
  const blok: React.ReactNode[] = [];
  let i = 0;
  while (i < satirlar.length) {
    const s = satirlar[i]!;
    const k = `b${i}`;
    if (!s.trim() || s.startsWith("TASLAK — AVUKAT")) { i++; continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(s);
    if (h) {
      const d = h[1]!.length;
      const C = d === 1 ? "h2" : d === 2 ? "h3" : "h4";
      blok.push(<C key={k} className={d === 1 ? "mt-2 text-xl font-semibold" : "mt-6 text-base font-semibold"}>{satirIci(h[2]!, k)}</C>);
      i++; continue;
    }
    if (s.startsWith("|")) {
      const tab: string[] = [];
      while (i < satirlar.length && satirlar[i]!.startsWith("|")) tab.push(satirlar[i++]!);
      const hucre = (r: string) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const [bas, , ...govde] = tab;
      blok.push(
        <div key={k} className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead><tr>{hucre(bas!).map((c, j) => <th key={j} className="border border-border bg-muted px-2 py-1.5 text-left font-semibold">{satirIci(c, `${k}h${j}`)}</th>)}</tr></thead>
            <tbody>{govde.map((r, ri) => <tr key={ri}>{hucre(r).map((c, j) => <td key={j} className="border border-border px-2 py-1.5 align-top">{satirIci(c, `${k}${ri}-${j}`)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(s)) {
      const sirali = /^\s*\d+\./.test(s);
      const li: string[] = [];
      while (i < satirlar.length && /^\s*([-*]|\d+\.)\s+/.test(satirlar[i]!)) li.push(satirlar[i++]!.replace(/^\s*([-*]|\d+\.)\s+/, ""));
      const L = sirali ? "ol" : "ul";
      blok.push(<L key={k} className={`mt-2 space-y-1 pl-5 text-sm ${sirali ? "list-decimal" : "list-disc"}`}>{li.map((t, j) => <li key={j}>{satirIci(t, `${k}l${j}`)}</li>)}</L>);
      continue;
    }
    if (s.startsWith(">")) {
      const q: string[] = [];
      while (i < satirlar.length && satirlar[i]!.startsWith(">")) q.push(satirlar[i++]!.replace(/^>\s?/, ""));
      blok.push(<blockquote key={k} className="mt-2 border-l-4 border-border pl-3 text-sm">{satirIci(q.join(" "), k)}</blockquote>);
      continue;
    }
    const p: string[] = [];
    while (i < satirlar.length && satirlar[i]!.trim() && !/^(#|\||>|\s*([-*]|\d+\.)\s)/.test(satirlar[i]!)) p.push(satirlar[i++]!);
    blok.push(<p key={k} className="mt-2 text-sm leading-relaxed">{satirIci(p.join(" "), k)}</p>);
  }
  return <div className="max-w-none">{blok}</div>;
}
