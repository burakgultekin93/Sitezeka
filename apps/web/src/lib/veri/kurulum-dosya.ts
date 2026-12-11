// KR-2: "Excel dosyasından doldur" çekirdeği. Dosyayı mevcut aktarım hattıyla (dosyaOku + sutunTahmin + daireCoz) okur ve
// KURULUM TABLOSU SATIRLARINA çevirir. Site KURMAZ, veritabanına YAZMAZ, dosyayı SAKLAMAZ. Hücre hatalarını tablo doğrulayıcısı (tabloDogrula) gösterir.
import { baslikSatiriTahmin, daireAnahtar, daireCoz, eslemeSozlugu, norm, rolOku, sutunTahmin, blokAnahtar, blokAdiYap, bosMu, metin, type SutunTahmini } from "../../../../../packages/aktarim/src/index";
import { dosyaOku } from "@/lib/veri/aktarim";
import type { KurulumSatiri } from "@/lib/veri/kurulum-v2-tipler";

export interface DosyaDoldurSecenek {
  /** Adım 1 blok adları; tek blok varsa "3" gibi blok belirtmeyen daire no'ları bu bloğa yazılır */
  blokAdlari?: string[];
  /** 0 tabanlı sayfa */
  sayfa?: number;
}

export interface DosyaDoldurSonuc {
  /** Tabloya doldurulacak satırlar (ham metin; doğrulama tablodadır) */
  satirlar: KurulumSatiri[];
  /** Dosyada açık "Payda" sütunu varsa ilk değer; yoksa undefined (tablo pay toplamını kullanır) */
  payda?: string;
  uyarilar: string[];
  /** Tabloya alınamayan satırlar ("Satır N: ...") — daire no okunamadı gibi */
  hatalar: string[];
  sayfalar: string[];
  basliklar: string[];
  baslikSatiri: number;
  /** TCKN gibi alınmayan sütunlar */
  yoksayilanSutunlar: string[];
  /** kurulum tablosuna eşlenmeyen (kat gibi) bilgi notu */
  ozet: string;
}

const TUR_ETIKET: Record<string, string> = { konut: "Konut", isyeri: "İşyeri", depo: "Depo", otopark: "Otopark", diger: "Diğer" };

export async function dosyaDoldurCekirdek(dosya: Buffer, dosyaAdi: string, secenek: DosyaDoldurSecenek = {}): Promise<DosyaDoldurSonuc> {
  const okunan = await dosyaOku(dosya, dosyaAdi); // boyut/biçim hataları FinansHatasi (Türkçe) olarak çıkar
  const sayfa = okunan.sayfalar[secenek.sayfa ?? 0];
  if (!sayfa) throw new Error("Seçilen sayfa dosyada yok.");
  const tum = sayfa.satirlar;
  const bs = baslikSatiriTahmin(tum, "DAIRE_MALIK");
  const basliklar = (tum[bs] ?? []).map((x) => (x === null || x === undefined ? "" : String(x).trim()));
  const tahmin: SutunTahmini = sutunTahmin(basliklar, "DAIRE_MALIK");
  const esleme = eslemeSozlugu(tahmin);
  const devirEsleme = eslemeSozlugu(sutunTahmin(basliklar, "DEVIR"));
  const uyarilar = [...tahmin.uyarilar];
  const hatalar: string[] = [];
  if (esleme.daire === undefined) hatalar.push("Daire numarası sütunu bulunamadı (Daire No, Kapı No, No gibi bir başlık gerekir).");

  const blokAdlari = secenek.blokAdlari ?? [];
  const hucre = (satir: unknown[], alan: string) => (esleme[alan] === undefined ? "" : metin(satir[esleme[alan]!]));
  const devirHucre = (satir: unknown[], alan: string) => (devirEsleme[alan] === undefined ? "" : metin(satir[devirEsleme[alan]!]));
  const bakiyeVar = devirEsleme.bakiye !== undefined && devirEsleme.bakiye !== esleme.telefon;

  const satirlar: KurulumSatiri[] = [];
  const anahtarSatir = new Map<string, { s: KurulumSatiri; rolSatiri: boolean }>();
  let atlanan = 0;
  if (esleme.daire !== undefined) {
    for (let i = bs + 1; i < tum.length; i++) {
      const satir = tum[i] ?? [];
      if (!satir.some((h) => !bosMu(h))) continue;
      const no = i + 1;
      const c = daireCoz(hucre(satir, "daire"), hucre(satir, "blok"), blokAdlari);
      if ("hata" in c) { hatalar.push(`Satır ${no}: ${c.hata}`); atlanan++; continue; }
      if (c.no.trim() === "") { hatalar.push(`Satır ${no}: Daire numarası boş`); atlanan++; continue; }
      const blokEsle = blokAdlari.find((b) => blokAnahtar(b) === blokAnahtar(c.blok));
      const blok = blokEsle ?? blokAdiYap(c.blok);
      const anahtar = daireAnahtar(blok, c.no);

      const adSoyad = hucre(satir, "adSoyad");
      const rolHam = hucre(satir, "rol");
      const rolSatiri = !!adSoyad && esleme.rol !== undefined;
      const rol = rolSatiri ? (rolHam ? rolOku(rolHam) : "MALIK") : "MALIK";
      if (rolSatiri && !rol) { hatalar.push(`Satır ${no}: Durumu malik/kiracı olmalı: '${rolHam}'`); atlanan++; continue; }

      // Yönetimcell biçimi: malik ve kiracı AYRI satırlarsa tek daire satırında birleşir; aksi hâlde yeni satır (tekrar tabloda hata olarak görünür)
      const var_ = anahtarSatir.get(anahtar);
      let hedef: KurulumSatiri;
      if (var_ && var_.rolSatiri && rolSatiri) hedef = var_.s;
      else {
        hedef = { blok, no: c.no.trim() };
        satirlar.push(hedef);
        anahtarSatir.set(anahtar, { s: hedef, rolSatiri });
        const turHam = hucre(satir, "tur");
        if (turHam) hedef.tur = TUR_ETIKET[norm(turHam)] ?? turHam; // tanınmayan tür tabloda hata olarak görünür
        const m2 = hucre(satir, "m2"); if (m2) hedef.m2 = m2;
        const pay = hucre(satir, "arsaPayi"); if (pay) hedef.pay = pay;
      }
      const tel = hucre(satir, "telefon");
      if (rolSatiri) {
        if (rol === "KIRACI") { hedef.kiraciAd ||= adSoyad; if (tel) hedef.kiraciTel ||= tel; } else { hedef.malikAd ||= adSoyad; if (tel) hedef.malikTel ||= tel; }
      } else {
        const malik = hucre(satir, "malikAdi") || adSoyad, kiraci = hucre(satir, "kiraciAdi");
        if (malik) { hedef.malikAd = malik; if (tel) hedef.malikTel = tel; }
        if (kiraci) { hedef.kiraciAd = kiraci; if (tel && !malik) hedef.kiraciTel = tel; }
      }
      if (bakiyeVar) {
        const t = devirHucre(satir, "bakiye");
        if (t) {
          const y = devirHucre(satir, "yon");
          if (rol === "KIRACI" && rolSatiri) { hedef.kiraciAcilis = t; if (y) hedef.kiraciBA = y; } else { hedef.malikAcilis = t; if (y) hedef.malikBA = y; }
        }
      }
    }
  }
  let payda: string | undefined;
  if (esleme.arsaPayiPayda !== undefined) {
    for (let i = bs + 1; i < tum.length && payda === undefined; i++) { const p = metin((tum[i] ?? [])[esleme.arsaPayiPayda]); if (p) payda = p; }
  }
  if (esleme.kisiSayisi !== undefined) uyarilar.push("'Kişi sayısı' sütunu kurulum tablosunda yok; atlandı (Daireler ekranından girilir).");
  if (!bakiyeVar) uyarilar.push("Dosyada devir/bakiye sütunu bulunamadı; açılış bakiyeleri boş bırakıldı.");
  uyarilar.push("Kat bilgisi dosyadan alınmaz; tabloda elle girilebilir.");
  const ozet = `${satirlar.length} bağımsız bölüm tabloya dolduruldu${atlanan ? `, ${atlanan} satır alınamadı` : ""}. Hiçbir kayıt oluşturulmadı; tabloyu kontrol edip Kur'a basın.`;
  return {
    satirlar, payda, uyarilar, hatalar, sayfalar: okunan.sayfalar.map((s) => s.ad), basliklar, baslikSatiri: bs + 1,
    yoksayilanSutunlar: tahmin.yoksayilan.map((y) => y.baslik), ozet,
  };
}
