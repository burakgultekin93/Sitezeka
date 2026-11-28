"use server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { faturaDogrula, faturaOku, okunamadiSonucu, type FaturaTaslagi, type FaturaTuru } from "@sitezeka/fatura";
import { db } from "@/lib/db";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";
import { demoModuAcik } from "@/lib/veri/banka";
import { FATURA_KAYNAKLI, dagitimDaireleri, mevcutFaturalar, onizlemeSeti, ORNEKLER } from "@/lib/veri/fatura";
import { TURLER, type Anahtar, type FaturaForm, type IslemSonucu, type OkumaSonucu, type OnizlemeSeti } from "@/lib/veri/fatura-tipler";
import { tutarMetniniCevir } from "@/lib/format";

const KULLANICI = "Demo yönetici";
const MAX_BAYT = 6_000_000;

function yenile() {
  for (const p of ["/faturalar", "/panel", "/daireler", "/bakiye"]) revalidatePath(p);
}

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

function gorselUrl(mime: string, icerik: Uint8Array): string | null {
  if (!mime.startsWith("image/")) return null;
  return `data:${mime};base64,${Buffer.from(icerik).toString("base64")}`;
}

/** Fotoğraf/PDF ya da örnek dosya adı alır, alanları okur. Hiçbir kayıt yazmaz; demo asla fırlatmaz. */
export async function faturaOkuAction(fd: FormData): Promise<OkumaSonucu> {
  const hataSonucu = (mesaj: string, ad = "fatura"): OkumaSonucu => ({ tamam: true, mesaj, ad, gorsel: null, taslak: okunamadiSonucu(mesaj), onizleme: null });
  try {
    let ad = "fatura";
    let mime = "application/octet-stream";
    let icerik: Uint8Array;
    const ornek = fd.get("ornek");
    const dosya = fd.get("dosya");
    if (typeof ornek === "string" && ornek) {
      const o = ORNEKLER.find((x) => x.ad === ornek);
      if (!o) return hataSonucu("Örnek fatura bulunamadı.");
      icerik = await readFile(path.resolve(process.cwd(), "../../demo-dosyalar/faturalar", o.ad));
      ad = o.ad; mime = "image/svg+xml";
    } else if (dosya instanceof File) {
      if (dosya.size > MAX_BAYT) return hataSonucu("Dosya çok büyük (en fazla 6 MB). Alanları elle girebilirsiniz.", dosya.name);
      icerik = new Uint8Array(await dosya.arrayBuffer());
      ad = dosya.name; mime = dosya.type || mime;
    } else {
      return hataSonucu("Dosya alınamadı. Alanları elle girebilirsiniz.");
    }
    const demoMode = demoModuAcik();
    if (demoMode) await bekle(1500); // DEMO: gerçek okuma süresi hissi
    let taslak: FaturaTaslagi;
    try {
      taslak = await faturaOku({ ad, icerik, mime }, { demoMode, mevcutFaturalar: await mevcutFaturalar() });
    } catch {
      taslak = okunamadiSonucu("Fatura okunamadı, lütfen alanları elle girin.");
    }
    const onizleme = await onizlemeSeti(taslak.tutarKurus);
    return { tamam: true, ad, gorsel: gorselUrl(mime, icerik), taslak, onizleme };
  } catch {
    return hataSonucu("Fatura okunamadı, lütfen alanları elle girin.");
  }
}

function formdanTaslak(f: FaturaForm, eski?: Pick<FaturaTaslagi, "alanGuven">): FaturaTaslagi {
  const bos = (s: string) => (s.trim() === "" ? null : s.trim());
  return {
    tedarikci: bos(f.tedarikci),
    faturaTuru: (TURLER as readonly string[]).includes(f.faturaTuru) ? (f.faturaTuru as FaturaTuru) : null,
    donemBaslangic: bos(f.donemBaslangic), donemBitis: bos(f.donemBitis), sonOdemeTarihi: bos(f.sonOdemeTarihi),
    tutarKurus: tutarMetniniCevir(f.tutar), aboneNo: bos(f.aboneNo),
    alanGuven: eski?.alanGuven ?? {}, uyarilar: [],
  };
}

/** Düzenleme sonrası: uyarıları ve iki anahtarın dağıtımını yeniden hesaplar (kayıt yazmaz). */
export async function yenidenHesapla(f: FaturaForm, alanGuven: FaturaTaslagi["alanGuven"]): Promise<{ uyarilar: FaturaTaslagi["uyarilar"]; onizleme: OnizlemeSeti }> {
  const t = formdanTaslak(f, { alanGuven });
  return { uyarilar: faturaDogrula(t, await mevcutFaturalar()), onizleme: await onizlemeSeti(t.tutarKurus) };
}

export async function faturaOnayla(f: FaturaForm, anahtar: Anahtar, ad: string, alanGuven: FaturaTaslagi["alanGuven"]): Promise<IslemSonucu> {
  try {
    const t = formdanTaslak(f, { alanGuven });
    if (!t.tedarikci) return { tamam: false, mesaj: "Tedarikçi adı boş olamaz.", hatalar: ["Tedarikçi adı boş olamaz."] };
    if (!t.faturaTuru) return { tamam: false, mesaj: "Fatura türünü seçin.", hatalar: ["Fatura türünü seçin."] };
    const hatalar = faturaDogrula(t, []).filter((u) => u.seviye === "HATA").map((u) => u.mesaj);
    if (hatalar.length > 0 || t.tutarKurus === null || !t.donemBitis || !t.donemBaslangic) {
      return { tamam: false, mesaj: "Önce işaretli alanları düzeltin.", hatalar };
    }
    const tutarKurus = t.tutarKurus;
    const donemBitis = t.donemBitis;
    const donemBaslangic = t.donemBaslangic;
    const tedarikci = t.tedarikci;
    const tur = t.faturaTuru;

    const site = await siteGetir();
    const kalem = await db.kalem.findFirst({ where: { siteId: site.id, kod: tur } }) ?? await db.kalem.findFirst({ where: { siteId: site.id, kod: "DIGER" } });
    if (!kalem) return { tamam: false, mesaj: "Uygun gider kalemi bulunamadı." };
    const set = await onizlemeSeti(tutarKurus);
    if (!set) return { tamam: false, mesaj: "Dağıtım hesaplanamadı." };
    const dagitim = set[anahtar];
    if (dagitim.satirlar.reduce((s, r) => s + r.payKurus, 0) !== tutarKurus) return { tamam: false, mesaj: "Dağıtım toplamı fatura tutarına eşit değil; işlem durduruldu." };

    const donem = donemBitis.slice(0, 7);
    // Vade: son ödeme geçmişteyse sakini anında gecikmiş göstermemek için bugünden 15 gün sonrası kullanılır.
    const sonOdeme = t.sonOdemeTarihi ?? donemBitis;
    const vadeIso = sonOdeme > BUGUN ? sonOdeme : new Date(Date.parse(`${BUGUN}T00:00:00Z`) + 15 * 86_400_000).toISOString().slice(0, 10);
    const guvenler = Object.values(t.alanGuven);
    const ocr = guvenler.length ? String(Math.min(...guvenler) / 100) : null;
    const daireler = await dagitimDaireleri();
    const kodDaire = new Map(daireler.map((d) => [d.id, d.kod]));

    const gider = await db.$transaction(async (tx) => {
      const g = await tx.gider.create({
        data: {
          siteId: site.id, kalemId: kalem.id, tedarikci, donem, tutarKurus,
          sonOdeme: new Date(`${sonOdeme}T00:00:00Z`), dagitimAnahtari: anahtar, durum: "ONAYLI", ocrGuven: ocr, belgeDosya: ad,
        },
      });
      await tx.denetimIzi.create({
        data: {
          siteId: site.id, tablo: "Gider", kayitId: g.id, islem: "OLUSTUR", kullanici: KULLANICI,
          sonraki: JSON.stringify({ tedarikci, tur, donemBaslangic, donemBitis, aboneNo: t.aboneNo ?? null, tutarKurus, anahtar, daireSayisi: dagitim.satirlar.length, belge: ad }),
          neden: "Fatura fotoğraftan okundu, yönetici kontrol edip onayladı",
        },
      });
      for (const s of dagitim.satirlar) {
        await tx.giderDagitim.create({ data: { siteId: site.id, giderId: g.id, daireId: s.id, tutarKurus: s.payKurus } });
        const th = await tx.tahakkuk.create({
          data: {
            siteId: site.id, daireId: s.id, kalemId: kalem.id, donem, tutarKurus: s.payKurus, vade: new Date(`${vadeIso}T00:00:00Z`),
            giderId: g.id, aciklama: `${tedarikci} faturası (${anahtar === "ESIT" ? "eşit" : "arsa payı"} dağıtım)`,
          },
        });
        await tx.denetimIzi.create({
          data: { siteId: site.id, tablo: "Tahakkuk", kayitId: th.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ daire: kodDaire.get(s.id), tutarKurus: s.payKurus, giderId: g.id }), neden: "Fatura dağıtımı" },
        });
      }
      return g;
    }, { timeout: 60_000, maxWait: 20_000 });
    void gider;
    yenile();
    return { tamam: true, sayi: dagitim.satirlar.length, toplamKurus: tutarKurus, mesaj: `Fatura kaydedildi ve ${dagitim.satirlar.length} daireye dağıtıldı.` };
  } catch {
    return { tamam: false, mesaj: "Kayıt tamamlanamadı. Hiçbir şey kaydedilmedi; tekrar deneyin." };
  }
}

/** Yalnız DEMO_MODE: fatura kaynaklı gider, dağıtım ve tahakkukları siler. */
export async function faturaDemoSifirla(): Promise<IslemSonucu> {
  if (!demoModuAcik()) return { tamam: false, mesaj: "Sıfırlama yalnızca demo modunda kullanılabilir." };
  const site = await siteGetir();
  const sayi = await db.$transaction(async (tx) => {
    const giderler = await tx.gider.findMany({ where: { siteId: site.id, ...FATURA_KAYNAKLI }, select: { id: true } });
    const gIds = giderler.map((g) => g.id);
    const tah = await tx.tahakkuk.findMany({ where: { siteId: site.id, giderId: { in: gIds } }, select: { id: true } });
    const tIds = tah.map((t) => t.id);
    await tx.mahsup.deleteMany({ where: { tahakkukId: { in: tIds } } });
    await tx.tahakkuk.deleteMany({ where: { id: { in: tIds } } });
    await tx.giderDagitim.deleteMany({ where: { giderId: { in: gIds } } });
    await tx.gider.deleteMany({ where: { id: { in: gIds } } });
    await tx.denetimIzi.deleteMany({ where: { siteId: site.id, OR: [{ tablo: "Gider", kayitId: { in: gIds } }, { tablo: "Tahakkuk", kayitId: { in: tIds } }] } });
    await tx.denetimIzi.create({ data: { siteId: site.id, tablo: "Gider", kayitId: "demo", islem: "DUZELT", kullanici: KULLANICI, neden: `DEMO sıfırlama: ${gIds.length} fatura ve ${tIds.length} borçlandırma silindi` } });
    return gIds.length;
  }, { timeout: 60_000, maxWait: 20_000 });
  yenile();
  return { tamam: true, sayi, mesaj: "Demo verisi sıfırlandı." };
}
