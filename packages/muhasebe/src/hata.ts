/** Muhasebe girdi/fiş doğrulama hatası: fiş üretilmez. */
export class MuhasebeHatasi extends Error {
  constructor(mesaj: string) {
    super(mesaj);
    this.name = "MuhasebeHatasi";
  }
}

export function kurusDogrula(deger: number, ad: string, sifirOlabilir = true): void {
  if (typeof deger !== "number" || !Number.isInteger(deger)) throw new MuhasebeHatasi(`${ad}: kuruş tamsayı olmalı`);
  if (deger < 0) throw new MuhasebeHatasi(`${ad}: negatif olamaz`);
  if (!sifirOlabilir && deger === 0) throw new MuhasebeHatasi(`${ad}: sıfırdan büyük olmalı`);
}

export function tarihDogrula(t: string, ad = "tarih"): void {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t ?? "");
  if (!m) throw new MuhasebeHatasi(`${ad}: YYYY-AA-GG olmalı`);
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!));
  if (d.getUTCFullYear() !== +m[1]! || d.getUTCMonth() !== +m[2]! - 1 || d.getUTCDate() !== +m[3]!)
    throw new MuhasebeHatasi(`${ad}: geçersiz tarih ${t}`);
}
