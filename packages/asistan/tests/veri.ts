import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Kayit, Yukumluluk } from "@sitezeka/takvim";
import type { AsistanVeri } from "../src/index.js";

const KLASOR = fileURLToPath(new URL("../../../demo-dosyalar/demo-veri/", import.meta.url));
const oku = <T>(f: string): T => JSON.parse(readFileSync(KLASOR + f, "utf8")) as T;

export function demoVeri(): AsistanVeri {
  const site = oku<{ referansTarih: string; ad: string }>("site.json");
  const kisiler = oku<{ kisiler: Array<{ ad: string; soyad: string; rol: string; daireId: string }> }>("kisiler.json").kisiler;
  const th = oku<{ tahakkuklar: Array<{ id: string; daireId: string; kalemKod: string; donem: string; vade: string; tutar: number }> }>("tahakkuklar.json").tahakkuklar;
  const od = oku<{ odemeler: Array<{ daireId: string; tarih: string; tutar: number }> }>("odemeler.json").odemeler;
  const yk = oku<{ yukumlulukler: Array<{ id: string; ad: string; tur: string; periyot: string; vadeGun: number }>; olaylar: Array<{ yukumlulukId: string; donem: string; durum: string; tamamlanmaTarihi?: string }> }>("yukumlulukler.json");
  const kodlar = [...new Set(th.map((t) => t.daireId))];
  const PERIYOT: Record<string, Yukumluluk["periyot"]> = { aylik: "AYLIK", "6ay": "ALTI_AYLIK", "yaz-kis": "MEVSIMLIK" };
  const KATEGORI: Record<string, Yukumluluk["kategori"]> = { bakim: "BAKIM", maas: "MAAS", fatura: "FATURA", hizmet: "HIZMET" };
  const yukumlulukler: Yukumluluk[] = yk.yukumlulukler.map((y) => ({
    id: y.id, ad: y.ad, kategori: KATEGORI[y.tur] ?? "HIZMET", periyot: PERIYOT[y.periyot] ?? "AYLIK",
    baslangic: "2026-06-01", vadeGunu: y.vadeGun, ...(y.periyot === "yaz-kis" ? { aylar: [6, 11] } : {}),
  }));
  const kayitlar: Kayit[] = yk.olaylar.filter((o) => o.durum === "yapildi").map((o) => ({
    yukumlulukId: o.yukumlulukId, donem: o.donem, durum: "YAPILDI", tamamlanma: o.tamamlanmaTarihi ?? null,
  }));
  return {
    siteAd: site.ad,
    bugun: site.referansTarih,
    daireler: kodlar.map((kod) => {
      const m = kisiler.find((k) => k.daireId === kod && k.rol === "malik");
      return { kod, blok: kod.split("-")[0]!, malikAd: m ? `${m.ad} ${m.soyad}` : undefined };
    }),
    tahakkuklar: th.map((t) => ({ id: t.id, daire: t.daireId, kalem: t.kalemKod, donem: t.donem, vade: t.vade, tutarKurus: t.tutar })),
    odemeler: od.map((o) => ({ daire: o.daireId, tarih: o.tarih, tutarKurus: o.tutar })),
    yukumlulukler, kayitlar,
    bankaBekleyen: [
      { sira: 41, tarih: "2026-11-20", tutarKurus: 150000, oneriDaire: "C-6", guven: 55 },
      { sira: 42, tarih: "2026-11-22", tutarKurus: 98000, oneriDaire: null, guven: null },
    ],
    genelKurul: { sonToplantiTarihi: "2026-03-14", planliToplantiTarihi: "2026-12-20", cagriGonderildi: false },
  };
}
