import { giderEslestir } from "./gider.js";
import { benzer, normalize, tokenlar } from "./normalize.js";
import type { AcikTahakkuk, Baglam, DaireBilgi, EkstreSatiri, Oneri } from "./tipler.js";

const AYLAR = ["OCAK", "SUBAT", "MART", "NISAN", "MAYIS", "HAZIRAN", "TEMMUZ", "AGUSTOS", "EYLUL", "EKIM", "KASIM", "ARALIK"];
const KALEMLER: Array<{ kalem: string; kelimeler: string[]; etiket: string }> = [
  { kalem: "AIDAT", kelimeler: ["AIDAT"], etiket: "aidat" },
  { kalem: "YAKIT", kelimeler: ["YAKIT"], etiket: "yakıt" },
  { kalem: "DEMIRBAS", kelimeler: ["DEMIRBAS"], etiket: "demirbaş" },
  { kalem: "ELEKTRIK", kelimeler: ["ELEKTRIK"], etiket: "elektrik" },
  { kalem: "DOGALGAZ", kelimeler: ["DOGALGAZ"], etiket: "doğalgaz" },
];

export function ayAdi(ay: number): string {
  return ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"][ay - 1]!;
}

export function tl(kurus: number): string {
  const neg = kurus < 0;
  const m = Math.abs(kurus);
  const tam = String(Math.floor(m / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${neg ? "-" : ""}${tam},${String(m % 100).padStart(2, "0")} TL`;
}

/** Açıklamadaki daire kodlarını bulur: A-5, A5, A 5, "A BLOK 5", "BLOK A DAIRE 5", "1-4", "1/4", "no 4", "bölüm 4", "dükkan 4". Yalnızca bağlamda var olanlar. */
export function daireKodlariBul(aciklama: string, daireler: DaireBilgi[]): string[] {
  const n = normalize(aciklama);
  const var_ = new Set(daireler.map((d) => d.kod));
  const bulunan = new Set<string>();
  const ekle = (blok: string, no: string) => {
    const kod = `${blok}-${Number(no)}`;
    if (var_.has(kod)) bulunan.add(kod);
  };
  const desenler: RegExp[] = [
    /(?<![A-Z0-9])([A-Z])\s*-?\s*(\d{1,2})(?![0-9A-Z])/g,
    /(?<![A-Z0-9])([A-Z])\s+BLOK\s*-?\s*(?:DAIRE|NO|D)?\s*-?\s*(\d{1,2})(?![0-9])/g,
    /BLOK\s*-?\s*([A-Z])\s*-?\s*(?:DAIRE|NO|D)?\s*-?\s*(\d{1,2})(?![0-9])/g,
  ];
  for (const re of desenler) for (const m of n.matchAll(re)) ekle(m[1]!, m[2]!);

  // Sayısal blok/bölüm: "1-4", "1/4", "1 / 4" (blok 1, bölüm 4). Ham metin üzerinde; tarih/dönem/tutar parçaları (12-11-2026, 2026-11, 1.234,56) sayılmaz.
  const ham = aciklama.normalize("NFC").toUpperCase();
  for (const m of ham.matchAll(/(?<![0-9.,/:-])(\d{1,3})\s*[-/]\s*(\d{1,3})(?![0-9]|[-/.,:]\d)/g)) ekle(m[1]!.replace(/^0+(?=\d)/, ""), m[2]!);

  // Etiketli bölüm no: "no 4", "bölüm 4", "dükkan 4", "daire 4", "işyeri 4". Blok verilmediği için yalnız tek bir bölüm bu numaraya sahipse (belirsizlik yoksa) eşleşir.
  for (const m of n.matchAll(/(?<![A-Z0-9])(?:NO|NUMARA|BOLUM|BOLUMU|DUKKAN|DUKKANI|DAIRE|DAIRESI|ISYERI|ISYERI NO)\s*-?\s*(\d{1,3})(?![0-9-])/g)) {
    const adaylar = daireler.filter((d) => Number(d.no) === Number(m[1]));
    if (adaylar.length === 1) bulunan.add(adaylar[0]!.kod);
  }
  return [...bulunan];
}

interface AdSinyali { tur: "TAM" | "BASHARF" | "TEK"; kisi: string }

function adSinyali(daire: DaireBilgi, tk: string[]): AdSinyali | null {
  let en: AdSinyali | null = null;
  const sira = { TAM: 3, BASHARF: 2, TEK: 1 } as const;
  for (const k of daire.kisiler) {
    const adlar = tokenlar(k.ad);
    const soyadlar = tokenlar(k.soyad);
    const adHit = adlar.some((a) => tk.some((t) => benzer(t, a)));
    const soyHit = soyadlar.some((s) => tk.some((t) => benzer(t, s)));
    const bas = tk.some((t) => t.length === 1 && soyadlar.some((s) => s.startsWith(t)));
    const kisi = `${k.ad} ${k.soyad}`;
    let s: AdSinyali | null = null;
    if (adHit && soyHit) s = { tur: "TAM", kisi };
    else if (adHit && bas) s = { tur: "BASHARF", kisi };
    else if ((adHit || soyHit) && tk.some((t) => t.length >= 4 && [...adlar, ...soyadlar].some((x) => benzer(t, x)))) s = { tur: "TEK", kisi };
    if (s && (!en || sira[s.tur] > sira[en.tur])) en = s;
  }
  return en;
}

type TutarDurumu = "TAM" | "YAKLASIK" | "KISMI" | "UYUSMUYOR" | "BORC_YOK";

interface TutarSonucu { durum: TutarDurumu; kalem?: string; donem?: string; tek?: AcikTahakkuk }

function tutarDegerlendir(tutar: number, kalemler: AcikTahakkuk[]): TutarSonucu {
  if (kalemler.length === 0) return { durum: "BORC_YOK" };
  const sirali = [...kalemler].sort((a, b) => a.donem.localeCompare(b.donem) || a.kalem.localeCompare(b.kalem));
  const tek = sirali.find((k) => k.tutarKurus === tutar);
  if (tek) return { durum: "TAM", kalem: tek.kalem, donem: tek.donem, tek };
  // en eski borçtan başlayan toplamlar (mahsup sırası tahmini)
  let toplam = 0;
  for (let i = 0; i < sirali.length; i++) {
    toplam += sirali[i]!.tutarKurus;
    if (toplam === tutar && i > 0) return { durum: "TAM" };
  }
  // dönem bazlı toplam (aynı dönemin tüm kalemleri)
  const donemler = new Map<string, number>();
  for (const k of sirali) donemler.set(k.donem, (donemler.get(k.donem) ?? 0) + k.tutarKurus);
  if ([...donemler.values()].includes(tutar)) return { durum: "TAM" };
  // gecikme tazminatı: anapara toplamından en fazla %25 fazla
  toplam = 0;
  for (const k of sirali) {
    toplam += k.tutarKurus;
    if (tutar > toplam && tutar <= Math.floor(toplam * 1.25)) return { durum: "YAKLASIK" };
  }
  if (tutar < sirali[0]!.tutarKurus && tutar >= Math.floor(sirali[0]!.tutarKurus * 0.1)) return { durum: "KISMI" };
  return { durum: "UYUSMUYOR" };
}

interface Aday {
  daire: string;
  puan: number;
  nedenler: string[];
  kalem?: string;
  donem?: string;
  kanit: Set<"KOD" | "AD">;
}

/** Tek satır için kural tabanlı öneri; bulunamazsa null. Hiçbir şeyi değiştirmez. */
export function kuralEslestir(satir: EkstreSatiri, baglam: Baglam): Oneri | null {
  const gider = giderEslestir(satir);
  if (gider || satir.tutarKurus <= 0) return gider;

  const tk = tokenlar(satir.aciklama);
  const ayIdx = AYLAR.findIndex((a) => tk.some((t) => benzer(t, a)));
  const kalemKelimesi = KALEMLER.find((k) => k.kelimeler.some((w) => tk.some((t) => benzer(t, w))));
  const kodlar = daireKodlariBul(satir.aciklama, baglam.daireler);
  const acikBy = new Map<string, AcikTahakkuk[]>();
  for (const a of baglam.acikTahakkuklar) {
    const l = acikBy.get(a.daire) ?? [];
    l.push(a);
    acikBy.set(a.daire, l);
  }
  const adayMap = new Map<string, Aday>();
  const al = (d: string): Aday => {
    let a = adayMap.get(d);
    if (!a) { a = { daire: d, puan: 0, nedenler: [], kanit: new Set() }; adayMap.set(d, a); }
    return a;
  };

  for (const kod of kodlar) {
    const a = al(kod);
    a.puan += 60; a.kanit.add("KOD");
    a.nedenler.push(`Açıklamada daire kodu var (${kod}).`);
  }
  for (const d of baglam.daireler) {
    const ad = adSinyali(d, tk);
    if (!ad) continue;
    const a = al(d.kod);
    a.kanit.add("AD");
    if (ad.tur === "TAM") { a.puan += 40; a.nedenler.push(`Gönderen adı ${d.kod} dairesindeki kişiyle birebir uyuşuyor (${ad.kisi}).`); }
    else if (ad.tur === "BASHARF") { a.puan += 22; a.nedenler.push(`Ad ve soyad baş harfi ${d.kod} dairesindeki kişiyle uyuşuyor (${ad.kisi}); başka daire de olabilir.`); }
    else { a.puan += 10; a.nedenler.push(`Ad ya da soyadın yalnızca biri ${d.kod} dairesindeki kişiyle uyuşuyor.`); }
  }

  // Yalnızca tutar: kod ve ad yoksa borcu tam tutarla örtüşen TEK daire aranır.
  if (adayMap.size === 0) {
    const tamlar = baglam.daireler.filter((d) => tutarDegerlendir(satir.tutarKurus, acikBy.get(d.kod) ?? []).durum === "TAM");
    if (tamlar.length === 1) {
      const a = al(tamlar[0]!.kod);
      a.puan += 28;
      a.nedenler.push(`Açıklamada kimlik bilgisi yok; ${tl(satir.tutarKurus)} yalnızca ${a.daire} dairesinin açık borcuyla örtüşüyor.`);
    } else if (tamlar.length > 1) {
      return null;
    } else return null;
  }

  for (const a of adayMap.values()) {
    const acik = acikBy.get(a.daire) ?? [];
    const t = tutarDegerlendir(satir.tutarKurus, acik);
    const ayKalem = ayIdx >= 0
      ? acik.filter((k) => Number(k.donem.slice(5, 7)) === ayIdx + 1 && (!kalemKelimesi || k.kalem === kalemKelimesi.kalem))
      : [];
    if (t.durum === "TAM") {
      a.puan += 20;
      a.nedenler.push(`Tutar (${tl(satir.tutarKurus)}) açık borçla birebir aynı.`);
      if (t.tek) { a.kalem = t.tek.kalem; a.donem = t.tek.donem; }
    } else if (t.durum === "YAKLASIK") {
      a.puan += 12;
      a.nedenler.push(`Tutar açık borçtan biraz fazla (${tl(satir.tutarKurus)}); gecikme tazminatı içerebilir.`);
    } else if (t.durum === "KISMI") {
      a.puan += 4;
      a.nedenler.push(`Tutar tek dönem borcundan düşük; kısmi ödeme olabilir.`);
    } else if (t.durum === "UYUSMUYOR" && !(a.kanit.size === 0)) {
      a.puan -= 20;
      a.nedenler.push(`Dikkat: tutar (${tl(satir.tutarKurus)}) bu dairenin açık borcuyla uyuşmuyor.`);
    } else if (t.durum === "BORC_YOK") {
      a.puan -= 10;
      a.nedenler.push(`Dikkat: ${a.daire} dairesinin açık borcu görünmüyor (avans ya da fazla ödeme olabilir).`);
    }
    if (ayIdx >= 0) {
      if (ayKalem.length > 0) {
        a.puan += 10;
        a.nedenler.push(`Açıklamadaki ay (${ayAdi(ayIdx + 1)}) bu dairenin açık dönemiyle örtüşüyor.`);
        if (!a.donem) { a.donem = ayKalem[0]!.donem; a.kalem = ayKalem[0]!.kalem; }
      } else { a.puan += 3; a.nedenler.push(`Açıklamada ay bilgisi var (${ayAdi(ayIdx + 1)}).`); }
    }
    if (kalemKelimesi && acik.some((k) => k.kalem === kalemKelimesi.kalem)) {
      a.puan += 5;
      a.nedenler.push(`Açıklamada '${kalemKelimesi.etiket}' geçiyor.`);
      if (!a.kalem) a.kalem = kalemKelimesi.kalem;
    }
  }

  const sirali = [...adayMap.values()].sort((x, y) => y.puan - x.puan || x.daire.localeCompare(y.daire));
  const en = sirali[0]!;
  const ikinci = sirali[1];
  let guven = Math.max(0, Math.min(99, en.puan));
  const nedenler = [...en.nedenler];
  if (ikinci && ikinci.puan >= 30 && en.puan - ikinci.puan < 25) {
    guven = Math.min(guven, 60);
    nedenler.push(`Çelişki/belirsizlik: ${ikinci.daire} dairesi de benzer kanıta sahip; elle doğrulayın.`);
  }
  // Yalın kod (ay/kalem yok) ve tutar birebir değilse: yazım/kod hatası riski, yüksek güven verme.
  if (en.kanit.has("KOD") && ayIdx < 0 && !kalemKelimesi && !en.nedenler.some((n) => n.includes("birebir aynı"))) {
    guven = Math.min(guven, 70);
    nedenler.push("Yalnızca daire kodu var; ay/kalem ve tutar doğrulaması yok, o yüzden temkinli puan.");
  }
  // Kod ve ad farklı dairelere işaret ediyorsa asla yüksek güven verme.
  const kodVar = [...adayMap.values()].some((a) => a.kanit.has("KOD"));
  const adVar = [...adayMap.values()].some((a) => a.kanit.has("AD"));
  if (kodVar && adVar && !(en.kanit.has("KOD") && en.kanit.has("AD"))) guven = Math.min(guven, 60);
  if (guven <= 0) return null;
  return {
    tur: "TAHSILAT", daire: en.daire, kalem: en.kalem, donem: en.donem,
    guven, nedenler, kaynak: "KURAL",
  };
}
