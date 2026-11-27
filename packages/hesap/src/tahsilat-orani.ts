import { Decimal } from "./para";
import { tamsayiKurus } from "./hata";
import { ayEkle, tarihAyristir, type Tarih } from "./tarih";

export interface OranTahakkuk { id: string; anaparaKurus: number; vade: Tarih }
export interface OranMahsup { borcId: string; tur: "ANAPARA" | "TAZMINAT"; tutarKurus: number }

export interface TahsilatOraniSonuc {
  /** 0-100, 1 ondalık, ROUND_HALF_UP. Vadesi gelmiş tahakkuk yoksa 100. */
  oran: number;
  vadesiGelenKurus: number;
  tahsilEdilenKurus: number;
}

/**
 * TEK TANIM (panel + sakin portalı): penceredeki (son `pencere` takvim ayı, bugünün ayı dahil) ve
 * vadesi gelmiş (vade <= bugun) tahakkukların ANAPARA tahsil oranı. Gecikme tazminatı hariç:
 * paydada da payda da yer almaz; TAZMINAT türü mahsuplar yok sayılır. Borç başına tahsilat anaparayı aşamaz.
 */
export function tahsilatOrani(
  tahakkuklar: readonly OranTahakkuk[], mahsuplar: readonly OranMahsup[], bugun: Tarih, pencere = 6,
): TahsilatOraniSonuc {
  tarihAyristir(bugun);
  if (!Number.isInteger(pencere) || pencere < 1) throw new Error("pencere >= 1 tamsayı olmalı");
  const { y, m } = tarihAyristir(bugun);
  const ilk = ayEkle(`${y}-${String(m).padStart(2, "0")}-01`, -(pencere - 1));
  const odenen = new Map<string, number>();
  for (const k of mahsuplar) {
    if (k.tur !== "ANAPARA") continue;
    tamsayiKurus(k.tutarKurus, "mahsup");
    odenen.set(k.borcId, (odenen.get(k.borcId) ?? 0) + k.tutarKurus);
  }
  let vadesiGelen = 0;
  let tahsil = 0;
  for (const t of tahakkuklar) {
    tamsayiKurus(t.anaparaKurus, `tahakkuk ${t.id}`);
    if (t.vade < ilk || t.vade > bugun) continue;
    vadesiGelen += t.anaparaKurus;
    tahsil += Math.min(t.anaparaKurus, odenen.get(t.id) ?? 0);
  }
  const oran = vadesiGelen === 0 ? 100
    : new Decimal(tahsil).times(100).div(vadesiGelen).toDecimalPlaces(1, Decimal.ROUND_HALF_UP).toNumber();
  return { oran, vadesiGelenKurus: vadesiGelen, tahsilEdilenKurus: tahsil };
}
