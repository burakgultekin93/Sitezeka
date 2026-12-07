import { ALANLAR, type HedefTur } from "./alanlar";
import {
  arsaPayiAyristir, bosMu, epostaGecerli, metin, norm, paraAyristir, tamsayiAyristir, tarihAyristir, telefonNormalle,
} from "./ayristir";
import type { Esleme } from "./sutun";

export type SatirDurum = "GECERLI" | "UYARI" | "HATA" | "BOS";
export interface SatirHata { kod: string; alan: string; mesaj: string; oneri?: string }

export interface DogrulamaBaglami {
  satirNo: number; // dosyadaki gerçek satır (1 tabanlı; başlık ofseti dahil)
  basliklar?: string[]; // mesajlarda kaynak başlık adı
  kesirOku?: boolean; // "1/48" → pay=1, payda=48
  acilisTarihi?: string; // devir: satırda tarih yoksa
}

export interface KisiDeger { ad: string; rol: "MALIK" | "KIRACI"; telefon?: string; eposta?: string }
/** BT-1: Excel "Tür" sütunu. Boş = değiştirme (undefined). */
export type BolumTuruDeger = "KONUT" | "ISYERI" | "DEPO" | "OTOPARK" | "DIGER";
export function turOku(h: unknown): BolumTuruDeger | null {
  const n = norm(h);
  if (["konut", "daire", "mesken"].includes(n)) return "KONUT";
  if (["isyeri", "is yeri", "dukkan", "ofis"].includes(n)) return "ISYERI";
  if (["depo"].includes(n)) return "DEPO";
  if (["otopark", "garaj"].includes(n)) return "OTOPARK";
  if (["diger"].includes(n)) return "DIGER";
  return null;
}
export interface DaireDeger {
  tur?: BolumTuruDeger;
  daireHam: string; blokHam: string;
  m2?: number; arsaPayi?: number; arsaPayiPayda?: number; kisiSayisi?: number;
  kisiler: KisiDeger[]; rolSatiri: boolean;
}
export interface DevirDeger { daireHam: string; blokHam: string; kurus: number; yon: "B" | "A"; tarih?: string }
export interface BankaDeger { tarih: string; aciklama: string; tutarKurus: number }
export type SatirDeger = DaireDeger | DevirDeger | BankaDeger;

export interface SatirSonucu {
  durum: SatirDurum;
  hatalar: SatirHata[];
  uyarilar: SatirHata[];
  deger?: SatirDeger;
}

const tanimOf = (tur: HedefTur, alan: string) => ALANLAR[tur].find((a) => a.alan === alan)!;

export function rolOku(h: unknown): "MALIK" | "KIRACI" | null {
  const n = norm(h);
  if (["malik", "ev sahibi", "mal sahibi", "kat maliki", "m"].includes(n)) return "MALIK";
  if (["kiraci", "k"].includes(n)) return "KIRACI";
  return null;
}

/** Tek satırı doğrular. Mesajlar "Satır N: ..." biçimindedir ve eksiksiz Türkçedir. */
export function satirDogrula(tur: HedefTur, satir: unknown[], esleme: Esleme, baglam: DogrulamaBaglami): SatirSonucu {
  const hatalar: SatirHata[] = [], uyarilar: SatirHata[] = [];
  const hucre = (alan: string) => (esleme[alan] === undefined ? undefined : satir[esleme[alan]!]);
  const etiket = (alan: string) => {
    const i = esleme[alan];
    return (i !== undefined && baglam.basliklar?.[i]) || tanimOf(tur, alan).ad;
  };
  const S = `Satır ${baglam.satirNo}: `;
  const hata = (kod: string, alan: string, mesaj: string, oneri?: string) => hatalar.push({ kod, alan, mesaj: S + mesaj, oneri });
  const uyari = (kod: string, alan: string, mesaj: string, oneri?: string) => uyarilar.push({ kod, alan, mesaj: S + mesaj, oneri });
  if (Object.values(esleme).every((i) => bosMu(satir[i]))) return { durum: "BOS", hatalar, uyarilar };
  const zorunluBos = (alan: string) => {
    if (bosMu(hucre(alan))) { hata("ZORUNLU_BOS", alan, `'${etiket(alan)}' boş`); return true; }
    return false;
  };
  const ham = (alan: string) => metin(hucre(alan));
  let deger: SatirDeger | undefined;

  if (tur === "DAIRE_MALIK") {
    zorunluBos("daire");
    const d: DaireDeger = { daireHam: ham("daire"), blokHam: ham("blok"), kisiler: [], rolSatiri: false };
    if (!bosMu(hucre("m2"))) {
      const r = tamsayiAyristir(hucre("m2"), true);
      if (!r.ok) {
        const sayisal = metin(hucre("m2")).match(/^(\d+(?:[.,]\d+)?)\s*(?:m2|m²|metrekare|mt2)$/i);
        hata("M2_SAYI", "m2", `m² sayı olmalı: '${ham("m2")}'`, sayisal ? sayisal[1]! : undefined);
      } else if (r.deger <= 0) hata("M2_SIFIR", "m2", `m² sıfırdan büyük olmalı: '${ham("m2")}'`);
      else {
        d.m2 = r.deger;
        if (r.yuvarlandi) uyari("M2_YUVARLANDI", "m2", `m² '${ham("m2")}' tam sayıya yuvarlandı (${r.deger})`);
      }
    }
    if (!bosMu(hucre("tur"))) {
      const t = turOku(hucre("tur"));
      if (!t) hata("TUR", "tur", `'${etiket("tur")}' Konut, İşyeri, Depo, Otopark ya da Diğer olmalı: '${ham("tur")}'`);
      else d.tur = t;
    }
    if (!bosMu(hucre("arsaPayi"))) {
      const r = arsaPayiAyristir(hucre("arsaPayi"), { kesirOku: baglam.kesirOku });
      if (!r.ok) hata("ARSA_SAYI", "arsaPayi", `arsa payı ${r.neden}: '${ham("arsaPayi")}'`, r.oneri);
      else { d.arsaPayi = r.pay; if (r.payda) d.arsaPayiPayda = r.payda; }
    }
    if (!bosMu(hucre("arsaPayiPayda"))) {
      const r = tamsayiAyristir(hucre("arsaPayiPayda"));
      if (!r.ok || r.deger <= 0) hata("PAYDA_SAYI", "arsaPayiPayda", `arsa payı paydası pozitif tam sayı olmalı: '${ham("arsaPayiPayda")}'`);
      else d.arsaPayiPayda = r.deger;
    }
    if (d.arsaPayi !== undefined && d.arsaPayiPayda !== undefined && d.arsaPayi > d.arsaPayiPayda)
      hata("PAY_PAYDA", "arsaPayi", `arsa payı paydadan büyük olamaz: '${ham("arsaPayi")}'`);
    if (!bosMu(hucre("kisiSayisi"))) {
      const r = tamsayiAyristir(hucre("kisiSayisi"));
      if (!r.ok || r.deger < 1 || r.deger > 99) hata("KISI_SAYI", "kisiSayisi", `kişi sayısı 1 ile 99 arasında tam sayı olmalı: '${ham("kisiSayisi")}'`);
      else d.kisiSayisi = r.deger;
    }
    const tel = ham("telefon"), eposta = ham("eposta");
    let telefon: string | undefined;
    if (tel) {
      const t = telefonNormalle(tel);
      telefon = t.deger;
      if (!t.gecerli) uyari("TELEFON", "telefon", `telefon 10 haneli olmalı: '${tel}' (kayıt yine de alınır)`);
    }
    let epostaDeger: string | undefined;
    if (eposta) {
      if (epostaGecerli(eposta)) epostaDeger = eposta; else uyari("EPOSTA", "eposta", `e-posta biçimi geçersiz: '${eposta}' (e-posta alınmaz)`);
    }
    const adSoyad = ham("adSoyad"), rolHam = ham("rol");
    if (adSoyad && esleme["rol"] !== undefined) {
      d.rolSatiri = true;
      const rol = rolHam ? rolOku(rolHam) : "MALIK";
      if (!rol) hata("ROL", "rol", `'${etiket("rol")}' malik/kiracı olmalı: '${rolHam}'`);
      else d.kisiler.push({ ad: adSoyad, rol, telefon, eposta: epostaDeger });
    } else if (adSoyad) {
      d.kisiler.push({ ad: adSoyad, rol: "MALIK", telefon, eposta: epostaDeger });
    }
    if (ham("malikAdi")) d.kisiler.push({ ad: ham("malikAdi"), rol: "MALIK", telefon, eposta: epostaDeger });
    if (ham("kiraciAdi")) d.kisiler.push({ ad: ham("kiraciAdi"), rol: "KIRACI", telefon: ham("malikAdi") ? undefined : telefon });
    deger = d;
  } else if (tur === "DEVIR") {
    zorunluBos("daire");
    const d: DevirDeger = { daireHam: ham("daire"), blokHam: ham("blok"), kurus: 0, yon: "B" };
    if (!zorunluBos("bakiye")) {
      const r = paraAyristir(hucre("bakiye"));
      if (!r.ok) hata("TUTAR", "bakiye", `devir tutarı sayı değil: '${ham("bakiye")}'${r.neden !== "sayı değil" ? ` (${r.neden})` : ""}`);
      else {
        let yon: "B" | "A" | null = r.yon;
        const yHam = ham("yon");
        if (yHam) {
          const n = norm(yHam);
          const y = ["b", "borc"].includes(n) ? "B" : ["a", "alacak"].includes(n) ? "A" : null;
          if (!y) hata("YON", "yon", `'${etiket("yon")}' B (borç) veya A (alacak) olmalı: '${yHam}'`);
          else if (r.yon && r.yon !== y) hata("YON_CAKISMA", "yon", `tutardaki yön (${r.yon}) ile '${etiket("yon")}' sütunu (${y}) çelişiyor`);
          else if (r.isaret === -1) hata("YON_CAKISMA", "yon", `negatif tutar ile '${etiket("yon")}' sütunu birlikte kullanılamaz: '${ham("bakiye")}' / '${yHam}'`);
          else yon = y;
        }
        d.kurus = r.kurus; d.yon = yon ?? "B";
        if (r.kurus === 0) uyari("SIFIR", "bakiye", "devir tutarı sıfır; satır atlanacak");
      }
    }
    if (!bosMu(hucre("tarih"))) {
      const t = tarihAyristir(hucre("tarih"));
      if (!t.ok) hata("TARIH", "tarih", `tarih okunamadı: '${ham("tarih")}' (gg.aa.yyyy veya yyyy-aa-gg olmalı)`);
      else d.tarih = t.tarih;
    } else if (baglam.acilisTarihi) d.tarih = baglam.acilisTarihi;
    deger = d;
  } else {
    const d: BankaDeger = { tarih: "", aciklama: ham("aciklama"), tutarKurus: 0 };
    if (!zorunluBos("tarih")) {
      const t = tarihAyristir(hucre("tarih"));
      if (!t.ok) hata("TARIH", "tarih", `tarih okunamadı: '${ham("tarih")}' (gg.aa.yyyy veya yyyy-aa-gg olmalı)`);
      else d.tarih = t.tarih;
    }
    zorunluBos("aciklama");
    if (!zorunluBos("tutar")) {
      const r = paraAyristir(hucre("tutar"));
      if (!r.ok) hata("TUTAR", "tutar", `tutar sayı değil: '${ham("tutar")}'${r.neden !== "sayı değil" ? ` (${r.neden})` : ""}`);
      else if (r.kurus === 0) hata("TUTAR_SIFIR", "tutar", `tutar sıfır olamaz: '${ham("tutar")}'`);
      else d.tutarKurus = r.isaret * r.kurus;
    }
    deger = d;
  }
  const durum: SatirDurum = hatalar.length ? "HATA" : uyarilar.length ? "UYARI" : "GECERLI";
  return { durum, hatalar, uyarilar, deger: hatalar.length ? undefined : deger };
}
