// HATA-TZ1: İstanbul takvim günü yardımcısı (istanbulTarihi) sınır testleri. Saatten bağımsız (tarih enjekte edilir).
import assert from "node:assert";
async function main() {
  const { istanbulTarihi } = await import("../apps/web/src/lib/bugun");
  const t = (iso: string) => istanbulTarihi(new Date(iso));
  assert.equal(t("2026-12-07T21:30:00Z"), "2026-12-08", "UTC 21:30 = TR 00:30 ertesi gün");
  assert.equal(t("2026-12-08T20:59:59Z"), "2026-12-08", "TR 23:59:59");
  assert.equal(t("2026-12-08T21:00:00Z"), "2026-12-09", "TR gece yarısı: yeni gün");
  assert.equal(t("2026-12-07T20:59:59Z"), "2026-12-07");
  assert.equal(t("2026-12-31T21:00:00Z"), "2027-01-01", "yıl sonu");
  assert.equal(t("2027-02-28T21:00:00Z"), "2027-03-01", "şubat sonu");
  // Bitiş günü dahil: bitiş = o günün TR 00:00'ı; aynı gün içinde (00:30 ve 23:59) hâlâ geçmemiş sayılır, ertesi TR günü geçmiş.
  const bitis = new Date("2026-12-08T00:00:00+03:00");
  assert.equal(istanbulTarihi(bitis), "2026-12-08", "gunBasi round-trip");
  const gecti = (simdi: string) => istanbulTarihi(bitis) < t(simdi);
  assert.equal(gecti("2026-12-07T21:30:00Z"), false, "bitiş günü 00:30 dahil");
  assert.equal(gecti("2026-12-08T20:59:59Z"), false, "bitiş günü 23:59:59 dahil");
  assert.equal(gecti("2026-12-08T21:00:00Z"), true, "ertesi TR günü geçti");
  // Geçerlilik: bugün (TR) girilen tarih reddedilmez
  assert.equal(t("2026-12-07T21:30:00Z") < "2026-12-08", false, "TR 8 Aralık'ta 8 Aralık tarihi geçmiş değil");
  console.log("TZ duman testi: TÜM KONTROLLER GEÇTİ");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
