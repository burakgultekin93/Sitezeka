import { paraBicim, tarihBicim } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import type { AlanDegeri, DuzeltmeDurumu } from "@/lib/veri/duzeltme";

export const ALAN_ADI: Record<string, string> = {
  tutarKurus: "Tutar", tarih: "Tarih", vade: "Vade", belgeNo: "Belge no", odeyenSifat: "Ödeyen sıfatı", ad: "Ad soyad", telefon: "Telefon", eposta: "E-posta",
};
export const SIFAT_ADI: Record<string, string> = { MALIK: "Malik", KIRACI: "Kiracı", DIGER: "Diğer" };

/** Alan değerini okunur yazar: tutar 1.234,56 ₺, tarih 28.11.2026. */
export function degerYaz(alan: string, v: AlanDegeri): string {
  if (v === null || v === undefined || v === "") return "—";
  if (alan === "tutarKurus" && typeof v === "number") return paraBicim(v);
  if ((alan === "tarih" || alan === "vade") && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return tarihBicim(v);
  if (alan === "odeyenSifat" && typeof v === "string") return SIFAT_ADI[v] ?? v;
  return String(v);
}

export const DURUM_ADI: Record<DuzeltmeDurumu, string> = { BEKLIYOR: "Bekliyor", ONAYLANDI: "Onaylandı", REDDEDILDI: "Reddedildi" };
export function DurumRozetiTalep({ durum }: { durum: DuzeltmeDurumu }) {
  return <Badge tone={durum === "ONAYLANDI" ? "success" : durum === "REDDEDILDI" ? "neutral" : "warning"} data-testid="talep-durum" data-durum={durum}>{DURUM_ADI[durum]}</Badge>;
}

export const KVKK_TALEP_UYARISI = "Bu talep KVKK kapsamındaki ilgili kişi başvurusu yerine geçmez."; // TASLAK — AVUKAT ONAYI BEKLİYOR

export function tarihSaat(iso: string): string {
  const d = new Date(iso);
  const t = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
  return t.replace(",", "");
}
