import { MuhasebeHatasi, tarihDogrula } from "./hata";
import { CARI_ZORUNLU_HESAPLAR, KASA_HESAPLARI, hesapVarMi } from "./hesap-plani";
import type { Fis, FisSatiri, Tarih } from "./tipler";

export interface DogrulamaSecenek {
  kilitTarihi?: Tarih | null;
}

export function toplamBorc(f: Pick<Fis, "satirlar">): number {
  return f.satirlar.reduce((s, x) => s + x.borcKurus, 0);
}
export function toplamAlacak(f: Pick<Fis, "satirlar">): number {
  return f.satirlar.reduce((s, x) => s + x.alacakKurus, 0);
}
export function fisDengeli(f: Pick<Fis, "satirlar">): boolean {
  return toplamBorc(f) === toplamAlacak(f);
}

/** Fişin boş (işlemsiz) olup olmadığı: idempotent üreticiler fark yoksa boş fiş döner. */
export function bosFisMi(f: Pick<Fis, "satirlar">): boolean {
  return f.satirlar.length === 0;
}

/** K3: kilit tarihinden ÖNCEKİ tarihe fiş yazılamaz. Kilitli dönem düzeltmesi = kilit sonrası tarihli ters fiş + yeni fiş. */
export function donemKilitliMi(tarih: Tarih, kilitTarihi?: Tarih | null): boolean {
  return !!kilitTarihi && tarih < kilitTarihi;
}
export function donemKilidiKontrol(tarih: Tarih, kilitTarihi?: Tarih | null): void {
  if (donemKilitliMi(tarih, kilitTarihi))
    throw new MuhasebeHatasi(`Dönem kilitli (${kilitTarihi} öncesi): ${tarih} tarihli kayıt yazılamaz; kilit sonrası tarihli ters fiş kullanın`);
}

/** Tüm hataları liste olarak döner (boş = geçerli). */
export function fisHatalari(f: Fis, sec: DogrulamaSecenek = {}): string[] {
  const h: string[] = [];
  try {
    tarihDogrula(f.tarih);
    donemKilidiKontrol(f.tarih, sec.kilitTarihi);
  } catch (e) {
    h.push((e as Error).message);
  }
  if (!f.satirlar || f.satirlar.length < 2) h.push("Fişte en az 2 satır olmalı");
  (f.satirlar ?? []).forEach((s: FisSatiri, i) => {
    const n = `satır ${i + 1}`;
    if (!Number.isInteger(s.borcKurus) || !Number.isInteger(s.alacakKurus)) {
      h.push(`${n}: tutar kuruş tamsayı olmalı`);
      return;
    }
    if (s.borcKurus < 0 || s.alacakKurus < 0) h.push(`${n}: negatif tutar`);
    if ((s.borcKurus > 0) === (s.alacakKurus > 0)) h.push(`${n}: tam olarak bir taraf > 0 olmalı`);
    if (!hesapVarMi(s.hesapKod)) h.push(`${n}: geçersiz hesap kodu ${s.hesapKod}`);
    if ((KASA_HESAPLARI as readonly string[]).includes(s.hesapKod) && !s.kasaHesapId) h.push(`${n}: ${s.hesapKod} için kasaHesapId zorunlu`);
    if ((CARI_ZORUNLU_HESAPLAR as readonly string[]).includes(s.hesapKod) && !s.cariId) h.push(`${n}: ${s.hesapKod} için cariId zorunlu`);
  });
  if (h.length === 0) {
    if (toplamBorc(f) !== toplamAlacak(f)) h.push(`Fiş dengesiz: borç ${toplamBorc(f)} ≠ alacak ${toplamAlacak(f)}`);
    if (toplamBorc(f) <= 0) h.push("Fiş toplamı sıfırdan büyük olmalı");
  }
  return h;
}

export function fisDogrula(f: Fis, sec: DogrulamaSecenek = {}): void {
  const h = fisHatalari(f, sec);
  if (h.length) throw new MuhasebeHatasi(h.join("; "));
}

/**
 * Ters fiş: satırların tarafları yer değiştirir. Orijinal TERS_EDILDI olur (yeni nesne; girdi değişmez).
 * Çift iptal ve ters fişin tersi engellenir. Ters fişin tarihi (kilit sonrası olmalı) çağıran verir.
 */
export function tersFis(
  fis: Fis,
  gerekce: string,
  tarih: Tarih,
  sec: DogrulamaSecenek = {},
): { orijinal: Fis; ters: Fis } {
  if (!fis.id) throw new MuhasebeHatasi("Ters fiş için orijinal fişin id'si gerekli");
  if (fis.durum !== "AKTIF") throw new MuhasebeHatasi(`Fiş ters edilemez (durum: ${fis.durum})`);
  if (!gerekce || !gerekce.trim()) throw new MuhasebeHatasi("Ters fiş gerekçesi zorunlu");
  const ters: Fis = {
    siteId: fis.siteId,
    tarih,
    tur: "TERS",
    aciklama: `Fiş #${fis.no ?? fis.id} ters kaydı — ${gerekce.trim()}`,
    kaynakTur: fis.kaynakTur,
    kaynakId: fis.kaynakId,
    belgeNo: fis.belgeNo,
    karsiTaraf: fis.karsiTaraf,
    durum: "TERS",
    tersiOlanFisId: fis.id,
    satirlar: fis.satirlar.map((s) => ({ ...s, borcKurus: s.alacakKurus, alacakKurus: s.borcKurus })),
  };
  fisDogrula(ters, sec);
  return { orijinal: { ...fis, durum: "TERS_EDILDI" }, ters };
}
