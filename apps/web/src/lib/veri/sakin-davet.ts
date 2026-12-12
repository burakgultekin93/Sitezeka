// P1-1-B: sakin davetleri (spec sakin-portali-v2.md A1/A6; hukuk U1-U9). DEMO: dış istek YOK; "gönder" = önizleme metni + GONDERILDI_DEMO kaydı.
// Akış: TASLAK -> (yönetici onayı) ONAYLANDI -> (gönder demo) GONDERILDI_DEMO. Giriş: davet jetonu (tek kullanımlık, süreli) + mevcut OTP (kodGonder/kodDogrula).
// Her sorgu siteId ile filtrelenir (jeton araması hariç: jeton küresel benzersizdir ve kayıt kendi siteId'sini taşır). Her yazma DenetimIzi'ne düşer. Kayıt silinmez.
import { createHash, randomInt } from "node:crypto";
import { daireKodu as kodUret } from "@/lib/daire-kod";
import { db } from "@/lib/db";
import { demoModuAcik, kodDogrula, kodGonder, telefonNormallestir } from "@/lib/oturum";
import { DAVET_BAGLANTI_AZAMI, DAVET_SMS_SABLONU, SITE_ADI_AZAMI, SMS_KARAKTER_HEDEFI, yerTutucuDoldur } from "@/lib/sakin-metin-sabit";
import { AYDINLATMA_SURUM } from "@/lib/kvkk-sabit";
import { FinansHatasi, KULLANICI } from "./finans-ortak";
import { okunduSorgula } from "./kvkk";

export const DAVET_OMRU_GUN = 7;
const JETON_ALFABE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Kısa bağlantı tabanı (SMS ≤160 kr hedefi). Demoda sahte alan adı; pilotta ortam değişkeni. Gerçek istek atılmaz. */
export const davetTaban = () => (process.env.SAKIN_DAVET_TABAN ?? "sz.demo").replace(/\/+$/, "");

export type DavetDurumu = "TASLAK" | "ONAYLANDI" | "GONDERILDI_DEMO";
export interface DavetOzet {
  id: string; daireKod: string; telefonMaskeli: string; durum: DavetDurumu; durumEtiketi: string;
  girisYapti: boolean; jetonSuresiDoldu: boolean; sonGecerlilik: string | null; onayTarihi: string | null; gonderimTarihi: string | null; girisTarihi: string | null;
}
export interface DavetAtlanan { daire: string; neden: string }

/** "0555 *** ** 01" (spec §7). */
export function telefonMaskeleDavet(t: string): string {
  const n = telefonNormallestir(t);
  return n ? `${n.slice(0, 4)} *** ** ${n.slice(9, 11)}` : "—";
}
export const jetonOzeti = (jeton: string): string => createHash("sha256").update(`sakin-davet:${jeton}`).digest("hex");
export const jetonUret = (): string => Array.from({ length: 12 }, () => JETON_ALFABE[randomInt(JETON_ALFABE.length)]).join("");
const daireKodu = (d: { blok: { ad: string }; no: string }) => kodUret(d.blok.ad, d.no);
const kodNormal = (k: string) => String(k ?? "").trim().toUpperCase();

const ETIKET: Record<DavetDurumu, string> = { TASLAK: "Onay bekliyor", ONAYLANDI: "Onaylandı", GONDERILDI_DEMO: "Bağlantı hazırlandı" };

const yaz = (siteId: string, kayitId: string, kullanici: string, sonraki: unknown, neden: string, onceki?: unknown) =>
  db.denetimIzi.create({ data: { siteId, tablo: "SakinDavet", kayitId, islem: "DUZELT", kullanici, onceki: onceki === undefined ? undefined : JSON.stringify(onceki), sonraki: JSON.stringify(sonraki), neden } });

type Satir = { id: string; durum: string; telefon: string; sonGecerlilik: Date | null; onayTarihi: Date | null; gonderimTarihi: Date | null; girisTarihi: Date | null; daire: { blok: { ad: string }; no: string } };
function ozetle(r: Satir, simdi = new Date()): DavetOzet {
  const durum = r.durum as DavetDurumu;
  return {
    id: r.id, daireKod: daireKodu(r.daire), telefonMaskeli: telefonMaskeleDavet(r.telefon), durum,
    durumEtiketi: r.girisTarihi ? "Giriş yaptı" : (ETIKET[durum] ?? r.durum),
    girisYapti: !!r.girisTarihi, jetonSuresiDoldu: durum === "GONDERILDI_DEMO" && !r.girisTarihi && !!r.sonGecerlilik && r.sonGecerlilik < simdi,
    sonGecerlilik: r.sonGecerlilik?.toISOString() ?? null, onayTarihi: r.onayTarihi?.toISOString() ?? null,
    gonderimTarihi: r.gonderimTarihi?.toISOString() ?? null, girisTarihi: r.girisTarihi?.toISOString() ?? null,
  };
}
const DAHIL = { daire: { include: { blok: true } } } as const;

/** Telefonu bu daireye bağlamak güvenli mi? Yönetim rolü olan ya da başka daireye bağlı kullanıcıya davet gitmez. null = uygun. */
async function baglamaSorunu(siteId: string, telefon: string, daireId: string): Promise<string | null> {
  const k = await db.kullanici.findUnique({ where: { telefon }, include: { roller: { where: { siteId } } } });
  if (!k) return null;
  if (!k.aktif) return "Bu numaraya ait kullanıcı pasif.";
  if (k.roller.some((r) => r.rol !== "SAKIN")) return "Bu numara site yönetimi kullanıcısına ait; sakin daveti gönderilmez.";
  if (k.roller.some((r) => r.rol === "SAKIN" && r.daireId !== daireId)) return "Bu numara başka bir daireye tanımlı (çok daireli sakin v2b).";
  return null;
}

export interface DavetOlusturSonuc { olusan: DavetOzet[]; atlanan: DavetAtlanan[]; telefonsuz: string[] }

/**
 * Davet listesi (TASLAK). Oturan kişi: kiracı varsa kiracı, yoksa malik (sakin portalı mantığıyla aynı). Telefon yoksa listelenmez, `telefonsuz`a yazılır.
 * Demo: yalnız sahte seri (0555 000 0xxx) kabul edilir (U8); gerçek numara atlanır. Zaten bekleyen/geçerli/giriş yapmış davet tekrarlanmaz.
 */
export async function davetListesiOlustur(siteId: string, daireKodlari?: string[], kullanici = KULLANICI): Promise<DavetOlusturSonuc> {
  const istenen = daireKodlari ? new Set(daireKodlari.map(kodNormal)) : null;
  const daireler = await db.daire.findMany({ where: { siteId }, include: { blok: true, kisiler: { where: { bitis: null }, include: { kisi: true } } } });
  const simdi = new Date();
  const mevcut = await db.sakinDavet.findMany({ where: { siteId }, select: { daireId: true, durum: true, sonGecerlilik: true, girisTarihi: true } });
  const olusan: DavetOzet[] = [], atlanan: DavetAtlanan[] = [], telefonsuz: string[] = [];
  const kullanilanTel = new Map<string, string>(); // telefon -> daire (aynı numara iki daire: v2b)
  for (const d of daireler.sort((a, b) => daireKodu(a).localeCompare(daireKodu(b), "tr", { numeric: true }))) {
    const kod = daireKodu(d);
    if (istenen && !istenen.has(kod)) continue;
    const oturan = d.kisiler.find((k) => k.rol === "KIRACI") ?? d.kisiler.find((k) => k.rol === "MALIK");
    const tel = telefonNormallestir(oturan?.kisi.telefon ?? "");
    if (!tel) { telefonsuz.push(kod); continue; }
    if (demoModuAcik() && !/^05550000\d{3}$/.test(tel)) { atlanan.push({ daire: kod, neden: "Demo: gerçek numara girilemez (yalnız sahte seri 0555 000 0xxx)." }); continue; }
    const m = mevcut.filter((x) => x.daireId === d.id);
    if (m.some((x) => x.girisTarihi)) { atlanan.push({ daire: kod, neden: "Sakin zaten giriş yaptı." }); continue; }
    if (m.some((x) => x.durum === "TASLAK" || x.durum === "ONAYLANDI")) { atlanan.push({ daire: kod, neden: "Bekleyen davet zaten var." }); continue; }
    if (m.some((x) => x.durum === "GONDERILDI_DEMO" && x.sonGecerlilik && x.sonGecerlilik >= simdi)) { atlanan.push({ daire: kod, neden: "Davet gönderilmiş ve süresi dolmadı." }); continue; }
    if (kullanilanTel.has(tel)) { atlanan.push({ daire: kod, neden: `Aynı numara ${kullanilanTel.get(tel)} dairesinde de kayıtlı (çok daireli sakin v2b).` }); continue; }
    const sorun = await baglamaSorunu(siteId, tel, d.id);
    if (sorun) { atlanan.push({ daire: kod, neden: sorun }); continue; }
    kullanilanTel.set(tel, kod);
    const r = await db.sakinDavet.create({ data: { siteId, daireId: d.id, telefon: tel }, include: DAHIL });
    await yaz(siteId, r.id, kullanici, { daire: kod, durum: "TASLAK" }, "Sakin daveti taslağı oluşturuldu (telefon maskeli listelenir)");
    olusan.push(ozetle(r, simdi));
  }
  if (istenen) for (const k of istenen) if (!daireler.some((d) => daireKodu(d) === k)) atlanan.push({ daire: k, neden: "Daire bulunamadı." });
  return { olusan, atlanan, telefonsuz };
}

export interface DavetListesi { davetler: DavetOzet[]; telefonsuz: string[]; sayilar: { toplam: number; taslak: number; onaylandi: number; gonderildi: number; girisYapti: number } }
export async function davetListele(siteId: string): Promise<DavetListesi> {
  const satirlar = await db.sakinDavet.findMany({ where: { siteId }, include: DAHIL, orderBy: [{ olusturma: "asc" }, { id: "asc" }] });
  const davetler = satirlar.map((r) => ozetle(r)).sort((a, b) => a.daireKod.localeCompare(b.daireKod, "tr", { numeric: true }));
  const davetliDaire = new Set(satirlar.map((r) => r.daireId));
  const daireler = await db.daire.findMany({ where: { siteId }, include: { blok: true, kisiler: { where: { bitis: null }, include: { kisi: true } } } });
  const telefonsuz = daireler.filter((d) => !davetliDaire.has(d.id) && !telefonNormallestir((d.kisiler.find((k) => k.rol === "KIRACI") ?? d.kisiler.find((k) => k.rol === "MALIK"))?.kisi.telefon ?? "")).map(daireKodu)
    .sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
  return {
    davetler, telefonsuz,
    sayilar: {
      toplam: davetler.length, taslak: davetler.filter((d) => d.durum === "TASLAK").length, onaylandi: davetler.filter((d) => d.durum === "ONAYLANDI").length,
      gonderildi: davetler.filter((d) => d.durum === "GONDERILDI_DEMO").length, girisYapti: davetler.filter((d) => d.girisYapti).length,
    },
  };
}

const siteAdiSms = (ad: string) => ad.toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
  .replace(/[^a-z0-9 ]+/g, "").replace(/\s+/g, " ").trim().split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ").slice(0, SITE_ADI_AZAMI).trim();

/** U1: tutar/borç/daire/ad YOK; yalnız site yönetimi adı + kısa bağlantılar. Karaktersiz (GSM-7). */
export function davetMetni(siteAd: string, jeton: string): string {
  const baglanti = `${davetTaban()}/d/${jeton}`;
  if (baglanti.length > DAVET_BAGLANTI_AZAMI) throw new FinansHatasi(`Davet bağlantısı ${DAVET_BAGLANTI_AZAMI} karakteri aşıyor; SAKIN_DAVET_TABAN kısaltılmalı.`);
  return yerTutucuDoldur(DAVET_SMS_SABLONU, { site_adi: siteAdiSms(siteAd), davet_baglanti: baglanti, aydinlatma_baglanti: `${davetTaban()}/kvkk` });
}
const maskeliJeton = "*".repeat(12);

export interface DavetOnizleme { metin: string; karakter: number; sinirAsildi: boolean; uyari: string | null; kisiSayisi: number; daireler: string[] }
/** Önizleme (jeton maskeli; gerçek jeton yalnız gönderimde üretilir). ids verilmezse TASLAK+ONAYLANDI olanlar. */
export async function davetOnizle(siteId: string, ids?: string[]): Promise<DavetOnizleme> {
  const site = await db.site.findFirstOrThrow({ where: { id: siteId } });
  const satirlar = await db.sakinDavet.findMany({ where: { siteId, ...(ids ? { id: { in: ids } } : { durum: { in: ["TASLAK", "ONAYLANDI"] } }) }, include: DAHIL });
  const metin = davetMetni(site.ad, maskeliJeton);
  const sinirAsildi = metin.length > SMS_KARAKTER_HEDEFI;
  return {
    metin, karakter: metin.length, sinirAsildi, uyari: sinirAsildi ? `Metin ${SMS_KARAKTER_HEDEFI} karakteri aşıyor; birden çok SMS parçası olur.` : null,
    kisiSayisi: satirlar.length, daireler: satirlar.map((r) => daireKodu(r.daire)).sort((a, b) => a.localeCompare(b, "tr", { numeric: true })),
  };
}

export interface DavetToplu { islenen: DavetOzet[]; atlanan: DavetAtlanan[] }

/** TASLAK -> ONAYLANDI (yönetici telefon listesini onaylar; U4). Korumalı güncelleme: yalnız hâlâ TASLAK olanlar. */
export async function davetOnayla(siteId: string, ids: string[], onaylayan = KULLANICI): Promise<DavetToplu> {
  const islenen: DavetOzet[] = [], atlanan: DavetAtlanan[] = [];
  for (const id of [...new Set(ids)]) {
    const r = await db.sakinDavet.findFirst({ where: { id, siteId }, include: DAHIL });
    if (!r) { atlanan.push({ daire: id, neden: "Davet bulunamadı." }); continue; }
    const kod = daireKodu(r.daire);
    const s = await db.sakinDavet.updateMany({ where: { id, siteId, durum: "TASLAK" }, data: { durum: "ONAYLANDI", onayTarihi: new Date(), onaylayan } });
    if (s.count !== 1) { atlanan.push({ daire: kod, neden: "Yalnız onay bekleyen (TASLAK) davet onaylanabilir." }); continue; }
    await yaz(siteId, id, onaylayan, { durum: "ONAYLANDI" }, "Yönetici davet listesini onayladı", { durum: "TASLAK" });
    islenen.push(ozetle((await db.sakinDavet.findFirstOrThrow({ where: { id, siteId }, include: DAHIL }))));
  }
  return { islenen, atlanan };
}

export interface DavetGonderSonuc extends DavetToplu {
  gonderimId: string | null;
  /** DEMO: gönderilen (gerçekte gönderilmeyen) metinler; jeton yalnız burada düz döner (frontend "demo bağlantı" gösterir). */
  mesajlar: { daireKod: string; telefonMaskeli: string; metin: string; demoJeton: string }[];
  gercekSmsGonderildi: false;
}

/**
 * "Gönder (demo)": yalnız ONAYLANDI davetler. Dış istek YOK. Her davet için jeton üretilir (hash saklanır), metin üretilir, kullanıcı/rol bağlanır,
 * IletisimGonderim + IletisimAlici (maskeli hedef) yazılır, durum GONDERILDI_DEMO olur. SMS kredisi düşülmez.
 */
export async function davetGonderDemo(siteId: string, ids: string[], kullanici = KULLANICI): Promise<DavetGonderSonuc> {
  const site = await db.site.findFirstOrThrow({ where: { id: siteId } });
  const simdi = new Date();
  const sonGecerlilik = new Date(simdi.getTime() + DAVET_OMRU_GUN * 86_400_000);
  const atlanan: DavetAtlanan[] = [], hazir: { r: Satir & { daireId: string }; kod: string; jeton: string; metin: string }[] = [];
  for (const id of [...new Set(ids)]) {
    const r = await db.sakinDavet.findFirst({ where: { id, siteId }, include: DAHIL });
    if (!r) { atlanan.push({ daire: id, neden: "Davet bulunamadı." }); continue; }
    const kod = daireKodu(r.daire);
    if (r.durum !== "ONAYLANDI") { atlanan.push({ daire: kod, neden: "Gönderim için önce yönetici onayı gerekir." }); continue; }
    const sorun = await baglamaSorunu(siteId, r.telefon, r.daireId);
    if (sorun) { atlanan.push({ daire: kod, neden: sorun }); continue; }
    const jeton = jetonUret();
    hazir.push({ r, kod, jeton, metin: davetMetni(site.ad, jeton) });
  }
  if (!hazir.length) return { islenen: [], atlanan, mesajlar: [], gonderimId: null, gercekSmsGonderildi: false };

  const g = await db.iletisimGonderim.create({
    data: {
      siteId, ad: "Sakin portalı daveti (demo, gerçek SMS yok)", sablonKod: "SAKIN_DAVET", kanal: "SMS", kitleJson: JSON.stringify({ kaynak: "SAKIN_DAVET", daireler: hazir.map((h) => h.kod) }),
      aliciSayisi: hazir.length, smsAdedi: 0, durum: "SIMULE_EDILDI", islemTarihi: simdi, olusturan: kullanici,
    },
  });
  const islenen: DavetOzet[] = [], mesajlar: DavetGonderSonuc["mesajlar"] = [];
  for (const h of hazir) {
    const durumGuncel = await db.sakinDavet.updateMany({
      where: { id: h.r.id, siteId, durum: "ONAYLANDI" },
      data: { durum: "GONDERILDI_DEMO", jetonHash: jetonOzeti(h.jeton), sonGecerlilik, gonderimTarihi: simdi, gonderimId: g.id, metin: h.metin.replace(h.jeton, maskeliJeton) },
    });
    if (durumGuncel.count !== 1) { atlanan.push({ daire: h.kod, neden: "Davet durumu değişti." }); continue; }
    await kullaniciBagla(siteId, h.r.telefon, h.r.daireId, h.kod);
    const maskeli = telefonMaskeleDavet(h.r.telefon);
    await db.iletisimAlici.create({
      data: { siteId, gonderimId: g.id, daireKod: h.kod, kisiAd: "Sakin", rol: "SAKIN", kanal: "SMS", hedef: maskeli, metin: h.metin.replace(h.jeton, maskeliJeton), karakter: h.metin.length, parca: Math.ceil(h.metin.length / 160), kredi: 0, durum: "SIMULE_EDILDI" },
    });
    await yaz(siteId, h.r.id, kullanici, { durum: "GONDERILDI_DEMO", gonderimId: g.id, sonGecerlilik: sonGecerlilik.toISOString() }, "Davet GÖNDERİLDİ (DEMO): gerçek SMS gönderilmedi; yalnız önizleme kaydı", { durum: "ONAYLANDI" });
    islenen.push(ozetle(await db.sakinDavet.findFirstOrThrow({ where: { id: h.r.id, siteId }, include: DAHIL })));
    mesajlar.push({ daireKod: h.kod, telefonMaskeli: maskeli, metin: h.metin, demoJeton: h.jeton });
  }
  return { islenen, atlanan, mesajlar, gonderimId: g.id, gercekSmsGonderildi: false };
}

/** Davet gönderilirken telefon -> Kullanici + SAKIN rolü (yalnız bu daire). Mevcut OTP altyapısı bu kullanıcıyla çalışır. */
async function kullaniciBagla(siteId: string, telefon: string, daireId: string, daireKod: string): Promise<void> {
  let k = await db.kullanici.findUnique({ where: { telefon }, include: { roller: { where: { siteId } } } });
  if (!k) k = { ...(await db.kullanici.create({ data: { telefon, ad: `Sakin ${daireKod}` } })), roller: [] };
  if (!k.roller.some((r) => r.rol === "SAKIN" && r.daireId === daireId)) await db.kullaniciRol.create({ data: { kullaniciId: k.id, siteId, rol: "SAKIN", daireId } });
}

// ---------------------------------------------------------------- jeton + OTP (herkese açık; oturum gerekmez)
const GENEL_HATA = "Davet bağlantısı geçersiz ya da süresi dolmuş. Site yönetimiyle iletişime geçin.";

async function jetonKaydi(jeton: string) {
  if (!/^[A-Z2-9]{12}$/.test(String(jeton ?? "").trim().toUpperCase())) return null;
  const r = await db.sakinDavet.findUnique({ where: { jetonHash: jetonOzeti(String(jeton).trim().toUpperCase()) }, include: DAHIL });
  if (!r || r.durum !== "GONDERILDI_DEMO" || r.girisTarihi || !r.sonGecerlilik || r.sonGecerlilik < new Date()) return null;
  return r;
}

export type JetonBilgi = { gecerli: true; telefonMaskeli: string; siteAd: string; sonGecerlilik: string } | { gecerli: false; hata: string };
/** Bağlantı sayfası: daire kodu SIZDIRILMAZ (ilk girişte sakin kendisi yazar; U4), yalnız maskeli telefon. */
export async function davetJetonBilgi(jeton: string): Promise<JetonBilgi> {
  const r = await jetonKaydi(jeton);
  if (!r) return { gecerli: false, hata: GENEL_HATA };
  const site = await db.site.findFirstOrThrow({ where: { id: r.siteId } });
  return { gecerli: true, telefonMaskeli: telefonMaskeleDavet(r.telefon), siteAd: site.ad, sonGecerlilik: r.sonGecerlilik!.toISOString() };
}

/** Davetteki telefona OTP gönderir (DEMO: kod yanıtta, SMS yok). Mevcut kodGonder (hız sınırı dahil). */
export async function davetKodIste(jeton: string): Promise<{ ok: true; demoKod?: string; sonGecerlilik: string } | { ok: false; hata: string }> {
  const r = await jetonKaydi(jeton);
  if (!r) return { ok: false, hata: GENEL_HATA };
  return kodGonder(r.telefon);
}

export type DavetGirisSonuc = { ok: true; yonlendir: string; daireKod: string; aydinlatmaOkundu: boolean; aydinlatmaSurum: string } | { ok: false; hata: string };
/**
 * Jeton + daire kodu doğrulaması (U4) + OTP. Başarıda oturum çerezi mevcut kodDogrula ile yazılır, jeton tüketilir (tek kullanımlık),
 * aydınlatma "Okudum" kapısı için okundu durumu döner (AydinlatmaOkundu yeniden kullanılır).
 */
export async function davetGirisYap(jeton: string, daireKod: string, kod: string): Promise<DavetGirisSonuc> {
  const r = await jetonKaydi(jeton);
  const dogrulanamadi = "Bilgiler doğrulanamadı. Daire kodunu (örn. B-7) ve SMS ile gelen kodu kontrol edin.";
  if (!r) return { ok: false, hata: GENEL_HATA };
  const kodu = daireKodu(r.daire);
  if (kodNormal(daireKod) !== kodu) return { ok: false, hata: dogrulanamadi };
  const s = await kodDogrula(r.telefon, kod);
  if (!s.ok) return { ok: false, hata: s.hata };
  const t = await db.sakinDavet.updateMany({ where: { id: r.id, siteId: r.siteId, girisTarihi: null }, data: { girisTarihi: new Date() } });
  if (t.count === 1) await yaz(r.siteId, r.id, `sakin:${kodu}`, { girisTarihi: "set" }, "Davet bağlantısıyla ilk giriş (jeton tüketildi)");
  const okundu = await okunduSorgula(r.siteId, kodu);
  return { ok: true, yonlendir: s.yonlendir, daireKod: kodu, aydinlatmaOkundu: okundu.okundu, aydinlatmaSurum: AYDINLATMA_SURUM };
}
