import { Badge } from "@/components/ui/badge";
import { birimEtiketi, type BirimEtiketi } from "@/lib/birim";

export const DURUM: Record<string, { ad: string; tone: "success" | "warning" | "neutral" | "primary" }> = {
  SIMULE_EDILDI: { ad: "Simüle edildi", tone: "success" },
  ZAMANLANDI: { ad: "Zamanlandı", tone: "primary" },
  IPTAL: { ad: "İptal", tone: "neutral" },
  TASLAK: { ad: "Onay bekliyor", tone: "warning" },
  BASARISIZ_SIM: { ad: "Başarısız (simülasyon)", tone: "warning" },
};

/** Durum rozeti: yazıda "gönderildi" geçmez; hiçbir mesaj gerçekten gitmez. */
export function DurumRozeti({ durum }: { durum: string }) {
  const d = DURUM[durum] ?? { ad: durum, tone: "neutral" as const };
  return <Badge tone={d.tone} data-testid="durum-rozet" data-durum={durum}>{d.ad}</Badge>;
}

export const PARAMETRELER = ["ad", "daire", "borc", "anapara", "tazminat", "son_odeme", "tarih", "site_ad", "iletisim", "portal_linki", "malik_ad", "kiraci_ad", "donem", "toplanti_tarihi", "saat", "yer"];

/** Kitle adları site birim adına göre ("Daire sahipleri" / "İşyeri sahipleri"). */
export const kitleAdlari = (b: BirimEtiketi): Record<string, string> => ({
  TUMU: "Tüm sakinler", BLOK: "Seçili bloklar", BORCLULAR: "Borçlular", YAS_DILIMI: "Gecikme dilimine göre borçlular", KIRACILAR: "Kiracılar", MALIKLER: `${b.tekil} sahipleri (malikler)`,
  KIRACI_BORCLU_MALIKLER: `Kiracısı borçlu olan ${b.cogulTamlayan} sahipleri`, SECILI: "Üye listesinden seçilen kişiler",
});
export const KITLE_ADI = kitleAdlari(birimEtiketi("Daire"));
