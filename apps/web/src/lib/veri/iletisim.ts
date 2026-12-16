// İletişim merkezi (V2-07; docs/spec/iletisim-merkezi.md). DEMO = SİMÜLASYON (ONAY-12): ağ çağrısı YOK, gerçek SMS/e-posta YOK.
// Durumlar yalnız SIMULE_EDILDI / BASARISIZ_SIM / ZAMANLANDI / IPTAL (+ onay bekleyen asistan kuyruğu için TASLAK); "gönderildi" yazılmaz.
// Para yok; kredi = SMS adedi (SiteAyar.smsKredi, demo 500). Hesap/dil kuralları packages/iletisim'de (saf); burada yalnız DB.
import type { Prisma } from "@prisma/client";
import { istanbulTarihi } from "@/lib/bugun";
import { daireKodu } from "@/lib/daire-kod";
import { yasDilimi } from "@sitezeka/muhasebe";
import {
  IletisimHatasi, SISTEM_SABLONLARI, epostaMaskele, kitleSec, mesajlariUret, sablonBul, smsSay, telefonMaskele, telefonNormalle, yasakliIfadeDenetimi,
  type Alici, type AtlananAlici, type IfadeUyarisi, type IletisimTercihi, type Kanal, type KisiBilgi, type KitleDaire, type KitleFiltre, type Mesaj, type SmsKodlama, type YasDilimKodu,
} from "@sitezeka/iletisim";
import { db } from "@/lib/db";
import { cariListesi } from "./cari";
import { BUGUN, daireleriGetir, siteGetir } from "./daireler";

const KULLANICI = "yonetici";
const gecerliTarih = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00.000Z`).toISOString().slice(0, 10) === s;
const trTarih = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const gunEkle = (iso: string, n: number) => new Date(new Date(`${iso}T00:00:00.000Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);

export { IletisimHatasi };
export type { Kanal, KitleFiltre };

// ---------------------------------------------------------------- tipler
export interface KitleTanimi {
  kitle: KitleFiltre;
  /** "Aynı kişiye birleştir": aynı telefon/e-posta tek mesaj, daireler ve tutarlar toplanır. */
  birlestir?: boolean;
}
/** Hazır şablon kodu ya da serbest metin (gövde). */
export type SablonSecimi = { kod: string } | { govde: string; konu?: string; ad?: string };

export interface IletisimSecenek {
  /** Türkçe karakterleri sadeleştir (yalnız SMS; varsayılan kapalı). */
  sadelestir?: boolean;
  /** Yasaklı ifade uyarısı varsa (serbest metin) yönetici gerekçesi; DenetimIzi'ne yazılır. */
  yasakliOverrideGerekce?: string;
  /** Gönderim adı (giden kutusunda). */
  ad?: string;
  /** "YYYY-AA-GG": hesap günü (BUGUN) sonrasıysa ZAMANLANDI. */
  zamanlama?: string;
  /** "Demo bugünü" (zamanlama karşılaştırması). */
  bugun?: string;
}

export interface OnizlemeAlici {
  ad: string;
  rol: "MALIK" | "KIRACI";
  daire: string;
  /** Maskeli telefon / e-posta. */
  hedef: string;
  konu?: string;
  metin: string;
  karakter?: number;
  parca?: number;
  kodlama?: SmsKodlama;
  kredi: number;
}
export interface Onizleme {
  kanal: Kanal;
  sablonKod: string | null;
  /** İlk 3 alıcının gerçek parametrelerle üretilmiş metni (DB'ye yazılmaz). */
  ornekler: OnizlemeAlici[];
  toplamAlici: number;
  atlananlar: AtlananAlici[];
  /** Toplam SMS adedi = düşecek kredi (e-posta 0). */
  smsAdedi: number;
  krediMevcut: number;
  krediSonra: number;
  krediYeterli: boolean;
  eksikKredi: number;
  /** Birleştirme açıkken kaç kişiye kaç mesaj (ör. "23 kişi, 2'si birleştirilmiş"). */
  birlestirilen: number;
  yasakliIfadeler: IfadeUyarisi[];
  uyarilar: string[];
  /** Kitle gerekçesi ("neden"). */
  neden: string;
}

export interface GonderimSonuc {
  gonderimId: string;
  durum: "SIMULE_EDILDI" | "ZAMANLANDI" | "TASLAK";
  aliciSayisi: number;
  basarisizSayisi: number;
  atlananSayisi: number;
  krediDusen: number;
  krediKalan: number;
  zamanlama: string | null;
}

// ---------------------------------------------------------------- veri: kitle girdisi
const TERCIHLER: IletisimTercihi[] = ["SMS", "EPOSTA", "IKISI", "YOK"];
const tercihOf = (t: string | null | undefined): IletisimTercihi => (TERCIHLER.includes(t as IletisimTercihi) ? (t as IletisimTercihi) : "IKISI");

/** Daire bazlı kitle girdisi: borç = bakiyeHesapla (motor); kiracı borcu = kiracı carisi; yaşlandırma = R11 ile aynı dilim tanımı. */
export async function kitleVerisiGetir(): Promise<KitleDaire[]> {
  const site = await siteGetir();
  const [daireler, kisiler, kiraciCariler] = await Promise.all([
    daireleriGetir(),
    db.daireKisi.findMany({ where: { siteId: site.id, bitis: null }, include: { kisi: true, daire: { include: { blok: true } } } }),
    cariListesi({ tur: "KIRACI" }),
  ]);
  const kod = (d: { no: string; blok: { ad: string } }) => `${daireKodu(d.blok.ad, d.no)}`;
  const kisiBilgi = (k: { id: string; ad: string; telefon: string | null; eposta: string | null; iletisimTercihi: string }): KisiBilgi => ({
    kisiId: k.id, ad: k.ad, telefon: k.telefon, eposta: k.eposta, tercih: tercihOf(k.iletisimTercihi),
  });
  const malik = new Map<string, KisiBilgi>();
  const kiraci = new Map<string, KisiBilgi>();
  for (const dk of kisiler) {
    const k = kod(dk.daire);
    if (dk.rol === "MALIK" && !malik.has(k)) malik.set(k, kisiBilgi(dk.kisi));
    if (dk.rol === "KIRACI" && !kiraci.has(k)) kiraci.set(k, kisiBilgi(dk.kisi));
  }
  const kiraciBorc = new Map<string, number>();
  for (const c of kiraciCariler) if (c.daireKod && c.aktif) kiraciBorc.set(c.daireKod, Math.max(0, c.netKurus));

  return daireler.map((d): KitleDaire => {
    const kb = kiraciBorc.get(d.id) ?? 0;
    const toplam = d.bakiye.borcBakiyesiKurus;
    const malikBorc = Math.max(0, toplam - kb);
    const anapara = Math.min(malikBorc, Math.max(0, d.bakiye.anaparaToplamKurus - kb));
    const dilimler = [...new Set(d.bakiye.borclar.filter((b) => b.anaparaKurus > 0).map((b) => yasDilimi(b.vade, BUGUN) as YasDilimKodu))];
    return {
      daireKod: d.id, blok: d.blok, malik: malik.get(d.id), kiraci: kiraci.get(d.id),
      borcKurus: malikBorc, anaparaKurus: anapara, tazminatKurus: malikBorc - anapara, kiraciBorcKurus: kb, yasDilimleri: dilimler,
    };
  });
}

function ortakVeriKur(siteAd: string, bugun: string) {
  return {
    site: siteAd, site_ad: siteAd, tarih: trTarih(bugun), son_odeme: trTarih(gunEkle(bugun, 10)),
    portal_linki: "portal.ornek.test/b", // demo; gerçek bağlantı yok
    iletisim: "yonetim@ornek.test", odeme_yolu: "site yönetiminin banka hesabına havale/EFT (IBAN için site yönetimine sorun)", aydinlatma_linki: "ornek.test/kvkk",
    toplanti_tarihi: "15.01.2027", saat: "19:00", yer: "Site toplantı salonu", gundem_ozet: "Divan seçimi, faaliyet raporu, işletme projesi", cagri_linki: "portal.ornek.test/cagri",
  };
}

async function sablonCoz(siteId: string, s: SablonSecimi, kanal: Kanal): Promise<{ kod: string | null; govde: string; konu?: string; ad: string }> {
  if ("kod" in s) {
    const db_ = await db.iletisimSablon.findUnique({ where: { siteId_kod: { siteId, kod: s.kod } } });
    const sistem = sablonBul(s.kod);
    const sms = db_?.sms ?? sistem?.sms;
    if (!sms) throw new IletisimHatasi(`Şablon bulunamadı: ${s.kod}`);
    const eposta = db_?.epostaGovde ? { konu: db_.epostaKonu ?? "", govde: db_.epostaGovde } : sistem?.eposta;
    const ad = db_?.ad ?? sistem!.ad;
    if (kanal === "EPOSTA") return { kod: s.kod, govde: eposta?.govde ?? sms, konu: eposta?.konu ?? ad, ad };
    return { kod: s.kod, govde: sms, ad };
  }
  const govde = String(s.govde ?? "").trim();
  if (!govde) throw new IletisimHatasi("Mesaj metni boş olamaz.");
  return { kod: null, govde, konu: kanal === "EPOSTA" ? (s.konu?.trim() || "Duyuru") : undefined, ad: s.ad?.trim() || "Serbest metin" };
}

const KITLE_AD: Record<string, string> = {
  TUMU: "Tüm kişiler (malik + kiracı)", BLOK: "Seçili bloklar", BORCLULAR: "Borçlu malikler", YAS_DILIMI: "Yaşlandırma dilimine göre borçlular",
  KIRACILAR: "Kiracılar", MALIKLER: "Malikler", KIRACI_BORCLU_MALIKLER: "Kiracısı borçlu olan dairelerin malikleri", SECILI: "Üye listesinden seçilen kişiler",
};
function kitleNedeni(k: KitleTanimi, toplam: number, atlanan: number): string {
  const f = k.kitle;
  const ek = f.tur === "YAS_DILIMI" ? ` (${f.dilimler.join(", ")} gün)` : f.tur === "BLOK" ? ` (${f.bloklar.join(", ")})` : f.tur === "SECILI" ? ` (${f.kisiler.length} kişi seçildi)` : f.tur === "BORCLULAR" && f.minBorcKurus ? ` (en az ${Math.trunc(f.minBorcKurus / 100)} TL)` : "";
  return `${KITLE_AD[f.tur] ?? f.tur}${ek}: ${toplam} alıcı${atlanan ? `, ${atlanan} kişi atlandı` : ""}${k.birlestir ? "; aynı kişiye birleştirildi" : ""}.`;
}

interface Hazir {
  kanal: Kanal;
  sablon: { kod: string | null; govde: string; konu?: string; ad: string };
  mesajlar: Mesaj[];
  atlananlar: AtlananAlici[];
  smsAdedi: number;
  alicilar: Alici[];
  uyarilar: IfadeUyarisi[];
  ham: number;
}

async function hazirla(siteId: string, siteAd: string, kitle: KitleTanimi, sablon: SablonSecimi, kanal: Kanal, s: IletisimSecenek): Promise<Hazir> {
  if (kanal !== "SMS" && kanal !== "EPOSTA") throw new IletisimHatasi("Kanal SMS ya da EPOSTA olmalı (grup/WhatsApp kanalı sunulmaz).");
  if (!kitle?.kitle?.tur) throw new IletisimHatasi("Kitle seçilmedi.");
  const sb = await sablonCoz(siteId, sablon, kanal);
  const uyarilar = [...yasakliIfadeDenetimi(sb.govde).uyarilar, ...(sb.konu ? yasakliIfadeDenetimi(sb.konu).uyarilar : [])];
  const daireler = await kitleVerisiGetir();
  const alicilar = kitleSec(kitle.kitle, daireler, { birlestir: !!kitle.birlestir });
  const ham = kitleSec(kitle.kitle, daireler, { birlestir: false }).length;
  const bugun = s.bugun ?? BUGUN;
  const u = mesajlariUret(sb.govde, alicilar, ortakVeriKur(siteAd, bugun), { kanal, konu: sb.konu, sadelestir: s.sadelestir });
  return { kanal, sablon: sb, mesajlar: u.mesajlar, atlananlar: u.atlananlar, smsAdedi: u.toplamKredi, alicilar, uyarilar, ham };
}

const hedefOf = (m: Mesaj, kanal: Kanal) => (kanal === "SMS" ? telefonMaskele(m.alici.telefon) : epostaMaskele(m.alici.eposta));
const daireMetni = (a: Alici) => a.daireler.map((d) => d.daireKod).join(", ");

// ---------------------------------------------------------------- önizleme (DB'ye yazmaz)
export async function onizle(kitle: KitleTanimi, sablon: SablonSecimi, kanal: Kanal, secenek: IletisimSecenek = {}): Promise<Onizleme> {
  const site = await siteGetir();
  const h = await hazirla(site.id, site.ad, kitle, sablon, kanal, secenek);
  const mevcut = site.ayar!.smsKredi;
  const uyar: string[] = [];
  if (kanal === "SMS" && h.mesajlar.some((m) => m.sms!.kodlama === "UCS2"))
    uyar.push("Türkçe karakterli mesaj: 70 karakter/SMS (çok parçada 67). 'Türkçe karakterleri sadeleştir' seçeneği SMS sayısını düşürebilir.");
  if (kanal === "SMS" && h.mesajlar.some((m) => m.sms!.parca > 1)) uyar.push("Bazı mesajlar birden fazla SMS parçasına bölünüyor; kredi parça başına düşer.");
  if (h.atlananlar.length) uyar.push(`${h.atlananlar.length} kişi atlandı (iletişim bilgisi/izin/borç yok).`);
  if (h.uyarilar.length) uyar.push("Metinde yasaklı/riskli ifade var; gönderim için gerekçe gerekir.");
  const krediSonra = mevcut - h.smsAdedi;
  return {
    kanal, sablonKod: h.sablon.kod,
    ornekler: h.mesajlar.slice(0, 3).map((m) => ({
      ad: m.alici.ad, rol: m.alici.rol, daire: daireMetni(m.alici), hedef: hedefOf(m, kanal), konu: m.konu, metin: m.metin,
      karakter: m.sms?.karakter, parca: m.sms?.parca, kodlama: m.sms?.kodlama, kredi: m.kredi,
    })),
    toplamAlici: h.mesajlar.length, atlananlar: h.atlananlar, smsAdedi: h.smsAdedi, krediMevcut: mevcut, krediSonra, krediYeterli: krediSonra >= 0,
    eksikKredi: Math.max(0, -krediSonra), birlestirilen: Math.max(0, h.ham - h.alicilar.length), yasakliIfadeler: h.uyarilar, uyarilar: uyar,
    neden: kitleNedeni(kitle, h.mesajlar.length, h.atlananlar.length),
  };
}

// ---------------------------------------------------------------- gönderim (simülasyon)
/** Sahte "operatör" kuralı (simülasyon): mobil (5 ile başlayan) olmayan numara BASARISIZ_SIM; kredi harcamaz. */
const smsBasarisiz = (tel: string | null | undefined) => !(telefonNormalle(tel) ?? "").startsWith("5");

async function kaydet(
  tx: Prisma.TransactionClient, siteId: string, h: Hazir, kitle: KitleTanimi, s: IletisimSecenek, durum: "SIMULE_EDILDI" | "ZAMANLANDI" | "TASLAK", ek: { kaynak?: object } = {},
): Promise<GonderimSonuc> {
  const simdi = new Date();
  // Simülasyon kuralı: mobil olmayan numara BASARISIZ_SIM. Zamanlı/taslak kayıtlarda sonuç `hata` işaretiyle önceden belirlenir (kredi harcamaz).
  const alicDurum = (m: Mesaj): { durum: string; hata?: string; kredi: number } => {
    const bozuk = h.kanal === "SMS" && smsBasarisiz(m.alici.telefon);
    const hata = bozuk ? "Simülasyon: mobil numara değil" : undefined;
    if (durum === "SIMULE_EDILDI") return bozuk ? { durum: "BASARISIZ_SIM", hata, kredi: 0 } : { durum, kredi: m.kredi };
    return { durum, hata, kredi: durum === "ZAMANLANDI" && !bozuk ? m.kredi : 0 };
  };
  const satirlar = h.mesajlar.map((m) => ({ m, d: alicDurum(m) }));
  const dusen = durum === "TASLAK" ? 0 : satirlar.reduce((t, x) => t + x.d.kredi, 0);
  const basarisiz = satirlar.filter((x) => x.d.durum === "BASARISIZ_SIM" || !!x.d.hata).length;
  const g = await tx.iletisimGonderim.create({
    data: {
      siteId, ad: s.ad?.trim() || h.sablon.ad, sablonKod: h.sablon.kod, kanal: h.kanal,
      kitleJson: JSON.stringify({ kitle: kitle.kitle, birlestir: !!kitle.birlestir, sadelestir: !!s.sadelestir, ...(ek.kaynak ?? {}) }), birlestir: !!kitle.birlestir,
      aliciSayisi: h.mesajlar.length, atlananSayisi: h.atlananlar.length, smsAdedi: dusen, durum,
      zamanlama: durum === "ZAMANLANDI" ? new Date(`${s.zamanlama}T00:00:00.000Z`) : null, islemTarihi: durum === "SIMULE_EDILDI" ? simdi : null, olusturan: KULLANICI,
    },
  });
  if (satirlar.length)
    await tx.iletisimAlici.createMany({
      data: satirlar.map(({ m, d }) => ({
        siteId, gonderimId: g.id, daireKod: daireMetni(m.alici), kisiAd: m.alici.ad, rol: m.alici.rol, kanal: h.kanal, hedef: hedefOf(m, h.kanal), konu: m.konu ?? null, metin: m.metin,
        karakter: m.sms?.karakter ?? 0, parca: m.sms?.parca ?? 0, kredi: d.kredi, durum: d.durum, hata: d.hata ?? null,
      })),
    });
  let kalan: number;
  if (dusen > 0) {
    const r = await tx.siteAyar.updateMany({ where: { siteId, smsKredi: { gte: dusen } }, data: { smsKredi: { decrement: dusen } } });
    if (r.count !== 1) throw new IletisimHatasi(`SMS kredisi yetersiz: ${dusen} SMS gerekiyor. Kredi yükle (pilotta ücretli).`);
  }
  kalan = (await tx.siteAyar.findUniqueOrThrow({ where: { siteId } })).smsKredi;
  await tx.denetimIzi.create({
    data: {
      siteId, tablo: "IletisimGonderim", kayitId: g.id, islem: "OLUSTUR", kullanici: KULLANICI,
      sonraki: JSON.stringify({ durum, kanal: h.kanal, alici: h.mesajlar.length, atlanan: h.atlananlar.length, smsAdedi: dusen, krediKalan: kalan, simulasyon: true }),
      neden: h.uyarilar.length ? `Yasaklı ifade override: ${s.yasakliOverrideGerekce}` : durum === "TASLAK" ? "Asistan taslağı kuyruğa alındı (onay bekliyor)" : "İletişim simülasyonu (gerçek gönderim yok)",
    },
  });
  return { gonderimId: g.id, durum, aliciSayisi: h.mesajlar.length, basarisizSayisi: basarisiz, atlananSayisi: h.atlananlar.length, krediDusen: dusen, krediKalan: kalan, zamanlama: s.zamanlama ?? null };
}

function overrideKontrol(h: Hazir, s: IletisimSecenek) {
  if (h.uyarilar.length && !(s.yasakliOverrideGerekce ?? "").trim())
    throw new IletisimHatasi(`Metinde riskli ifade var (${h.uyarilar.map((u) => `"${u.ifade}"`).join(", ")}). Göndermek için gerekçe yazın ya da metni değiştirin.`);
  if (h.mesajlar.length === 0) throw new IletisimHatasi("Gönderilecek alıcı yok.");
}

/** Yönetici onayıyla (çağrıldığı an) simüle eder: kayıtlar SIMULE_EDILDI, kredi düşer, DenetimIzi. Zamanlama gelecekteyse ZAMANLANDI. */
export async function gonderSimule(kitle: KitleTanimi, sablon: SablonSecimi, kanal: Kanal, secenek: IletisimSecenek = {}): Promise<GonderimSonuc> {
  const site = await siteGetir();
  const bugun = secenek.bugun ?? BUGUN;
  if (secenek.zamanlama !== undefined && secenek.zamanlama !== "" && !gecerliTarih(secenek.zamanlama)) throw new IletisimHatasi("Zamanlama tarihi geçerli olmalı (YYYY-AA-GG).");
  const gelecek = !!secenek.zamanlama && secenek.zamanlama > bugun;
  const h = await hazirla(site.id, site.ad, kitle, sablon, kanal, secenek);
  overrideKontrol(h, secenek);
  return db.$transaction((tx) => kaydet(tx, site.id, h, kitle, secenek, gelecek ? "ZAMANLANDI" : "SIMULE_EDILDI"), { timeout: 60_000, maxWait: 10_000 });
}

/** İleri tarihli gönderim (kredi onayda düşer; iptalde iade). */
export async function zamanla(kitle: KitleTanimi, sablon: SablonSecimi, kanal: Kanal, zamanlama: string, secenek: IletisimSecenek = {}): Promise<GonderimSonuc> {
  const bugun = secenek.bugun ?? BUGUN;
  if (!gecerliTarih(zamanlama) || zamanlama <= bugun) throw new IletisimHatasi("Zamanlama tarihi bugünden sonra olmalı.");
  return gonderSimule(kitle, sablon, kanal, { ...secenek, zamanlama });
}

/** Zamanlanmış gönderimi iptal eder; düşen kredi iade edilir. */
export async function iptal(gonderimId: string, gerekce = "Yönetici iptali"): Promise<{ gonderimId: string; iadeKredi: number; krediKalan: number }> {
  const site = await siteGetir();
  return db.$transaction(async (tx) => {
    const g = await tx.iletisimGonderim.findFirst({ where: { id: gonderimId, siteId: site.id } });
    if (!g) throw new IletisimHatasi("Gönderim bulunamadı.");
    if (g.durum !== "ZAMANLANDI" && g.durum !== "TASLAK") throw new IletisimHatasi("Yalnız zamanlanmış ya da onay bekleyen gönderim iptal edilebilir (simüle edilmiş kayıt değiştirilmez).");
    await tx.iletisimAlici.updateMany({ where: { siteId: site.id, gonderimId }, data: { durum: "IPTAL", kredi: 0 } });
    await tx.iletisimGonderim.update({ where: { id: gonderimId }, data: { durum: "IPTAL", smsAdedi: 0 } });
    if (g.smsAdedi > 0) await tx.siteAyar.update({ where: { siteId: site.id }, data: { smsKredi: { increment: g.smsAdedi } } });
    const kalan = (await tx.siteAyar.findUniqueOrThrow({ where: { siteId: site.id } })).smsKredi;
    await tx.denetimIzi.create({
      data: { siteId: site.id, tablo: "IletisimGonderim", kayitId: gonderimId, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: g.durum, smsAdedi: g.smsAdedi }), sonraki: JSON.stringify({ durum: "IPTAL", krediKalan: kalan }), neden: gerekce },
    });
    return { gonderimId, iadeKredi: g.smsAdedi, krediKalan: kalan };
  });
}

/** Demo zamanlayıcı: zamanlaması gelmiş (≤ bugun) ZAMANLANDI kayıtları SIMULE_EDILDI yapar (kredi zaten düşmüştü). */
export async function zamanlanmisCalistir(bugun: string = BUGUN): Promise<{ gonderimId: string; aliciSayisi: number }[]> {
  const site = await siteGetir();
  const liste = await db.iletisimGonderim.findMany({ where: { siteId: site.id, durum: "ZAMANLANDI", zamanlama: { lte: new Date(`${bugun}T00:00:00.000Z`) } } });
  const sonuc: { gonderimId: string; aliciSayisi: number }[] = [];
  for (const g of liste) {
    await db.$transaction(async (tx) => {
      const alicilar = await tx.iletisimAlici.findMany({ where: { siteId: site.id, gonderimId: g.id, durum: "ZAMANLANDI" } });
      for (const a of alicilar) {
        await tx.iletisimAlici.update({ where: { id: a.id }, data: a.hata ? { durum: "BASARISIZ_SIM" } : { durum: "SIMULE_EDILDI" } });
      }
      await tx.iletisimGonderim.update({ where: { id: g.id }, data: { durum: "SIMULE_EDILDI", islemTarihi: new Date() } });
      await tx.denetimIzi.create({ data: { siteId: site.id, tablo: "IletisimGonderim", kayitId: g.id, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "ZAMANLANDI" }), sonraki: JSON.stringify({ durum: "SIMULE_EDILDI" }), neden: "Zamanlanmış gönderim simüle edildi (demo zamanı)" } });
    });
    sonuc.push({ gonderimId: g.id, aliciSayisi: g.aliciSayisi });
  }
  return sonuc;
}

// ---------------------------------------------------------------- asistan taslakları → onay bekleyen kuyruk
export interface KuyrukSonuc extends GonderimSonuc {
  neden: string;
  atlananlar: AtlananAlici[];
  yasakliIfadeler: IfadeUyarisi[];
}

/**
 * Asistan taslaklarını (TaslakMesaj) TASLAK durumlu bir partiye çevirir (K1: onaysız gönderilmez, kredi düşmez).
 * Alıcı = taslağın dairesinin malikleri; metin taslağın kendisi (yalnız o daireye özgü). Onay: kuyrukOnayla(gonderimId).
 */
export async function asistanTaslaklariniKuyruga(taslakIds: string[], kanal: Kanal = "EPOSTA"): Promise<KuyrukSonuc> {
  if (!Array.isArray(taslakIds) || taslakIds.length === 0) throw new IletisimHatasi("Taslak seçilmedi.");
  if (kanal !== "SMS" && kanal !== "EPOSTA") throw new IletisimHatasi("Kanal SMS ya da EPOSTA olmalı.");
  const site = await siteGetir();
  const taslaklar = await db.taslakMesaj.findMany({ where: { siteId: site.id, id: { in: taslakIds }, durum: "TASLAK" } });
  if (taslaklar.length === 0) throw new IletisimHatasi("Seçilen taslaklar bulunamadı ya da arşivlenmiş.");
  const kuyrukta = await db.iletisimGonderim.findMany({ where: { siteId: site.id, durum: { in: ["TASLAK", "ZAMANLANDI", "SIMULE_EDILDI"] }, kitleJson: { contains: "ASISTAN_TASLAK" } } });
  const zatenKuyrukta = new Set(kuyrukta.flatMap((g) => { try { return (JSON.parse(g.kitleJson) as { taslakIds?: string[] }).taslakIds ?? []; } catch { return []; } }));
  const daireler = await kitleVerisiGetir();
  const kodDaire = new Map(daireler.map((d) => [d.daireKod.toUpperCase(), d]));
  const mesajlar: Mesaj[] = [];
  const atlananlar: AtlananAlici[] = [];
  const uyarilar: IfadeUyarisi[] = [];
  for (const t of taslaklar) {
    const kod = (t.daire ?? "").toUpperCase();
    if (zatenKuyrukta.has(t.id)) { atlananlar.push({ ad: `Taslak ${t.id.slice(-6)}`, daireler: kod ? [kod] : [], neden: "zaten kuyrukta" }); continue; }
    const d = kodDaire.get(kod);
    if (!d?.malik) { atlananlar.push({ ad: `Taslak ${t.id.slice(-6)}`, daireler: kod ? [kod] : [], neden: kod ? "dairede malik kaydı yok" : "taslakta daire yok" }); continue; }
    const [alici] = kitleSec({ tur: "MALIKLER" }, [d]);
    const u = mesajlariUret(t.metin, [alici!], {}, { kanal, konu: kanal === "EPOSTA" ? "Bakiye bilgilendirmesi" : undefined });
    // taslak metni parametresiz düz metindir; mesajlariUret yalnız kanal uygunluğunu denetler
    mesajlar.push(...u.mesajlar);
    atlananlar.push(...u.atlananlar);
    uyarilar.push(...yasakliIfadeDenetimi(t.metin).uyarilar);
  }
  if (mesajlar.length === 0) throw new IletisimHatasi(`Kuyruğa alınabilecek taslak yok (${atlananlar.map((a) => `${a.daireler.join("/") || a.ad}: ${a.neden}`).join("; ")}).`);
  const smsAdedi = kanal === "SMS" ? mesajlar.reduce((t, m) => t + smsSay(m.metin).parca, 0) : 0;
  const h: Hazir = { kanal, sablon: { kod: null, govde: "", ad: "Asistan taslakları" }, mesajlar, atlananlar, smsAdedi, alicilar: mesajlar.map((m) => m.alici), uyarilar, ham: mesajlar.length };
  const kayit = await db.$transaction((tx) => kaydet(tx, site.id, h, { kitle: { tur: "MALIKLER" } }, { ad: "Asistan taslakları (toplu gönderim)" }, "TASLAK", { kaynak: { kaynak: "ASISTAN_TASLAK", taslakIds: taslaklar.map((t) => t.id) } }), { timeout: 60_000, maxWait: 10_000 });
  return { ...kayit, neden: `${taslaklar.length} asistan taslağından ${mesajlar.length} alıcı; kitle taslaktaki daire malikleri. Onaylanana kadar gönderilmez (simülasyon).`, atlananlar, yasakliIfadeler: uyarilar };
}

/** TASLAK partiyi yönetici onayıyla simüle eder (kredi düşer). */
export async function kuyrukOnayla(gonderimId: string, secenek: { yasakliOverrideGerekce?: string } = {}): Promise<GonderimSonuc> {
  const site = await siteGetir();
  return db.$transaction(async (tx) => {
    const g = await tx.iletisimGonderim.findFirst({ where: { id: gonderimId, siteId: site.id } });
    if (!g) throw new IletisimHatasi("Gönderim bulunamadı.");
    if (g.durum !== "TASLAK") throw new IletisimHatasi("Yalnız onay bekleyen (TASLAK) gönderim onaylanabilir.");
    const alicilar = await tx.iletisimAlici.findMany({ where: { siteId: site.id, gonderimId } });
    const riskli = alicilar.flatMap((a) => yasakliIfadeDenetimi(a.metin).uyarilar);
    if (riskli.length && !(secenek.yasakliOverrideGerekce ?? "").trim())
      throw new IletisimHatasi(`Metinde riskli ifade var (${[...new Set(riskli.map((u) => `"${u.ifade}"`))].join(", ")}). Göndermek için gerekçe yazın.`);
    let dusen = 0, basarisiz = 0;
    for (const a of alicilar) {
      if (a.hata) { await tx.iletisimAlici.update({ where: { id: a.id }, data: { durum: "BASARISIZ_SIM", kredi: 0 } }); basarisiz++; continue; }
      const parca = a.kanal === "SMS" ? smsSay(a.metin).parca : 0;
      await tx.iletisimAlici.update({ where: { id: a.id }, data: { durum: "SIMULE_EDILDI", kredi: parca, parca } });
      dusen += parca;
    }
    if (dusen > 0) {
      const r = await tx.siteAyar.updateMany({ where: { siteId: site.id, smsKredi: { gte: dusen } }, data: { smsKredi: { decrement: dusen } } });
      if (r.count !== 1) throw new IletisimHatasi(`SMS kredisi yetersiz: ${dusen} SMS gerekiyor.`);
    }
    await tx.iletisimGonderim.update({ where: { id: g.id }, data: { durum: "SIMULE_EDILDI", smsAdedi: dusen, islemTarihi: new Date() } });
    const kalan = (await tx.siteAyar.findUniqueOrThrow({ where: { siteId: site.id } })).smsKredi;
    await tx.denetimIzi.create({ data: { siteId: site.id, tablo: "IletisimGonderim", kayitId: g.id, islem: "DUZELT", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "TASLAK" }), sonraki: JSON.stringify({ durum: "SIMULE_EDILDI", smsAdedi: dusen, krediKalan: kalan }), neden: riskli.length ? `Yasaklı ifade override: ${secenek.yasakliOverrideGerekce}` : "Kuyruk onaylandı (simülasyon; gerçek gönderim yok)" } });
    return { gonderimId: g.id, durum: "SIMULE_EDILDI" as const, aliciSayisi: alicilar.length, basarisizSayisi: basarisiz, atlananSayisi: g.atlananSayisi, krediDusen: dusen, krediKalan: kalan, zamanlama: null };
  }, { timeout: 60_000, maxWait: 10_000 });
}

// ---------------------------------------------------------------- okuma
export interface GidenAlici {
  id: string; daire: string; ad: string; rol: string; kanal: string; hedef: string; durum: string; kredi: number; parca: number; hata: string | null; onizleme: string; metin: string;
}
export interface GidenGonderim {
  id: string; ad: string; kanal: string; durum: string; tarih: string; zamanlama: string | null; aliciSayisi: number; atlananSayisi: number; smsAdedi: number; sablonKod: string | null;
  alicilar: GidenAlici[];
}
export interface GidenKutusu { krediKalan: number; gonderimler: GidenGonderim[] }

/** Giden kutusu: partiler (yeniden eski) + alıcı satırları (maskeli hedef). "Gönderildi" durumu YOKTUR. */
export async function gidenKutusu(): Promise<GidenKutusu> {
  const site = await siteGetir();
  const liste = await db.iletisimGonderim.findMany({ where: { siteId: site.id }, include: { alicilar: { orderBy: { olusturma: "asc" } } }, orderBy: { olusturma: "desc" } });
  return {
    krediKalan: site.ayar!.smsKredi,
    gonderimler: liste.map((g) => ({
      id: g.id, ad: g.ad, kanal: g.kanal, durum: g.durum, tarih: (g.islemTarihi ?? g.olusturma).toISOString(), zamanlama: g.zamanlama ? istanbulTarihi(g.zamanlama) : null,
      aliciSayisi: g.aliciSayisi, atlananSayisi: g.atlananSayisi, smsAdedi: g.smsAdedi, sablonKod: g.sablonKod,
      alicilar: g.alicilar.map((a) => ({ id: a.id, daire: a.daireKod, ad: a.kisiAd, rol: a.rol, kanal: a.kanal, hedef: a.hedef, durum: a.durum, kredi: a.kredi, parca: a.parca, hata: a.hata, onizleme: a.metin.slice(0, 90), metin: a.metin })),
    })),
  };
}

export async function krediGetir(): Promise<number> {
  return (await siteGetir()).ayar!.smsKredi;
}

export interface SablonKaydi {
  kod: string; ad: string; ton: string | null; hukuki: boolean; sms: string; epostaKonu: string | null; epostaGovde: string | null; varsayilanKitle: KitleFiltre; sistem: boolean;
}
/** Şablon listesi: site şablonları (DB) + DB'de olmayan hazır şablonlar. */
export async function sablonlariGetir(): Promise<SablonKaydi[]> {
  const site = await siteGetir();
  const dbL = await db.iletisimSablon.findMany({ where: { siteId: site.id, aktif: true }, orderBy: { kod: "asc" } });
  const harita = new Map<string, SablonKaydi>();
  for (const s of SISTEM_SABLONLARI)
    harita.set(s.kod, { kod: s.kod, ad: s.ad, ton: s.ton ?? null, hukuki: s.hukuki, sms: s.sms, epostaKonu: s.eposta?.konu ?? null, epostaGovde: s.eposta?.govde ?? null, varsayilanKitle: s.varsayilanKitle, sistem: true });
  for (const s of dbL)
    harita.set(s.kod, { kod: s.kod, ad: s.ad, ton: s.ton, hukuki: s.hukuki, sms: s.sms, epostaKonu: s.epostaKonu, epostaGovde: s.epostaGovde, varsayilanKitle: s.kitleJson ? (JSON.parse(s.kitleJson) as KitleFiltre) : { tur: "TUMU" }, sistem: s.sistem });
  return [...harita.values()];
}
