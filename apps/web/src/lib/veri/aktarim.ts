// V2-06 Excel aktarım servisi (sunucu). Saf mantık: packages/aktarim; burada yalnız dosya okuma (exceljs) + DB.
// Önizleme DB'ye YAZMAZ. Uygulama tek transaction (tümü-ya-hiç; ONAY-16). Geri al: ters fiş / yalnız dokunulmamış kayıtlar.
// AktarimIslem tablosu yok: kayıt DenetimIzi'nde (tablo "Aktarim", kayitId = islemId; OLUSTUR + eklenen id listesi JSON, geri alınca IPTAL).
// Not: packages/aktarim göreli yolla içe aktarılır (apps/web/package.json'a bağımlılık eklenmedi).
import { createHash, randomUUID } from "node:crypto";
import ExcelJS from "exceljs";
import { acilisFisi, tersFis, type KasaRef } from "@sitezeka/muhasebe";
import {
  aktarimOnizle, baslikSatiriTahmin, bankaAnahtar, BICIMLER, blokAnahtar, daireAnahtar, eslemeSozlugu, limitKontrol, LIMITLER, sutunTahmin,
  ALANLAR, TUR_ADI, norm,
  type Bicim, type Esleme, type HedefTur, type MevcutVeri, type OnizleSecenek, type Onizleme, type SatirGirdi, type SutunTahmini,
} from "../../../../../packages/aktarim/src/index";
import { db } from "@/lib/db";
import { BUGUN } from "./daireler";
import { fisDonustur } from "./cari";
import { devirMotoraIsle } from "./devir";
import { FinansHatasi, fisYaz, gun, iso, Istemci, kilitGetir, KULLANICI, yeniTx } from "./finans-ortak";

export type { Onizleme, HedefTur, Bicim, Esleme, OnizleSecenek, SutunTahmini };
export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// ---------------------------------------------------------------- dosya okuma
export interface DosyaSayfa { ad: string; satirlar: unknown[][] } // satirlar[i] = dosyadaki (i+1). satır
export interface OkunanDosya { sayfalar: DosyaSayfa[]; bayt: number; ozet: string; ad: string }

function hucreDegeri(v: ExcelJS.CellValue): unknown {
  if (v === null || v === undefined) return null;
  if (typeof v !== "object" || v instanceof Date) return v;
  const o = v as unknown as Record<string, unknown>;
  if ("result" in o) return hucreDegeri(o.result as ExcelJS.CellValue);
  if (Array.isArray(o.richText)) return (o.richText as { text: string }[]).map((r) => r.text).join("");
  if ("text" in o) return String(o.text);
  if ("error" in o) return null;
  return null;
}

function csvAyristir(metin: string): unknown[][] {
  const t = metin.replace(/^﻿/, "");
  const ilk = t.split(/\r?\n/, 1)[0] ?? "";
  const ayrac = [";", "\t", ","].map((c) => [c, ilk.split(c).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const satirlar: unknown[][] = [];
  let satir: string[] = [], hucre = "", tirnak = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!;
    if (tirnak) {
      if (c === '"' && t[i + 1] === '"') { hucre += '"'; i++; } else if (c === '"') tirnak = false; else hucre += c;
    } else if (c === '"') tirnak = true;
    else if (c === ayrac) { satir.push(hucre); hucre = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      satir.push(hucre); hucre = ""; satirlar.push(satir); satir = [];
    } else hucre += c;
  }
  if (hucre !== "" || satir.length) { satir.push(hucre); satirlar.push(satir); }
  return satirlar;
}

/** .xlsx (exceljs) ve .csv okur. Kalıcı saklanmaz; yalnız bellekte. Satır dizisi dosya satır numarasıyla hizalıdır. */
export async function dosyaOku(buffer: Buffer, dosyaAdi = "dosya.xlsx"): Promise<OkunanDosya> {
  if (buffer.length > LIMITLER.maxBayt) throw new FinansHatasi(limitKontrol(0, buffer.length)!);
  if (buffer.length === 0) throw new FinansHatasi("Dosya boş.");
  const ozet = createHash("sha256").update(buffer).digest("hex");
  const uzanti = dosyaAdi.toLowerCase().split(".").pop();
  if (uzanti === "xls") throw new FinansHatasi("Eski .xls biçimi okunamaz. Dosyayı Excel'de 'Farklı kaydet → Excel Çalışma Kitabı (.xlsx)' ile kaydedip yeniden yükleyin.");
  let sayfalar: DosyaSayfa[];
  if (uzanti === "csv" || uzanti === "txt") {
    sayfalar = [{ ad: "CSV", satirlar: csvAyristir(buffer.toString("utf8")) }];
  } else {
    if (buffer.subarray(0, 2).toString() !== "PK") throw new FinansHatasi("Dosya geçerli bir .xlsx değil. Excel'den .xlsx olarak kaydedip yeniden deneyin.");
    const wb = new ExcelJS.Workbook();
    try { await wb.xlsx.load(buffer as unknown as ExcelJS.Buffer); } catch { throw new FinansHatasi("Excel dosyası okunamadı (bozuk ya da parola korumalı olabilir)."); }
    sayfalar = wb.worksheets.map((ws) => {
      const satirlar: unknown[][] = [];
      ws.eachRow({ includeEmpty: true }, (row, no) => {
        const r: unknown[] = [];
        row.eachCell({ includeEmpty: true }, (c, col) => { r[col - 1] = hucreDegeri(c.value); });
        satirlar[no - 1] = Array.from(r, (x) => x ?? null);
      });
      return { ad: ws.name, satirlar: Array.from(satirlar, (x) => x ?? []) };
    });
  }
  if (!sayfalar.length || sayfalar.every((s) => s.satirlar.length === 0)) throw new FinansHatasi("Dosyada okunacak satır yok.");
  return { sayfalar, bayt: buffer.length, ozet, ad: dosyaAdi };
}

// ---------------------------------------------------------------- hazırlık (önizleme çekirdeği)
export interface AktarimGirdi {
  siteId: string;
  dosya: Buffer;
  dosyaAdi: string;
  tur: HedefTur;
  bicim?: Bicim;
  sayfa?: number; // 0 tabanlı
  baslikSatiri?: number; // 1 tabanlı dosya satırı
  esleme?: Esleme; // verilmezse tahmin
  secenek?: OnizleSecenek;
  /** İşlemin kaynağı (denetim izine yazılır), örn. "pilot:aktar (CLI)". Web'den boş. */
  kaynak?: string;
}
export interface OnizleSonuc {
  onizleme: Onizleme;
  tahmin: SutunTahmini;
  esleme: Esleme;
  baslikSatiri: number;
  sayfalar: string[];
  dosyaOzet: string;
  basliklar: string[];
  ilkSatirlar: unknown[][]; // başlık sonrası ilk 5 satır (önizleme tablosu)
  uyarilar: string[]; // dosya düzeyi (mükerrer dosya, TCKN yok sayma ...)
}

async function mevcutVeri(c: Istemci | typeof db, siteId: string, tur: HedefTur): Promise<MevcutVeri> {
  const bloklar = await c.blok.findMany({ where: { siteId }, orderBy: { ad: "asc" } });
  if (tur === "BANKA") {
    const h = await c.bankaHareket.findMany({ where: { siteId }, select: { tarih: true, tutarKurus: true, aciklama: true } });
    return { bloklar: bloklar.map((b) => b.ad), daireler: [], bankaAnahtarlari: h.map((x) => bankaAnahtar(iso(x.tarih), x.tutarKurus, x.aciklama)) };
  }
  const daireler = await c.daire.findMany({ where: { siteId }, include: { blok: true, kisiler: { where: { bitis: null } } } });
  const siteBirim = await c.site.findUnique({ where: { id: siteId }, select: { birimAdi: true } });
  const devirli = new Set(
    (await c.yevmiyeSatir.findMany({ where: { siteId, kalemKodu: "DEVIR", cariId: { not: null }, fis: { tur: "ACILIS", durum: "AKTIF" } }, select: { cariId: true } })).map((s) => s.cariId!),
  );
  const cariler = await c.cariHesap.findMany({ where: { siteId, tur: "UYE_MALIK", aktif: true }, select: { id: true, daireId: true } });
  const devirDaire = new Set(cariler.filter((x) => devirli.has(x.id)).map((x) => x.daireId));
  return {
    bloklar: bloklar.map((b) => b.ad),
    varsayilanTur: siteBirim?.birimAdi === "İşyeri" ? "ISYERI" as const : undefined,
    daireler: daireler.map((d) => ({
      blok: d.blok.ad, no: d.no, tur: d.tur, m2: d.m2, arsaPayi: d.arsaPayi, arsaPayiPayda: d.arsaPayiPayda,
      malikVar: d.kisiler.some((k) => k.rol === "MALIK"), kiraciVar: d.kisiler.some((k) => k.rol === "KIRACI"), devirVar: devirDaire.has(d.id),
    })),
  };
}

async function hazirla(c: Istemci | typeof db, g: AktarimGirdi): Promise<OnizleSonuc & { okunan: OkunanDosya; satirlar: SatirGirdi[] }> {
  const okunan = await dosyaOku(g.dosya, g.dosyaAdi);
  const sayfaNo = g.sayfa ?? 0;
  const sayfa = okunan.sayfalar[sayfaNo];
  if (!sayfa) throw new FinansHatasi("Seçilen sayfa dosyada yok.");
  const tum = sayfa.satirlar;
  const bsIdx = g.baslikSatiri ? g.baslikSatiri - 1 : baslikSatiriTahmin(tum, g.tur);
  const basliklar = (tum[bsIdx] ?? []).map((x) => (x === null || x === undefined ? "" : String(x).trim()));
  const tahmin = sutunTahmin(basliklar, g.tur, g.bicim ?? "DIGER");
  const esleme = g.esleme ?? eslemeSozlugu(tahmin);
  const satirlar: SatirGirdi[] = [];
  for (let i = bsIdx + 1; i < tum.length; i++) satirlar.push({ no: i + 1, hucreler: tum[i] ?? [] });
  const dolu = satirlar.filter((s) => s.hucreler.some((h) => h !== null && h !== undefined && String(h).trim() !== ""));
  const mevcut = await mevcutVeri(c, g.siteId, g.tur);
  const onizleme = aktarimOnizle(g.tur, dolu, esleme, mevcut, { ...g.secenek, basliklar, dosyaBayt: okunan.bayt });
  const uyarilar = [...tahmin.uyarilar];
  if (tahmin.eksikZorunlu.length) uyarilar.push(`Eşleşmeyen zorunlu alan: ${tahmin.eksikZorunlu.join(", ")}. Sütunları elle eşleştirin.`);
  if (tahmin.bicimEtiketi) uyarilar.push(`Önceki programın sütun adları tahminidir (${tahmin.bicimEtiketi}); gerçek dışa aktarım dosyasıyla doğrulanacak.`);
  const onceki = await c.denetimIzi.findMany({ where: { siteId: g.siteId, tablo: "Aktarim", islem: "OLUSTUR" } });
  const geriAlinan = new Set((await c.denetimIzi.findMany({ where: { siteId: g.siteId, tablo: "Aktarim", islem: "IPTAL" }, select: { kayitId: true } })).map((x) => x.kayitId));
  for (const x of onceki) {
    const j = JSON.parse(x.sonraki ?? "{}") as { dosyaOzet?: string; tur?: string };
    if (j.dosyaOzet === okunan.ozet && j.tur === g.tur && !geriAlinan.has(x.kayitId)) { uyarilar.push("Bu dosya daha önce aynı türde aktarılmış. Tekrar aktarmak mükerrer kayıt üretebilir (mevcut kayıtlar için 'atla' modu önerilir)."); break; }
  }
  // TCKN gibi yok sayılan sütunlar önizlemede de gösterilmez
  const maske = new Set(tahmin.yoksayilan.map((y) => y.sutun));
  return {
    onizleme, tahmin, esleme, baslikSatiri: bsIdx + 1, sayfalar: okunan.sayfalar.map((s) => s.ad), dosyaOzet: okunan.ozet, basliklar,
    ilkSatirlar: dolu.slice(0, 5).map((s) => s.hucreler.map((h, i) => (maske.has(i) ? "(alınmaz)" : h))), uyarilar, okunan, satirlar: dolu,
  };
}

/** Önizleme: veritabanına yazmaz. */
export async function onizle(g: AktarimGirdi): Promise<OnizleSonuc> {
  const { okunan: _o, satirlar: _s, ...sonuc } = await hazirla(db, g);
  return sonuc;
}

// ---------------------------------------------------------------- uygula
export interface AktarimKaydi {
  tur: HedefTur; bicim: Bicim; dosyaAdi: string; dosyaOzet: string; esleme: Esleme; mod?: string;
  eklenen: { blok: string[]; daire: string[]; kisi: string[]; daireKisi: string[]; cari: string[]; fis: { id: string; no: number }[]; banka: string[] };
  guncellenen: { daire: { id: string; onceki: { m2: number; arsaPayi: number; arsaPayiPayda: number; tur?: "KONUT" | "ISYERI" | "DEPO" | "OTOPARK" | "DIGER" } }[]; cari: { id: string; onceki: { ad: string; kisiId: string | null } }[] };
  sayilar: { eklenen: number; guncellenen: number; atlanan: number; hatali: number };
  hataOzet: string[];
}
export interface UygulaSonuc { islemId: string; sayilar: AktarimKaydi["sayilar"]; fisNo?: number; ozet: string }

const bosKayit = (g: AktarimGirdi, ozet: string, esleme: Esleme): AktarimKaydi => ({
  tur: g.tur, bicim: g.bicim ?? "DIGER", dosyaAdi: g.dosyaAdi, dosyaOzet: ozet, esleme, mod: g.secenek?.mod ?? "GUNCELLE",
  eklenen: { blok: [], daire: [], kisi: [], daireKisi: [], cari: [], fis: [], banka: [] }, guncellenen: { daire: [], cari: [] },
  sayilar: { eklenen: 0, guncellenen: 0, atlanan: 0, hatali: 0 }, hataOzet: [],
});

/** Tek transaction. Hata varsa (ve hataliAtla kapalıysa) hiçbir şey yazılmaz. */
export async function uygula(g: AktarimGirdi): Promise<UygulaSonuc> {
  const islemId = randomUUID();
  return db.$transaction(async (tx) => {
    const h = await hazirla(tx, g);
    const o = h.onizleme;
    if (!o.uygulanabilir) throw new FinansHatasi(o.engel ?? "Önizleme uygulanamaz.");
    const k = bosKayit(g, h.dosyaOzet, h.esleme);
    k.sayilar = { eklenen: o.eklenecek, guncellenen: o.guncellenecek, atlanan: o.atlanan, hatali: o.hatali };
    k.hataOzet = o.hatalar.slice(0, 50).map((x) => x.mesaj);
    const siteId = g.siteId;
    let fisNo: number | undefined;

    if (g.tur === "DAIRE_MALIK") await daireYaz(tx, siteId, o, k);
    else if (g.tur === "DEVIR") fisNo = await devirYaz(tx, siteId, o, islemId, k);
    else await bankaYaz(tx, siteId, o, h.dosyaOzet, k);

    await tx.denetimIzi.create({
      data: { siteId, tablo: "Aktarim", kayitId: islemId, islem: "OLUSTUR", kullanici: KULLANICI, sonraki: JSON.stringify(k), neden: `Excel aktarımı: ${TUR_ADI[g.tur]} (${g.dosyaAdi})${g.kaynak ? ` · ${g.kaynak}` : ""}` },
    });
    return { islemId, sayilar: k.sayilar, fisNo, ozet: o.ozet };
  }, yeniTx);
}

async function daireYaz(tx: Istemci, siteId: string, o: Onizleme, k: AktarimKaydi) {
  const blokId = new Map<string, string>();
  for (const b of await tx.blok.findMany({ where: { siteId } })) blokId.set(blokAnahtar(b.ad), b.id);
  const bugun = gun(iso(new Date()));
  for (const p of o.daireler ?? []) {
    if (p.islem === "ATLA") continue;
    let bid = blokId.get(blokAnahtar(p.blok));
    if (!bid) { const b = await tx.blok.create({ data: { siteId, ad: p.blok } }); bid = b.id; blokId.set(blokAnahtar(p.blok), bid); k.eklenen.blok.push(b.id); }
    const etiket = `${p.blok.trim()[0]}-${p.no}`;
    let daireId: string;
    if (p.islem === "EKLE") {
      const d = await tx.daire.create({
        data: { siteId, blokId: bid, no: p.no, ...(p.tur ? { tur: p.tur } : {}), m2: p.m2 ?? 0, kisiSayisi: p.kisiSayisi ?? 1, arsaPayi: p.arsaPayi ?? 0, arsaPayiPayda: p.arsaPayiPayda ?? 1 },
      });
      daireId = d.id; k.eklenen.daire.push(d.id);
    } else {
      const d = await tx.daire.findFirstOrThrow({ where: { siteId, blokId: bid, no: p.no } });
      daireId = d.id;
      const veri: { m2?: number; arsaPayi?: number; arsaPayiPayda?: number; tur?: "KONUT" | "ISYERI" | "DEPO" | "OTOPARK" | "DIGER" } = {};
      if (p.tur !== undefined) veri.tur = p.tur;
      if (p.m2 !== undefined) veri.m2 = p.m2;
      if (p.arsaPayi !== undefined) { veri.arsaPayi = p.arsaPayi; veri.arsaPayiPayda = p.arsaPayiPayda ?? d.arsaPayiPayda; }
      if (Object.keys(veri).length) {
        k.guncellenen.daire.push({ id: d.id, onceki: { m2: d.m2, arsaPayi: d.arsaPayi, arsaPayiPayda: d.arsaPayiPayda, tur: d.tur } });
        await tx.daire.update({ where: { id: d.id }, data: veri });
      }
    }
    let malikCari = await tx.cariHesap.findFirst({ where: { siteId, daireId, tur: "UYE_MALIK", aktif: true }, orderBy: { ad: "asc" } });
    let malikBaglandi = false;
    for (const kisi of p.kisiler) {
      const kk = await tx.kisi.create({ data: { siteId, ad: kisi.ad, telefon: kisi.telefon, eposta: kisi.eposta } });
      const dk = await tx.daireKisi.create({ data: { siteId, daireId, kisiId: kk.id, rol: kisi.rol, baslangic: bugun } });
      k.eklenen.kisi.push(kk.id); k.eklenen.daireKisi.push(dk.id);
      if (kisi.rol === "MALIK" && !malikBaglandi && (!malikCari || !malikCari.kisiId)) {
        malikBaglandi = true;
        const ad = `${etiket} — ${kisi.ad} (Malik)`;
        if (malikCari) {
          k.guncellenen.cari.push({ id: malikCari.id, onceki: { ad: malikCari.ad, kisiId: malikCari.kisiId } });
          malikCari = await tx.cariHesap.update({ where: { id: malikCari.id }, data: { ad, kisiId: kk.id } });
        } else {
          malikCari = await tx.cariHesap.create({ data: { siteId, tur: "UYE_MALIK", daireId, kisiId: kk.id, ad } });
          k.eklenen.cari.push(malikCari.id);
        }
      } else if (kisi.rol === "KIRACI") {
        const c = await tx.cariHesap.create({ data: { siteId, tur: "UYE_KIRACI", daireId, kisiId: kk.id, ad: `${etiket} — ${kisi.ad} (Kiracı)`, acilis: bugun } });
        k.eklenen.cari.push(c.id);
      }
    }
    if (!malikCari) {
      const c = await tx.cariHesap.create({ data: { siteId, tur: "UYE_MALIK", daireId, ad: "Malik bilgisi girilmedi" } });
      k.eklenen.cari.push(c.id);
    }
  }
}

async function devirYaz(tx: Istemci, siteId: string, o: Onizleme, islemId: string, k: AktarimKaydi): Promise<number> {
  const daireler = await tx.daire.findMany({ where: { siteId }, include: { blok: true } });
  const dId = new Map(daireler.map((d) => [daireAnahtar(d.blok.ad, d.no), d.id]));
  const cariler = await tx.cariHesap.findMany({ where: { siteId, tur: "UYE_MALIK", aktif: true }, orderBy: { ad: "asc" } });
  const cariOf = new Map<string, string>();
  for (const c of cariler) if (c.daireId && !cariOf.has(c.daireId)) cariOf.set(c.daireId, c.id);
  const borc: { cariId: string; tutarKurus: number }[] = [], alacak: { cariId: string; tutarKurus: number }[] = [];
  for (const p of o.devirler ?? []) {
    const id = dId.get(daireAnahtar(p.blok, p.no));
    const cari = id ? cariOf.get(id) : undefined;
    if (!cari) throw new FinansHatasi(`Satır ${p.satirNo}: '${p.blok}-${p.no}' için malik carisi bulunamadı.`);
    (p.yon === "B" ? borc : alacak).push({ cariId: cari, tutarKurus: p.kurus });
  }
  const tarih = o.devirFisi?.tarih;
  if (!tarih) throw new FinansHatasi("Açılış tarihi belirtilmedi.");
  const fis = acilisFisi({ tarih, siteId, aciklama: "Açılış / devir bakiyeleri (Excel aktarımı)", kaynakTur: "Aktarim", kaynakId: islemId, kasalar: [] as (KasaRef & { tutarKurus: number })[], devirBorclari: borc, devirAlacaklari: alacak });
  const yazilan = await fisYaz(tx, siteId, fis, await kilitGetir(tx, siteId));
  k.eklenen.fis.push(yazilan);
  // RP-7 / RP4-1: devir motora da işlenir (Tahakkuk DEVIR / Odeme kaynak DEVIR; fisId = bu açılış fişi, yeni fiş yok).
  await devirMotoraIsle(tx, siteId, BUGUN > tarih ? BUGUN : tarih, { kullanici: KULLANICI });
  return yazilan.no;
}

async function bankaYaz(tx: Istemci, siteId: string, o: Onizleme, dosyaHash: string, k: AktarimKaydi) {
  const kasa = await tx.kasaHesap.findFirst({ where: { siteId, tur: "BANKA", aktif: true }, orderBy: { sira: "asc" } });
  const sayac = new Map<string, number>();
  for (const b of (o.banka ?? []).filter((x) => !x.mukerrer)) {
    const temel = `${b.tarih};${b.tutarKurus};${b.aciklama}`;
    const n = (sayac.get(temel) ?? 0) + 1; sayac.set(temel, n);
    const id = randomUUID();
    await tx.bankaHareket.create({
      data: { id, siteId, tarih: gun(b.tarih), aciklama: b.aciklama, tutarKurus: b.tutarKurus, hamSatir: n > 1 ? `${temel}#${n}` : temel, dosyaHash, durum: "YENI", kasaHesapId: kasa?.id },
    });
    k.eklenen.banka.push(id);
  }
}

// ---------------------------------------------------------------- geri al / geçmiş
export interface AktarimOzet { islemId: string; tur: HedefTur; dosyaAdi: string; sayilar: AktarimKaydi["sayilar"]; zaman: Date; durum: "UYGULANDI" | "GERI_ALINDI" }

export async function aktarimGecmisi(siteId: string): Promise<AktarimOzet[]> {
  const satirlar = await db.denetimIzi.findMany({ where: { siteId, tablo: "Aktarim" }, orderBy: { zaman: "desc" } });
  const iptal = new Set(satirlar.filter((s) => s.islem === "IPTAL").map((s) => s.kayitId));
  return satirlar.filter((s) => s.islem === "OLUSTUR").map((s) => {
    const j = JSON.parse(s.sonraki ?? "{}") as AktarimKaydi;
    return { islemId: s.kayitId, tur: j.tur, dosyaAdi: j.dosyaAdi, sayilar: j.sayilar, zaman: s.zaman, durum: iptal.has(s.kayitId) ? "GERI_ALINDI" : "UYGULANDI" };
  });
}

export interface GeriAlSonuc { islemId: string; geriAlinan: number; tersFisNo?: number }

export async function geriAl(siteId: string, islemId: string, gerekce = "Excel aktarımı geri alındı"): Promise<GeriAlSonuc> {
  if (gerekce.trim().length < 3) throw new FinansHatasi("Geri alma gerekçesi zorunlu (en az 3 karakter).");
  return db.$transaction(async (tx) => {
    const kayit = await tx.denetimIzi.findFirst({ where: { siteId, tablo: "Aktarim", kayitId: islemId, islem: "OLUSTUR" } });
    if (!kayit) throw new FinansHatasi("Aktarım kaydı bulunamadı.");
    if (await tx.denetimIzi.findFirst({ where: { siteId, tablo: "Aktarim", kayitId: islemId, islem: "IPTAL" } })) throw new FinansHatasi("Bu aktarım zaten geri alınmış.");
    const k = JSON.parse(kayit.sonraki ?? "{}") as AktarimKaydi;
    let tersFisNo: number | undefined, geriAlinan = 0;

    if (k.tur === "DAIRE_MALIK") {
      const daireIds = k.eklenen.daire;
      const cariIds = [...k.eklenen.cari, ...k.guncellenen.cari.map((c) => c.id)];
      const [tah, od, gd, kt, oy, hareketli, bh] = await Promise.all([
        tx.tahakkuk.count({ where: { siteId, daireId: { in: daireIds } } }),
        tx.odeme.count({ where: { siteId, daireId: { in: daireIds } } }),
        tx.giderDagitim.count({ where: { siteId, daireId: { in: daireIds } } }),
        tx.katilim.count({ where: { siteId, daireId: { in: daireIds } } }),
        tx.oy.count({ where: { siteId, daireId: { in: daireIds } } }),
        tx.yevmiyeSatir.count({ where: { siteId, cariId: { in: cariIds } } }),
        tx.bankaHareket.count({ where: { siteId, oneriDaireId: { in: daireIds } } }),
      ]);
      const nedenler = [tah && `${tah} tahakkuk`, od && `${od} ödeme`, gd && `${gd} gider dağıtımı`, kt && `${kt} genel kurul katılımı`, oy && `${oy} oy`, hareketli && `${hareketli} muhasebe satırı`, bh && `${bh} banka eşleştirmesi`].filter(Boolean);
      if (nedenler.length) throw new FinansHatasi(`Geri alınamaz: aktarılan dairelere aktarımdan sonra işlem bağlanmış (${nedenler.join(", ")}). Önce o kayıtları iptal/ters kayıtla düzeltin.`);
      // güncellenen daire/cari: önceki değerlere dön
      for (const d of k.guncellenen.daire) await tx.daire.update({ where: { id: d.id }, data: d.onceki });
      for (const c of k.guncellenen.cari) await tx.cariHesap.update({ where: { id: c.id }, data: c.onceki });
      // eklenen master veri (denetim izi kayıtta kalır; Daire/Kisi/Blok'ta pasif alanı yok → yalnız dokunulmamış kayıtlar kaldırılır)
      await tx.cariHesap.deleteMany({ where: { siteId, id: { in: k.eklenen.cari } } });
      await tx.daireKisi.deleteMany({ where: { siteId, id: { in: k.eklenen.daireKisi } } });
      await tx.kisi.deleteMany({ where: { siteId, id: { in: k.eklenen.kisi } } });
      await tx.daire.deleteMany({ where: { siteId, id: { in: daireIds } } });
      for (const b of k.eklenen.blok) if ((await tx.daire.count({ where: { siteId, blokId: b } })) === 0) await tx.blok.deleteMany({ where: { siteId, id: b } });
      geriAlinan = daireIds.length;
    } else if (k.tur === "DEVIR") {
      const f = k.eklenen.fis[0];
      if (!f) throw new FinansHatasi("Devir fişi kaydı yok.");
      const fisRow = await tx.yevmiyeFis.findFirst({ where: { id: f.id, siteId }, include: { satirlar: true } });
      if (!fisRow) throw new FinansHatasi("Devir fişi bulunamadı.");
      if (fisRow.durum !== "AKTIF") throw new FinansHatasi(`Devir fişi zaten ters edilmiş (durum: ${fisRow.durum}).`);
      const cariIds = [...new Set(fisRow.satirlar.map((s) => s.cariId).filter((x): x is string => !!x))];
      const sonra = await tx.yevmiyeSatir.count({ where: { siteId, cariId: { in: cariIds }, fisId: { not: fisRow.id } } });
      if (sonra) throw new FinansHatasi(`Geri alınamaz: devir alınan carilere aktarımdan sonra ${sonra} muhasebe satırı (borçlandırma/tahsilat/mahsup) işlenmiş. Önce bunları düzeltin.`);
      const kilit = await kilitGetir(tx, siteId);
      const bugun = BUGUN > iso(fisRow.tarih) ? BUGUN : iso(fisRow.tarih);
      // RP-7: bu fişe bağlı devir Tahakkuk/Odeme (+ varsa Mahsup) İPTAL edilir (silinmez); ters fiş aşağıda yazılır.
      const dTah = await tx.tahakkuk.findMany({ where: { siteId, fisId: fisRow.id, durum: "AKTIF", kalem: { kod: "DEVIR" } }, select: { id: true } });
      const dOd = await tx.odeme.findMany({ where: { siteId, fisId: fisRow.id, durum: "AKTIF", kaynak: "DEVIR" }, select: { id: true } });
      await tx.mahsup.updateMany({ where: { siteId, durum: "AKTIF", OR: [{ tahakkukId: { in: dTah.map((x) => x.id) } }, { odemeId: { in: dOd.map((x) => x.id) } }] }, data: { durum: "IPTAL" } });
      await tx.tahakkuk.updateMany({ where: { id: { in: dTah.map((x) => x.id) } }, data: { durum: "IPTAL" } });
      await tx.odeme.updateMany({ where: { id: { in: dOd.map((x) => x.id) } }, data: { durum: "IPTAL" } });
      await tx.denetimIzi.createMany({ data: [
        ...dTah.map((x) => ({ siteId, tablo: "Tahakkuk", kayitId: x.id, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "AKTIF" }), sonraki: JSON.stringify({ durum: "IPTAL" }), neden: gerekce.trim() })),
        ...dOd.map((x) => ({ siteId, tablo: "Odeme", kayitId: x.id, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "AKTIF" }), sonraki: JSON.stringify({ durum: "IPTAL" }), neden: gerekce.trim() })),
      ] });
      let ters;
      try { ters = tersFis(fisDonustur(fisRow), gerekce, bugun, { kilitTarihi: kilit }).ters; } catch (e) { throw new FinansHatasi((e as Error).message); }
      ters.siteId = siteId; ters.kaynakTur = "Aktarim"; ters.kaynakId = islemId;
      const yazilan = await fisYaz(tx, siteId, ters, kilit);
      await tx.yevmiyeFis.update({ where: { id: fisRow.id }, data: { durum: "TERS_EDILDI" } });
      tersFisNo = yazilan.no; geriAlinan = cariIds.length;
    } else {
      const ids = k.eklenen.banka;
      const kullanilmis = await tx.bankaHareket.count({ where: { siteId, id: { in: ids }, OR: [{ durum: "ONAYLI" }, { odeme: { isNot: null } }] } });
      if (kullanilmis) throw new FinansHatasi(`Geri alınamaz: ${kullanilmis} hareket onaylanıp tahsilata bağlanmış. Önce ilgili tahsilatları iptal edin.`);
      geriAlinan = (await tx.bankaHareket.deleteMany({ where: { siteId, id: { in: ids } } })).count;
    }
    await tx.denetimIzi.create({
      data: { siteId, tablo: "Aktarim", kayitId: islemId, islem: "IPTAL", kullanici: KULLANICI, onceki: JSON.stringify({ durum: "UYGULANDI" }), sonraki: JSON.stringify({ durum: "GERI_ALINDI", tersFisNo, geriAlinan }), neden: gerekce.trim() },
    });
    return { islemId, geriAlinan, tersFisNo };
  }, yeniTx);
}

// ---------------------------------------------------------------- şablon (.xlsx)
const ORNEK: Record<HedefTur, unknown[][]> = {
  DAIRE_MALIK: [["A Blok", "1", "Örnek Malik Bir", "Örnek Kiracı Bir", 100, 85, 3, "5550000001", "Konut"], ["A Blok", "2", "Örnek Malik İki", "", 100, 90, 2, "5550000002", "Konut"]],
  DEVIR: [["A Blok", "1", 1250.5, "B", new Date(Date.UTC(2026, 0, 1))], ["A Blok", "2", 300, "A", new Date(Date.UTC(2026, 0, 1))]],
  BANKA: [[new Date(Date.UTC(2026, 10, 3)), "AIDAT A-1 KASIM (ÖRNEK)", 1500], [new Date(Date.UTC(2026, 10, 4)), "ELEKTRIK FATURASI (ÖRNEK)", -2300.75]],
};
const ACIKLAMA: Record<string, string> = {
  blok: "Blok adı (örn. A Blok). Tek bloklu sitede boş bırakılabilir.", daire: "Daire/bağımsız bölüm numarası (zorunlu). 'A-3' yazımı da okunur.",
  malikAdi: "Malikin adı soyadı (yalnız ad soyad; TC kimlik numarası YAZMAYIN).", kiraciAdi: "Varsa kiracının adı soyadı.",
  arsaPayi: "Arsa payı: tam sayı (pay). Kesir ('1/48') yazarsanız satır hata verir; paydayı sihirbazda belirleyin.", m2: "Brüt alan, metrekare (sayı; 'm2' yazmayın).",
  kisiSayisi: "Dairede yaşayan kişi sayısı (1-99).", telefon: "10 haneli cep telefonu (5xx xxx xx xx).",
  tur: "İsteğe bağlı: Konut, İşyeri, Depo, Otopark ya da Diğer. Boş bırakırsanız mevcut dairenin türü değişmez (yeni dairede site varsayılanı).",
  bakiye: "Devir tutarı. '1.250,50' ya da 1250,5; negatif tutar alacak sayılır.", yon: "B = üye borçlu, A = üye alacaklı. Boşsa tutar işaretine/ (B)(A) ekine bakılır; yoksa B.",
  tarih: "gg.aa.yyyy. Devirde açılış fişi tarihi; bankada işlem tarihi.", aciklama: "Banka açıklaması (zorunlu).", tutar: "Gelen para +, giden para -.",
};

/** Doku Yönetim şablonu: veri sayfası (başlık + 2 örnek satır, açılır listeli hücreler) + Açıklama sayfası. Örnek satırları silin. */
export async function sablonUret(tur: HedefTur): Promise<Buffer> {
  const basliklar = BICIMLER.SITEZEKA_SABLONU.basliklar[tur]!;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Doku Yönetim"; wb.created = new Date();
  const ws = wb.addWorksheet("Veri");
  ws.addRow(basliklar).font = { bold: true };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EEF7" } };
  for (const r of ORNEK[tur]) ws.addRow(r);
  const alanlar = ALANLAR[tur];
  basliklar.forEach((b, i) => {
    const col = ws.getColumn(i + 1);
    col.width = Math.max(14, b.length + 4);
    const a = alanlar.find((x) => norm(x.ad) === norm(b) || x.esAnlamlilar.some((s) => norm(s) === norm(b)));
    if (!a) return;
    if (a.alan === "daire") col.numFmt = "@";
    if (a.alan === "bakiye" || a.alan === "tutar") col.numFmt = "#,##0.00";
    if (a.alan === "tarih") col.numFmt = "dd.mm.yyyy";
    if (a.alan === "tur") for (let r = 2; r <= 500; r++) ws.getCell(r, i + 1).dataValidation = { type: "list", allowBlank: true, formulae: ['"Konut,İşyeri,Depo,Otopark,Diğer"'] };
    if (a.alan === "yon") for (let r = 2; r <= 500; r++) ws.getCell(r, i + 1).dataValidation = { type: "list", allowBlank: true, formulae: ['"B,A"'] };
  });
  const ac = wb.addWorksheet("Açıklama");
  ac.addRow(["Sütun", "Zorunlu", "Açıklama"]).font = { bold: true };
  basliklar.forEach((b) => {
    const a = alanlar.find((x) => norm(x.ad) === norm(b) || x.esAnlamlilar.some((s) => norm(s) === norm(b)));
    ac.addRow([b, a?.zorunlu ? "Evet" : "Hayır", (a && ACIKLAMA[a.alan]) ?? ""]);
  });
  ac.addRow([]);
  ac.addRow(["Not", "", "Veri sayfasındaki 2 örnek satırı yüklemeden önce silin. TC kimlik numarası sütunu eklemeyin: eklenirse yok sayılır. Dosya en çok 5 MB ve 5.000 satır olabilir."]);
  ac.columns = [{ width: 22 }, { width: 10 }, { width: 100 }];
  return Buffer.from(await wb.xlsx.writeBuffer());
}
