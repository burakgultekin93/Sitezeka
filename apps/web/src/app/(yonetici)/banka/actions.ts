"use server";
import { izinMesaji } from "@/lib/yetki";
import { daireKodu } from "@/lib/daire-kod";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { EkstreHatasi } from "@sitezeka/eslestirme";
import { db } from "@/lib/db";
import { siteGetir } from "@/lib/veri/daireler";
import { tutarMetniniCevir } from "@/lib/format";
import { bankaVeriGetir, demoModuAcik, ekstreIceAktar } from "@/lib/veri/banka";
import { demoVerisiniSifirla } from "@/lib/veri/demo-sifirla";
import { BANKA_KASASI_YOK_MESAJI, bankaKasasiVarMi, bankaOnayiFisleTx } from "@/lib/veri/tahsilat";
import { FinansHatasi } from "@/lib/veri/finans-ortak";
import { daireOdemesiMi, durumOnayiMi, topluOnayaUygun, type BankaSatir } from "@/lib/veri/banka-tipler";

const KULLANICI = "Demo yönetici";
export interface IslemSonucu { tamam: boolean; mesaj: string; sayi?: number; toplamKurus?: number }

function yenile() {
  revalidatePath("/banka");
  revalidatePath("/panel");
  revalidatePath("/daireler");
  revalidatePath("/bakiye");
}

export async function ekstreYukle(csv: string): Promise<IslemSonucu> {
  { const y = await izinMesaji("tahsilat.gir"); if (y) return { tamam: false, mesaj: y }; }
  try {
    if (csv.length > 2_000_000) return { tamam: false, mesaj: "Dosya çok büyük (en fazla 2 MB)." };
    const s = await ekstreIceAktar(csv);
    yenile();
    return s.eklenen === 0
      ? { tamam: true, sayi: 0, mesaj: "Bu dosya daha önce yüklenmiş; aynı satırlar ikinci kez eklenmedi. Bekleyen hareketler listeleniyor." }
      : { tamam: true, sayi: s.eklenen, mesaj: `${s.eklenen} satır okundu${s.tekrar ? `, ${s.tekrar} satır daha önce yüklenmişti` : ""}.` };
  } catch (e) {
    if (e instanceof EkstreHatasi) return { tamam: false, mesaj: `Dosya okunamadı. ${e.message}` };
    return { tamam: false, mesaj: "Dosya okunamadı. Tarih, açıklama ve tutar sütunlarını içeren bir CSV seçin." };
  }
}

/** Elle banka hareketi: ekstre satırıyla aynı kayıt (YENI), aynı eşleştirme ve onay yolundan geçer. */
export async function hareketElleEkle(g: { tarih: string; aciklama: string; tutar: string; yon: "GELEN" | "GIDEN" }): Promise<IslemSonucu> {
  { const y = await izinMesaji("tahsilat.gir"); if (y) return { tamam: false, mesaj: y }; }
  const aciklama = g.aciklama.replace(/[\r\n;\t]+/g, " ").trim().slice(0, 200);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g.tarih) || Number.isNaN(Date.parse(`${g.tarih}T00:00:00Z`))) return { tamam: false, mesaj: "Geçerli bir tarih girin." };
  if (aciklama.length < 3) return { tamam: false, mesaj: "Açıklama en az 3 karakter olmalı (ör. gönderenin adı ve daire no)." };
  const kurus = tutarMetniniCevir(g.tutar);
  if (kurus === null || kurus <= 0) return { tamam: false, mesaj: "Tutarı pozitif girin (ör. 1.250,00); yönü ayrıca seçin." };
  try {
    const site = await siteGetir();
    const tutarKurus = g.yon === "GIDEN" ? -kurus : kurus;
    const hamSatir = `${g.tarih};${aciklama};${tutarKurus}`;
    const var_ = await db.bankaHareket.findFirst({ where: { siteId: site.id, dosyaHash: "ELLE", hamSatir }, select: { id: true } });
    if (var_) return { tamam: false, mesaj: "Aynı tarih, açıklama ve tutarda bir hareket zaten girilmiş." };
    const h = await db.bankaHareket.create({ data: { siteId: site.id, tarih: new Date(`${g.tarih}T00:00:00.000Z`), aciklama, tutarKurus, hamSatir, dosyaHash: "ELLE", durum: "YENI" } });
    await db.denetimIzi.create({ data: { siteId: site.id, tablo: "BankaHareket", kayitId: h.id, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify({ tarih: g.tarih, aciklama, tutarKurus }), neden: "Banka hareketi elle girildi" } });
    yenile();
    return { tamam: true, sayi: 1, mesaj: "Hareket eklendi; eşleştirme listesinde görünür. Onaylayana kadar hiçbir ödeme yazılmaz." };
  } catch {
    return { tamam: false, mesaj: "Hareket kaydedilemedi; tekrar deneyin." };
  }
}

/** demo-dosyalar altındaki örnek ekstreyi yükler. */
export async function ornekEkstreYukle(): Promise<IslemSonucu> {
  if (!demoModuAcik()) return { tamam: false, mesaj: "Örnek ekstre yalnızca demo modunda yüklenebilir." };
  { const y = await izinMesaji("tahsilat.gir"); if (y) return { tamam: false, mesaj: y }; }
  const csv = await readFile(path.resolve(process.cwd(), "../../demo-dosyalar/demo-veri/banka-ekstresi.csv"), "utf8");
  return ekstreYukle(csv);
}

interface OnayGirdisi { satir: BankaSatir; daireKod: string; kaynakNot: string }

async function odemeleriKaydet(girdiler: OnayGirdisi[]): Promise<{ sayi: number; toplamKurus: number }> {
  const site = await siteGetir();
  const daireler = await db.daire.findMany({ where: { siteId: site.id }, include: { blok: true } });
  const daireId = new Map(daireler.map((d) => [`${daireKodu(d.blok.ad, d.no)}`, d.id]));
  // Yalnızca hâlâ bekleyen ve ödemesi olmayan hareketler (çift ödeme olmaz)
  const bekleyen = await db.bankaHareket.findMany({
    where: { siteId: site.id, id: { in: girdiler.map((g) => g.satir.id) }, durum: { in: ["YENI", "ASKIDA"] }, odeme: null },
    select: { id: true, tarih: true, tutarKurus: true, kasaHesapId: true },
  });
  const hareket = new Map(bekleyen.map((h) => [h.id, h]));
  const islemler: { g: OnayGirdisi; h: (typeof bekleyen)[number]; dId: string }[] = [];
  let toplamKurus = 0;
  const odemeIds: string[] = [];
  for (const g of girdiler) {
    const h = hareket.get(g.satir.id);
    const dId = daireId.get(g.daireKod);
    if (!h || !dId || h.tutarKurus <= 0) continue;
    toplamKurus += h.tutarKurus;
    islemler.push({ g, h, dId });
  }
  // RP4-2: banka kasası tanımlı değilse onay BAŞTAN engellenir (hareketin kendi kasası yoksa varsayılan banka kasası gerekir).
  if (islemler.some(({ h }) => !h.kasaHesapId) && !(await bankaKasasiVarMi(db, site.id))) throw new FinansHatasi(BANKA_KASASI_YOK_MESAJI);
  // RP4-2: Odeme + hareket durumu + muhasebe fişi TEK transaction; biri başarısızsa hiçbiri yazılmaz.
  await db.$transaction(async (tx) => {
    for (const { g, h, dId } of islemler) {
      const odeme = await tx.odeme.create({
        data: { siteId: site.id, daireId: dId, tutarKurus: h.tutarKurus, tarih: h.tarih, kaynak: "BANKA", bankaHareketId: h.id },
      });
      odemeIds.push(odeme.id);
      await tx.bankaHareket.update({
        where: { id: h.id },
        data: { durum: "ONAYLI", oneriDaireId: dId, guven: String(g.satir.guven / 100), neden: g.satir.nedenler.join(" ") || null },
      });
      await tx.denetimIzi.create({
        data: {
          siteId: site.id, tablo: "Odeme", kayitId: odeme.id, islem: "OLUSTUR", kullanici: KULLANICI,
          sonraki: JSON.stringify({ daire: g.daireKod, tutarKurus: h.tutarKurus, bankaHareketId: h.id, guven: g.satir.guven, kaynak: g.satir.kaynak }),
          neden: g.kaynakNot,
        },
      });
    }
    // V2-03 adaptör: onaylanan banka ödemeleri için muhasebe fişi (TAHSILAT), aynı transaction içinde.
    if (odemeIds.length > 0) await bankaOnayiFisleTx(tx, site.id, odemeIds);
  }, { timeout: 60_000, maxWait: 20_000 });
  yenile();
  return { sayi: islemler.length, toplamKurus };
}

/** Gider/faiz satırlarında yalnız durum günceller (Gider kaydı bu görevde yok). */
async function durumOnayla(satirlar: BankaSatir[], kaynakNot: string): Promise<number> {
  const site = await siteGetir();
  const bekleyen = new Set((await db.bankaHareket.findMany({
    where: { siteId: site.id, id: { in: satirlar.map((s) => s.id) }, durum: { in: ["YENI", "ASKIDA"] }, odeme: null }, select: { id: true },
  })).map((h) => h.id));
  const liste = satirlar.filter((s) => bekleyen.has(s.id) && durumOnayiMi(s));
  await db.$transaction(async (tx) => {
    for (const s of liste) {
      await tx.bankaHareket.update({ where: { id: s.id }, data: { durum: "ONAYLI", guven: String(s.guven / 100), neden: s.nedenler.join(" ") || null } });
      await tx.denetimIzi.create({
        data: { siteId: site.id, tablo: "BankaHareket", kayitId: s.id, islem: "DUZELT", kullanici: KULLANICI, sonraki: JSON.stringify({ durum: "ONAYLI", tur: s.tur, kategori: s.kategori ?? null }), neden: kaynakNot },
      });
    }
  }, { timeout: 60_000, maxWait: 20_000 });
  return liste.length;
}

/** Onay hatasını gerçeği söyleyen mesaja çevirir (RP4-2): hata varsa hiçbir kayıt yazılmamıştır. */
function onayHatasi(e: unknown): IslemSonucu {
  if (e instanceof FinansHatasi) return { tamam: false, mesaj: e.message === BANKA_KASASI_YOK_MESAJI ? e.message : `Onay yapılmadı, hiçbir kayıt yazılmadı: ${e.message}` };
  return { tamam: false, mesaj: "Onay tamamlanamadı; hiçbir kayıt yazılmadı. Tekrar deneyin." };
}

/** Yüksek güvenli KURAL eşleşmelerini onaylar. Liste sunucuda yeniden hesaplanır; AI satırları asla girmez. */
export async function topluOnayla(): Promise<IslemSonucu> {
  { const y = await izinMesaji("tahsilat.gir"); if (y) return { tamam: false, mesaj: y }; }
  const veri = await bankaVeriGetir();
  const uygun = veri.satirlar.filter(topluOnayaUygun);
  if (uygun.length === 0) return { tamam: false, mesaj: "Onaylanacak yüksek güvenli satır yok." };
  let s: { sayi: number; toplamKurus: number };
  try {
    s = await odemeleriKaydet(uygun.filter(daireOdemesiMi).map((satir) => ({ satir, daireKod: satir.daire!, kaynakNot: "Banka eşleştirme: toplu onay (yüksek güven, kural)" })));
  } catch (e) { return onayHatasi(e); }
  const diger = await durumOnayla(uygun, "Banka eşleştirme: toplu onay, gider/faiz satırı (yalnız durum güncellemesi)");
  yenile();
  return { tamam: true, sayi: s.sayi, toplamKurus: s.toplamKurus, mesaj: `${s.sayi} ödeme kaydedildi${diger ? `, ${diger} gider/faiz satırı onaylandı` : ""}.` };
}

/** Tek satır onayı (AI önerisi ya da elle düzeltilmiş daire). */
export async function tekOnayla(hareketId: string, daireKod: string): Promise<IslemSonucu> {
  { const y = await izinMesaji("tahsilat.gir"); if (y) return { tamam: false, mesaj: y }; }
  const veri = await bankaVeriGetir();
  const satir = veri.satirlar.find((s) => s.id === hareketId);
  if (!satir || satir.tutarKurus <= 0) return { tamam: false, mesaj: "Bu satır artık onaylanamaz." };
  if (!veri.daireler.some((d) => d.kod === daireKod)) return { tamam: false, mesaj: "Daire bulunamadı." };
  const duzeltildi = satir.daire !== daireKod;
  const kaynak = satir.kaynak === "AI" ? "AI önerisi" : "kural önerisi";
  let s: { sayi: number; toplamKurus: number };
  try {
    s = await odemeleriKaydet([{
    satir: duzeltildi ? { ...satir, guven: 100, nedenler: ["Yönetici daireyi elle seçti."], kaynak: null } : satir,
    daireKod,
    kaynakNot: duzeltildi ? `Banka eşleştirme: yönetici daireyi düzeltti (${kaynak} ${satir.daire ?? "yok"} yerine ${daireKod})` : `Banka eşleştirme: tek tek onay (${kaynak})`,
  }]);
  } catch (e) { return onayHatasi(e); }
  return s.sayi === 1 ? { tamam: true, sayi: 1, toplamKurus: s.toplamKurus, mesaj: `${daireKod} dairesine ödeme kaydedildi.` } : { tamam: false, mesaj: "Bu satır zaten işlenmiş." };
}

/** Gider/faiz satırı onayı: bu görevde yalnız durum güncellemesi. */
export async function giderOnayla(hareketId: string): Promise<IslemSonucu> {
  { const y = await izinMesaji("gider.onayla"); if (y) return { tamam: false, mesaj: y }; }
  const veri = await bankaVeriGetir();
  const satir = veri.satirlar.find((s) => s.id === hareketId);
  if (!satir || !durumOnayiMi(satir)) return { tamam: false, mesaj: "Bu satır artık onaylanamaz." };
  const n = await durumOnayla([satir], "Banka eşleştirme: gider/faiz satırı onaylandı (yalnız durum güncellemesi)");
  yenile();
  return n === 1 ? { tamam: true, sayi: 1, mesaj: "Gider satırı onaylandı." } : { tamam: false, mesaj: "Bu satır zaten işlenmiş." };
}

/** Eşleşmeyen satırı kaybetmeden askıya alır. */
export async function askiyaAl(hareketId: string): Promise<IslemSonucu> {
  { const y = await izinMesaji("tahsilat.gir"); if (y) return { tamam: false, mesaj: y }; }
  const site = await siteGetir();
  const r = await db.bankaHareket.updateMany({ where: { id: hareketId, siteId: site.id, durum: "YENI" }, data: { durum: "ASKIDA" } });
  if (r.count === 1) await db.denetimIzi.create({ data: { siteId: site.id, tablo: "BankaHareket", kayitId: hareketId, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "YENI" }), sonraki: JSON.stringify({ durum: "ASKIDA" }), neden: "Banka satırı askıya alındı" } });
  yenile();
  return r.count === 1 ? { tamam: true, sayi: 1, mesaj: "Satır askıya alındı; kaybolmaz." } : { tamam: false, mesaj: "Satır zaten işlenmiş." };
}

/** Yalnız DEMO_MODE: demo verisini baştan kurar (pnpm demo:sifirla ile aynı; muhasebe fişleri dahil). */
export async function demoSifirla(): Promise<IslemSonucu> {
  { const y = await izinMesaji("ayar.degistir"); if (y) return { tamam: false, mesaj: y }; }
  if (!demoModuAcik()) return { tamam: false, mesaj: "Sıfırlama yalnızca demo modunda kullanılabilir." };
  try {
    await demoVerisiniSifirla();
  } catch {
    return { tamam: false, mesaj: "Demo verisi sıfırlanamadı. Terminalde `pnpm demo:sifirla` çalıştırın." };
  }
  for (const p of ["/banka", "/panel", "/daireler", "/bakiye", "/faturalar", "/tahsilat", "/kasa", "/giderler", "/cari"]) revalidatePath(p);
  return { tamam: true, mesaj: "Demo verisi sıfırlandı." };
}
