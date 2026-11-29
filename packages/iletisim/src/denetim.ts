// Yasaklı ifade denetimi (spec K7; docs/hukuk/hatirlatma-incelemesi.md §1.9). Borç bildirimi ihtar/tehdit/reklam niteliği taşımamalı.
export interface IfadeUyarisi {
  tur: "HUKUKI" | "REKLAM";
  /** Metinde bulunan ifade. */
  ifade: string;
  neden: string;
}
export interface IfadeDenetimi {
  temiz: boolean;
  uyarilar: IfadeUyarisi[];
}

const L = "(?<![\\p{L}\\p{N}])"; // Unicode sözcük başı (Türkçe harfler için \\b yetersiz)
/** İ/I/ı -> i ve küçük harf: "İhtar", "IHTAR", "ihtar" aynı eşleşir (Türkçe i/ı ayrımı denetimde önemsizdir). */
const norm = (s: string): string => s.replace(/[İIı]/g, "i").toLowerCase();
const kok = (sozcuk: string, sonek = "[\\p{L}]*") => new RegExp(`${L}${norm(sozcuk).replace(/\s+/g, "\\s+")}${sonek}`, "gu");
const KURALLAR: { tur: IfadeUyarisi["tur"]; re: RegExp; neden: string }[] = [
  { tur: "HUKUKI", re: kok("icra"), neden: "İcra çağrışımı: bilgilendirme mesajı ihtar/tehdit niteliği taşımamalı." },
  { tur: "HUKUKI", re: kok("haciz"), neden: "Haciz çağrışımı." },
  { tur: "HUKUKI", re: kok("ihtar"), neden: "İhtar ayrı şablondur (noter/ihtarname); bu mesaj ihtar değildir." },
  { tur: "HUKUKI", re: kok("dava"), neden: "Dava çağrışımı." },
  { tur: "HUKUKI", re: kok("yasal yol"), neden: "'Yasal yollara' tehdit çağrışımı." },
  { tur: "HUKUKI", re: kok("hukuki işlem"), neden: "'Hukuki işlem' tehdit çağrışımı." },
  { tur: "HUKUKI", re: kok("son uyarı"), neden: "'Son uyarı' baskı dili." },
  { tur: "HUKUKI", re: kok("derhal", ""), neden: "Bağlayıcı/baskı süresi; 'rica ederiz' ve öneri tarihi kullanın." },
  { tur: "HUKUKI", re: kok("tahsil"), neden: "'Tahsil' hukuki takip çağrışımı." },
  { tur: "HUKUKI", re: kok("ilan"), neden: "İlan/pano: ortak alanda paylaşım KVKK ölçülülük ilkesine aykırı olabilir." },
  { tur: "HUKUKI", re: kok("pano"), neden: "Pano/ortak alan paylaşımı KVKK riski." },
  { tur: "REKLAM", re: kok("kampanya"), neden: "Reklam/tanıtım içeriği ticari ileti sayılabilir (6563)." },
  { tur: "REKLAM", re: kok("indirim"), neden: "Reklam/tanıtım içeriği." },
  { tur: "REKLAM", re: kok("tanıtım"), neden: "Reklam/tanıtım içeriği." },
  { tur: "REKLAM", re: kok("reklam"), neden: "Reklam içeriği." },
  { tur: "REKLAM", re: kok("sitezeka", ""), neden: "Ürün adı/tanıtımı mesaj gövdesine girmemeli." },
  { tur: "REKLAM", re: /(?<![\p{L}\p{N}])(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|cutt\.ly|is\.gd)\/\S*/gu, neden: "Link kısaltıcı kullanılamaz (yanlış yönlendirme/oltalama riski)." },
];

export function yasakliIfadeDenetimi(metin: string): IfadeDenetimi {
  const uyarilar: IfadeUyarisi[] = [];
  const gorulen = new Set<string>();
  const normMetin = norm(metin); // uzunluğu korur (tek karakter -> tek karakter)
  for (const k of KURALLAR) {
    for (const m of normMetin.matchAll(k.re)) {
      const ifade = metin.slice(m.index!, m.index! + m[0].length).toLocaleLowerCase("tr");
      const anahtar = `${k.tur}|${ifade}`;
      if (gorulen.has(anahtar)) continue;
      gorulen.add(anahtar);
      uyarilar.push({ tur: k.tur, ifade: metin.slice(m.index!, m.index! + m[0].length), neden: k.neden });
    }
  }
  return { temiz: uyarilar.length === 0, uyarilar };
}
