// B4: küçük, güvenli markdown -> HTML dönüştürücü (yeni paket yok). Yalnız yasal metinlerin biçimi: başlık (#..###), paragraf, liste (- / 1.), tablo, **kalın**, `kod`.
// GÜVENLİK: önce her metin parçası HTML'e kaçırılır; yalnız bu dosyanın ürettiği sabit etiketler çıkar. Ham HTML, bağlantı ve resim sözdizimi DESTEKLENMEZ (düz metin kalır).
export function htmlKacir(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function satirIci(ham: string): string {
  const kacmis = htmlKacir(ham);
  return kacmis
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, '<code class="rounded bg-muted px-1 py-0.5 text-[0.9em]">$1</code>');
}

const HUCRE = (x: string) => x.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

export function markdownHtml(metin: string): string {
  const s = metin.split(/\r?\n/);
  const out: string[] = [];
  for (let i = 0; i < s.length; ) {
    const t = s[i]!.trim();
    if (!t) { i++; continue; }
    const b = /^(#{1,3})\s+(.*)$/.exec(t);
    if (b) {
      const d = b[1]!.length;
      const sinif = d === 1 ? "mt-2 text-2xl font-semibold tracking-tight" : d === 2 ? "mt-8 text-lg font-semibold" : "mt-5 text-base font-semibold";
      out.push(`<h${d + 1} class="${sinif}">${satirIci(b[2]!)}</h${d + 1}>`);
      i++; continue;
    }
    if (t.startsWith("|")) {
      const satirlar: string[] = [];
      while (i < s.length && s[i]!.trim().startsWith("|")) satirlar.push(s[i++]!.trim());
      const [baslik, , ...govde] = satirlar;
      out.push(
        `<div class="mt-3 overflow-x-auto"><table class="w-full text-sm"><thead><tr>${HUCRE(baslik ?? "").map((c) => `<th scope="col" class="border-b border-border px-2 py-1.5 text-left font-medium">${satirIci(c)}</th>`).join("")}</tr></thead>` +
        `<tbody>${govde.map((r) => `<tr>${HUCRE(r).map((c) => `<td class="border-b border-border px-2 py-1.5 align-top">${satirIci(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
      );
      continue;
    }
    const liste = /^(?:[-*]|\d+\.)\s+/;
    if (liste.test(t)) {
      const sirali = /^\d+\./.test(t);
      const oge: string[] = [];
      while (i < s.length && liste.test(s[i]!.trim()) && /^\d+\./.test(s[i]!.trim()) === sirali) oge.push(s[i++]!.trim().replace(liste, ""));
      const etiket = sirali ? "ol" : "ul";
      out.push(`<${etiket} class="mt-2 space-y-1 pl-5 ${sirali ? "list-decimal" : "list-disc"}">${oge.map((o) => `<li>${satirIci(o)}</li>`).join("")}</${etiket}>`);
      continue;
    }
    const par: string[] = [];
    while (i < s.length && s[i]!.trim() && !/^(#{1,3}\s|\||[-*]\s|\d+\.\s)/.test(s[i]!.trim())) par.push(s[i++]!.trim());
    out.push(`<p class="mt-3">${par.map(satirIci).join("<br>")}</p>`);
  }
  return out.join("\n");
}
