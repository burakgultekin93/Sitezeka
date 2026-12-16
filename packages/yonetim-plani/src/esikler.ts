import type { Esikler } from "./types";

/** ONAY-51 öneri varsayımları (Burak onayı bekleniyor): değişiklik burada. */
export const VARSAYILAN_ESIKLER: Esikler = {
  kanuniOranAylik: "0.05",
  r01KanuniOraniOner: true,
  planSessizVarsayilanOner: true,
  r12YalnizBilgi: true,
  cagriMinGun: 15,
  degisiklikNisabi: "0.8",
  planEskiYil: 10,
  minGuven: 0.7,
  varsayilanOlaganToplantiAyi: 1,
  varsayilanMahsup: ["TAZMINAT_ONCE", "ESKI_BORC"],
};
