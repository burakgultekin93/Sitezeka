"use server";
import { izinMesaji } from "@/lib/yetki";
import { revalidatePath } from "next/cache";
import { eksikListesi, genelKurulPeriyodu, GENEL_KURUL_ANAHTARI, VARSAYILAN_YUKUMLULUKLER } from "@sitezeka/takvim";
import { db } from "@/lib/db";
import { BUGUN } from "@/lib/veri/daireler";
import { demoModuAcik } from "@/lib/veri/banka";
import { yukumlulukleriYukle, SON_AY } from "@/lib/veri/takvim";
import type { TakvimSonuc } from "@/lib/veri/takvim-tipler";

const KULLANICI = "Demo yönetici";
const gun = (t: string) => new Date(`${t}T00:00:00Z`);
const yenile = () => { for (const p of ["/takvim", "/panel"]) revalidatePath(p); };

export interface YapildiGirdi {
  yukumlulukId: string;
  donem: string;
  tarih: string;
  not: string;
  belge: string;
}

/** Yapıldı işareti: insan koyar, hiçbir şey sessizce yapılmaz. Değişiklik DenetimIzi'ne yazılır. */
export async function yapildiIsaretle(g: YapildiGirdi): Promise<TakvimSonuc> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { tamam: false, mesaj: y }; }
  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(g.tarih) || Number.isNaN(Date.parse(g.tarih))) return { tamam: false, mesaj: "Yapıldığı tarihi gün.ay.yıl olarak girin." };
    if (g.tarih > BUGUN) return { tamam: false, mesaj: "Yapıldığı tarih bugünden sonra olamaz." };
    const not = g.not.trim().slice(0, 300);
    const belge = g.belge.trim().slice(0, 120);
    const { siteId, yuk, kayit, takipBasi } = await yukumlulukleriYukle();
    const olay = eksikListesi(yuk, kayit, BUGUN, { baslangic: takipBasi, bitis: `${SON_AY}-31` }).olaylar.find((o) => o.yukumlulukId === g.yukumlulukId && o.donem === g.donem);
    if (!olay) return { tamam: false, mesaj: "Bu yükümlülük dönemi bulunamadı." };
    if (olay.durum === "YAPILDI") return { tamam: false, mesaj: "Bu madde zaten yapıldı olarak işaretli." };
    const notMetni = [not, belge ? `Belge: ${belge}` : ""].filter(Boolean).join(" · ") || null;

    await db.$transaction(async (tx) => {
      const eski = await tx.yukumlulukKaydi.findUnique({ where: { yukumlulukId_donem: { yukumlulukId: g.yukumlulukId, donem: g.donem } } });
      const k = await tx.yukumlulukKaydi.upsert({
        where: { yukumlulukId_donem: { yukumlulukId: g.yukumlulukId, donem: g.donem } },
        create: { siteId, yukumlulukId: g.yukumlulukId, donem: g.donem, sonTarih: gun(olay.vade), durum: "YAPILDI", tamamlanma: gun(g.tarih), not: notMetni },
        update: { durum: "YAPILDI", tamamlanma: gun(g.tarih), not: notMetni },
      });
      await tx.denetimIzi.create({
        data: {
          siteId, tablo: "YukumlulukKaydi", kayitId: k.id, islem: eski ? "DUZELT" : "OLUSTUR", kullanici: KULLANICI,
          onceki: eski ? JSON.stringify({ durum: eski.durum, tamamlanma: eski.tamamlanma?.toISOString() ?? null, not: eski.not }) : null,
          sonraki: JSON.stringify({ ad: olay.ad, donem: g.donem, tarih: g.tarih, not, belge }),
          neden: "Yönetici yapıldı olarak işaretledi",
        },
      });
    });
    yenile();
    return { tamam: true, mesaj: `${olay.ad} yapıldı olarak kaydedildi.` };
  } catch {
    return { tamam: false, mesaj: "Kayıt tamamlanamadı. Hiçbir şey kaydedilmedi; tekrar deneyin." };
  }
}

/** Şablon paketinden seçilenleri ekler. Takip bir sonraki aydan başlar (geçmiş aylar sahte eksik üretmesin). */
export async function sablonEkle(anahtarlar: string[]): Promise<TakvimSonuc> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { tamam: false, mesaj: y }; }
  try {
    const secilen = VARSAYILAN_YUKUMLULUKLER.filter((s) => anahtarlar.includes(s.anahtar));
    if (secilen.length === 0) return { tamam: false, mesaj: "Eklemek için en az bir şablon seçin." };
    const { siteId, yuk } = await yukumlulukleriYukle();
    const var_ = new Set(yuk.map((y) => y.ad));
    const eklenecek = secilen.filter((s) => !var_.has(s.ad));
    if (eklenecek.length === 0) return { tamam: false, mesaj: "Seçilen yükümlülükler zaten ekli." };
    const [y, a] = BUGUN.split("-").map(Number) as [number, number];
    const ilk = a === 12 ? `${y + 1}-01-01` : `${y}-${String(a + 1).padStart(2, "0")}-01`;
    const gkAyar = await db.siteAyar.findUnique({ where: { siteId }, select: { genelKurulPeriyot: true } }); // P6-B: olağan genel kurul periyodu site ayarından
    await db.$transaction(async (tx) => {
      for (const s of eklenecek) {
        const k = await tx.yukumluluk.create({
          data: {
            siteId, ad: s.ad, tur: s.kategori, periyot: s.anahtar === GENEL_KURUL_ANAHTARI ? genelKurulPeriyodu(gkAyar?.genelKurulPeriyot) : s.periyot, baslangic: gun(ilk),
            vadeGunu: s.vadeGunu === "SON_GUN" ? 0 : s.vadeGunu, aylar: s.aylar ? JSON.stringify(s.aylar) : null,
          },
        });
        await tx.denetimIzi.create({
          data: { siteId, tablo: "Yukumluluk", kayitId: k.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ ad: s.ad, anahtar: s.anahtar, baslangic: ilk }), neden: "Şablon paketinden eklendi" },
        });
      }
    });
    yenile();
    return { tamam: true, mesaj: `${eklenecek.length} yükümlülük eklendi. Takip gelecek aydan başlar.` };
  } catch {
    return { tamam: false, mesaj: "Eklenemedi. Hiçbir şey kaydedilmedi; tekrar deneyin." };
  }
}

/** Yalnız DEMO_MODE: bu ekranda yapılan işaretleri geri alır, eklenen yükümlülükleri siler. */
export async function takvimDemoSifirla(): Promise<TakvimSonuc> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { tamam: false, mesaj: y }; }
  if (!demoModuAcik()) return { tamam: false, mesaj: "Sıfırlama yalnızca demo modunda kullanılabilir." };
  try {
    const { siteId } = await yukumlulukleriYukle();
    const sayi = await db.$transaction(async (tx) => {
      const izler = await tx.denetimIzi.findMany({ where: { siteId, kullanici: KULLANICI, tablo: { in: ["YukumlulukKaydi", "Yukumluluk"] } }, orderBy: { zaman: "asc" } });
      let n = 0;
      const gorulen = new Set<string>();
      for (const iz of izler.filter((i) => i.tablo === "YukumlulukKaydi")) {
        if (gorulen.has(iz.kayitId)) continue;
        gorulen.add(iz.kayitId);
        if (iz.onceki) {
          const o = JSON.parse(iz.onceki) as { durum: "BEKLIYOR" | "GECIKTI" | "YAPILDI"; tamamlanma: string | null; not: string | null };
          await tx.yukumlulukKaydi.updateMany({ where: { id: iz.kayitId }, data: { durum: o.durum, tamamlanma: o.tamamlanma ? new Date(o.tamamlanma) : null, not: o.not } });
        } else {
          await tx.yukumlulukKaydi.deleteMany({ where: { id: iz.kayitId } });
        }
        n++;
      }
      const eklenenler = izler.filter((i) => i.tablo === "Yukumluluk" && i.islem === "OLUSTUR").map((i) => i.kayitId);
      await tx.yukumlulukKaydi.deleteMany({ where: { yukumlulukId: { in: eklenenler } } });
      await tx.yukumluluk.deleteMany({ where: { id: { in: eklenenler } } });
      n += eklenenler.length;
      await tx.denetimIzi.deleteMany({ where: { id: { in: izler.map((i) => i.id) } } });
      return n;
    });
    yenile();
    return { tamam: true, mesaj: sayi > 0 ? "Demo verisi sıfırlandı." : "Sıfırlanacak bir değişiklik yoktu." };
  } catch {
    return { tamam: false, mesaj: "Sıfırlanamadı. Tekrar deneyin." };
  }
}
