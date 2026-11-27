import Decimal from "decimal.js";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

/** Decimal (TL) -> kuruş (tamsayı), ROUND_HALF_UP. */
export function kurusaCevir(tl: Decimal.Value): number {
  return new Decimal(tl).times(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export { Decimal };
