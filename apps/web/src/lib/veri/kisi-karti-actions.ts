"use server";
// KK-1 + DA-3: kişi kartı, kişi bilgisi düzeltme, daire kişi geçmişi, borç bildirimi (YAZI / PORTAL / SMS-simülasyon).
// İzinler: okuma (kart, geçmiş, önizleme) = okuma.mali (+ kişi alanları için okuma.kisi, yoksa maskeli);
//          kişi bilgisi yazma = daire.duzenle; bildirim önizleme/oluşturma = iletisim.gonder.
// İlkeler: DENETİM İZİ her yazmada; kayıt silinmez; SMS asla "gönderildi" değildir (SIMULE_EDILDI); SMS'te tutar/ad/daire YOK (ONAY-22).
import { revalidatePath } from "next/cache";
import { smsSay, telefonMaskele, telefonNormalle, yasakliIfadeDenetimi, type IfadeUyarisi } from "@sitezeka/iletisim";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu, kodNorm } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { epostaNormallestir } from "@/lib/dogrulama";
import { YetkiHatasi, aktifBaglam } from "@/lib/oturum";
import { demoModuAcik } from "@/lib/oturum-imza";
import { telefonNormallestir } from "@/lib/telefon";
import { izinKontrol, type Izin } from "@/lib/yetki";
import { BUGUN, siteGetir } from "./daireler";
import { FinansHatasi, sar, sarY, type Sonuc } from "./finans-ortak";
import { borcDokumu } from "./hesap-ozeti";
import {
  borcPortalBildirimiUret, borcSmsBildirimiUret, borcYazisiDuzMetin, borcYazisiUret,
  type BorcBildirimGirdisi, type BorcPortalBildirimi, type BorcSmsBildirimi, type BorcYazisi,
} from "./bildirim-sablon";
import { daireBulSite, daireKisiGecmisiOku, kisiKartiOku, kisiSiteyeAitGetir, type DaireKisiGecmisi, type KisiKarti } from "./kisi-karti";
import { sakinSarmala, type SakinSonuc } from "./sakin-erisim";

export type { DaireKisiGecmisi, DaireKisiGecmisiOlay, DaireKisiGecmisiSatir, KisiKarti, KisiKartiAktifDaire, KisiKartiCari, KisiKartiEskiDonem, KisiKartiIslem, KisiKartiKisi, KisiKartiRol } from "./kisi-karti";
export type { BorcBildirimGirdisi, BorcPortalBildirimi, BorcSmsBildirimi, BorcYaziSatiri, BorcYazisi } from "./bildirim-sablon";

const izinli = async (izin: Izin): Promise<boolean> => izinKontrol(await aktifBaglam(), izin);
async function izinSart(izin: Izin) { if (!(await izinli(izin))) throw new YetkiHatasi("Bu işlem için yetkiniz yok."); }

// ---------------------------------------------------------------- okuma
/** Kişi kartı. İzin: okuma.mali; kişi alanları (ad/telefon/e-posta) okuma.kisi yoksa maskeli. */
export async function kisiKartiGetir(kisiId: string): Promise<Sonuc<{ kart: KisiKarti }>> {
  return sar("kisiKartiGetir", async () => {
    await izinSart("okuma.mali");
    // KK-1b: rapor.hareket yoksa son işlemler yalnız oturum kullanıcısının kendi işlemleridir (kullanici-hareket.ts kuralı).
    const tumHareket = await izinli("rapor.hareket");
    const sonIslemKullaniciId = tumHareket ? undefined : (await aktifBaglam()).oturum?.kullaniciId ?? null;
    return { kart: await kisiKartiOku(kisiId, { kisiGorur: await izinli("okuma.kisi"), sonIslemKullaniciId }) };
  });
}

/**
 * ONAY-76: Ara / WhatsApp düğmesine tıklama izi. YALNIZ kim, hangi kişi, ne zaman, eylem yazılır;
 * telefon numarası ve mesaj içeriği iz kaydına YAZILMAZ. Demoda da yazılır (neden alanında "simüle" notu).
 */
export async function iletisimTiklamaIzi(kisiId: string, eylem: "WHATSAPP_ACILDI" | "ARAMA_ACILDI"): Promise<Sonuc<{ yazildi: true }>> {
  return sar("iletisimTiklamaIzi", async () => {
    await izinSart("okuma.kisi");
    if (eylem !== "WHATSAPP_ACILDI" && eylem !== "ARAMA_ACILDI") throw new FinansHatasi("Eylem geçersiz.");
    const b = await aktifBaglam();
    const k = await kisiSiteyeAitGetir(b.siteId, kisiId);
    await db.denetimIzi.create({
      data: {
        siteId: b.siteId, tablo: "Kisi", kayitId: k.id, islem: eylem, kullanici: b.oturum?.ad ?? "yonetici", kullaniciId: b.oturum?.kullaniciId ?? null,
        sonraki: JSON.stringify({ kisiId: k.id, eylem }),
        neden: demoModuAcik() ? "İletişim düğmesi tıklandı (demo: simüle edildi, dış bağlantı açılmadı)" : "İletişim düğmesi tıklandı (içerik/numara kaydedilmez)",
      },
    });
    return { yazildi: true as const };
  });
}

/** Bağımsız bölümün tüm kişi kayıtları (aktif + eski) tarihleriyle ve kim/ne zaman değiştirdiği ile. daireId: dbId ya da "B-3". */
export async function daireKisiGecmisi(daireId: string): Promise<Sonuc<{ gecmis: DaireKisiGecmisi }>> {
  return sar("daireKisiGecmisi", async () => {
    await izinSart("okuma.mali");
    return { gecmis: await daireKisiGecmisiOku(daireId, { kisiGorur: await izinli("okuma.kisi") }) };
  });
}

// ---------------------------------------------------------------- kişi bilgisi düzeltme
export interface KisiBilgiGirdisi {
  kisiId: string;
  ad: string;
  soyad: string;
  /** undefined: değişmez; ""/null: temizle; dolu: TR cep biçimi ("0555 000 00 01", "+90 555 000 00 01") 05xxxxxxxxx olarak saklanır. */
  telefon?: string | null;
  /** undefined: değişmez; ""/null: temizle; dolu: geçerli e-posta (küçük harfe çevrilir). */
  eposta?: string | null;
  /** KK-1b. undefined: değişmez; ""/null: temizle; dolu: ≤300 karakter (boşluklar sadeleştirilir). */
  adres?: string | null;
}

const temizAd = (v: unknown, etiket: string): string => {
  const s = typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
  if (!s) throw new FinansHatasi(`${etiket} zorunlu.`);
  if (s.length > 60) throw new FinansHatasi(`${etiket} en çok 60 karakter olabilir.`);
  if (/[\u0000-\u001f<>]/.test(s)) throw new FinansHatasi(`${etiket} geçersiz karakter içeriyor.`);
  return s;
};

/**
 * Kişi (malik/kiracı) bilgisini düzeltir. İzin: daire.duzenle. DenetimIzi'ne YALNIZ değişen alanlar, ad/telefon/e-posta/adres AÇIK yazılır (Burak, KARARLAR 2026-12-11: hareket raporunda kişisel veri maskelenmez).
 * Geçmiş kayıtlar (tahakkuk, tahsilat, DaireKisi) değişmez; kişi kimliği aynı kalır.
 */
export async function kisiBilgiGuncelle(girdi: KisiBilgiGirdisi): Promise<Sonuc<{ kisiId: string; degisenAlanlar: string[] }>> {
  return sarY("kisiBilgiGuncelle", async () => {
    const b = await aktifBaglam();
    const g = girdi ?? ({} as KisiBilgiGirdisi);
    const k = await kisiSiteyeAitGetir(b.siteId, g.kisiId);
    const ad = temizAd(g.ad, "Ad"), soyad = temizAd(g.soyad, "Soyad");
    const yeniAd = `${ad} ${soyad}`;

    let tel: string | null = k.telefon, eposta: string | null = k.eposta, telDegisti = false;
    if (g.telefon !== undefined) {
      const ham = typeof g.telefon === "string" ? g.telefon.trim() : "";
      if (g.telefon === null || ham === "") { tel = null; telDegisti = k.telefon !== null; }
      else {
        const n = telefonNormallestir(ham);
        if (!n) throw new FinansHatasi("Telefon geçerli bir Türkiye cep numarası olmalı (ör. 0555 000 00 01).");
        tel = n;
        telDegisti = n !== k.telefon && n !== (k.telefon ? telefonNormallestir(k.telefon) : null);
      }
    }
    if (g.eposta !== undefined) {
      const ham = typeof g.eposta === "string" ? g.eposta.trim() : "";
      if (g.eposta === null || ham === "") eposta = null;
      else {
        const e = epostaNormallestir(ham);
        if (!e) throw new FinansHatasi("E-posta adresi geçerli değil.");
        eposta = e;
      }
    }
    let adres: string | null = k.adres;
    if (g.adres !== undefined) {
      const ham = typeof g.adres === "string" ? g.adres.replace(/\s+/g, " ").trim() : "";
      if (g.adres !== null && typeof g.adres !== "string") throw new FinansHatasi("Adres metin olmalı.");
      if (ham.length > 300) throw new FinansHatasi("Adres en çok 300 karakter olabilir.");
      if (/[\u0000-\u001f<>]/.test(ham)) throw new FinansHatasi("Adres geçersiz karakter içeriyor.");
      adres = ham === "" ? null : ham;
    }
    const adDegisti = yeniAd !== k.ad, epostaDegisti = eposta !== k.eposta, adresDegisti = adres !== k.adres;
    const degisen = [adDegisti ? "ad" : "", telDegisti ? "telefon" : "", epostaDegisti ? "eposta" : "", adresDegisti ? "adres" : ""].filter(Boolean);
    if (!degisen.length) throw new FinansHatasi("Değişiklik yok: girilen değerler mevcut kayıtla aynı.");
    if (telDegisti && tel && (await db.kullanici.findUnique({ where: { telefon: tel } })))
      throw new FinansHatasi("Bu telefon başka bir giriş hesabına ait; kişi telefonu bu numaraya değiştirilemez.");

    const onceki: Record<string, unknown> = {}, sonraki: Record<string, unknown> = {};
    if (adDegisti) { onceki.ad = k.ad; sonraki.ad = yeniAd; }
    if (telDegisti) { onceki.telefon = k.telefon; sonraki.telefon = tel; }
    if (epostaDegisti) { onceki.eposta = k.eposta; sonraki.eposta = eposta; }
    if (adresDegisti) { onceki.adres = k.adres; sonraki.adres = adres; }

    await db.$transaction(async (tx) => {
      const r = await tx.kisi.updateMany({ where: { id: k.id, siteId: b.siteId }, data: { ad: yeniAd, telefon: tel, eposta, adres } });
      if (r.count !== 1) throw new FinansHatasi("Kişi bu sitede bulunamadı.");
      await tx.denetimIzi.create({
        data: {
          siteId: b.siteId, tablo: "Kisi", kayitId: k.id, islem: "DUZELT", kullanici: b.oturum?.ad ?? "yonetici", kullaniciId: b.oturum?.kullaniciId ?? null,
          onceki: JSON.stringify({ ...onceki, kisiId: k.id }), sonraki: JSON.stringify({ ...sonraki, kisiId: k.id }), neden: "Kişi bilgisi düzeltildi (kişi kartı)",
        },
      });
    });
    revalidatePath("/daireler"); revalidatePath("/cari"); revalidatePath("/", "layout");
    return { kisiId: k.id, degisenAlanlar: degisen };
  }, "daire.duzenle");
}

// ---------------------------------------------------------------- borç bildirimi
export type BildirimKanali = "YAZI" | "PORTAL" | "SMS";
const KANALLAR: BildirimKanali[] = ["YAZI", "PORTAL", "SMS"];
const BILDIRIM_SABLON_KODU = "BORC_BILDIRIM_KK1";

export interface BorcSmsOnizleme extends BorcSmsBildirimi {
  karakter: number; parca: number; kodlama: "GSM7" | "UCS2";
  /** Maskeli telefon ("05xx xxx 12 34"); telefon yoksa "—". */
  hedef: string;
  gonderilebilir: boolean;
  /** gonderilebilir=false ise gerekçe (telefon yok / iletişim tercihi). */
  atlanmaNedeni: string | null;
}
export interface BorcBildirimOnizleme {
  hesapTarihi: string;
  daireId: string; daireKodu: string; kisiId: string; muhatapAd: string; muhatapRol: "MALIK" | "KIRACI";
  /** Vadesi gelmiş borç yoksa olusturma reddedilir. */
  borcVar: boolean;
  yazi: BorcYazisi;
  /** Yazının yazdırma için düz metni (tablo satırları dahil). */
  yaziDuzMetin: string;
  portal: BorcPortalBildirimi;
  sms: BorcSmsOnizleme;
  yasakliIfadeler: IfadeUyarisi[];
  uyarilar: string[];
}

async function bildirimHazirla(siteId: string, daireId: string, kisiId: string): Promise<{ onizleme: BorcBildirimOnizleme; kisiAd: string; telefon: string | null; tercih: string }> {
  const d = await daireBulSite(siteId, daireId);
  const k = await kisiSiteyeAitGetir(siteId, kisiId);
  const aktif = await db.daireKisi.findMany({ where: { siteId, daireId: d.id, kisiId: k.id, bitis: null } });
  if (!aktif.length) throw new FinansHatasi("Kişi bu bağımsız bölümün aktif malik/kiracısı değil; bildirim oluşturulamaz.");
  const rol: "MALIK" | "KIRACI" = aktif.some((a) => a.rol === "MALIK") ? "MALIK" : "KIRACI";
  const site = await siteGetir();
  if (site.id !== siteId) throw new FinansHatasi("Site bağlamı uyuşmuyor.");
  const kod = daireKodu(d.blok.ad, d.no);
  const dokum = await borcDokumu(d.id);
  const girdi: BorcBildirimGirdisi = { siteAdi: site.ad, bugun: BUGUN, daireKodu: kod, muhatapAd: k.ad, muhatapRol: rol, dokum, iban: site.siteIban, ibanSahibi: site.siteIbanSahibi };
  const yazi = borcYazisiUret(girdi);
  const yaziDuzMetin = borcYazisiDuzMetin(yazi);
  const portal = borcPortalBildirimiUret(girdi);
  const sms = borcSmsBildirimiUret();
  const say = smsSay(sms.metin);
  const tel = telefonNormalle(k.telefon);
  const tercih = k.iletisimTercihi;
  const atlanma = !tel ? "Kişinin geçerli telefonu yok." : tercih === "YOK" || tercih === "EPOSTA" ? "Kişinin iletişim tercihi SMS'e izin vermiyor." : null;

  const yasakli = [...yasakliIfadeDenetimi(yaziDuzMetin).uyarilar, ...yasakliIfadeDenetimi(portal.metin).uyarilar, ...yasakliIfadeDenetimi(sms.metin).uyarilar];
  const uyarilar: string[] = [];
  if (dokum.vadesiGelmis.toplamKurus <= 0) uyarilar.push("Bu bölümde vadesi gelmiş borç yok; bildirim oluşturulamaz.");
  if (rol === "KIRACI") uyarilar.push("Muhatap kiracı: tablo bağımsız bölümün tamamını gösterir; kiracı yalnız anaparadan sorumludur — göndermeden önce tutarı kontrol edin.");
  if (yazi.iban === "________") uyarilar.push("Sitenin ödeme hesabı (IBAN) kayıtlı değil; yazıda boş bırakıldı, yazdırınca elle doldurun.");
  if (yasakli.length) uyarilar.push("Metinde yasaklı/riskli ifade bulundu; şablonu gözden geçirin.");
  return {
    kisiAd: k.ad, telefon: k.telefon, tercih,
    onizleme: {
      hesapTarihi: BUGUN, daireId: d.id, daireKodu: kod, kisiId: k.id, muhatapAd: k.ad, muhatapRol: rol, borcVar: dokum.vadesiGelmis.toplamKurus > 0,
      yazi, yaziDuzMetin, portal,
      sms: { ...sms, karakter: say.karakter, parca: say.parca, kodlama: say.kodlama, hedef: telefonMaskele(k.telefon), gonderilebilir: !atlanma, atlanmaNedeni: atlanma },
      yasakliIfadeler: yasakli, uyarilar,
    },
  };
}

/** Önizleme: veritabanına YAZMAZ. İzin: iletisim.gonder. Kişi, bölümün aktif malik/kiracısı olmalı. */
export async function borcBildirimOnizle(daireId: string, kisiId: string): Promise<Sonuc<{ onizleme: BorcBildirimOnizleme }>> {
  return sar("borcBildirimOnizle", async () => {
    await izinSart("iletisim.gonder");
    return { onizleme: (await bildirimHazirla((await aktifBaglam()).siteId, daireId, kisiId)).onizleme };
  });
}

export interface BorcBildirimKaydi {
  kanal: BildirimKanali;
  /** SMS atlandıysa null. */
  gonderimId: string | null;
  /** YAZI: HAZIRLANDI · PORTAL: PORTALDA · SMS: SIMULE_EDILDI (gerçek SMS yok) · ATLANDI. */
  durum: "HAZIRLANDI" | "PORTALDA" | "SIMULE_EDILDI" | "ATLANDI";
  neden?: string;
}
export interface BorcBildirimSonucu { kayitlar: BorcBildirimKaydi[]; yazi: BorcYazisi | null; yaziDuzMetin: string | null; krediKalan: number }

/**
 * Seçilen kanallarda borç bildirimi kaydı oluşturur (IletisimGonderim + IletisimAlici + DenetimIzi). İzin: iletisim.gonder.
 * YAZI yalnız yazdırma verisi üretir (kayıt "HAZIRLANDI"); PORTAL yalnız o daireye görünür; SMS = simülasyon, 1 kredi/parça düşer.
 */
export async function borcBildirimOlustur(girdi: { daireId: string; kisiId: string; kanallar: BildirimKanali[] }): Promise<Sonuc<{ sonuc: BorcBildirimSonucu }>> {
  return sarY("borcBildirimOlustur", async () => {
    const b = await aktifBaglam();
    const g = girdi ?? ({} as typeof girdi);
    if (!Array.isArray(g.kanallar) || !g.kanallar.length) throw new FinansHatasi("En az bir kanal seçin (YAZI, PORTAL, SMS).");
    if (g.kanallar.some((x) => !KANALLAR.includes(x))) throw new FinansHatasi("Geçersiz kanal.");
    const kanallar = KANALLAR.filter((x) => g.kanallar.includes(x));
    const h = await bildirimHazirla(b.siteId, g.daireId, g.kisiId);
    const o = h.onizleme;
    if (!o.borcVar) throw new FinansHatasi("Bu bölümde vadesi gelmiş borç yok; bildirim oluşturulmadı.");
    if (o.yasakliIfadeler.length) throw new FinansHatasi("Metinde yasaklı/riskli ifade bulundu; bildirim oluşturulmadı.");

    const sonuc = await db.$transaction(async (tx) => {
      const kayitlar: BorcBildirimKaydi[] = [];
      for (const kanal of kanallar) {
        if (kanal === "SMS" && !o.sms.gonderilebilir) { kayitlar.push({ kanal, gonderimId: null, durum: "ATLANDI", neden: o.sms.atlanmaNedeni ?? "SMS gönderilemez." }); continue; }
        const metin = kanal === "YAZI" ? o.yaziDuzMetin : kanal === "PORTAL" ? o.portal.metin : o.sms.metin;
        const durum = kanal === "YAZI" ? "HAZIRLANDI" : kanal === "PORTAL" ? "PORTALDA" : "SIMULE_EDILDI";
        const kredi = kanal === "SMS" ? o.sms.parca : 0;
        const gon = await tx.iletisimGonderim.create({
          data: {
            siteId: b.siteId, ad: `Borç bildirimi — ${o.daireKodu} (${kanal})`, sablonKod: BILDIRIM_SABLON_KODU, kanal,
            kitleJson: JSON.stringify({ kaynak: "KISI_KARTI", daireKod: o.daireKodu, kisiId: o.kisiId, rol: o.muhatapRol, hesapTarihi: o.hesapTarihi, toplamKurus: o.yazi.toplamKurus }),
            birlestir: false, aliciSayisi: 1, atlananSayisi: 0, smsAdedi: kredi, durum, islemTarihi: kanal === "SMS" ? new Date() : null, olusturan: b.oturum?.ad ?? "yonetici",
          },
        });
        await tx.iletisimAlici.create({
          data: {
            siteId: b.siteId, gonderimId: gon.id, daireKod: o.daireKodu, kisiAd: h.kisiAd, rol: o.muhatapRol, kanal,
            hedef: kanal === "SMS" ? o.sms.hedef : kanal === "PORTAL" ? "PORTAL" : "YAZILI", konu: kanal === "SMS" ? null : kanal === "PORTAL" ? o.portal.baslik : o.yazi.baslik,
            metin, karakter: kanal === "SMS" ? o.sms.karakter : 0, parca: kanal === "SMS" ? o.sms.parca : 0, kredi, durum,
          },
        });
        if (kredi > 0) {
          const r = await tx.siteAyar.updateMany({ where: { siteId: b.siteId, smsKredi: { gte: kredi } }, data: { smsKredi: { decrement: kredi } } });
          if (r.count !== 1) throw new FinansHatasi(`SMS kredisi yetersiz: ${kredi} SMS gerekiyor.`);
        }
        await tx.denetimIzi.create({
          data: {
            siteId: b.siteId, tablo: "IletisimGonderim", kayitId: gon.id, islem: "OLUSTUR", kullanici: b.oturum?.ad ?? "yonetici", kullaniciId: b.oturum?.kullaniciId ?? null,
            sonraki: JSON.stringify({ kanal, durum, daire: o.daireKodu, kisiId: o.kisiId, toplamKurus: o.yazi.toplamKurus, simulasyon: kanal === "SMS" ? true : undefined }),
            neden: kanal === "SMS" ? "Borç bildirimi SMS (simülasyon; gerçek gönderim yok)" : kanal === "PORTAL" ? "Borç bildirimi sakin portalına eklendi" : "Borç bildirimi yazısı hazırlandı (yazdırma)",
          },
        });
        kayitlar.push({ kanal, gonderimId: gon.id, durum });
      }
      const krediKalan = (await tx.siteAyar.findUniqueOrThrow({ where: { siteId: b.siteId } })).smsKredi;
      return { kayitlar, krediKalan };
    });
    revalidatePath("/iletisim"); revalidatePath("/daireler");
    const yaziSecildi = kanallar.includes("YAZI");
    return { sonuc: { ...sonuc, yazi: yaziSecildi ? o.yazi : null, yaziDuzMetin: yaziSecildi ? o.yaziDuzMetin : null } };
  }, "iletisim.gonder");
}

// ---------------------------------------------------------------- sakin portalı: sakine özel bildirimler
export interface SakinPortalBildirimi { id: string; baslik: string; metin: string; tarih: string }

/**
 * Sakin portalı okuma: YALNIZ verilen dairenin PORTAL bildirimleri (sakinSarmala: sakin yalnız kendi dairesi; başka daire = 404).
 * Kişi adı dönmez (aynı dairede malik ve kiracı birbirinin bildirimini adıyla görmez). Portal girişi gerektirir.
 */
export async function sakinPortalBildirimleri(daireKod: string, adet = 5): Promise<SakinSonuc<{ bildirimler: SakinPortalBildirimi[] }>> {
  return sakinSarmala("sakinPortalBildirimleri", daireKod, async (d) => {
    const site = await siteGetir();
    const l = await db.iletisimAlici.findMany({
      where: { siteId: site.id, kanal: "PORTAL", durum: "PORTALDA", daireKod: kodNorm(d) },
      orderBy: [{ olusturma: "desc" }, { id: "desc" }], take: Math.max(1, Math.min(Math.floor(adet) || 5, 20)),
    });
    return { bildirimler: l.map((x) => ({ id: x.id, baslik: x.konu ?? "Bildirim", metin: x.metin, tarih: istanbulTarihi(x.olusturma) })) };
  });
}
