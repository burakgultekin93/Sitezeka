// PL-K2: platform kullanıcı ekranlarının istemci-güvenli sabitleri.
export const ATANABILIR_ROL: readonly { kod: string; ad: string }[] = [
  { kod: "YONETICI", ad: "Yönetici" }, { kod: "KULLANICI", ad: "Personel" }, { kod: "DENETCI", ad: "Denetçi" }, { kod: "KURUL_UYESI", ad: "Kurul üyesi" },
];
export const ROL_ADI_ISTEMCI: Record<string, string> = { YONETICI: "Yönetici", KULLANICI: "Personel", DENETCI: "Denetçi", KURUL_UYESI: "Kurul üyesi", SAKIN: "Sakin" };
export const SIFRE_DEGISTIRILEBILIR = (rol: string) => rol !== "SAKIN";

/** Okunaklı geçici şifre önerisi (karışabilen harfler yok; harf + rakam garantili). */
export function sifreOner(): string {
  const H = "abcdefghjkmnpqrstuvwxyz", R = "23456789";
  const b = new Uint32Array(10); crypto.getRandomValues(b);
  const c = Array.from(b, (x, i) => (i === 4 || i === 9 ? R[x % R.length]! : i % 2 ? H[x % H.length]! : H[x % H.length]!.toUpperCase()));
  return `${c.slice(0, 5).join("")}-${c.slice(5).join("")}`;
}
