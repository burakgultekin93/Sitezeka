// F-3 ay sonu paketi: yer tutucu doğrulayıcısı (SAF, DB yok). AI yalnız {{yer_tutucu}} içeren şablon yazar;
// sayıları sunucu doldurur. Yer tutucu dışında rakam / sayı sözcüğü içeren cümle reddedilir (temizlenir).
export const YER_TUTUCU = /\{\{\s*([A-Za-z0-9_.]+)\s*\}\}/g;

/** Hukuki hüküm / suçlama / ibra dili üretilmez (spec §8). */
const YASAKLI = /\b(ibra|ibrası|ibrasına|yeterlilik|kusur\w*|suçl\w*|ihmal\w*|usulsüz\w*|zimmet\w*)\b/i;
/** Rakamla yazılmış sayıyı sözcükle yazarak delmeyi de engeller. "bir" yaygın sözcük olduğundan dışarıda. */
const SAYI_SOZCUGU = /(?<![\p{L}])(iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz|bin|milyon|milyar|yarım)(?![\p{L}])/iu;

export interface DogrulamaSonucu {
  /** Temizlenmiş paragraflar (yalnız izinli yer tutucu ve rakamsız cümleler). */
  paragraflar: { metin: string; yerTutucular: string[] }[];
  reddedilenCumleler: { cumle: string; neden: "RAKAM" | "BILINMEYEN_YER_TUTUCU" | "SAYI_SOZCUGU" | "YASAKLI_IFADE" }[];
  bilinmeyenYerTutucular: string[];
  eksikZorunlu: string[];
  /** Eksik zorunlu yer tutucu yok, bilinmeyen yok ve en az bir paragraf kaldı. */
  gecerli: boolean;
}

export function yerTutuculariBul(metin: string): string[] {
  return [...metin.matchAll(YER_TUTUCU)].map((m) => m[1]!);
}

/** Yer tutucuları çıkarıp geriye kalan metinde rakam / sayı sözcüğü var mı? */
function yalinMetin(cumle: string): string {
  return cumle.replace(YER_TUTUCU, " ");
}

export function cumlelereBol(paragraf: string): string[] {
  return paragraf.split(/(?<=[.!?])\s+/).map((c) => c.trim()).filter(Boolean);
}

/**
 * Model çıktısını (paragraf listesi) doğrular.
 * - Bilinmeyen yer tutucu içeren cümle reddedilir.
 * - Yer tutucu dışında rakam (0-9) ya da sayı sözcüğü içeren cümle reddedilir.
 * - Zorunlu yer tutucuların hepsi temiz metinde geçmiyorsa `gecerli = false` (çağıran hazır şablona düşer).
 */
export function yerTutucuDogrula(paragraflar: string[], izinli: readonly string[], zorunlu: readonly string[] = []): DogrulamaSonucu {
  const izin = new Set(izinli);
  const reddedilen: DogrulamaSonucu["reddedilenCumleler"] = [];
  const bilinmeyen = new Set<string>();
  const temiz: DogrulamaSonucu["paragraflar"] = [];
  for (const p of paragraflar) {
    const kalan: string[] = [];
    for (const c of cumlelereBol(String(p))) {
      const yt = yerTutuculariBul(c);
      const yabanci = yt.filter((k) => !izin.has(k));
      if (yabanci.length) { yabanci.forEach((k) => bilinmeyen.add(k)); reddedilen.push({ cumle: c, neden: "BILINMEYEN_YER_TUTUCU" }); continue; }
      const yalin = yalinMetin(c);
      if (/\d/.test(yalin)) { reddedilen.push({ cumle: c, neden: "RAKAM" }); continue; }
      if (/\{\{|\}\}/.test(yalin)) { reddedilen.push({ cumle: c, neden: "BILINMEYEN_YER_TUTUCU" }); continue; } // bozuk/yarım yer tutucu
      if (SAYI_SOZCUGU.test(yalin)) { reddedilen.push({ cumle: c, neden: "SAYI_SOZCUGU" }); continue; }
      if (YASAKLI.test(yalin)) { reddedilen.push({ cumle: c, neden: "YASAKLI_IFADE" }); continue; }
      kalan.push(c);
    }
    if (kalan.length) {
      const metin = kalan.join(" ");
      temiz.push({ metin, yerTutucular: [...new Set(yerTutuculariBul(metin))] });
    }
  }
  const gecenler = new Set(temiz.flatMap((t) => t.yerTutucular));
  const eksik = zorunlu.filter((k) => !gecenler.has(k));
  return {
    paragraflar: temiz,
    reddedilenCumleler: reddedilen,
    bilinmeyenYerTutucular: [...bilinmeyen],
    eksikZorunlu: eksik,
    gecerli: eksik.length === 0 && temiz.length > 0,
  };
}

/** Yer tutucuları sunucu değerleriyle doldurur. Değeri olmayan yer tutucu varsa hata (sessizce boş bırakılmaz). */
export function yerTutucuDoldur(metin: string, degerler: Readonly<Record<string, string>>): string {
  return metin.replace(YER_TUTUCU, (_t, k: string) => {
    const v = degerler[k];
    if (v === undefined) throw new Error(`Yer tutucu değeri yok: ${k}`);
    return v;
  });
}

/** Yer tutucu önekinden dayanak (hangi rapor). */
export function dayanakAdi(anahtar: string): string {
  const on = anahtar.split(".")[0]!;
  return ({ R4: "R4 Gelir-Gider Tablosu", R5: "R5 Mizan", R9: "R9 Borçlu Listesi", TAHSILAT: "Tahsilat oranı (hesap motoru)", KONTROL: "Kapanış kontrol listesi", GIDER1: "R4 Gelir-Gider Tablosu", GIDER2: "R4 Gelir-Gider Tablosu", GIDER3: "R4 Gelir-Gider Tablosu", DONEM: "Dönem" } as Record<string, string>)[on] ?? on;
}

/** Model girdisinde/çıktısında kişisel veri deseni var mı (ONAY-05 A testi): TCKN, IBAN, telefon, e-posta, daire kodu. */
export const KISISEL_DESENLER: { ad: string; re: RegExp }[] = [
  { ad: "TCKN", re: /(?<!\d)\d{11}(?!\d)/ },
  { ad: "IBAN", re: /\bTR\s?\d{2}(?:\s?[0-9A-Za-z]{4}){3,7}/i },
  { ad: "TELEFON", re: /(?<!\d)(?:\+?90\s?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/ },
  { ad: "EPOSTA", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ },
  { ad: "DAIRE_KODU", re: /(?<![A-Za-z0-9])[A-Z]-\d{1,3}(?![A-Za-z0-9])/ },
];
export function kisiselVeriBul(metin: string): string[] {
  return KISISEL_DESENLER.filter((d) => d.re.test(metin)).map((d) => d.ad);
}
