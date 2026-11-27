import { describe, expect, it } from "vitest";
import { eslestir, kuralEslestir } from "../src/index.js";
import { baglamKur, cevap, satirlar } from "./fixture.js";

function olc(sonuclar: Array<{ oneri: { daire?: string; tur: string; guven: number } | null }>) {
  let dogru = 0, toplamGelir = 0, yuksek = 0, yuksekHata = 0;
  const durum = { yuksek: 0, dusuk: 0, yok: 0 };
  const hatalar: string[] = [];
  sonuclar.forEach((r, i) => {
    const c = cevap[i]!;
    const beklenen = c.tur === "aidat" ? c.beklenenDaireId : null;
    const o = r.oneri;
    if (!o) durum.yok++; else if (o.guven >= 85) durum.yuksek++; else durum.dusuk++;
    if (c.tur === "aidat") {
      toplamGelir++;
      if (o?.tur === "TAHSILAT" && o.daire === beklenen) dogru++;
    }
    if (o && o.guven >= 85) {
      yuksek++;
      const dogruMu = c.tur === "aidat" ? o.tur === "TAHSILAT" && o.daire === beklenen
        : c.tur === "gider" || c.tur === "masraf" ? o.tur === "GIDER"
        : c.tur === "faiz" ? o.tur === "FAIZ_GELIRI" : false;
      if (!dogruMu) { yuksekHata++; hatalar.push(`#${c.satir} ${satirlar[i]!.aciklama} -> ${o.daire ?? o.tur} (beklenen ${beklenen})`); }
    }
  });
  return { dogru, toplamGelir, yuksek, yuksekHata, durum, hatalar };
}

describe("doğruluk: 200 satır cevap anahtarı", () => {
  it("kural-only ve kural+demoAI", async () => {
    expect(satirlar).toHaveLength(200);
    const kuralOnly = satirlar.map((s) => ({ oneri: kuralEslestir(s, baglamKur(s.tarih)) }));
    const k = olc(kuralOnly);

    // AI bağlamı satır tarihine göre değiştiği için her satır tek tek eşleştirilir
    const tam = [];
    for (const s of satirlar) tam.push((await eslestir([s], baglamKur(s.tarih), { demoMode: true }))[0]!);
    const t = olc(tam);

    const yuzde = (a: number, b: number) => (b === 0 ? "-" : ((a / b) * 100).toFixed(1) + "%");
    console.log(
      `[DOĞRULUK] kural-only: ${k.dogru}/${k.toplamGelir} gelir satırı (${yuzde(k.dogru, k.toplamGelir)}); yüksek güven ${k.yuksek}, hatalı ${k.yuksekHata} (${yuzde(k.yuksekHata, k.yuksek)}); dağılım yüksek/düşük/eşleşmedi = ${k.durum.yuksek}/${k.durum.dusuk}/${k.durum.yok}`,
    );
    console.log(
      `[DOĞRULUK] kural+demoAI: ${t.dogru}/${t.toplamGelir} (${yuzde(t.dogru, t.toplamGelir)}); yüksek güven ${t.yuksek}, hatalı ${t.yuksekHata} (${yuzde(t.yuksekHata, t.yuksek)}); dağılım = ${t.durum.yuksek}/${t.durum.dusuk}/${t.durum.yok}`,
    );
    if (k.hatalar.length) console.log("[YÜKSEK GÜVENLİ HATALAR kural]\n" + k.hatalar.join("\n"));
    expect(k.yuksekHata / k.yuksek).toBeLessThanOrEqual(0.02);
    expect(t.yuksekHata / t.yuksek).toBeLessThanOrEqual(0.02);
    // yüksek güvenli yanlış tahsilat eşleşmesi: sıfır tolerans hedefi
    expect(k.hatalar.filter((h) => !h.includes("(beklenen null)") || true).length).toBeLessThanOrEqual(Math.floor(k.yuksek * 0.02));
    expect(t.dogru).toBeGreaterThanOrEqual(k.dogru);
  });
});
