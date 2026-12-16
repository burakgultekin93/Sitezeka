"use server";
import { izinMesaji } from "@/lib/yetki";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { faturaDogrula, faturaOku, faturaTuruAltGrubaCoz, okunamadiSonucu, type FaturaTaslagi } from "@sitezeka/fatura";
import { db } from "@/lib/db";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";
import { demoModuAcik } from "@/lib/veri/banka";
import { demoVerisiniSifirla } from "@/lib/veri/demo-sifirla";
import { faturaDagitimiFisleTx } from "@/lib/veri/gider-yonetim";
import { FinansHatasi } from "@/lib/veri/finans-ortak";
import { dagitimDaireleri, mevcutFaturalar, onizlemeSeti, ORNEKLER } from "@/lib/veri/fatura";
import { type Anahtar, type FaturaForm, type IslemSonucu, type OkumaSonucu, type OnizlemeSeti } from "@/lib/veri/fatura-tipler";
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
    // GD-1: OCR/DEMO eski tür değerini (ELEKTRIK/SU/DOGALGAZ/DIGER) ilgili gider alt grubunun id'sine eşler; pasif/bulunamazsa boş kalır (yönetici seçer).
    if (taslak.faturaTuru) {
      const c = await altGrubuCoz((await siteGetir()).id, taslak.faturaTuru);
      taslak = { ...taslak, faturaTuru: c.grup && c.secilebilir ? c.grup.id : null };
    }
    const onizleme = await onizlemeSeti(taslak.tutarKurus);
    return { tamam: true, ad, gorsel: gorselUrl(mime, icerik), taslak, onizleme };
  } catch {
    return hataSonucu("Fatura okunamadı, lütfen alanları elle girin.");
  }
}

/** GD-1: fatura türü = gider alt grubu. Değer alt grup ID'si, kodu ya da eski ELEKTRIK/SU/DOGALGAZ/DIGER olabilir. */
async function altGrubuCoz(siteId: string, deger: string | null | undefined) {
  const tum = await db.giderGrubu.findMany({ where: { siteId } });
  const alt = tum.filter((g) => g.ustGrupId);
  const g = faturaTuruAltGrubaCoz(deger, alt);
  const ana = g ? tum.find((x) => x.id === g.ustGrupId) ?? null : null;
  return { grup: g, ana, secilebilir: !!g && g.aktif && !!ana && ana.aktif };
}

function formdanTaslak(f: FaturaForm, eski?: Pick<FaturaTaslagi, "alanGuven">): FaturaTaslagi {
  const bos = (s: string) => (s.trim() === "" ? null : s.trim());
  return {
    tedarikci: bos(f.tedarikci),
    faturaTuru: f.faturaTuru.trim() === "" ? null : f.faturaTuru.trim(),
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
  { const y = await izinMesaji("gider.gir"); if (y) return { tamam: false, mesaj: y }; }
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
    const site = await siteGetir();
    const cozulen = await altGrubuCoz(site.id, t.faturaTuru);
    if (!cozulen.grup) return { tamam: false, mesaj: "Fatura türü (alt grup) bulunamadı; yeniden seçin.", hatalar: ["Fatura türü bulunamadı."] };
    if (!cozulen.secilebilir) return { tamam: false, mesaj: `"${cozulen.grup.ad}" alt grubu pasif; etkin bir alt grup seçin.`, hatalar: ["Alt grup pasif."] };
    const altGrup = cozulen.grup;
    const tur = altGrup.kalemKodu ?? "DIGER"; // kalem: alt grubun kalemi (Elektrik/Su/Doğalgaz/Yakıt), yoksa Diğer
    const kalem = await db.kalem.findFirst({ where: { siteId: site.id, kod: tur } }) ?? await db.kalem.findFirst({ where: { siteId: site.id, kod: "DIGER" } });
    if (!kalem) return { tamam: false, mesaj: "Uygun gider kalemi bulunamadı." };
    const set = await onizlemeSeti(tutarKurus);
    if (!set) return { tamam: false, mesaj: "Dağıtım hesaplanamadı." };
    const dagitim = set[anahtar];
    if (!dagitim) return { tamam: false, mesaj: set.arsaPayiNeden ?? "Seçilen dağıtım anahtarı kullanılamıyor.", hatalar: [set.arsaPayiNeden ?? "Dağıtım anahtarı kullanılamıyor."] };
    if (dagitim.satirlar.reduce((s, r) => s + r.payKurus, 0) !== tutarKurus) return { tamam: false, mesaj: "Dağıtım toplamı fatura tutarına eşit değil; işlem durduruldu." };

    const donem = donemBitis.slice(0, 7);
    // Vade: son ödeme geçmişteyse sakini anında gecikmiş göstermemek için bugünden 15 gün sonrası kullanılır.
    const sonOdeme = t.sonOdemeTarihi ?? donemBitis;
    const vadeIso = sonOdeme > BUGUN ? sonOdeme : new Date(Date.parse(`${BUGUN}T00:00:00Z`) + 15 * 86_400_000).toISOString().slice(0, 10);
    const guvenler = Object.values(t.alanGuven);
    const ocr = guvenler.length ? String(Math.min(...guvenler) / 100) : null;
    const daireler = await dagitimDaireleri();
    const kodDaire = new Map(daireler.map((d) => [d.id, d.kod]));

    await db.$transaction(async (tx) => {
      const g = await tx.gider.create({
        data: {
          siteId: site.id, kalemId: kalem.id, tedarikci, donem, tutarKurus,
          sonOdeme: new Date(`${sonOdeme}T00:00:00Z`), giderGrubuId: altGrup.id, dagitimAnahtari: anahtar, durum: "ONAYLI", aciklama: `Fatura: ${tedarikci} ${donem}`, ocrGuven: ocr, belgeDosya: ad === "Elle girildi" ? null : ad,
        },
      });
      await tx.denetimIzi.create({
        data: {
          siteId: site.id, tablo: "Gider", kayitId: g.id, islem: "OLUSTUR", kullanici: KULLANICI,
          sonraki: JSON.stringify({ tedarikci, tur, altGrup: altGrup.ad, anaGrup: cozulen.ana?.ad ?? null, giderGrubuId: altGrup.id, donemBaslangic, donemBitis, aboneNo: t.aboneNo ?? null, tutarKurus, anahtar, daireSayisi: dagitim.satirlar.length, belge: ad, aciklama: `Fatura: ${tedarikci} ${donem}` }),
          neden: ad === "Elle girildi" ? "Fatura elle girildi, yönetici kontrol edip onayladı" : "Fatura fotoğraftan okundu, yönetici kontrol edip onayladı",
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
      // RP4-2: gider + dağıtım + tahakkuk + muhasebe fişleri TEK transaction; fiş yazılamazsa hiçbiri yazılmaz.
      await faturaDagitimiFisleTx(tx, site.id, g.id, BUGUN);
      return g;
    }, { timeout: 60_000, maxWait: 20_000 });
    yenile();
    return { tamam: true, sayi: dagitim.satirlar.length, toplamKurus: tutarKurus, mesaj: `Fatura kaydedildi ve ${dagitim.satirlar.length} daireye dağıtıldı.` };
  } catch (e) {
    if (e instanceof FinansHatasi) return { tamam: false, mesaj: `Fatura kaydedilmedi, hiçbir kayıt yazılmadı: ${e.message}` };
    return { tamam: false, mesaj: "Kayıt tamamlanamadı. Hiçbir şey kaydedilmedi; tekrar deneyin." };
  }
}

/** Yalnız DEMO_MODE: demo verisini baştan kurar (pnpm demo:sifirla ile aynı; muhasebe fişleri dahil). */
export async function faturaDemoSifirla(): Promise<IslemSonucu> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { tamam: false, mesaj: y }; }
  if (!demoModuAcik()) return { tamam: false, mesaj: "Sıfırlama yalnızca demo modunda kullanılabilir." };
  try {
    await demoVerisiniSifirla();
  } catch {
    return { tamam: false, mesaj: "Demo verisi sıfırlanamadı. Terminalde `pnpm demo:sifirla` çalıştırın." };
  }
  for (const p of ["/faturalar", "/panel", "/daireler", "/bakiye", "/banka", "/tahsilat", "/kasa", "/giderler", "/cari"]) revalidatePath(p);
  return { tamam: true, mesaj: "Demo verisi sıfırlandı." };
}
