"use server";
// DZ-2: daire kartı olmayan sayfalar (Tahsilat, Giderler) için daire kartı verisi. Yalnız okuma; bakiye hesabı veri katmanından (daireListesiGetir) gelir.
import { kodNorm } from "@/lib/daire-kod";
import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol, izinMesaji } from "@/lib/yetki";
import { sar, type Sonuc } from "./finans-ortak";
import { daireListesiGetir, type DaireListeSatiri } from "./liste-filtre";

export async function daireKartiSatiriEylem(kod: string): Promise<Sonuc<{ satir: DaireListeSatiri | null; onizleme: boolean }>> {
  return sar("daireKartiSatiri", async () => {
    const k = kodNorm(String(kod ?? ""));
    const kisiGorur = await izinKontrol(await aktifBaglam(), "okuma.kisi");
    const satir = (await daireListesiGetir({ ids: [k] }, { kisiGorur })).satirlar[0] ?? null;
    return { satir, onizleme: (await izinMesaji("okuma.mali")) === null };
  });
}
