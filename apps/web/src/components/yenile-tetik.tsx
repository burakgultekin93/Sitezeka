"use client";
import { useYenileTetik } from "@/lib/istemci-yenile";

/** Görünmez: lib/istemci-yenile içindeki acil güncellemeyi alır (V3-D4). */
export function YenileTetik() {
  useYenileTetik();
  return null;
}
