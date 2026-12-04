/** Liste ekranlarının "Excel" dışa aktarımı için ortak tipler (istemci + sunucu). */
export type ListeSutunTuru = "METIN" | "TUTAR" | "TARIH" | "SAYI";
export interface ListeSutun { ad: string; tur: ListeSutunTuru; /** TUTAR sütununda alt toplam satırı eklensin */ topla?: boolean }
export type ListeHucre = string | number | null;
export interface ListeExcelIstegi { baslik: string; dosya: string; sutunlar: ListeSutun[]; satirlar: ListeHucre[][] }
