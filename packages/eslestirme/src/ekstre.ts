import { normalize } from "./normalize.js";
import type { EkstreSatiri } from "./tipler.js";

export class EkstreHatasi extends Error {
  constructor(mesaj: string, readonly satirNo?: number) {
    super(satirNo ? `Satır ${satirNo}: ${mesaj}` : mesaj);
    this.name = "EkstreHatasi";
  }
}

/** "1.234,56" / "-2,75" / "1500,00" -> kuruş (Int). Float kullanılmaz. */
export function tutarKurusaCevir(ham: string): number {
  let s = ham.trim().replace(/\s+/g, "");
  if (!s) throw new EkstreHatasi("boş tutar");
  let eksi = false;
  if (s.startsWith("-")) { eksi = true; s = s.slice(1); }
  else if (s.startsWith("+")) s = s.slice(1);
  if (s.startsWith("(") && s.endsWith(")")) { eksi = true; s = s.slice(1, -1); }
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(s)) {
    throw new EkstreHatasi(`geçersiz tutar biçimi: "${ham}"`);
  }
  const [tam = "0", kesir = ""] = s.replace(/\./g, "").split(",");
  const kurus = Number(tam) * 100 + Number(kesir.padEnd(2, "0"));
  if (!Number.isSafeInteger(kurus)) throw new EkstreHatasi(`tutar çok büyük: "${ham}"`);
  return eksi ? -kurus : kurus;
}

export function tarihCevir(ham: string): string {
  const m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(ham.trim());
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ham.trim());
  let y: number, a: number, g: number;
  if (m) { g = +m[1]!; a = +m[2]!; y = +m[3]!; }
  else if (iso) { y = +iso[1]!; a = +iso[2]!; g = +iso[3]!; }
  else throw new EkstreHatasi(`geçersiz tarih: "${ham}"`);
  const gunSayisi = new Date(Date.UTC(y, a, 0)).getUTCDate();
  if (a < 1 || a > 12 || g < 1 || g > gunSayisi) throw new EkstreHatasi(`geçersiz tarih: "${ham}"`);
  return `${y}-${String(a).padStart(2, "0")}-${String(g).padStart(2, "0")}`;
}

function alanlaraAyir(satir: string, ayrac: string): string[] {
  const out: string[] = [];
  let cur = "";
  let tirnak = false;
  for (let i = 0; i < satir.length; i++) {
    const c = satir[i]!;
    if (tirnak) {
      if (c === '"' && satir[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') tirnak = false;
      else cur += c;
    } else if (c === '"') tirnak = true;
    else if (c === ayrac) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

/**
 * Tek banka şablonu: başlıklı CSV; sütunlar tarih, aciklama, tutar, (bakiye).
 * Ayraç `;` ya da sekme. Sütun sırası başlıktan okunur.
 */
export function ekstreOku(csvMetni: string): EkstreSatiri[] {
  const metin = csvMetni.replace(/^﻿/, "");
  const satirlar = metin.split(/\r?\n/);
  const ilk = satirlar.findIndex((s) => s.trim() !== "");
  if (ilk < 0) return [];
  const ayrac = satirlar[ilk]!.includes(";") ? ";" : satirlar[ilk]!.includes("\t") ? "\t" : ";";
  const baslik = alanlaraAyir(satirlar[ilk]!, ayrac).map((h) => normalize(h));
  const bul = (...adlar: string[]) => baslik.findIndex((h) => adlar.some((a) => h.startsWith(a)));
  const iTarih = bul("TARIH");
  const iAciklama = bul("ACIKLAMA", "ISLEM");
  const iTutar = bul("TUTAR");
  const iBakiye = bul("BAKIYE");
  if (iTarih < 0 || iAciklama < 0 || iTutar < 0) {
    throw new EkstreHatasi("Başlıkta tarih, aciklama ve tutar sütunları bulunamadı", ilk + 1);
  }
  const sonuc: EkstreSatiri[] = [];
  for (let i = ilk + 1; i < satirlar.length; i++) {
    const ham = satirlar[i]!;
    if (ham.trim() === "") continue;
    const a = alanlaraAyir(ham, ayrac);
    try {
      sonuc.push({
        sira: sonuc.length + 1,
        tarih: tarihCevir(a[iTarih] ?? ""),
        aciklama: (a[iAciklama] ?? "").trim(),
        tutarKurus: tutarKurusaCevir(a[iTutar] ?? ""),
        bakiyeKurus: iBakiye >= 0 && (a[iBakiye] ?? "").trim() !== "" ? tutarKurusaCevir(a[iBakiye]!) : null,
      });
    } catch (e) {
      if (e instanceof EkstreHatasi) throw new EkstreHatasi(e.message, i + 1);
      throw e;
    }
  }
  return sonuc;
}
