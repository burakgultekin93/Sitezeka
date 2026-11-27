import { benzer, tokenlar } from "./normalize.js";
import type { EkstreSatiri, Oneri } from "./tipler.js";

interface Kural { kategori: string; etiket: string; kelimeler: string[] }

const GIDER_KURALLARI: Kural[] = [
  { kategori: "banka-masrafi", etiket: "banka işlem masrafı", kelimeler: ["MASRAFI", "MASRAF", "KOMISYON", "HAVALE UCRETI"] },
  { kategori: "elektrik", etiket: "elektrik", kelimeler: ["ELEKTRIK"] },
  { kategori: "dogalgaz", etiket: "doğalgaz", kelimeler: ["DOGALGAZ", "GAZ"] },
  { kategori: "su", etiket: "su", kelimeler: ["SU"] },
  { kategori: "asansor", etiket: "asansör bakım", kelimeler: ["ASANSOR"] },
  { kategori: "jenerator", etiket: "jeneratör bakım", kelimeler: ["JENERATOR"] },
  { kategori: "hidrofor", etiket: "hidrofor bakım", kelimeler: ["HIDROFOR"] },
  { kategori: "kazan", etiket: "kazan bakım", kelimeler: ["KAZAN"] },
  { kategori: "temizlik", etiket: "temizlik hizmeti", kelimeler: ["TEMIZLIK"] },
  { kategori: "personel", etiket: "personel maaşı", kelimeler: ["MAAS", "PERSONEL", "SGK"] },
  { kategori: "sigorta", etiket: "sigorta", kelimeler: ["SIGORTA", "DASK"] },
  { kategori: "bakim", etiket: "bakım-onarım", kelimeler: ["BAKIM", "ONARIM", "TAMIR", "SERVIS"] },
];

/** Gider (negatif) ve faiz geliri satırları. Tahsilat satırı için null döner. */
export function giderEslestir(satir: EkstreSatiri): Oneri | null {
  if (satir.tutarKurus === 0) return null;
  const tk = tokenlar(satir.aciklama);
  if (satir.tutarKurus > 0) {
    if (tk.includes("FAIZ")) {
      return {
        tur: "FAIZ_GELIRI", kategori: "faiz", guven: 95, kaynak: "KURAL",
        nedenler: ["Açıklamada 'faiz' geçiyor; hesap faiz geliri olarak sınıflandırıldı."],
      };
    }
    return null;
  }
  for (const k of GIDER_KURALLARI) {
    const hit = k.kelimeler.find((w) => tk.some((t) => (w.length <= 3 ? t === w : benzer(t, w))));
    if (hit) {
      return {
        tur: "GIDER", kategori: k.kategori, guven: 95, kaynak: "KURAL",
        nedenler: [`Tutar çıkış (gider); açıklamada '${hit.toLowerCase()}' geçiyor: ${k.etiket} gideri.`],
      };
    }
  }
  return {
    tur: "GIDER", kategori: "diger", guven: 35, kaynak: "KURAL",
    nedenler: ["Tutar çıkış (gider) ama kategori açıklamadan anlaşılamadı; elle seçin."],
  };
}
