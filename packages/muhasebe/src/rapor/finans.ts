// R1 Tahsilat, R2 Gider, R3 Kasa defteri, R4 Gelir-gider, R5 Mizan, R6 İşletme defteri, R7 Bilanço, R10 Cari ekstre (toplu).
import { tarihDogrula } from "../hata";
import { cariEkstre, isletmeDefteri, kasaDefteri, mizan } from "../defter";
import { hesapAdi, hesapTuru } from "../hesap-plani";
import type { Fis } from "../tipler";
import {
  bosRapor, cariAdi, cariDaire, donemDogrula, hesapNetleri, icinde, oncekiDonem, tlYaz, yuzdeDegisim,
  type Rapor, type RaporBaglam, type RaporDonem, type RaporSutun,
} from "./ortak";
import { giderArtisAciklamasi } from "./aciklama";
import { gelirGiderDetay } from "./gelir-gider-detay";

const kasaAdi = (b: RaporBaglam, id?: string) => b.kasalar.find((k) => k.id === id)?.ad ?? id ?? "";
const kasaSatiri = (f: Fis) => f.satirlar.filter((s) => (s.hesapKod === "100" || s.hesapKod === "102") && s.kasaHesapId);

/** Fişin gider raporuna konu olup olmadığı: GIDER_TAHAKKUK/GIDER_ODEME ya da bunların tersi. */
const kaynakTur = (b: RaporBaglam, f: Fis): Fis["tur"] => {
  if (f.tur !== "TERS") return f.tur;
  const o = b.fisler.find((x) => x.id && x.id === f.tersiOlanFisId);
  return o?.tur ?? "TERS";
};

// ================================================================ R1 Tahsilat
const TAHSILAT_SUTUN: RaporSutun[] = [
  { anahtar: "tarih", ad: "Tarih", tur: "TARIH" },
  { anahtar: "makbuz", ad: "Makbuz / Fiş no", tur: "METIN" },
  { anahtar: "daire", ad: "Daire", tur: "METIN" },
  { anahtar: "cari", ad: "Cari", tur: "METIN" },
  { anahtar: "kalem", ad: "Kalem", tur: "METIN" },
  { anahtar: "yontem", ad: "Yöntem", tur: "METIN" },
  { anahtar: "kasa", ad: "Kasa / Banka", tur: "METIN" },
  { anahtar: "tutar", ad: "Tutar", tur: "TUTAR" },
];

export function tahsilatRaporu(b: RaporBaglam, donem: RaporDonem): Rapor {
  const d = donemDogrula(donem);
  const r = bosRapor("Tahsilat Raporu", b, d, TAHSILAT_SUTUN, [
    "Nakit esaslıdır: kasa/bankaya giren üye tahsilatları; iptal (ters) fişler iptal tarihinde negatif satırdır.",
  ], "NAKIT");
  const altKalem = new Map<string, number>();
  const altKasa = new Map<string, number>();
  let toplam = 0;
  for (const f of b.fisler) {
    if (!icinde(f.tarih, d) || kaynakTur(b, f) !== "TAHSILAT") continue;
    const ks = kasaSatiri(f)[0];
    if (!ks) continue;
    const net = kasaSatiri(f).reduce((s, x) => s + x.borcKurus - x.alacakKurus, 0);
    const uyeSatirlari = f.satirlar.filter((s) => s.hesapKod === "120" || s.hesapKod === "340");
    const cariId = uyeSatirlari[0]?.cariId;
    const kalemler = new Map<string, number>();
    for (const s of uyeSatirlari) {
      const k = s.hesapKod === "340" ? "AVANS" : (s.kalemKodu ?? "120");
      kalemler.set(k, (kalemler.get(k) ?? 0) + s.alacakKurus - s.borcKurus);
    }
    for (const [k, v] of kalemler) altKalem.set(k, (altKalem.get(k) ?? 0) + v);
    const kasa = kasaAdi(b, ks.kasaHesapId);
    altKasa.set(kasa, (altKasa.get(kasa) ?? 0) + net);
    toplam += net;
    r.satirlar.push({
      tarih: f.tarih, makbuz: f.belgeNo ?? (f.no !== undefined ? `Fiş ${f.no}` : ""), daire: cariDaire(b, cariId), cari: cariAdi(b, cariId),
      kalem: [...kalemler.keys()].join(" + "), yontem: ks.hesapKod === "102" ? "Banka/Havale" : "Nakit", kasa, tutar: net,
    });
  }
  r.satirlar.sort((x, y) => String(x.tarih).localeCompare(String(y.tarih)));
  r.toplamlar = { tarih: "TOPLAM", tutar: toplam };
  r.ozet = { toplam, satirSayisi: r.satirlar.length };
  for (const [k, v] of altKalem) r.ozet[`kalem:${k}`] = v;
  for (const [k, v] of altKasa) r.ozet[`kasa:${k}`] = v;
  return r;
}

// ================================================================ R2 Gider
const GIDER_SUTUN: RaporSutun[] = [
  { anahtar: "tarih", ad: "Tarih", tur: "TARIH" },
  { anahtar: "belgeNo", ad: "Belge no", tur: "METIN" },
  { anahtar: "tedarikci", ad: "Tedarikçi", tur: "METIN" },
  { anahtar: "grup", ad: "Gider grubu", tur: "METIN" },
  { anahtar: "tutar", ad: "Tutar", tur: "TUTAR" },
  { anahtar: "odenen", ad: "Ödenen", tur: "TUTAR" },
  { anahtar: "kalan", ad: "Kalan", tur: "TUTAR" },
];

export function giderRaporu(b: RaporBaglam, donem: RaporDonem): Rapor {
  const d = donemDogrula(donem);
  const r = bosRapor("Gider Raporu", b, d, GIDER_SUTUN, [
    "Tahakkuk esaslıdır: gider belgesi tarihindeki tutar; ödenen/kalan ödemelerden türetilir. Personel maaşları kişi adıyla değil grup toplamı olarak okunmalıdır.",
  ], "TAHAKKUK");
  const odemeFisleri = b.fisler.filter((f) => f.tur === "GIDER_ODEME" && f.durum === "AKTIF");
  let demirbas = 0;
  const grup = new Map<string, number>();
  let toplam = 0, odenenT = 0;
  for (const f of b.fisler) {
    if (!icinde(f.tarih, d)) continue;
    const t = kaynakTur(b, f);
    if (t !== "GIDER_TAHAKKUK" && t !== "GIDER_ODEME") continue;
    const gl = f.satirlar.filter((s) => hesapTuru(s.hesapKod) === "GIDER");
    const dm = f.satirlar.filter((s) => s.hesapKod === "255");
    if (dm.length && t === "GIDER_TAHAKKUK") demirbas += dm.reduce((s, x) => s + x.borcKurus - x.alacakKurus, 0);
    if (!gl.length) continue;
    const tutar = gl.reduce((s, x) => s + x.borcKurus - x.alacakKurus, 0);
    const ad = hesapAdi(gl[0]!.hesapKod);
    let odenen: number;
    if (t === "GIDER_ODEME") odenen = tutar; // doğrudan masraf: tahakkukla aynı anda ödenir
    else if (f.id && b.giderOdenen && f.id in b.giderOdenen) odenen = b.giderOdenen[f.id]!;
    else if (f.belgeNo)
      odenen = odemeFisleri.filter((o) => o.belgeNo === f.belgeNo && o.karsiTaraf === f.karsiTaraf && o.tarih <= d.bitis)
        .reduce((s, o) => s + o.satirlar.filter((x) => x.hesapKod === "320" || x.hesapKod === "335").reduce((u, x) => u + x.borcKurus - x.alacakKurus, 0), 0);
    else odenen = 0;
    if (f.tur === "TERS") odenen = 0; // ters fiş: tahakkuk iptali, ödenen orijinal satırda
    grup.set(ad, (grup.get(ad) ?? 0) + tutar);
    toplam += tutar;
    odenenT += odenen;
    r.satirlar.push({ tarih: f.tarih, belgeNo: f.belgeNo ?? "", tedarikci: f.karsiTaraf ?? "", grup: ad, tutar, odenen, kalan: tutar - odenen });
  }
  r.satirlar.sort((x, y) => String(x.grup).localeCompare(String(y.grup), "tr") || String(x.tarih).localeCompare(String(y.tarih)));
  r.toplamlar = { tarih: "TOPLAM", tutar: toplam, odenen: odenenT, kalan: toplam - odenenT };
  r.ozet = { toplam, odenen: odenenT, kalan: toplam - odenenT, satirSayisi: r.satirlar.length };
  for (const [k, v] of grup) r.ozet[`grup:${k}`] = v;
  if (demirbas !== 0) r.dipnotlar.unshift(`Demirbaş alımları (255) gider değildir, rapora dahil edilmedi: ${tlYaz(demirbas)}.`);
  const onceki = oncekiDonem(d);
  r.aciklama = giderArtisAciklamasi(b.fisler, d, onceki).metin;
  return r;
}

// ================================================================ R3 Kasa defteri
const KASA_SUTUN: RaporSutun[] = [
  { anahtar: "kasa", ad: "Kasa / Banka", tur: "METIN" },
  { anahtar: "tarih", ad: "Tarih", tur: "TARIH" },
  { anahtar: "fisNo", ad: "Fiş no", tur: "SAYI" },
  { anahtar: "aciklama", ad: "Açıklama", tur: "METIN" },
  { anahtar: "giris", ad: "Giriş", tur: "TUTAR" },
  { anahtar: "cikis", ad: "Çıkış", tur: "TUTAR" },
  { anahtar: "bakiye", ad: "Bakiye", tur: "TUTAR" },
];

/** kasaId verilmezse tüm kasa/banka hesapları (hesap sırasıyla), ayrıca genel toplam. */
export function kasaDefteriRaporu(b: RaporBaglam, donem: RaporDonem, kasaId?: string): Rapor {
  const d = donemDogrula(donem);
  const hesaplar = kasaId ? b.kasalar.filter((k) => k.id === kasaId) : b.kasalar;
  const r = bosRapor("Kasa Defteri", b, d, KASA_SUTUN, ["Genel kasa durumu = kasa ve banka hesaplarının dönem sonu bakiyeleri toplamı."], "NAKIT");
  let acilis = 0, giris = 0, cikis = 0, kapanis = 0;
  const kalin: number[] = [];
  for (const k of hesaplar) {
    const kd = kasaDefteri(b.fisler, k.id, d);
    if (!kd.satirlar.length && kd.acilisBakiyeKurus === 0) continue;
    kalin.push(r.satirlar.length);
    r.satirlar.push({ kasa: k.ad, tarih: d.baslangic, fisNo: null, aciklama: "Açılış bakiyesi", giris: null, cikis: null, bakiye: kd.acilisBakiyeKurus });
    for (const s of kd.satirlar)
      r.satirlar.push({ kasa: k.ad, tarih: s.tarih, fisNo: s.fisNo ?? null, aciklama: s.aciklama, giris: s.girisKurus, cikis: s.cikisKurus, bakiye: s.bakiyeKurus });
    r.ozet[`kasa:${k.ad}:acilis`] = kd.acilisBakiyeKurus;
    r.ozet[`kasa:${k.ad}:kapanis`] = kd.kapanisBakiyeKurus;
    acilis += kd.acilisBakiyeKurus; giris += kd.toplamGirisKurus; cikis += kd.toplamCikisKurus; kapanis += kd.kapanisBakiyeKurus;
  }
  r.toplamlar = { kasa: "GENEL TOPLAM", aciklama: "Açılış + giriş − çıkış = kapanış", giris, cikis, bakiye: kapanis };
  r.ozet = { ...r.ozet, acilis, toplamGiris: giris, toplamCikis: cikis, kapanis };
  // K2: virman (iç transfer) ayrı satır; brüt giriş/çıkış virman ve iptal satırlarını içerir.
  const kasaIdleri = new Set(hesaplar.map((k) => k.id));
  let virmanGiris = 0, virmanCikis = 0;
  for (const f of b.fisler) {
    if (!icinde(f.tarih, d) || kaynakTur(b, f) !== "VIRMAN") continue;
    for (const x of kasaSatiri(f)) if (x.kasaHesapId && kasaIdleri.has(x.kasaHesapId)) { virmanGiris += x.borcKurus; virmanCikis += x.alacakKurus; }
  }
  r.ozet.virmanGiris = virmanGiris; r.ozet.virmanCikis = virmanCikis;
  if (!kasaId) {
    const gd = isletmeDefteri(b.fisler, d);
    r.ozet.gercekGiris = gd.donemGelirToplamKurus; r.ozet.gercekCikis = gd.donemGiderToplamKurus;
    r.dipnotlar.unshift(`Brüt giriş ${tlYaz(giris)} / çıkış ${tlYaz(cikis)} içinde hesaplar arası virman (giriş ${tlYaz(virmanGiris)}, çıkış ${tlYaz(virmanCikis)}), açılış bakiyesi ve iptal (ters) satırları vardır. Virmansız, iptaller netleşmiş gerçek giriş ${tlYaz(gd.donemGelirToplamKurus)}, çıkış ${tlYaz(gd.donemGiderToplamKurus)} (Gelir-Gider tablosu, nakit).`);
  }
  r.kalinSatirlar = kalin;
  return r;
}

// ================================================================ R5 Mizan
const MIZAN_SUTUN: RaporSutun[] = [
  { anahtar: "kod", ad: "Hesap kodu", tur: "METIN" },
  { anahtar: "ad", ad: "Hesap adı", tur: "METIN" },
  { anahtar: "borc", ad: "Borç", tur: "TUTAR" },
  { anahtar: "alacak", ad: "Alacak", tur: "TUTAR" },
  { anahtar: "borcBakiye", ad: "Borç bakiye", tur: "TUTAR" },
  { anahtar: "alacakBakiye", ad: "Alacak bakiye", tur: "TUTAR" },
];

/** Dönem verilirse yalnız dönem hareketleri; verilmezse bitiş tarihine kadar kümülatif (başlangıç boş). */
export function mizanRaporu(b: RaporBaglam, donem: RaporDonem, sifirGizle = true): Rapor {
  const d = donemDogrula(donem);
  const m = mizan(b.fisler, d);
  const r = bosRapor("Mizan", b, d, MIZAN_SUTUN, [], "TAHAKKUK");
  for (const s of m.satirlar) {
    if (sifirGizle && s.borcToplamKurus === 0 && s.alacakToplamKurus === 0) continue;
    r.satirlar.push({ kod: s.hesapKod, ad: s.hesapAd, borc: s.borcToplamKurus, alacak: s.alacakToplamKurus, borcBakiye: s.borcBakiyeKurus, alacakBakiye: s.alacakBakiyeKurus });
  }
  const bb = m.satirlar.reduce((s, x) => s + x.borcBakiyeKurus, 0);
  const ab = m.satirlar.reduce((s, x) => s + x.alacakBakiyeKurus, 0);
  r.toplamlar = { kod: "", ad: "TOPLAM", borc: m.toplamBorcKurus, alacak: m.toplamAlacakKurus, borcBakiye: bb, alacakBakiye: ab };
  r.ozet = { toplamBorc: m.toplamBorcKurus, toplamAlacak: m.toplamAlacakKurus, borcBakiye: bb, alacakBakiye: ab };
  r.kanit = { ...r.kanit, mizanDengeli: m.dengeli };
  r.dipnotlar.unshift(m.dengeli ? "Mizan dengeli: Σ borç = Σ alacak." : "UYARI: Mizan dengesiz — defter kaydı incelenmeli.");
  return r;
}

// ================================================================ R4 Gelir-gider (tahakkuk esaslı, dönemsel)
const GG_SUTUN: RaporSutun[] = [
  { anahtar: "grup", ad: "Grup", tur: "METIN" },
  { anahtar: "kod", ad: "Hesap", tur: "METIN" },
  { anahtar: "ad", ad: "Hesap adı", tur: "METIN" },
  { anahtar: "nakit", ad: "Nakit (kasaya giren / çıkan)", tur: "TUTAR" },
  { anahtar: "donem", ad: "Doğan (tahakkuk / fatura)", tur: "TUTAR" },
  { anahtar: "kalan", ad: "Doğan − nakit", tur: "TUTAR" },
  { anahtar: "onceki", ad: "Önceki dönem (doğan)", tur: "TUTAR" },
  { anahtar: "fark", ad: "Fark (doğan)", tur: "TUTAR" },
  { anahtar: "yuzde", ad: "Değişim %", tur: "YUZDE" },
];

export interface GelirGiderHesap { gelirKurus: number; giderKurus: number }
/** Dönemin tahakkuk esaslı gelir (6xx alacak−borç) ve gider (7xx borç−alacak) toplamları. */
export function gelirGiderToplam(fisler: Fis[], d: RaporDonem): GelirGiderHesap {
  let gelir = 0, gider = 0;
  for (const [kod, net] of hesapNetleri(fisler, d)) {
    const t = hesapTuru(kod);
    if (t === "GELIR") gelir -= net;
    else if (t === "GIDER") gider += net;
  }
  return { gelirKurus: gelir, giderKurus: gider };
}

const SINIFSIZ = "Sınıflandırılmamış";
interface GrupToplam { donem: number; onceki: number; tahsil: number }
interface AnaGrupSatir extends GrupToplam { ad: string; sira: number; alt: (GrupToplam & { ad: string; sira: number })[] }

/** Gider fişlerini (7xx net) ve ödenenleri fiş -> ana/alt grup haritasına göre toplar. Haritada olmayan fiş "Sınıflandırılmamış". */
function giderGrupSatirlari(b: RaporBaglam, d: RaporDonem, onceki: RaporDonem, odenenFis: Map<string, number>, eslesmeyen: number): AnaGrupSatir[] {
  const harita = b.giderFisGrubu ?? {};
  const ana = new Map<string, AnaGrupSatir>();
  const kayit = (fisId: string) => {
    const h = fisId ? harita[fisId] : undefined;
    const grupAd = h?.grup ?? SINIFSIZ, altAd = h ? (h.altGrup ?? "") : "";
    let a = ana.get(grupAd);
    if (!a) { a = { ad: grupAd, sira: h ? (h.grupSira ?? 1000) : 1_000_000, donem: 0, onceki: 0, tahsil: 0, alt: [] }; ana.set(grupAd, a); }
    let x = a.alt.find((y) => y.ad === altAd);
    if (!x) { x = { ad: altAd, sira: h?.altSira ?? 1000, donem: 0, onceki: 0, tahsil: 0 }; a.alt.push(x); }
    return { a, x };
  };
  const topla = (donem: RaporDonem, alan: "donem" | "onceki") => {
    for (const f of b.fisler) {
      if (!icinde(f.tarih, donem)) continue;
      let net = 0;
      for (const s of f.satirlar) if (hesapTuru(s.hesapKod) === "GIDER") net += s.borcKurus - s.alacakKurus;
      if (net === 0) continue;
      const { a, x } = kayit(f.tersiOlanFisId ?? f.id ?? "");
      a[alan] += net; x[alan] += net;
    }
  };
  topla(d, "donem"); topla(onceki, "onceki");
  for (const [fisId, v] of odenenFis) { if (v === 0) continue; const { a, x } = kayit(fisId); a.tahsil += v; x.tahsil += v; }
  if (eslesmeyen !== 0) { const { a, x } = kayit(""); a.tahsil += eslesmeyen; x.tahsil += eslesmeyen; }
  const sonuc = [...ana.values()].filter((a) => a.donem || a.onceki || a.tahsil).sort((p, q) => p.sira - q.sira || p.ad.localeCompare(q.ad, "tr"));
  for (const a of sonuc) { a.alt = a.alt.filter((x) => x.donem || x.onceki || x.tahsil).sort((p, q) => p.sira - q.sira || p.ad.localeCompare(q.ad, "tr")); }
  return sonuc;
}

/**
 * R4 Gelir-gider tablosu. RP-3b (ONAY-64): ANA görünüm NAKİT (kasa/bankaya giren − çıkan; kaynak: işletme defteri ile aynı fişler,
 * virman ve açılış hariç, iptal = ters fiş tarihinde net). "Doğan" sütunu tahakkuk esaslı gelir (6xx) ve gider (7xx) toplamıdır.
 * Her esas için TEK sonuç rakamı vardır: `nakitFazla` ve `doganFazla`.
 */
export function gelirGiderTablosu(b: RaporBaglam, donem: RaporDonem): Rapor {
  const d = donemDogrula(donem);
  const onceki = oncekiDonem(d);
  const simdi = hesapNetleri(b.fisler, d);
  const once = hesapNetleri(b.fisler, onceki);
  const det = gelirGiderDetay(b.fisler, d);
  const harita = b.giderGrupHaritasi ?? {};
  const r = bosRapor("Gelir-Gider Tablosu", b, d, GG_SUTUN, [], "NAKIT");
  const kodlar = [...new Set([...simdi.keys(), ...once.keys(), ...det.tahsil.keys(), ...det.odenen.keys()])]
    .filter((k) => (hesapTuru(k) === "GELIR" || hesapTuru(k) === "GIDER") && (simdi.get(k) || once.get(k) || det.tahsil.get(k) || det.odenen.get(k))).sort();
  const kalin: number[] = [];
  // [doğan, önceki, nakit]
  const toplam = { GELIR: [0, 0, 0], GIDER: [0, 0, 0] } as Record<"GELIR" | "GIDER", [number, number, number]>;
  let altGrupVar = false;
  const ekSatir = (grup: string, kod: string, ad: string, nakit: number) =>
    r.satirlar.push({ grup, kod, ad, nakit, donem: 0, kalan: -nakit, onceki: 0, fark: 0, yuzde: null });
  for (const tur of ["GELIR", "GIDER"] as const) {
    const baslangicIdx = r.satirlar.length;
    if (tur === "GIDER" && b.giderFisGrubu) {
      // RP-2: gider bölümü ana grup (ara toplam) + alt grup satırları; toplam hesap bazlı toplamla aynıdır.
      const gs = giderGrupSatirlari(b, d, onceki, det.odenenFis, det.eslesmeyenOdeme);
      for (const a of gs) {
        toplam.GIDER[0] += a.donem; toplam.GIDER[1] += a.onceki; toplam.GIDER[2] += a.tahsil;
        const satirYaz = (ad: string, seviye: string, x: { donem: number; onceki: number; tahsil: number }) =>
          r.satirlar.push({ grup: seviye === "ana" ? "Gider" : "Gider alt grup", kod: "", ad, seviye, nakit: x.tahsil, donem: x.donem, kalan: x.donem - x.tahsil, onceki: x.onceki, fark: x.donem - x.onceki, yuzde: yuzdeDegisim(x.donem, x.onceki) });
        satirYaz(a.ad, "ana", a);
        kalin.push(r.satirlar.length - 1);
        if (a.alt.length > 1 || (a.alt.length === 1 && a.alt[0]!.ad !== "")) for (const x of a.alt) satirYaz(`   ${x.ad || "(alt grup yok)"}`, "alt", x);
      }
      if (det.giderDisiOdeme !== 0) { toplam.GIDER[2] += det.giderDisiOdeme; ekSatir("Gider", "255", "Gider dışı ödemeler (demirbaş vb.)", det.giderDisiOdeme); }
      if (r.satirlar.length === baslangicIdx) continue;
      kalin.push(r.satirlar.length);
      const [a0, o0, t0] = toplam.GIDER;
      r.satirlar.push({ grup: "TOPLAM GİDER", kod: "", ad: "", nakit: t0, donem: a0, kalan: a0 - t0, onceki: o0, fark: a0 - o0, yuzde: yuzdeDegisim(a0, o0) });
      continue;
    }
    for (const kod of kodlar.filter((k) => hesapTuru(k) === tur)) {
      const isaret = tur === "GELIR" ? -1 : 1;
      const a = isaret * (simdi.get(kod) ?? 0), o = isaret * (once.get(kod) ?? 0);
      const t = (tur === "GELIR" ? det.tahsil : det.odenen).get(kod) ?? 0;
      toplam[tur][0] += a; toplam[tur][1] += o; toplam[tur][2] += t;
      const satir: Record<string, string | number | null> = { grup: tur === "GELIR" ? "Gelir" : "Gider", kod, ad: hesapAdi(kod), nakit: t, donem: a, kalan: a - t, onceki: o, fark: a - o, yuzde: yuzdeDegisim(a, o) };
      const h = tur === "GIDER" ? harita[kod] : undefined;
      if (h) { satir.anaGrup = h.grup; satir.altGrup = h.altGrup ?? ""; altGrupVar = true; }
      r.satirlar.push(satir);
    }
    if (tur === "GELIR") {
      // Kasaya girip gelir olmayanlar: avans ve devir/işletme avansı tahsili (nakit toplamının tamamlayıcısı; doğan 0).
      if (det.avansAlinan !== 0) { toplam.GELIR[2] += det.avansAlinan; ekSatir("Gelir dışı giriş", "340", "Alınan avans (fazla ödeme)", det.avansAlinan); }
      if (det.gelirDisiTahsil !== 0) { toplam.GELIR[2] += det.gelirDisiTahsil; ekSatir("Gelir dışı giriş", "120", "Devir borcu / işletme avansı tahsili", det.gelirDisiTahsil); }
    }
    if (tur === "GIDER") {
      if (det.eslesmeyenOdeme !== 0) { toplam.GIDER[2] += det.eslesmeyenOdeme; ekSatir("Gider", "320", "Faturası bulunamayan ödemeler", det.eslesmeyenOdeme); }
      if (det.giderDisiOdeme !== 0) { toplam.GIDER[2] += det.giderDisiOdeme; ekSatir("Gider", "255", "Gider dışı ödemeler (demirbaş vb.)", det.giderDisiOdeme); }
    }
    if (r.satirlar.length === baslangicIdx) continue;
    kalin.push(r.satirlar.length);
    const [a, o, t] = toplam[tur];
    r.satirlar.push({ grup: tur === "GELIR" ? "TOPLAM GELİR" : "TOPLAM GİDER", kod: "", ad: "", nakit: t, donem: a, kalan: a - t, onceki: o, fark: a - o, yuzde: yuzdeDegisim(a, o) });
  }
  if (b.giderFisGrubu) r.sutunlar = r.sutunlar.map((c) => (c.anahtar === "ad" ? { ...c, ad: "Hesap adı / Gider grubu" } : c));
  if (altGrupVar) {
    // GD-1 alt grup kırılımı: gider satırlarına ana grup / alt grup sütunları eklenir (harita yoksa sütun görünmez).
    r.sutunlar = [...r.sutunlar.slice(0, 1), { anahtar: "anaGrup", ad: "Gider grubu", tur: "METIN" }, { anahtar: "altGrup", ad: "Alt grup", tur: "METIN" }, ...r.sutunlar.slice(1)];
  }
  const doganFazla = toplam.GELIR[0] - toplam.GIDER[0], doganOnceki = toplam.GELIR[1] - toplam.GIDER[1];
  const nakitGelir = toplam.GELIR[2], nakitGider = toplam.GIDER[2];
  const nakitFazla = nakitGelir - nakitGider;
  // K2: nakit toplam, işletme defteri fonksiyonunun sonucuyla aynı olmalıdır (tek kaynak); kanıt olarak ozet'e yazılır.
  const dd = isletmeDefteri(b.fisler, d);
  r.toplamlar = { grup: "DÖNEM FAZLASI / (AÇIĞI)", kod: "", ad: "Nakit sonucu | doğan sonucu", nakit: nakitFazla, donem: doganFazla, kalan: null, onceki: doganOnceki, fark: doganFazla - doganOnceki, yuzde: yuzdeDegisim(doganFazla, doganOnceki) };
  r.kalinSatirlar = kalin;
  r.ozet = {
    // ANA (nakit)
    nakitGelir, nakitGider, nakitFazla,
    // Doğan (tahakkuk esaslı). Eski anahtarlar (toplamGelir/toplamGider/fazla) doğan değerlerini taşır.
    doganGelir: toplam.GELIR[0], doganGider: toplam.GIDER[0], doganFazla,
    toplamGelir: toplam.GELIR[0], toplamGider: toplam.GIDER[0], fazla: doganFazla, tahakkukFazla: doganFazla,
    oncekiGelir: toplam.GELIR[1], oncekiGider: toplam.GIDER[1], oncekiFazla: doganOnceki,
    tahsilEdilen: nakitGelir - det.avansAlinan - det.gelirDisiTahsil, gelirKalan: toplam.GELIR[0] - (nakitGelir - det.avansAlinan - det.gelirDisiTahsil),
    odenen: nakitGider, giderOdenmemis: toplam.GIDER[0] - nakitGider,
    // RP-5: bu dönemde kasa/bankaya giren üye tahsilatı = gelir kalemlerine + gelir dışı (devir/işletme avansı) + avans (340). Mahsup edildiği tahakkukun vadesinden bağımsızdır (nakit esası).
    uyeTahsilatToplam: det.uyeGelirTahsil + det.gelirDisiTahsil + det.avansAlinan, uyeTahsilatGelir: det.uyeGelirTahsil, uyeTahsilatGelirDisi: det.gelirDisiTahsil,
    avansAlinan: det.avansAlinan, gelirDisiTahsil: det.gelirDisiTahsil, giderDisiOdeme: det.giderDisiOdeme, avansMahsup: det.avansMahsup,
    isletmeDefteriGelir: dd.donemGelirToplamKurus, isletmeDefteriGider: dd.donemGiderToplamKurus,
  };
  r.aciklama = giderArtisAciklamasi(b.fisler, d, onceki).metin;
  if (r.satirlar.length || nakitFazla !== 0 || doganFazla !== 0) {
    const sonuc = (v: number) => `${v >= 0 ? "fazla" : "açık"} ${tlYaz(Math.abs(v))}`;
    r.dipnotlar.unshift(
      `Nakit esaslı sonuç (kasa/bankaya giren − çıkan): ${sonuc(nakitFazla)}. Doğan esaslı sonuç (tahakkuk eden gelir − gider): ${sonuc(doganFazla)}. İkisi arasındaki fark, bu dönemde doğup henüz tahsil/ödenmemiş tutarlar ile önceki dönemden gelen tahsilat/ödemelerden kaynaklanır; hata değildir. Karşılaştırma dönemi (doğan): ${onceki.baslangic} – ${onceki.bitis}.`,
    );
  }
  const gecis = b.fisler.some((f) => f.kaynakTur === "Onay65Gecis" && icinde(f.tarih, d));
  if (gecis) r.dipnotlar.push("Bu dönemde gecikme tazminatı geçiş düzeltmesi var: tazminat geliri artık tahsil edildiğinde yazıldığından, daha önce gelir yazılmış ama henüz tahsil edilmemiş tazminat 642'den çıkarıldı (ONAY-65).");
  if (doganFazla < 0) r.dipnotlar.push(`Doğan esaslı dönem açığı: ${tlYaz(-doganFazla)} (gider, gelirden fazla).`);
  return r;
}

// ================================================================ R6 İşletme defteri (nakit esaslı)
const ISLETME_SUTUN: RaporSutun[] = [
  { anahtar: "bolum", ad: "Bölüm", tur: "METIN" },
  { anahtar: "tarih", ad: "Tarih", tur: "TARIH" },
  { anahtar: "belgeNo", ad: "Belge / fatura no", tur: "METIN" },
  { anahtar: "kalem", ad: "Kalem", tur: "METIN" },
  { anahtar: "kaynak", ad: "Daire/kaynak - Firma", tur: "METIN" },
  { anahtar: "kasa", ad: "Kasa / Ödeme şekli", tur: "METIN" },
  { anahtar: "tutar", ad: "Tutar", tur: "TUTAR" },
];

export function isletmeDefteriRaporu(b: RaporBaglam, donem: RaporDonem): Rapor {
  const d = donemDogrula(donem);
  const dd = isletmeDefteri(b.fisler, d, {
    siteAdi: b.siteAdi, siteAdres: b.siteAdres, uretimTarihi: b.uretimTarihi, hazirlayanYonetici: b.hazirlayanYonetici, yoneticiUnvan: b.yoneticiUnvan,
  });
  const r = bosRapor("İşletme Defteri (Gelir-Gider, nakit esaslı)", b, d, ISLETME_SUTUN, [], "NAKIT");
  const gg = gelirGiderToplam(b.fisler, d);
  const nakitFazla = dd.donemGelirToplamKurus - dd.donemGiderToplamKurus;
  const tahFazla = gg.gelirKurus - gg.giderKurus;
  r.satirlar.push({ bolum: "AÇILIŞ", tarih: d.baslangic, belgeNo: "", kalem: "Açılış bakiyesi (kasa + banka)", kaynak: "", kasa: "", tutar: dd.acilisBakiyesiKurus });
  for (const g of dd.gelirSatirlari)
    r.satirlar.push({ bolum: "GELİR", tarih: g.tarih, belgeNo: g.belgeNo ?? "", kalem: g.kalem, kaynak: cariDaire(b, g.kaynak) || cariAdi(b, g.kaynak), kasa: kasaAdi(b, g.kasaHesapId), tutar: g.tutarKurus });
  for (const g of dd.giderSatirlari)
    r.satirlar.push({ bolum: "GİDER", tarih: g.tarih, belgeNo: g.belgeNo ?? "", kalem: g.kalem, kaynak: g.firma ? cariAdi(b, g.firma) : "", kasa: `${kasaAdi(b, g.kasaHesapId)} (${g.odemeSekli === "BANKA" ? "banka" : "nakit"})`, tutar: g.tutarKurus });
  r.toplamlar = { bolum: "KAPANIŞ BAKİYESİ", kalem: "Açılış + gelir − gider", tutar: dd.kapanisBakiyesiKurus };
  r.kalinSatirlar = [0];
  void tahFazla;
  r.ozet = {
    acilis: dd.acilisBakiyesiKurus, donemGelir: dd.donemGelirToplamKurus, donemGider: dd.donemGiderToplamKurus, kapanis: dd.kapanisBakiyesiKurus,
    tahakkuk: dd.tahakkukToplamKurus, tahsilat: dd.tahsilatToplamKurus,
    kasaBankaToplam: dd.kasaBankaBakiyeleri.reduce((s, x) => s + x.bakiyeKurus, 0),
  };
  for (const k of dd.kasaBankaBakiyeleri) r.ozet[`kasa:${kasaAdi(b, k.kasaHesapId)}`] = k.bakiyeKurus;
  r.dipnotlar.unshift(
    `Nakit esaslı sonuç (kasa/bankaya giren − çıkan): ${nakitFazla >= 0 ? "fazla" : "açık"} ${tlYaz(Math.abs(nakitFazla))} (gelir ${tlYaz(dd.donemGelirToplamKurus)}, gider ${tlYaz(dd.donemGiderToplamKurus)}). Doğan (tahakkuk) esaslı sonuç ${tahFazla >= 0 ? "fazla" : "açık"} ${tlYaz(Math.abs(tahFazla))}; bu rakam Gelir-Gider Tablosu'ndaki "Doğan" sütunudur. İkisinin farkı hata değildir (tahsil edilmemiş tahakkuk, ödenmemiş gider).`,
    dd.imzaAlani,
  );
  r.ek = { baslik: dd.baslik };
  return r;
}

// ================================================================ R7 Bilanço (tahakkuk esaslı)
const BILANCO_SUTUN: RaporSutun[] = [
  { anahtar: "bolum", ad: "Bölüm", tur: "METIN" },
  { anahtar: "kod", ad: "Hesap", tur: "METIN" },
  { anahtar: "ad", ad: "Hesap adı", tur: "METIN" },
  { anahtar: "tutar", ad: "Tutar", tur: "TUTAR" },
];

/** `tarih` bitişe kadar kümülatif bilanço. Gelir/gider hesapları "dönem gelir fazlası/açığı" satırında birleşir. */
export function bilanco(b: RaporBaglam, tarih: string): Rapor {
  tarihDogrula(tarih, "bilanço tarihi");
  const d = { bitis: tarih };
  const donem = { bitis: tarih };
  const r = bosRapor("Bilanço (tahakkuk esaslı)", b, donem, BILANCO_SUTUN, [], "ANLIK");
  // anahtar: hesap veya hesap|kasa
  const bak = new Map<string, { kod: string; ad: string; net: number }>();
  let sonuc = 0; // gelir − gider
  for (const f of b.fisler) {
    if (f.tarih > d.bitis) continue;
    for (const s of f.satirlar) {
      const net = s.borcKurus - s.alacakKurus;
      const t = hesapTuru(s.hesapKod);
      if (t === "GELIR" || t === "GIDER") { sonuc -= net; continue; }
      const kasali = (s.hesapKod === "100" || s.hesapKod === "102") && s.kasaHesapId;
      const anahtar = kasali ? `${s.hesapKod}|${s.kasaHesapId}` : s.hesapKod;
      const x = bak.get(anahtar) ?? { kod: s.hesapKod, ad: kasali ? kasaAdi(b, s.kasaHesapId) : hesapAdi(s.hesapKod), net: 0 };
      x.net += net;
      bak.set(anahtar, x);
    }
  }
  const sirali = [...bak.entries()].sort(([a], [c]) => (a < c ? -1 : 1)).map(([, v]) => v).filter((v) => v.net !== 0);
  let aktif = 0, pasif = 0;
  const kalin: number[] = [];
  for (const v of sirali.filter((x) => hesapTuru(x.kod) === "AKTIF")) { aktif += v.net; r.satirlar.push({ bolum: "AKTİF", kod: v.kod, ad: v.ad, tutar: v.net }); }
  kalin.push(r.satirlar.length);
  r.satirlar.push({ bolum: "AKTİF TOPLAM", kod: "", ad: "", tutar: aktif });
  for (const v of sirali.filter((x) => hesapTuru(x.kod) !== "AKTIF")) { pasif -= v.net; r.satirlar.push({ bolum: "PASİF", kod: v.kod, ad: v.ad, tutar: -v.net }); }
  if (sonuc !== 0) { pasif += sonuc; r.satirlar.push({ bolum: "PASİF", kod: "590", ad: "Birikmiş sonuç (kuruluştan bugüne; 6xx − 7xx)", tutar: sonuc }); }
  // K5: yıl sonucu ayrı satır (bilgi; toplama girmez). Yıl = bilanço tarihinin takvim yılı.
  const yilBasi = `${tarih.slice(0, 4)}-01-01`;
  let yilSonuc = 0;
  for (const f of b.fisler) if (f.tarih >= yilBasi && f.tarih <= tarih) for (const s of f.satirlar) { const t = hesapTuru(s.hesapKod); if (t === "GELIR" || t === "GIDER") yilSonuc -= s.borcKurus - s.alacakKurus; }
  const onceYil = sonuc - yilSonuc;
  kalin.push(r.satirlar.length);
  r.satirlar.push({ bolum: "PASİF TOPLAM", kod: "", ad: "", tutar: pasif });
  if (sonuc !== 0 || yilSonuc !== 0) r.satirlar.push({ bolum: "BİLGİ", kod: "", ad: `   Bu yılın sonucu (${tarih.slice(0, 4)}; yukarıdaki birikmiş sonucun içinde)`, tutar: yilSonuc });
  r.toplamlar = { bolum: "AKTİF = PASİF", kod: "", ad: "", tutar: aktif };
  r.kalinSatirlar = kalin;
  r.ozet = { aktifToplam: aktif, pasifToplam: pasif, birikmisSonuc: sonuc, yilSonucu: yilSonuc, oncekiYillarSonucu: onceYil, donemSonucu: sonuc /* eski anahtar: birikmiş sonuç */ };
  r.dipnotlar.unshift(
    aktif === pasif ? "Aktif toplamı pasif toplamına eşittir." : `UYARI: Aktif (${tlYaz(aktif)}) ≠ Pasif (${tlYaz(pasif)}).`,
    "Tahakkuk esaslıdır: tahsil edilmemiş aidat üye alacağı (120), ödenmemiş fatura satıcı borcu (320) olarak görünür. İşletme defteri nakit esaslıdır; ikisi farklı sonuç verebilir (muhasebe onayı gerekir).",
  );
  return r;
}

// ================================================================ R10 Cari ekstre (toplu)
const EKSTRE_SUTUN: RaporSutun[] = [
  { anahtar: "cari", ad: "Cari", tur: "METIN" },
  { anahtar: "tarih", ad: "Tarih", tur: "TARIH" },
  { anahtar: "aciklama", ad: "Açıklama", tur: "METIN" },
  { anahtar: "kalem", ad: "Kalem", tur: "METIN" },
  { anahtar: "borc", ad: "Borç", tur: "TUTAR" },
  { anahtar: "alacak", ad: "Alacak", tur: "TUTAR" },
  { anahtar: "bakiye", ad: "Bakiye", tur: "TUTAR" },
];

export function cariEkstreRaporu(b: RaporBaglam, donem: RaporDonem, cariIdleri: string[]): Rapor {
  const d = donemDogrula(donem);
  const r = bosRapor("Cari Ekstre (toplu)", b, d, EKSTRE_SUTUN, ["Her cari ayrı sayfada yazdırılır. Bakiye + = borçlu."], "ANLIK");
  let borc = 0, alacak = 0;
  const kalin: number[] = [];
  for (const id of cariIdleri) {
    const e = cariEkstre(b.fisler, id, d);
    const ad = `${cariDaire(b, id) ? cariDaire(b, id) + " · " : ""}${cariAdi(b, id)}`;
    kalin.push(r.satirlar.length);
    r.satirlar.push({ cari: ad, tarih: d.baslangic, aciklama: "Açılış bakiyesi", kalem: "", borc: null, alacak: null, bakiye: e.acilisBakiyeKurus });
    for (const s of e.satirlar)
      r.satirlar.push({ cari: ad, tarih: s.tarih, aciklama: s.aciklama, kalem: s.kalemKodu ?? "", borc: s.borcKurus, alacak: s.alacakKurus, bakiye: s.bakiyeKurus });
    borc += e.toplamBorcKurus; alacak += e.toplamAlacakKurus;
    r.ozet[`cari:${id}`] = e.netBakiyeKurus;
  }
  r.toplamlar = { cari: "TOPLAM", borc, alacak, bakiye: Object.entries(r.ozet).filter(([k]) => k.startsWith("cari:")).reduce((s, [, v]) => s + v, 0) };
  r.kalinSatirlar = kalin;
  return r;
}

