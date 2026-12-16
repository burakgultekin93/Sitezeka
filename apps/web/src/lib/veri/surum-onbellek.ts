// Sunucu içi, sürümlü önbellek (mizan/rapor ay seçimi çökmesi düzeltmesi, 2026-12-01).
// Sorun: her dönem tıklaması tüm fişleri, daireleri ve bakiyeleri baştan okuyup hesaplıyordu (rapor bağlamı + menü rozetleri).
// Render ücretsiz planda (0,1 CPU) hızlı tıklamalar sıraya biniyor, sunucu yanıt veremez hâle geliyordu.
// Çözüm: veri değişmedikçe aynı sonuç yeniden kullanılır. `db` üzerinden yapılan her yazma veriSurumunuArtir() çağırır
// (lib/db.ts), sürüm değişince önbellek kendiliğinden geçersizleşir. Dış süreçlerin yazmasına karşı ek güvence: kısa ömür (TTL).
// Para hesabı yapmaz; yalnızca hazır sonucu saklar.

const g = globalThis as unknown as { __veriSurumu?: { n: number } };
const sayac = (g.__veriSurumu ??= { n: 0 });

export const veriSurumu = (): number => sayac.n;
export const veriSurumunuArtir = (): void => { sayac.n++; };

// RP4-7: 10 sn (eskiden 60). Betik/cron gibi dış süreç yazmaları en geç 10 sn içinde ekrana yansır.
const OMUR_MS = 10_000;
interface Kayit { surum: number; zaman: number; deger: Promise<unknown> }
const kayitlar = new Map<string, Kayit>();

/**
 * `anahtar` + geçerli veri sürümü için tek hesap yapar. Aynı anda gelen istekler aynı sözü (Promise) paylaşır.
 * Hesap sırasında yazma olduysa sonuç saklanmaz (eski veri kalıcılaşmasın).
 */
export function surumluOnbellek<T>(anahtar: string, uret: () => Promise<T>): Promise<T> {
  const surum = sayac.n;
  const simdi = Date.now();
  const k = kayitlar.get(anahtar);
  if (k && k.surum === surum && simdi - k.zaman < OMUR_MS) return k.deger as Promise<T>;
  const deger = uret();
  const kayit: Kayit = { surum, zaman: simdi, deger };
  kayitlar.set(anahtar, kayit);
  deger.then(
    () => { if (sayac.n !== surum && kayitlar.get(anahtar) === kayit) kayitlar.delete(anahtar); },
    () => { if (kayitlar.get(anahtar) === kayit) kayitlar.delete(anahtar); },
  );
  return deger;
}

/** Testler için. */
export function onbellegiTemizle(): void { kayitlar.clear(); }
