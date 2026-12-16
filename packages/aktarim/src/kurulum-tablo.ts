// KR-2: Kurulum tablosu (tek tabloda daire + malik/kiracı + arsa payı + açılış bakiyesi) için SAF doğrulama.
// DB yok, yan etki yok. Hem istemci (hücre çıkışı) hem sunucu (siteKurV2 öncesi) aynı fonksiyonu çağırır.
// Para: kuruş Int (Float yasak). m² yüzde-bir hassasiyette tamsayı olarak okunur (kuruş gibi), Daire.m2 tam sayıya yarım-yukarı yuvarlanır.
import { arsaPayiAyristir, bosMu, metin, norm, paraAyristir, tamsayiAyristir, telefonNormalle } from "./ayristir";
import { turOku, type BolumTuruDeger } from "./dogrula";
import { blokAnahtar, noAnahtar } from "./onizle";

export const KURULUM_TABLO_LIMIT = { satir: 2000, daire: 1000, blok: 26 } as const;

export type Hucre = string | number | null | undefined;
export type AidatKurali = "SABIT" | "ARSA_PAYI" | "M2" | "SONRA";

export type KurulumSutun =
  | "blok" | "no" | "tur" | "kat" | "m2" | "pay" | "malikAd" | "malikTel" | "kiraciAd" | "kiraciTel"
  | "malikAcilis" | "malikBA" | "kiraciAcilis" | "kiraciBA" | "aidatIstisna" | "genel";

/** Tablonun bir satırı: hepsi ham metin (kullanıcının yazdığı gibi). "ÖRNEK" satırlar ornek:true ile işaretlenir ve kurulumda atlanır. */
export interface KurulumSatiri {
  blok: Hucre; no: Hucre; tur?: Hucre; kat?: Hucre; m2?: Hucre; pay?: Hucre;
  malikAd?: Hucre; malikTel?: Hucre; kiraciAd?: Hucre; kiraciTel?: Hucre;
  /** "1.250,00" | "1.250,00 B" | "1.250,00 (A)"; yön ayrı sütundaysa malikBA ("B" | "A") */
  malikAcilis?: Hucre; malikBA?: Hucre; kiraciAcilis?: Hucre; kiraciBA?: Hucre;
  aidatIstisna?: Hucre;
  ornek?: boolean;
}

export interface KurulumTablo {
  satirlar: KurulumSatiri[];
  /** Arsa payı paydası (ör. 12000). Boşsa pay toplamı kullanılır (uyarıyla). */
  payda?: Hucre;
  aidatKurali?: AidatKurali;
  /** Adım 1 blok adları; verilirse satırdaki blok bunlardan biri olmalıdır. */
  blokAdlari?: string[];
}

/** satir = tablo.satirlar dizisindeki 0 tabanlı indeks (ÖRNEK satırlar dahil); -1 = tablo geneli. */
export interface HucreHata {
  satir: number; sutun: KurulumSutun; mesaj: string;
  oneri?: string;
  /** "1/48" kesri için tek tıkla düzeltme: pay=1, payda=48 */
  duzelt?: { pay: number; payda: number };
}

export interface Devir { kurus: number; yon: "B" | "A" }

export interface HazirSatir {
  indeks: number;
  blok: string; no: string;
  /** "A-3" (blok adının son "Blok" kelimesi atılır); cari adı ve listelerde kullanılır */
  kod: string;
  tur: BolumTuruDeger;
  kat: string | null;
  /** Daire.m2 (tam sayı, yarım-yukarı); girilmediyse 0 */
  m2: number;
  /** m² yüzde-bir hassasiyette (8550 = 85,50); girilmediyse null */
  m2Yuzde: number | null;
  pay: number | null;
  malik: { ad: string; telefon: string | null } | null;
  kiraci: { ad: string; telefon: string | null } | null;
  malikDevir: Devir | null;
  kiraciDevir: Devir | null;
  aidatIstisnaKurus: number | null;
}

export interface PaySaglik {
  toplam: number;
  payda: number | null;
  fark: number; // payda - toplam (pozitif = eksik)
  durum: "ESIT" | "EKSIK" | "FAZLA" | "YOK";
}

export interface TabloSonuc {
  hatalar: HucreHata[];
  uyarilar: HucreHata[];
  /** Hata YOKSA kurulacak satırlar (ÖRNEK ve boş satırlar hariç); hata varsa da geçerli olanlar dolu gelir ama kurulum reddedilir. */
  satirlar: HazirSatir[];
  paySaglik: PaySaglik;
  eksikPayDaireler: string[];
  eksikM2Daireler: string[];
  malikBilgisizDaireler: string[];
  devir: { borcKurus: number; alacakKurus: number; borcSatir: number; alacakSatir: number };
  ornekAtlanan: number;
  bosAtlanan: number;
  /** aynı (ad + telefon) kişi birden çok dairede: { ad, daireler } */
  ayniKisiler: { ad: string; daireler: string[] }[];
  blokSayisi: number;
  /** kurulacak payda: tablo.payda varsa o, yoksa pay toplamı (pay yoksa null) */
  payda: number | null;
  gecerli: boolean;
}

const BOLUM_SUTUNLARI: KurulumSutun[] = ["tur", "kat", "m2", "pay", "malikAd", "malikTel", "kiraciAd", "kiraciTel", "malikAcilis", "malikBA", "kiraciAcilis", "kiraciBA", "aidatIstisna"];

/** "A Blok" + "3" → "A-3"; "Ana Bina" + "1" → "Ana Bina-1". */
export function daireKodu(blok: string, no: string): string {
  const b = blok.trim().replace(/\s+blok$/i, "").trim();
  return `${b}-${no.trim()}`;
}

function m2Oku(ham: string): { ok: true; yuzde: number } | { ok: false; mesaj: string; oneri?: string } {
  const birimli = ham.match(/^(.*?)\s*(m2|m²|mt2|metrekare|m\^2)\s*$/i);
  if (birimli && birimli[1]!.trim() !== "") {
    return { ok: false, mesaj: `m² alanına yalnız sayı yazın (birim yazmayın): '${ham}'`, oneri: birimli[1]!.trim() };
  }
  const p = paraAyristir(ham);
  if (!p.ok || p.yon !== null) return { ok: false, mesaj: `m² sayı olmalı: '${ham}'` };
  if (p.isaret === -1 || p.kurus <= 0) return { ok: false, mesaj: "m² sıfırdan büyük olmalı" };
  if (p.kurus > 10_000_000) return { ok: false, mesaj: `m² çok büyük görünüyor: '${ham}'` };
  return { ok: true, yuzde: p.kurus };
}

function katOku(ham: string): { ok: true; deger: string } | { ok: false; mesaj: string } {
  const n = norm(ham);
  if (n === "zemin" || n === "giris") return { ok: true, deger: "Zemin" };
  if (/^-?\d{1,3}$/.test(ham.trim())) return { ok: true, deger: String(Number(ham.trim())) };
  return { ok: false, mesaj: `Kat bir sayı ya da "Zemin" olmalı: '${ham}'` };
}

function yonOku(h: string): "B" | "A" | null {
  const n = norm(h);
  if (["b", "borc"].includes(n)) return "B";
  if (["a", "alacak"].includes(n)) return "A";
  return null;
}

/**
 * Açılış (devir) bakiyesi hücresi. "1.250,00 B" | "1.250,00 (A)" | tutar + ayrı B/A sütunu.
 * Yön hiç yoksa Borç sayılır (uyarı verilir). Negatif tutar hatadır ("alacak için A seçin"). 0 = bakiye yok.
 */
function devirOku(tutarHam: string, yonHam: string): { ok: true; devir: Devir | null; yonVarsayildi: boolean } | { ok: false; mesaj: string } {
  if (tutarHam === "") return { ok: true, devir: null, yonVarsayildi: false };
  const p = paraAyristir(tutarHam);
  if (!p.ok) return { ok: false, mesaj: p.neden === "sayı değil" ? `Tutar sayı olmalı: '${tutarHam}'` : `Tutar geçersiz (${p.neden}): '${tutarHam}'` };
  if (p.isaret === -1) return { ok: false, mesaj: "Tutar negatif olamaz; alacak için A seçin" };
  let sutunYon: "B" | "A" | null = null;
  if (yonHam !== "") {
    sutunYon = yonOku(yonHam);
    if (!sutunYon) return { ok: false, mesaj: `Yön B (borç) ya da A (alacak) olmalı: '${yonHam}'` };
  }
  if (p.yon && sutunYon && p.yon !== sutunYon) return { ok: false, mesaj: `Tutardaki yön (${p.yon}) ile B/A sütunu (${sutunYon}) çakışıyor` };
  if (p.kurus === 0) return { ok: true, devir: null, yonVarsayildi: false };
  const yon = p.yon ?? sutunYon;
  return { ok: true, devir: { kurus: p.kurus, yon: yon ?? "B" }, yonVarsayildi: yon === null };
}

const kisaMetin = (h: Hucre) => (bosMu(h) ? "" : metin(h));

/**
 * Kurulum tablosunu doğrular. Hücre bazlı hata (engelleyici) ve uyarı listesi, hazır satırlar ve özetler döner.
 * - ÖRNEK satırlar ve tamamen boş satırlar atlanır. TCKN/kimlik alanı varsa yok sayılır (uyarı).
 * - Pay toplamı ≠ payda yalnız UYARIDIR (engel değil). Aidat kuralı ARSA_PAYI/M2 iken eksik pay/m² HATADIR.
 */
export function tabloDogrula(tablo: KurulumTablo): TabloSonuc {
  const hatalar: HucreHata[] = [];
  const uyarilar: HucreHata[] = [];
  const hata = (satir: number, sutun: KurulumSutun, mesaj: string, ek: Partial<HucreHata> = {}) => hatalar.push({ satir, sutun, mesaj, ...ek });
  const uyari = (satir: number, sutun: KurulumSutun, mesaj: string) => uyarilar.push({ satir, sutun, mesaj });

  const sonuc: TabloSonuc = {
    hatalar, uyarilar, satirlar: [], paySaglik: { toplam: 0, payda: null, fark: 0, durum: "YOK" },
    eksikPayDaireler: [], eksikM2Daireler: [], malikBilgisizDaireler: [],
    devir: { borcKurus: 0, alacakKurus: 0, borcSatir: 0, alacakSatir: 0 },
    ornekAtlanan: 0, bosAtlanan: 0, ayniKisiler: [], blokSayisi: 0, payda: null, gecerli: false,
  };

  const girdi = Array.isArray(tablo?.satirlar) ? tablo.satirlar : [];
  if (girdi.length > KURULUM_TABLO_LIMIT.satir) {
    hata(-1, "genel", `Tablo en fazla ${KURULUM_TABLO_LIMIT.satir} satır olabilir (şu an ${girdi.length}).`);
    return sonuc;
  }
  const kural: AidatKurali | undefined = tablo.aidatKurali;
  const izinliBloklar = Array.isArray(tablo.blokAdlari) && tablo.blokAdlari.length ? new Set(tablo.blokAdlari.map(blokAnahtar)) : null;

  // Payda (tablo geneli)
  let paydaGirilen: number | null = null;
  if (!bosMu(tablo.payda)) {
    const t = tamsayiAyristir(tablo.payda);
    if (!t.ok || t.deger <= 0) hata(-1, "genel", `Arsa payı paydası sıfırdan büyük bir tam sayı olmalı: '${metin(tablo.payda)}'`);
    else paydaGirilen = t.deger;
  }

  const gorulen = new Map<string, number>(); // (blok|no) → ilk indeks
  const bloklar = new Set<string>();
  const kisiAnahtar = new Map<string, { ad: string; daireler: string[] }>();
  let tcUyarildi = false;

  girdi.forEach((ham, i) => {
    if (!ham || typeof ham !== "object") { sonuc.bosAtlanan++; return; }
    if (ham.ornek === true) { sonuc.ornekAtlanan++; return; }
    if (!tcUyarildi && Object.keys(ham).some((k) => /^tc/i.test(k) || /kimlik|tckn/i.test(k))) {
      tcUyarildi = true;
      uyari(-1, "genel", "TC kimlik numarası sütunu alınmaz ve yok sayıldı (kişisel veri minimizasyonu).");
    }
    const blokHam = kisaMetin(ham.blok), noHam = kisaMetin(ham.no);
    if (blokHam === "" && noHam === "" && BOLUM_SUTUNLARI.every((s) => kisaMetin(ham[s as keyof KurulumSatiri] as Hucre) === "")) { sonuc.bosAtlanan++; return; }

    const baslangicHata = hatalar.length;
    // --- blok / no
    if (blokHam === "") hata(i, "blok", "Blok seçin (tek binaysa 'Ana Bina').");
    else if (izinliBloklar && !izinliBloklar.has(blokAnahtar(blokHam))) hata(i, "blok", `'${blokHam}' Adım 1'deki bloklar arasında yok.`);
    if (noHam === "") hata(i, "no", "Daire/bölüm numarası boş olamaz.");
    else if (noHam.length > 12) hata(i, "no", "Numara en fazla 12 karakter olabilir.");
    if (blokHam && noHam) {
      const anahtar = `${blokAnahtar(blokHam)}|${noAnahtar(noHam)}`;
      const ilk = gorulen.get(anahtar);
      if (ilk !== undefined) hata(i, "no", `${daireKodu(blokHam, noHam)} tekrar ediyor (${ilk + 1}. satırla aynı).`);
      else gorulen.set(anahtar, i);
      bloklar.add(blokAnahtar(blokHam));
    }
    const kod = blokHam && noHam ? daireKodu(blokHam, noHam) : `${i + 1}. satır`;

    // --- tür
    let tur: BolumTuruDeger = "KONUT";
    const turHam = kisaMetin(ham.tur);
    if (turHam !== "") {
      const t = turOku(turHam);
      if (!t) hata(i, "tur", `Tür Konut / İşyeri / Depo / Otopark / Diğer olmalı: '${turHam}'`);
      else tur = t;
    }
    // --- kat
    let kat: string | null = null;
    const katHam = kisaMetin(ham.kat);
    if (katHam !== "") {
      const k = katOku(katHam);
      if (!k.ok) hata(i, "kat", k.mesaj); else kat = k.deger;
    }
    // --- m²
    let m2Yuzde: number | null = null;
    const m2Ham = kisaMetin(ham.m2);
    if (m2Ham !== "") {
      const r = m2Oku(m2Ham);
      if (!r.ok) hata(i, "m2", r.mesaj, r.oneri ? { oneri: r.oneri } : {});
      else {
        m2Yuzde = r.yuzde;
        if (r.yuzde % 100 !== 0) uyari(i, "m2", `m² tam sayıya yuvarlanarak kaydedilir (${m2Ham} → ${Math.floor((r.yuzde + 50) / 100)}).`);
      }
    }
    // --- arsa payı
    let pay: number | null = null;
    const payHam = kisaMetin(ham.pay);
    if (payHam !== "") {
      const r = arsaPayiAyristir(payHam);
      if (r.ok) pay = r.pay;
      else if (r.oneri) {
        const k = payHam.match(/^(\d+)\s*\/\s*(\d+)$/);
        hata(i, "pay", `Arsa payı kesir olarak yazılmış: '${payHam}'. Pay ve paydayı ayrı girin.`, k ? { oneri: `pay ${k[1]}, payda ${k[2]}`, duzelt: { pay: Number(k[1]), payda: Number(k[2]) } } : {});
      } else hata(i, "pay", r.neden === "sıfırdan büyük olmalı" ? "Arsa payı sıfırdan büyük olmalı." : `Arsa payı tam sayı olmalı: '${payHam}'`);
    }
    // --- kişiler
    const malikAd = kisaMetin(ham.malikAd), kiraciAd = kisaMetin(ham.kiraciAd);
    const telOku = (sutun: "malikTel" | "kiraciTel", ad: string, rol: string): string | null => {
      const h = kisaMetin(ham[sutun]);
      if (h === "") return null;
      if (ad === "") { hata(i, sutun, `${rol} telefonu var ama ${rol.toLocaleLowerCase("tr")} adı yok.`); return null; }
      const t = telefonNormalle(h);
      if (!t.gecerli) uyari(i, sutun, `Telefon 10 haneli olmalı (şu an ${t.deger.length} hane): '${h}'`);
      return t.deger === "" ? null : t.deger;
    };
    if (malikAd.length > 80) hata(i, "malikAd", "Ad soyad en fazla 80 karakter olabilir.");
    if (kiraciAd.length > 80) hata(i, "kiraciAd", "Ad soyad en fazla 80 karakter olabilir.");
    const malikTel = telOku("malikTel", malikAd, "Malik");
    const kiraciTel = telOku("kiraciTel", kiraciAd, "Kiracı");
    if (malikAd === "") { sonuc.malikBilgisizDaireler.push(kod); uyari(i, "malikAd", "Malik bilgisi girilmedi."); }

    // --- açılış bakiyeleri
    const devirIsle = (sutun: "malikAcilis" | "kiraciAcilis", yonSutun: "malikBA" | "kiraciBA", adVar: boolean): Devir | null => {
      const t = kisaMetin(ham[sutun]);
      const y = kisaMetin(ham[yonSutun]);
      if (t === "") { if (y !== "") uyari(i, yonSutun, "B/A yazılmış ama tutar boş; yok sayıldı."); return null; }
      const r = devirOku(t, y);
      if (!r.ok) { hata(i, sutun, r.mesaj); return null; }
      if (r.devir && !adVar) { hata(i, sutun, "Kiracı açılış bakiyesi için kiracı adı gerekli."); return null; }
      if (r.devir && r.yonVarsayildi) uyari(i, sutun, "Yön (B/A) yazılmadı; Borç (B) sayıldı.");
      return r.devir;
    };
    // malik adı boşken de bakiye girilebilir: "Malik bilgisi girilmedi" carisine yazılır (daire borcu bilinir, malik sonra eklenir).
    const malikDevir = devirIsle("malikAcilis", "malikBA", true);
    const kiraciDevir = devirIsle("kiraciAcilis", "kiraciBA", kiraciAd !== "");

    // --- aidat istisnası
    let aidatIstisnaKurus: number | null = null;
    const istHam = kisaMetin(ham.aidatIstisna);
    if (istHam !== "") {
      const p = paraAyristir(istHam);
      if (!p.ok) hata(i, "aidatIstisna", `Aidat tutarı sayı olmalı: '${istHam}'`);
      else if (p.isaret === -1 || p.yon || p.kurus <= 0) hata(i, "aidatIstisna", "Aidat istisnası sıfırdan büyük bir tutar olmalı.");
      else if (kural && kural !== "SABIT") hata(i, "aidatIstisna", "Daireye özel aidat yalnız 'Sabit tutar' kuralında kullanılabilir.");
      else aidatIstisnaKurus = p.kurus;
    }

    // --- kural gereği zorunlu alanlar
    if (pay === null && payHam === "") sonuc.eksikPayDaireler.push(kod);
    if (m2Yuzde === null && m2Ham === "") sonuc.eksikM2Daireler.push(kod);
    if (kural === "ARSA_PAYI" && pay === null && payHam === "") hata(i, "pay", "Arsa payına göre aidat için arsa payı gerekli.");
    if (kural === "M2" && m2Yuzde === null && m2Ham === "") hata(i, "m2", "m²'ye göre aidat için m² gerekli.");

    // --- aynı kişi (ad + geçerli telefon) birden çok dairede
    for (const [ad, tel] of [[malikAd, malikTel], [kiraciAd, kiraciTel]] as const) {
      if (!ad || !tel || tel.length !== 10) continue;
      const key = `${norm(ad)}|${tel}`;
      const k = kisiAnahtar.get(key) ?? { ad, daireler: [] };
      if (!k.daireler.includes(kod)) k.daireler.push(kod);
      kisiAnahtar.set(key, k);
    }

    if (hatalar.length === baslangicHata && blokHam && noHam) {
      sonuc.satirlar.push({
        indeks: i, blok: blokHam, no: noHam, kod, tur, kat,
        m2: m2Yuzde === null ? 0 : Math.floor((m2Yuzde + 50) / 100), m2Yuzde, pay,
        malik: malikAd ? { ad: malikAd, telefon: malikTel } : null,
        kiraci: kiraciAd ? { ad: kiraciAd, telefon: kiraciTel } : null,
        malikDevir, kiraciDevir, aidatIstisnaKurus,
      });
    }
  });

  // --- tablo geneli
  const dolu = sonuc.satirlar.length + new Set(hatalar.filter((h) => h.satir >= 0).map((h) => h.satir)).size;
  if (dolu === 0 && !hatalar.some((h) => h.satir === -1)) hata(-1, "genel", "En az 1 bağımsız bölüm girilmeli (ÖRNEK satırlar sayılmaz).");
  if (dolu > KURULUM_TABLO_LIMIT.daire) hata(-1, "genel", `En fazla ${KURULUM_TABLO_LIMIT.daire} bağımsız bölüm kurulabilir (şu an ${dolu}).`);
  sonuc.blokSayisi = bloklar.size;
  if (bloklar.size > KURULUM_TABLO_LIMIT.blok) hata(-1, "genel", `En fazla ${KURULUM_TABLO_LIMIT.blok} blok olabilir (şu an ${bloklar.size}).`);

  for (const s of sonuc.satirlar) {
    for (const d of [s.malikDevir, s.kiraciDevir]) {
      if (!d) continue;
      if (d.yon === "B") { sonuc.devir.borcKurus += d.kurus; sonuc.devir.borcSatir++; } else { sonuc.devir.alacakKurus += d.kurus; sonuc.devir.alacakSatir++; }
    }
  }
  for (const k of kisiAnahtar.values()) if (k.daireler.length > 1) sonuc.ayniKisiler.push(k);
  if (sonuc.ayniKisiler.length) uyari(-1, "genel", `${sonuc.ayniKisiler.length} kişi birden çok dairede (ad + telefon aynı); tek kişi kaydı olarak birleştirilir.`);

  // Pay toplamı / payda (UYARI; engel değil)
  const toplam = sonuc.satirlar.reduce((t, s) => t + (s.pay ?? 0), 0);
  sonuc.payda = paydaGirilen ?? (toplam > 0 ? toplam : null);
  if (toplam > 0 || paydaGirilen !== null) {
    const payda = paydaGirilen;
    const fark = payda === null ? 0 : payda - toplam;
    sonuc.paySaglik = { toplam, payda, fark, durum: payda === null ? "YOK" : fark === 0 ? "ESIT" : fark > 0 ? "EKSIK" : "FAZLA" };
    if (payda === null) uyari(-1, "genel", `Arsa payı paydası girilmedi; pay toplamı (${toplam}) payda olarak kullanılır.`);
    else if (fark > 0) uyari(-1, "genel", `Pay toplamı ${toplam} / ${payda}: ${fark} eksik. Kurulumu engellemez; yazım eksiği olabilir, kontrol edin.`);
    else if (fark < 0) uyari(-1, "genel", `Pay toplamı ${toplam} / ${payda}: ${-fark} fazla. Kurulumu engellemez; kontrol edin.`);
    if (payda !== null) {
      for (const s of sonuc.satirlar) if (s.pay !== null && s.pay > payda) {
        hata(s.indeks, "pay", `Arsa payı (${s.pay}) paydadan (${payda}) büyük olamaz.`);
      }
    }
  }
  sonuc.gecerli = hatalar.length === 0;
  return sonuc;
}
