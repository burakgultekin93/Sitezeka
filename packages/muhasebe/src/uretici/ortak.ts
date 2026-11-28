import { MuhasebeHatasi, kurusDogrula, tarihDogrula } from "../hata";
import { fisDogrula } from "../fis";
import type { Fis, FisGirdisiOrtak, FisSatiri, FisTuru, KasaRef } from "../tipler";

export function yeniFis(tur: FisTuru, g: FisGirdisiOrtak, varsayilanAciklama: string, satirlar: FisSatiri[]): Fis {
  tarihDogrula(g.tarih);
  return {
    siteId: g.siteId,
    tarih: g.tarih,
    tur,
    aciklama: g.aciklama ?? varsayilanAciklama,
    kaynakTur: g.kaynakTur,
    kaynakId: g.kaynakId,
    durum: "AKTIF",
    satirlar,
  };
}

/** Üretici çıktısını doğrular (boş fiş hariç). */
export function bitir(f: Fis): Fis {
  fisDogrula(f);
  return f;
}

export function satir(hesapKod: string, borcKurus: number, alacakKurus: number, e: Partial<FisSatiri> = {}): FisSatiri {
  const s: FisSatiri = { hesapKod, borcKurus, alacakKurus };
  for (const [k, v] of Object.entries(e)) if (v !== undefined) (s as unknown as Record<string, unknown>)[k] = v;
  return s;
}

export function kasaDogrula(k: KasaRef): void {
  if (!k?.kasaHesapId) throw new MuhasebeHatasi("kasaHesapId zorunlu");
  if (k.hesapKod !== "100" && k.hesapKod !== "102") throw new MuhasebeHatasi("Kasa hesap kodu 100 veya 102 olmalı");
}

export { kurusDogrula };
