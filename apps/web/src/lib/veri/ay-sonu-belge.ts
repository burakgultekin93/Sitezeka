// F-3: ay sonu paketi yazdırılabilir HTML (PDF = tarayıcıdan yazdır). Salt okur; indirme DenetimIzi'ne yazılır.
// Word (.docx) ikinci aşama: şablon altyapısı hazır olduğunda eklenir.
import { tl, tarihTR } from "@sitezeka/asistan";
import type { Rapor } from "@sitezeka/muhasebe";
import { db } from "@/lib/db";
import { siteGetir } from "./daireler";
import { KULLANICI } from "./finans-ortak";
import { ayPaketiVerisi, type AyPaketiVerisi } from "./ay-sonu";
import { ayPaketiAciklama, type AciklamaSecenek, type AyPaketiAciklamasi } from "./ay-sonu-aciklama";

export const AI_NOTU = "Bu açıklama yapay zekâ ile taslak olarak hazırlanmıştır; sayılar muhasebe kayıtlarından alınmıştır.";
export const TASLAK_UYARISI = "Bu paket taslaktır; yönetim kuruluna sunumu yönetici sorumluluğundadır.";
export const KVKK_UYARISI = "Borçlu listesi kişisel veri niteliğinde olabilecek bilgi içerir (daire kodlu, isimsiz); dağıtımı yöneticinin sorumluluğundadır.";

export const esc = (s: unknown): string => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function hucre(tur: string, v: string | number | null | undefined): string {
  if (v === null || v === undefined || v === "") return "";
  if (tur === "TUTAR" && typeof v === "number") return tl(v);
  if (tur === "TARIH" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return tarihTR(v);
  if (tur === "YUZDE" && typeof v === "number") return `%${String(v).replace(".", ",")}`;
  return String(v);
}

function raporTablosu(r: Rapor): string {
  const sag = (t: string) => (t === "TUTAR" || t === "SAYI" || t === "YUZDE" ? ' class="sag"' : "");
  const bas = `<tr>${r.sutunlar.map((s) => `<th${sag(s.tur)}>${esc(s.ad)}</th>`).join("")}</tr>`;
  const kalin = new Set(r.kalinSatirlar ?? []);
  const govde = r.satirlar.map((x, i) => `<tr${kalin.has(i) ? ' class="kalin"' : ""}>${r.sutunlar.map((s) => `<td${sag(s.tur)}>${esc(hucre(s.tur, x[s.anahtar]))}</td>`).join("")}</tr>`).join("");
  const top = r.toplamlar ? `<tr class="toplam">${r.sutunlar.map((s) => `<td${sag(s.tur)}>${esc(hucre(s.tur, r.toplamlar![s.anahtar]))}</td>`).join("")}</tr>` : "";
  return `<table><thead>${bas}</thead><tbody>${govde}${top}</tbody></table>`;
}

export function paketHtml(v: AyPaketiVerisi, a: AyPaketiAciklamasi, uretimNotu = ""): string {
  const k = v.kapanis;
  const kontrol = `<table><thead><tr><th>Kontrol</th><th class="sag">Sayı</th><th>Durum</th></tr></thead><tbody>${k.satirlar.map((s) => `<tr><td>${esc(s.ad)}</td><td class="sag">${s.sayi}</td><td>${s.durum === "TAMAM" ? "Tamam" : "UYARI"}</td></tr>`).join("")}</tbody></table>`;
  const uyariBlok = k.uyariSayisi
    ? `<p class="uyari"><strong>Uyarılar:</strong> ${esc(k.satirlar.filter((s) => s.durum === "UYARI").map((s) => `${s.ad} (${s.sayi})`).join("; "))}. Paket bu uyarılarla hazırlanmıştır.</p>`
    : "";
  const borclu = `<table><thead><tr><th>Daire</th><th class="sag">Anapara</th><th class="sag">Gecikme tazminatı</th><th class="sag">Toplam</th><th class="sag">Gecikme (gün)</th></tr></thead><tbody>${
    v.borclular.map((b) => `<tr><td>${esc(b.daire)}</td><td class="sag">${tl(b.anaparaKurus)}</td><td class="sag">${tl(b.tazminatKurus)}</td><td class="sag">${tl(b.toplamKurus)}</td><td class="sag">${b.gun}</td></tr>`).join("")
  }<tr class="toplam"><td>TOPLAM (${v.borcluToplam.daireSayisi} daire)</td><td class="sag">${tl(v.borcluToplam.anaparaKurus)}</td><td class="sag">${tl(v.borcluToplam.tazminatKurus)}</td><td class="sag">${tl(v.borcluToplam.toplamKurus)}</td><td></td></tr></tbody></table>`;
  const aciklama = a.paragraflar.map((p) => `<p>${esc(p.metin)}</p>`).join("");
  return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>Ay Sonu Paketi ${esc(v.ad)}</title>
<style>
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#111;max-width:820px;margin:24px auto;padding:0 16px;font-size:13px;line-height:1.5}
h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:22px 0 6px;border-bottom:1px solid #ccc;padding-bottom:3px}
table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #ccc;padding:3px 6px;text-align:left}th{background:#f3f4f6}
.sag{text-align:right;font-variant-numeric:tabular-nums}.kalin td,.toplam td{font-weight:600}.toplam td{background:#f9fafb}
.rozet{display:inline-block;border:1px solid #b45309;color:#b45309;padding:1px 8px;border-radius:10px;font-size:11px;margin-right:6px}
.uyari{background:#fffbeb;border:1px solid #f59e0b;padding:6px 10px}.not{color:#555;font-size:11px;margin-top:18px;border-top:1px solid #ccc;padding-top:6px}
@media print{body{margin:0;max-width:none}h2{break-after:avoid}table{break-inside:auto}tr{break-inside:avoid}.taslak-alt{position:fixed;bottom:0;left:0;right:0;text-align:center;font-size:10px;color:#666}}
</style></head><body>
<h1>Ay Sonu Paketi: ${esc(v.ad)}</h1>
<div>${esc(v.siteAdi)} · Dönem ${tarihTR(v.baslangic)} – ${tarihTR(v.bitis)} · Hesap tarihi ${tarihTR(v.hesapTarihi)}</div>
<div style="margin-top:4px"><span class="rozet">TASLAK</span>${a.demoModu ? '<span class="rozet">Hazır metin</span>' : ""}<span class="rozet">${esc(a.etiket)}</span></div>
<p>${esc(TASLAK_UYARISI)}</p>${uyariBlok}
<h2>1. Kapanış kontrol listesi</h2>${kontrol}${k.donemKilidi.kilitli ? `<p>Dönem kilitli (kilit tarihi ${tarihTR(k.donemKilidi.kilitTarihi!)}).</p>` : "<p>Dönem kilitli değil.</p>"}
<h2>2. Mizan (R5)</h2>${raporTablosu(v.mizan)}<p>${v.mizanDengeli ? "Σ Borç = Σ Alacak ✓" : "UYARI: Σ Borç ≠ Σ Alacak"}</p>
<h2>3. Gelir-gider özeti (R4)</h2>${raporTablosu(v.gelirGider)}
<h2>4. Borçlu listesi (R9, daire kodlu)</h2><p>${esc(KVKK_UYARISI)} Tahsilat oranı (son 6 ay): %${String(v.tahsilatOrani).replace(".", ",")}.</p>${borclu}
<h2>5. Yönetim kurulu açıklaması</h2>${aciklama}
<p class="not">${esc(AI_NOTU)}${uretimNotu ? ` ${esc(uretimNotu)}` : ""}</p>
<div class="taslak-alt">TASLAK · ${esc(v.siteAdi)} · ${esc(v.ad)} ay sonu paketi</div>
</body></html>`;
}

export interface PaketBelgesi { html: string; dosyaAdi: string; veri: AyPaketiVerisi; aciklama: AyPaketiAciklamasi }

/**
 * Paketi üretir ve indirmeyi DenetimIzi'ne yazar. `onay` true değilse reddeder (onay penceresi onaylanmadan indirme yok).
 * Hiçbir Odeme/Fis/Yevmiye kaydı oluşturmaz.
 */
export async function ayPaketiBelge(donem: string, secenek: AciklamaSecenek & { onay: boolean; kullanici?: string }): Promise<PaketBelgesi> {
  if (secenek.onay !== true) throw new Error("Onay verilmeden paket indirilemez: taslak uyarısını onaylayın.");
  const veri = secenek.veri ?? (await ayPaketiVerisi(donem));
  const aciklama = await ayPaketiAciklama(donem, { ...secenek, veri });
  const html = paketHtml(veri, aciklama);
  const siteId = (await siteGetir()).id;
  await db.denetimIzi.create({
    data: {
      siteId, tablo: "AySonuPaketi", kayitId: veri.donem, islem: "OLUSTUR", kullanici: secenek.kullanici ?? KULLANICI,
      sonraki: JSON.stringify({ donem: veri.donem, bicim: "html", kaynak: aciklama.kaynak, demoModu: aciklama.demoModu, uyariSayisi: veri.kapanis.uyariSayisi, veriHash: veri.veriHash }),
      neden: "Ay sonu paketi indirildi (borçlu listesi daire kodlu; taslak onayı verildi)",
    },
  });
  const site = veri.siteAdi.split(" ")[0]!.toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/[^a-z0-9]+/g, "") || "site";
  return { html, dosyaAdi: `${site}-ay-sonu-paketi-${veri.donem}.html`, veri, aciklama };
}
