// Sahte fatura SVG'lerini üretir: npx tsx packages/fatura/scripts/svg-uret.ts
// TÜM VERİ SAHTEDİR. Gerçek firma/abone/tutar yoktur.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const hedef = join(dirname(fileURLToPath(import.meta.url)), "../../../demo-dosyalar/faturalar");
mkdirSync(hedef, { recursive: true });

interface F { dosya: string; firma: string; baslik: string; renk: string; satirlar: Array<[string, string]>; toplam: string }

const faturalar: F[] = [
  {
    dosya: "elektrik-ortak-alan.svg", firma: "Örnek Enerji A.Ş.", baslik: "ELEKTRİK FATURASI (ORTAK ALAN)", renk: "#c2410c",
    satirlar: [["Abone No", "1000-2345-67"], ["Tesis", "Örnek Site Ortak Alan Sayacı"], ["Fatura Dönemi", "01.10.2026 - 31.10.2026"],
      ["Tüketim", "5.120 kWh"], ["Enerji Bedeli", "3.890,12 TL"], ["Dağıtım ve Vergiler", "982,23 TL"], ["Son Ödeme Tarihi", "15.11.2026"]],
    toplam: "4.872,35 TL",
  },
  {
    dosya: "su.svg", firma: "Örnek Su İdaresi", baslik: "SU FATURASI", renk: "#0369a1",
    satirlar: [["Abone No", "7700123456"], ["Tesis", "Örnek Site Ana Sayaç"], ["Fatura Dönemi", "05.10.2026 - 04.11.2026"],
      ["Tüketim", "612 m3"], ["Su Bedeli", "15.210,40 TL"], ["Atıksu ve Vergiler", "3.430,50 TL"], ["Son Ödeme Tarihi", "20.11.2026"]],
    toplam: "18.640,90 TL",
  },
  {
    dosya: "asansor-bakim.svg", firma: "Örnek Asansör Bakım Ltd. Şti.", baslik: "ASANSÖR BAKIM FATURASI", renk: "#4d7c0f",
    satirlar: [["Sözleşme No", "AS-2026-0042"], ["Hizmet", "Aylık periyodik bakım (2 asansör)"], ["Fatura Dönemi", "01.11.2026 - 30.11.2026"],
      ["Matrah", "2.708,33 TL"], ["KDV %20", "541,67 TL"], ["Son Ödeme Tarihi", "10.12.2026"]],
    toplam: "3.250,00 TL",
  },
];

for (const f of faturalar) {
  const satir = f.satirlar.map(([k, v], i) =>
    `<text x="50" y="${190 + i * 38}" font-size="18" fill="#444">${k}</text><text x="330" y="${190 + i * 38}" font-size="18" font-weight="bold" fill="#111">${v}</text>`).join("\n  ");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="560" viewBox="0 0 600 560" font-family="Arial, Helvetica, sans-serif">
  <rect width="600" height="560" fill="#fff" stroke="#999"/>
  <rect width="600" height="80" fill="${f.renk}"/>
  <text x="50" y="38" font-size="26" font-weight="bold" fill="#fff">${f.firma}</text>
  <text x="50" y="64" font-size="15" fill="#fff">${f.baslik}</text>
  <text x="50" y="125" font-size="14" fill="#666">Sayın Örnek Site Yönetimi - Sahte Adres Mah. Deneme Sok. No:1</text>
  <line x1="50" y1="145" x2="550" y2="145" stroke="#ccc"/>
  ${satir}
  <line x1="50" y1="${190 + f.satirlar.length * 38}" x2="550" y2="${190 + f.satirlar.length * 38}" stroke="#ccc"/>
  <text x="50" y="${190 + f.satirlar.length * 38 + 40}" font-size="22" font-weight="bold" fill="#111">ÖDENECEK TUTAR</text>
  <text x="330" y="${190 + f.satirlar.length * 38 + 40}" font-size="22" font-weight="bold" fill="#111">${f.toplam}</text>
  <g transform="rotate(-18 470 520)"><rect x="330" y="495" width="260" height="34" fill="none" stroke="#b91c1c" stroke-width="2"/>
  <text x="340" y="518" font-size="16" font-weight="bold" fill="#b91c1c">ÖRNEK — SAHTE BELGE</text></g>
</svg>
`;
  writeFileSync(join(hedef, f.dosya), svg);
}
