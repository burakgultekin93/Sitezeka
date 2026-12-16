// PIL-A: "bugün" tarihinin tek kaynağı (YYYY-MM-DD).
//  - DEMO_MODE açık (varsayılan): sabit demo tarihi (DEMO_BUGUN, varsayılan 2026-11-28) -> demo ve kontrol.ts rakamları aynen kalır.
//  - DEMO_MODE=false (pilot/gerçek): gerçek bugün, Europe/Istanbul saatiyle.
// Edge-güvenli (yalnız Intl); veritabanı yok.
import { DEMO_BUGUN } from "@sitezeka/hesap";
import { demoModuAcik } from "@/lib/oturum-imza";

/** Verilen anın İstanbul saatine göre tarihi (YYYY-MM-DD). */
export function istanbulTarihi(an: Date = new Date()): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(an);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g("year")}-${g("month")}-${g("day")}`;
}

/** Hesaplarda kullanılacak "bugün". Her çağrıda güncel değer verir. */
export function bugun(an: Date = new Date()): string {
  return demoModuAcik() ? DEMO_BUGUN : istanbulTarihi(an);
}
