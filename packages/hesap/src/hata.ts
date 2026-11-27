/** Girdi doğrulama hatası (K-12): hesap yapılmaz. */
export class HesapHatasi extends Error {
  constructor(mesaj: string) {
    super(mesaj);
    this.name = "HesapHatasi";
  }
}

export function tamsayiKurus(deger: number, ad: string, negatifOlabilir = false): void {
  if (!Number.isInteger(deger)) throw new HesapHatasi(`${ad}: kuruş tamsayı olmalı`);
  if (!negatifOlabilir && deger < 0) throw new HesapHatasi(`${ad}: negatif olamaz`);
}
