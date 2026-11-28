// HAZIR_TUTAR dağıtım yöntemi (ONAY-16): daire başına hazır tutar listesi (sayaç / Excel aktarımı kullanır).
// Saf yardımcılar; DB yok. borclandirma.ts yalnız minimal dallarla çağırır.
export interface HazirTutarSatiri { daireKod: string; tutarKurus: number }

type HataSinifi = new (mesaj: string) => Error;
const INT32_MAX = 2_147_483_647;

/** Girdiyi doğrular; hedefi DAIRELER yapar, dairelerIds'i listeden türetir. */
export function hazirTutarNormalle<T extends { yontem: string; dairelerTutar?: HazirTutarSatiri[]; hedef: string; dairelerIds?: string[]; tutarKurus: number }>(g: T, Hata: HataSinifi): T {
  const liste = g.dairelerTutar;
  if (!Array.isArray(liste) || liste.length === 0) throw new Hata("Hazır tutar listesi boş (daire/tutar satırı yok).");
  const goruldu = new Set<string>();
  const temiz: HazirTutarSatiri[] = [];
  for (const s of liste) {
    const kod = String(s?.daireKod ?? "").trim().toUpperCase();
    if (!kod) throw new Hata("Hazır tutar listesinde daire kodu boş satır var.");
    if (goruldu.has(kod)) throw new Hata(`Hazır tutar listesinde ${kod} birden fazla kez geçiyor.`);
    goruldu.add(kod);
    if (!Number.isInteger(s.tutarKurus) || s.tutarKurus < 0) throw new Hata(`${kod}: tutar kuruş cinsinden 0 veya pozitif tam sayı olmalı.`);
    if (s.tutarKurus > INT32_MAX) throw new Hata(`${kod}: tutar üst sınırı aşıyor.`);
    temiz.push({ daireKod: kod, tutarKurus: s.tutarKurus });
  }
  return { ...g, dairelerTutar: temiz, hedef: "DAIRELER", dairelerIds: temiz.map((x) => x.daireKod), tutarKurus: 0 };
}

/** hedefKodlari sırasıyla pay dizisi (kuruş). Listede olmayan hedef daire = hata. */
export function hazirTutarPaylari(hedefKodlari: string[], liste: HazirTutarSatiri[], Hata: HataSinifi): number[] {
  const harita = new Map(liste.map((s) => [s.daireKod.trim().toUpperCase(), s.tutarKurus]));
  return hedefKodlari.map((k) => {
    const t = harita.get(k.toUpperCase());
    if (t === undefined) throw new Hata(`Hazır tutar listesinde ${k} için tutar yok.`);
    return t;
  });
}
