"use server";
// DA-1: tek bağımsız bölümün m², arsa payı (hisse) ve malik/kiracı bilgisini düzeltme.
// - Para dokunulmaz; geçmiş tahakkuklar DEĞİŞMEZ (yalnız sonraki borçlandırmalar yeni m²/hisseyi kullanır).
// - DaireKisi kaydı SİLİNMEZ: eski kaydın bitis'i yazılır, yenisi açılır. Her yazma DenetimIzi'ne önceki/sonraki ile.
// - "Hisse yok" mevcut kuralla temsil edilir: arsaPayi=0, arsaPayiPayda=1 (kurulum-cekirdek.ts); borçlandırma bu durumda ARSA_PAYI'nı engeller.
// - Telefon DenetimIzi'ne yazılmaz (veri minimizasyonu); yalnız kisiId.
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { kodNorm, daireKodu } from "@/lib/daire-kod";
import { YetkiHatasi } from "@/lib/oturum";
import { izinGerekli } from "@/lib/yetki";

export type DaireSonuc<T extends object = object> = ({ ok: true } & T) | { ok: false; hata: string };

class DaireHatasi extends Error {}

const TARIH = /^\d{4}-\d{2}-\d{2}$/;
function tarihCoz(s: unknown, ad: string): Date {
  if (typeof s !== "string" || !TARIH.test(s)) throw new DaireHatasi(`${ad} YYYY-AA-GG biçiminde olmalı.`);
  const d = new Date(`${s}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) throw new DaireHatasi(`${ad} geçerli bir tarih değil.`);
  return d;
}
const gunEkle = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const gun = (d: Date) => d.toISOString().slice(0, 10);

/** daireId: veritabanı kimliği ya da daire kodu ("B-3"). Yalnız aktif siteye ait daire döner; aksi halde hata. */
async function daireBulSite(siteId: string, daireId: unknown) {
  if (typeof daireId !== "string" || !daireId.trim()) throw new DaireHatasi("Bağımsız bölüm seçilmedi.");
  let d = await db.daire.findFirst({ where: { id: daireId, siteId }, include: { blok: true } });
  if (!d) {
    const kod = kodNorm(daireId);
    const hepsi = await db.daire.findMany({ where: { siteId }, include: { blok: true } });
    d = hepsi.find((x) => daireKodu(x.blok.ad, x.no) === kod) ?? null;
  }
  if (!d) throw new DaireHatasi("Bağımsız bölüm bu sitede bulunamadı.");
  return d;
}

function sar<T extends object>(ad: string, f: () => Promise<T>): Promise<DaireSonuc<T>> {
  return f().then((r) => ({ ok: true as const, ...r }), (e) => {
    if (e instanceof YetkiHatasi || e instanceof DaireHatasi) return { ok: false as const, hata: e.message };
    console.error(`[${ad}]`, e);
    return { ok: false as const, hata: "Beklenmeyen bir hata oluştu; işlem yapılmadı." };
  });
}

const yenile = () => { revalidatePath("/daireler"); revalidatePath("/", "layout"); }; // db yazması sunucu rapor önbelleğini zaten geçersiz kılar (lib/db.ts)

const tamSayi = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n);

export async function daireBilgiGuncelle(girdi: { daireId: string; m2: number; arsaPayi: number | null; arsaPayiPayda: number | null; gerekce?: string }): Promise<{ ok: true; uyari?: string } | { ok: false; hata: string }> {
  return sar("daireBilgiGuncelle", async () => {
    const b = await izinGerekli("daire.duzenle");
    const g = girdi ?? ({} as typeof girdi);
    if (!tamSayi(g.m2) || g.m2 <= 0) throw new DaireHatasi("m² tam sayı ve 0'dan büyük olmalı.");
    const hisseYok = g.arsaPayi == null && g.arsaPayiPayda == null;
    let pay = 0, payda = 1;
    if (!hisseYok) {
      if (g.arsaPayi == null || g.arsaPayiPayda == null) throw new DaireHatasi("Arsa payı ve paydası birlikte girilmeli (ya da ikisi de boş bırakılmalı).");
      if (!tamSayi(g.arsaPayi) || !tamSayi(g.arsaPayiPayda)) throw new DaireHatasi("Arsa payı ve paydası tam sayı olmalı.");
      if (g.arsaPayi < 0) throw new DaireHatasi("Arsa payı negatif olamaz.");
      if (g.arsaPayiPayda <= 0) throw new DaireHatasi("Arsa payı paydası 0'dan büyük olmalı.");
      if (g.arsaPayi > g.arsaPayiPayda) throw new DaireHatasi("Arsa payı paydadan büyük olamaz.");
      pay = g.arsaPayi; payda = g.arsaPayiPayda;
    }
    const neden = (typeof g.gerekce === "string" ? g.gerekce.trim() : "").slice(0, 500) || null;
    const d = await daireBulSite(b.siteId, g.daireId);
    const onceki = { m2: d.m2, arsaPayi: d.arsaPayi, arsaPayiPayda: d.arsaPayiPayda };
    const sonraki = { m2: g.m2, arsaPayi: pay, arsaPayiPayda: payda };
    if (onceki.m2 === sonraki.m2 && onceki.arsaPayi === pay && onceki.arsaPayiPayda === payda) throw new DaireHatasi("Değişiklik yok: girilen değerler mevcut kayıtla aynı.");

    const uyari = await db.$transaction(async (tx) => {
      await tx.daire.update({ where: { id: d.id }, data: sonraki });
      await tx.denetimIzi.create({
        data: { siteId: b.siteId, tablo: "Daire", kayitId: d.id, islem: "DUZELT", kullanici: b.oturum?.ad ?? "yonetici", kullaniciId: b.oturum?.kullaniciId ?? null, onceki: JSON.stringify(onceki), sonraki: JSON.stringify(sonraki), neden: neden ?? "Bağımsız bölüm bilgisi düzeltildi (m²/arsa payı)" },
      });
      return hisseUyarisi(tx, b.siteId, payda);
    });
    yenile();
    return uyari ? { uyari } : {};
  });
}

type Tx = Pick<typeof db, "daire">;
/** Site toplam hissesi paydayla uyuşmuyorsa metin döner (ENGELLEMEZ). */
async function hisseUyarisi(tx: Tx, siteId: string, payda: number): Promise<string | null> {
  const hepsi = await tx.daire.findMany({ where: { siteId }, select: { arsaPayi: true, arsaPayiPayda: true } });
  const girilen = hepsi.filter((x) => x.arsaPayi > 0);
  if (!girilen.length) return null;
  const paydalar = new Set(girilen.map((x) => x.arsaPayiPayda));
  if (paydalar.size > 1) return `Sitedeki bölümlerin arsa payı paydaları farklı (${[...paydalar].sort((a, c) => a - c).join(", ")}); toplam hisse kontrol edilemiyor.`;
  const toplam = girilen.reduce((s, x) => s + x.arsaPayi, 0);
  if (toplam === payda) return null;
  const fark = payda - toplam;
  return `Toplam hisse ${toplam}/${payda} — ${fark > 0 ? `eksik ${fark}` : `fazla ${-fark}`}`;
}

const gg = (d: Date) => { const t = gun(d); return `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}`; };
const rolAd = (r: "MALIK" | "KIRACI") => (r === "MALIK" ? "maliki" : "kiracısı");
const tarihHata = (a: Date) => new DaireHatasi(`Başlangıç tarihi mevcut kaydın başlangıcından (${gg(a)}) sonra olmalı.`);

type KisiGirdi = { kisiId?: string; yeniKisi?: { ad: string; soyad: string; telefon?: string } };
/** Mevcut kişiyi (site çapraz kontrolüyle) bulur ya da yeni Kisi açar. */
async function kisiHazirla(tx: Pick<typeof db, "kisi" | "denetimIzi">, siteId: string, g: KisiGirdi): Promise<{ kisiId: string; yeni: boolean }> {
  if (!!g.kisiId === !!g.yeniKisi) throw new DaireHatasi("Mevcut kişi seçin ya da yeni kişi bilgisi girin (ikisi birden olmaz).");
  if (g.kisiId) {
    const k = await tx.kisi.findFirst({ where: { id: g.kisiId, siteId }, select: { id: true } });
    if (!k) throw new DaireHatasi("Seçilen kişi bu sitede bulunamadı.");
    return { kisiId: k.id, yeni: false };
  }
  const ad = String(g.yeniKisi!.ad ?? "").trim(), soyad = String(g.yeniKisi!.soyad ?? "").trim();
  if (!ad || !soyad) throw new DaireHatasi("Yeni kişi için ad ve soyad zorunlu.");
  const tel = String(g.yeniKisi!.telefon ?? "").trim();
  if (tel.length > 20) throw new DaireHatasi("Telefon çok uzun.");
  const k = await tx.kisi.create({ data: { siteId, ad: `${ad} ${soyad}`.slice(0, 120), telefon: tel || null } });
  // İZ-1: yeni kişi kaydı (kullanıcı adı/kimliği db uzantısı ile oturumdan eklenir).
  await tx.denetimIzi.create({ data: { siteId, tablo: "Kisi", kayitId: k.id, islem: "OLUSTUR", kullanici: "yonetici", sonraki: JSON.stringify({ ad: k.ad, telefon: k.telefon }), neden: "Yeni kişi kaydı (daire malik/kiracı işlemi)" } });
  return { kisiId: k.id, yeni: true };
}

const iz = (b: { siteId: string; oturum?: { ad?: string; kullaniciId?: string } | null }, kayitId: string, onceki: unknown, sonraki: unknown, neden: string) => ({
  siteId: b.siteId, tablo: "DaireKisi", kayitId, islem: "DUZELT", kullanici: b.oturum?.ad ?? "yonetici", kullaniciId: b.oturum?.kullaniciId ?? null,
  onceki: JSON.stringify(onceki), sonraki: JSON.stringify(sonraki), neden,
});

/**
 * Rolde kişi değişimi. degisenKisiId verilirse YALNIZ o kişinin aktif kaydı kapanır (hissedarlı bölüm).
 * Verilmezse: tek aktif kayıt varsa o kapanır; birden fazla aktif MALIK varsa hata (hangisi değişiyor belirsiz).
 */
export async function daireKisiDegistir(girdi: { daireId: string; rol: "MALIK" | "KIRACI"; kisiId?: string; yeniKisi?: { ad: string; soyad: string; telefon?: string }; baslangic: string; degisenKisiId?: string }): Promise<{ ok: true } | { ok: false; hata: string }> {
  return sar("daireKisiDegistir", async () => {
    const b = await izinGerekli("daire.duzenle");
    const g = girdi ?? ({} as typeof girdi);
    if (g.rol !== "MALIK" && g.rol !== "KIRACI") throw new DaireHatasi("Rol MALIK ya da KIRACI olmalı.");
    const bas = tarihCoz(g.baslangic, "Başlangıç tarihi");
    if (!!g.kisiId === !!g.yeniKisi) throw new DaireHatasi("Mevcut kişi seçin ya da yeni kişi bilgisi girin (ikisi birden olmaz).");
    const d = await daireBulSite(b.siteId, g.daireId);

    await db.$transaction(async (tx) => {
      const { kisiId, yeni } = await kisiHazirla(tx, b.siteId, g);
      const tumAktif = await tx.daireKisi.findMany({ where: { siteId: b.siteId, daireId: d.id, rol: g.rol, bitis: null } });
      if (tumAktif.some((a) => a.kisiId === kisiId)) throw new DaireHatasi("Bu kişi zaten bu bölümün aktif " + rolAd(g.rol) + ".");
      let aktifler = tumAktif;
      if (g.degisenKisiId) {
        aktifler = tumAktif.filter((a) => a.kisiId === g.degisenKisiId);
        if (!aktifler.length) throw new DaireHatasi("Değişecek kişi bu bölümün aktif " + rolAd(g.rol) + " değil.");
      } else if (g.rol === "MALIK" && tumAktif.length > 1) {
        throw new DaireHatasi("Bu bölümde birden fazla malik var; hangisinin değiştiğini seçin.");
      }
      const bitis = gunEkle(bas, -1);
      for (const a of aktifler) if (a.baslangic.getTime() > bitis.getTime()) throw tarihHata(a.baslangic);
      for (const a of aktifler) await tx.daireKisi.update({ where: { id: a.id }, data: { bitis } });
      const yk = await tx.daireKisi.create({ data: { siteId: b.siteId, daireId: d.id, kisiId, rol: g.rol, baslangic: bas } });
      await tx.denetimIzi.create({
        data: iz(b, yk.id,
          { kapatilan: aktifler.map((a) => ({ id: a.id, kisiId: a.kisiId, rol: a.rol, baslangic: gun(a.baslangic) })) },
          { daireId: d.id, rol: g.rol, kisiId, yeniKisi: yeni, baslangic: gun(bas), kapatilanBitis: aktifler.length ? gun(bitis) : null },
          `${g.rol === "MALIK" ? "Malik" : "Kiracı"} değişimi`),
      });
    });
    yenile();
    return {};
  });
}

/** Mevcut malikleri kapatmadan yeni hissedar malik ekler. */
export async function daireMalikEkle(girdi: { daireId: string; kisiId?: string; yeniKisi?: { ad: string; soyad: string; telefon?: string }; baslangic: string }): Promise<{ ok: true } | { ok: false; hata: string }> {
  return sar("daireMalikEkle", async () => {
    const b = await izinGerekli("daire.duzenle");
    const g = girdi ?? ({} as typeof girdi);
    const bas = tarihCoz(g.baslangic, "Başlangıç tarihi");
    if (!!g.kisiId === !!g.yeniKisi) throw new DaireHatasi("Mevcut kişi seçin ya da yeni kişi bilgisi girin (ikisi birden olmaz).");
    const d = await daireBulSite(b.siteId, g.daireId);
    await db.$transaction(async (tx) => {
      const { kisiId, yeni } = await kisiHazirla(tx, b.siteId, g);
      const aktifler = await tx.daireKisi.findMany({ where: { siteId: b.siteId, daireId: d.id, rol: "MALIK", bitis: null } });
      if (aktifler.some((a) => a.kisiId === kisiId)) throw new DaireHatasi("Bu kişi zaten bu bölümün aktif maliki.");
      const yk = await tx.daireKisi.create({ data: { siteId: b.siteId, daireId: d.id, kisiId, rol: "MALIK", baslangic: bas } });
      await tx.denetimIzi.create({
        data: iz(b, yk.id, { aktifMalikKisiIdleri: aktifler.map((a) => a.kisiId) }, { daireId: d.id, rol: "MALIK", kisiId, yeniKisi: yeni, baslangic: gun(bas) }, "Hissedar malik eklendi"),
      });
    });
    yenile();
    return {};
  });
}

/** Hissedarlardan birini kapatır (kayıt silinmez); son aktif malik kapatılamaz. */
export async function daireMalikCikar(girdi: { daireId: string; kisiId: string; bitis: string }): Promise<{ ok: true } | { ok: false; hata: string }> {
  return sar("daireMalikCikar", async () => {
    const b = await izinGerekli("daire.duzenle");
    const g = girdi ?? ({} as typeof girdi);
    const bitis = tarihCoz(g.bitis, "Bitiş tarihi");
    if (typeof g.kisiId !== "string" || !g.kisiId) throw new DaireHatasi("Çıkarılacak malik seçilmedi.");
    const d = await daireBulSite(b.siteId, g.daireId);
    await db.$transaction(async (tx) => {
      const aktifler = await tx.daireKisi.findMany({ where: { siteId: b.siteId, daireId: d.id, rol: "MALIK", bitis: null } });
      const a = aktifler.find((x) => x.kisiId === g.kisiId);
      if (!a) throw new DaireHatasi("Seçilen kişi bu bölümün aktif maliki değil.");
      if (aktifler.length <= 1) throw new DaireHatasi("Bölümde en az bir malik kalmalı; değiştir'i kullanın.");
      if (bitis.getTime() < a.baslangic.getTime()) throw new DaireHatasi(`Bitiş tarihi, malikin başlangıcından (${gg(a.baslangic)}) önce olamaz.`);
      await tx.daireKisi.update({ where: { id: a.id }, data: { bitis } });
      await tx.denetimIzi.create({ data: iz(b, a.id, { bitis: null }, { bitis: gun(bitis), kisiId: a.kisiId }, "Hissedar malik çıkarıldı") });
    });
    yenile();
    return {};
  });
}

export async function daireKiraciCikar(girdi: { daireId: string; bitis: string }): Promise<{ ok: true } | { ok: false; hata: string }> {
  return sar("daireKiraciCikar", async () => {
    const b = await izinGerekli("daire.duzenle");
    const g = girdi ?? ({} as typeof girdi);
    const bitis = tarihCoz(g.bitis, "Bitiş tarihi");
    const d = await daireBulSite(b.siteId, g.daireId);
    await db.$transaction(async (tx) => {
      const aktifler = await tx.daireKisi.findMany({ where: { siteId: b.siteId, daireId: d.id, rol: "KIRACI", bitis: null } });
      if (!aktifler.length) throw new DaireHatasi("Bu bölümde aktif kiracı yok.");
      for (const a of aktifler) if (bitis.getTime() < a.baslangic.getTime()) throw new DaireHatasi(`Bitiş tarihi, kiracının başlangıcından (${gun(a.baslangic)}) önce olamaz.`);
      for (const a of aktifler) {
        await tx.daireKisi.update({ where: { id: a.id }, data: { bitis } });
        await tx.denetimIzi.create({
          data: { siteId: b.siteId, tablo: "DaireKisi", kayitId: a.id, islem: "DUZELT", kullanici: b.oturum?.ad ?? "yonetici", kullaniciId: b.oturum?.kullaniciId ?? null, onceki: JSON.stringify({ bitis: null }), sonraki: JSON.stringify({ bitis: gun(bitis), kisiId: a.kisiId }), neden: "Kiracı çıkışı" },
        });
      }
    });
    yenile();
    return {};
  });
}
