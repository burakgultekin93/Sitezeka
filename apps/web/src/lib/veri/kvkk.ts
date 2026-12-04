// V3-H2b: KVKK kayıtları servis katmanı. Her sorgu siteId ile filtrelenir; her yazma DenetimIzi'ne düşer.
// Kurallar: aydınlatma "okudum" ≠ rıza (ayrı tablo); RizaKaydi append-only (rıza ve geri alma ayrı satır, güncelleme/silme yok);
// başvuru yasal süresi alinmaTarihi + 30 gün; başvuru silinmez. Rıza istatistiği adet düzeyindedir (kişi/daire dökülmez).
import { db } from "@/lib/db";
import { AYDINLATMA_SURUM, RIZA_KODLARI, TALEP_TURLERI, YANIT_SABLONLARI, kalanGun, sonTarihHesapla, type RizaKodu } from "@/lib/kvkk-sabit";
import { BUGUN } from "./daireler";
import { FinansHatasi, gun, iso } from "./finans-ortak";

const yaz = (siteId: string, tablo: string, kayitId: string, kullanici: string, sonraki: unknown, neden: string) =>
  db.denetimIzi.create({ data: { siteId, tablo, kayitId, islem: "OLUSTUR", kullanici, sonraki: JSON.stringify(sonraki), neden } });

const daireDogrula = (d: unknown): string => {
  if (typeof d !== "string" || !/^[A-Za-z0-9-]{1,12}$/.test(d.trim())) throw new FinansHatasi("Daire kodu geçersiz.");
  return d.trim();
};

// ---- Aydınlatma okundu ----
export interface OkunduDurumu { okundu: boolean; surum: string; kayitliSurum: string | null; tarih: string | null }

/** Güncel sürüm için okundu kaydı yoksa okundu=false (sürüm değişince yeniden gösterilir). */
export async function okunduSorgula(siteId: string, daire: string, metinKodu = "aydinlatma", guncelSurum = AYDINLATMA_SURUM): Promise<OkunduDurumu> {
  const d = daireDogrula(daire);
  const k = await db.aydinlatmaOkundu.findFirst({ where: { siteId, daireId: d, metinKodu, surum: guncelSurum } });
  if (k) return { okundu: true, surum: guncelSurum, kayitliSurum: k.surum, tarih: k.tarih.toISOString() };
  const eski = await db.aydinlatmaOkundu.findFirst({ where: { siteId, daireId: d, metinKodu }, orderBy: { tarih: "desc" } });
  return { okundu: false, surum: guncelSurum, kayitliSurum: eski?.surum ?? null, tarih: null };
}

/** Aynı (daire, metin, sürüm) tekrar kaydedilmez (idempotent). */
export async function okunduKaydet(siteId: string, daire: string, metinKodu = "aydinlatma", surum = AYDINLATMA_SURUM): Promise<OkunduDurumu> {
  const d = daireDogrula(daire);
  const var_ = await db.aydinlatmaOkundu.findFirst({ where: { siteId, daireId: d, metinKodu, surum } });
  if (!var_) {
    const k = await db.aydinlatmaOkundu.create({ data: { siteId, daireId: d, metinKodu, surum } });
    await yaz(siteId, "AydinlatmaOkundu", k.id, `sakin:${d}`, { metinKodu, surum }, "Aydınlatma metni okundu (rıza değildir)");
  }
  return okunduSorgula(siteId, d, metinKodu, surum);
}

// ---- Rıza ----
export interface RizaDurumu { rizaKodu: RizaKodu; verildi: boolean; surum: string | null; tarih: string | null }

function rizaKoduDogrula(k: unknown): RizaKodu {
  if (!RIZA_KODLARI.includes(k as RizaKodu)) throw new FinansHatasi("Rıza kodu geçersiz (R-1, R-2 veya R-3).");
  return k as RizaKodu;
}

/** Güncel durum = o rıza için SON kayıt. Kayıt yoksa verilmedi (önceden işaretsiz). */
export async function rizaDurumu(siteId: string, daire: string, rizaKodu: RizaKodu): Promise<RizaDurumu> {
  const d = daireDogrula(daire); rizaKoduDogrula(rizaKodu);
  const son = await db.rizaKaydi.findFirst({ where: { siteId, daireId: d, rizaKodu }, orderBy: [{ tarih: "desc" }, { id: "desc" }] });
  return { rizaKodu, verildi: son?.islem === "VERILDI", surum: son?.surum ?? null, tarih: son?.tarih.toISOString() ?? null };
}

async function rizaYaz(siteId: string, daire: string, rizaKodu: RizaKodu, islem: "VERILDI" | "GERI_ALINDI", surum: string, kanal: string): Promise<RizaDurumu> {
  const d = daireDogrula(daire); rizaKoduDogrula(rizaKodu);
  const onceki = await rizaDurumu(siteId, d, rizaKodu);
  if (islem === "VERILDI" && onceki.verildi) throw new FinansHatasi("Bu rıza zaten verilmiş.");
  if (islem === "GERI_ALINDI" && !onceki.verildi) throw new FinansHatasi("Geri alınacak aktif bir rıza yok.");
  const k = await db.rizaKaydi.create({ data: { siteId, daireId: d, rizaKodu, islem, surum, kanal } });
  await yaz(siteId, "RizaKaydi", k.id, `sakin:${d}`, { rizaKodu, islem, surum }, islem === "VERILDI" ? "Açık rıza verildi" : "Açık rıza geri alındı (ileriye dönük)");
  return rizaDurumu(siteId, d, rizaKodu);
}
export const rizaVer = (siteId: string, daire: string, rizaKodu: RizaKodu, surum = AYDINLATMA_SURUM, kanal = "PORTAL") => rizaYaz(siteId, daire, rizaKodu, "VERILDI", surum, kanal);
export const rizaGeriAl = (siteId: string, daire: string, rizaKodu: RizaKodu, surum = AYDINLATMA_SURUM, kanal = "PORTAL") => rizaYaz(siteId, daire, rizaKodu, "GERI_ALINDI", surum, kanal);

export interface RizaIstatistik { rizaKodu: RizaKodu; aktif: number; geriAlinan: number; toplamKayit: number }
/** Adet bazlı: kaç daire şu an rıza vermiş / kaç daire geri almış. Kişi/daire listesi DÖNMEZ. */
export async function rizaIstatistigi(siteId: string): Promise<RizaIstatistik[]> {
  const hepsi = await db.rizaKaydi.findMany({ where: { siteId }, orderBy: [{ tarih: "asc" }, { id: "asc" }], select: { daireId: true, rizaKodu: true, islem: true } });
  return RIZA_KODLARI.map((kod) => {
    const son = new Map<string, string>();
    let toplam = 0;
    for (const r of hepsi) if (r.rizaKodu === kod) { son.set(r.daireId, r.islem); toplam++; }
    const v = [...son.values()];
    return { rizaKodu: kod, aktif: v.filter((x) => x === "VERILDI").length, geriAlinan: v.filter((x) => x === "GERI_ALINDI").length, toplamKayit: toplam };
  });
}

// ---- Başvuru ----
export interface BasvuruOzet {
  id: string; basvuran: string; daireKod: string | null; iletisim: string | null; talepTuru: string; aciklama: string;
  alinmaTarihi: string; sonTarih: string; kalanGun: number; durum: "ACIK" | "YANITLANDI"; gecikti: boolean;
  yanitSablonu: string | null; yanitMetni: string | null; yanitTarihi: string | null;
}
export interface BasvuruGirdi { basvuran: string; daireKod?: string | null; iletisim?: string | null; talepTuru: string; aciklama: string }

const ozetle = (b: { id: string; basvuran: string; daireKod: string | null; iletisim: string | null; talepTuru: string; aciklama: string; alinmaTarihi: Date; sonTarih: Date; durum: string; yanitSablonu: string | null; yanitMetni: string | null; yanitTarihi: Date | null }, bugun: string): BasvuruOzet => {
  const kalan = kalanGun(b.sonTarih, gun(bugun));
  return {
    id: b.id, basvuran: b.basvuran, daireKod: b.daireKod, iletisim: b.iletisim, talepTuru: b.talepTuru, aciklama: b.aciklama,
    alinmaTarihi: iso(b.alinmaTarihi), sonTarih: iso(b.sonTarih), kalanGun: kalan, durum: b.durum as "ACIK" | "YANITLANDI",
    gecikti: b.durum === "ACIK" && kalan < 0, yanitSablonu: b.yanitSablonu, yanitMetni: b.yanitMetni, yanitTarihi: b.yanitTarihi ? iso(b.yanitTarihi) : null,
  };
};

export async function basvuruOlustur(siteId: string, g: BasvuruGirdi, bugun: string = BUGUN): Promise<BasvuruOzet> {
  const ad = (g.basvuran ?? "").trim(), acik = (g.aciklama ?? "").trim();
  if (ad.length < 2 || ad.length > 120) throw new FinansHatasi("Ad soyad 2-120 karakter olmalı.");
  if (acik.length < 5 || acik.length > 2000) throw new FinansHatasi("Açıklama 5-2000 karakter olmalı.");
  if (!TALEP_TURLERI.some((t) => t.kod === g.talepTuru)) throw new FinansHatasi("Talep türü geçersiz.");
  const iletisim = (g.iletisim ?? "").trim().slice(0, 120) || null;
  const daireKod = g.daireKod?.trim() ? daireDogrula(g.daireKod) : null;
  // Demo tutarlılığı için tarih BUGUN sabitinden gelir (seed tarihleriyle uyumlu). Pilotta gerçek saat kullanılacak (bugun = o günün tarihi).
  const alinma = gun(bugun);
  const b = await db.kvkkBasvuru.create({ data: { siteId, basvuran: ad, daireKod, iletisim, talepTuru: g.talepTuru, aciklama: acik, alinmaTarihi: alinma, sonTarih: sonTarihHesapla(alinma) } });
  await yaz(siteId, "KvkkBasvuru", b.id, daireKod ? `sakin:${daireKod}` : "basvuran", { talepTuru: g.talepTuru, sonTarih: iso(b.sonTarih) }, "KVKK başvurusu alındı (yasal süre 30 gün)");
  return ozetle(b, bugun);
}

/** Önce açık olanlar (son tarihi yakın üstte), sonra yanıtlananlar. */
export async function basvuruListele(siteId: string, bugun: string = BUGUN): Promise<BasvuruOzet[]> {
  const l = await db.kvkkBasvuru.findMany({ where: { siteId }, orderBy: [{ sonTarih: "asc" }, { id: "asc" }] });
  const o = l.map((b) => ozetle(b, bugun));
  return [...o.filter((x) => x.durum === "ACIK"), ...o.filter((x) => x.durum === "YANITLANDI")];
}

/** Tek yönlü: ACIK -> YANITLANDI (guarded updateMany; ikinci yanıt reddedilir). Başvuru silinmez. */
export async function basvuruYanitla(siteId: string, id: string, sablon: string, yanitMetni: string, bugun: string = BUGUN): Promise<BasvuruOzet> {
  if (!YANIT_SABLONLARI.includes(sablon as never)) throw new FinansHatasi("Yanıt şablonu geçersiz (Y-1…Y-6).");
  const m = (yanitMetni ?? "").trim();
  if (m.length < 5 || m.length > 4000) throw new FinansHatasi("Yanıt metni 5-4000 karakter olmalı.");
  const n = await db.kvkkBasvuru.updateMany({ where: { id, siteId, durum: "ACIK" }, data: { durum: "YANITLANDI", yanitSablonu: sablon, yanitMetni: m, yanitTarihi: gun(bugun) } });
  if (n.count === 0) throw new FinansHatasi("Başvuru bulunamadı ya da zaten yanıtlanmış.");
  await db.denetimIzi.create({ data: { siteId, tablo: "KvkkBasvuru", kayitId: id, islem: "DUZELT", kullanici: "yonetici", onceki: JSON.stringify({ durum: "ACIK" }), sonraki: JSON.stringify({ durum: "YANITLANDI", yanitSablonu: sablon }), neden: "KVKK başvurusu yanıtlandı" } });
  return ozetle(await db.kvkkBasvuru.findFirstOrThrow({ where: { id, siteId } }), bugun);
}
