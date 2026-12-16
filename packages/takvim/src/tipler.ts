/** Tarihler "YYYY-MM-DD" (UTC gün bazlı), dönemler "YYYY-MM" metnidir. Saat dilimi etkisi yoktur. */
export type Periyot = "AYLIK" | "IKI_AYLIK" | "UC_AYLIK" | "ALTI_AYLIK" | "YILLIK" | "IKI_YILLIK" | "MEVSIMLIK";
export type Kategori = "BAKIM" | "FATURA" | "MAAS" | "YASAL" | "HIZMET";
export type OlayDurum = "YAPILDI" | "GECIKTI" | "YAKLASIYOR" | "BEKLIYOR";

/** Vade günü: 1-31 (ay kısaysa ayın son gününe çekilir) ya da "SON_GUN". */
export type VadeGunu = number | "SON_GUN";

export interface Yukumluluk {
  id: string;
  ad: string;
  kategori: Kategori;
  periyot: Periyot;
  /** İlk dönemin ayı bu tarihin ayıdır; AYLIK dışı periyotlar bu aya sabitlenir. */
  baslangic: string;
  /** Bu tarihten (dahil) sonraki vadeler üretilmez. */
  bitis?: string;
  vadeGunu: VadeGunu;
  /** Yalnız MEVSIMLIK: vade aylarının numaraları (1-12), ör. yaz/kış için [6, 11]. */
  aylar?: number[];
  aktif?: boolean;
}

/** Tamamlama kaydı. Yalnız durum "YAPILDI" olan kayıt olayı kapatır. */
export interface Kayit {
  yukumlulukId: string;
  /** Vade ayı: "YYYY-MM" */
  donem: string;
  durum: "YAPILDI" | "BEKLIYOR" | "GECIKTI";
  tamamlanma?: string | null;
}

export interface BeklenenOlay {
  yukumlulukId: string;
  donem: string;
  vade: string;
}

export interface OlayDurumu extends BeklenenOlay {
  ad: string;
  kategori: Kategori;
  durum: OlayDurum;
  /** Vade geçmiş ve yapılmamışsa gün sayısı, aksi halde 0. */
  gecikmeGun: number;
  /** Vadeye kalan gün (vade geçmediyse), aksi halde 0. */
  kalanGun: number;
  /** Yalnız GECIKTI ve YAKLASIYOR için kural tabanlı eylem önerisi. */
  oneri: string | null;
}

export interface AyOzeti {
  donem: string;
  /** "Kasım 2026: 4 eksik" */
  baslik: string;
  eksik: number;
  kategoriBazli: Partial<Record<Kategori, number>>;
}

export interface EksikListesi {
  bugun: string;
  olaylar: OlayDurumu[];
  /** Durumu GECIKTI olanlar (vade, sonra id sırasıyla). */
  eksikler: OlayDurumu[];
  aylikOzet: AyOzeti[];
}
