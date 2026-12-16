// Basit bellek içi hız sınırı (yeni paket yok). Süreç yeniden başlayınca sıfırlanır; çok örnekli dağıtımda (pilot) ortak depoya taşınmalı.
// Herkese açık (oturumsuz) action'lar için kaba kötüye kullanım freni; kimlik doğrulamanın yerini tutmaz.
const kovalar = new Map<string, number[]>();

export class HizSiniriHatasi extends Error {}

/** Pencere içinde `limit` kadar çağrıya izin verir. Aşılırsa HizSiniriHatasi; aşan çağrı sayılmaz. `simdi` (ms) testler içindir. */
export function hizSiniriKontrol(anahtar: string, limit: number, pencereMs: number, simdi: number = Date.now()): void {
  const gecerli = (kovalar.get(anahtar) ?? []).filter((t) => simdi - t < pencereMs);
  if (gecerli.length >= limit) {
    kovalar.set(anahtar, gecerli);
    const bekle = Math.max(1, Math.ceil((pencereMs - (simdi - gecerli[0]!)) / 60000));
    throw new HizSiniriHatasi(`Çok fazla deneme yaptınız. Lütfen yaklaşık ${bekle} dakika sonra tekrar deneyin.`);
  }
  gecerli.push(simdi);
  kovalar.set(anahtar, gecerli);
  if (kovalar.size > 5000) for (const [k, v] of kovalar) if (v.every((t) => simdi - t >= pencereMs)) kovalar.delete(k);
}

/** İstemci anahtarı: x-forwarded-for ilk adres; başlık yoksa (veya istek bağlamı yoksa) "yerel". */
export async function istemciAnahtari(): Promise<string> {
  try {
    const { headers } = await import("next/headers");
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim();
    return ip ? ip.slice(0, 64) : "yerel";
  } catch { return "yerel"; }
}
