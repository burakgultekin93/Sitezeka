import { LIMITLER, type HedefTur } from "./alanlar";
import { kurusTL, norm } from "./ayristir";
import {
  satirDogrula, type BankaDeger, type BolumTuruDeger, type DaireDeger, type DevirDeger, type KisiDeger, type SatirDurum, type SatirHata,
} from "./dogrula";
import type { Esleme } from "./sutun";

export interface SatirGirdi { no: number; hucreler: unknown[] } // no = dosyadaki gerçek satır
export interface MevcutDaire {
  blok: string; no: string; m2: number; arsaPayi: number; arsaPayiPayda: number;
  tur?: BolumTuruDeger; // BT-1
  malikVar: boolean; kiraciVar: boolean; devirVar?: boolean;
}
export interface MevcutVeri {
  bloklar: string[];
  daireler: MevcutDaire[];
  bankaAnahtarlari?: string[]; // bankaAnahtar() değerleri
  varsayilanTur?: BolumTuruDeger; // BT-1: yeni bölümde "Tür" boşsa (site birim adı İşyeri ise ISYERI)
}
export interface OnizleSecenek {
  mod?: "GUNCELLE" | "ATLA"; // mevcut daire: yalnız boş alanları doldur | hiç dokunma
  hataliAtla?: boolean; // varsayılan false: tümü-ya-hiç (ONAY-16)
  kesirOku?: boolean;
  acilisTarihi?: string;
  arsaPayiPayda?: number;
  basliklar?: string[];
  dosyaBayt?: number;
}

export interface DairePlan {
  satirNo: number; islem: "EKLE" | "GUNCELLE" | "ATLA";
  blok: string; blokYeni: boolean; no: string;
  tur?: BolumTuruDeger; // BT-1: undefined = değiştirme (yeni kayıtta site varsayılanı uygulanır)
  m2?: number; arsaPayi?: number; arsaPayiPayda?: number; kisiSayisi?: number;
  kisiler: KisiDeger[]; doldurulacak: string[];
}
export interface DevirPlan { satirNo: number; blok: string; no: string; kurus: number; yon: "B" | "A" }
export interface BankaPlan { satirNo: number; tarih: string; aciklama: string; tutarKurus: number; mukerrer: boolean }
export interface DevirFisiOzet { borcSatir: number; alacakSatir: number; borcToplamKurus: number; alacakToplamKurus: number; tarih: string | null }

export interface Onizleme {
  tur: HedefTur;
  satirSayisi: number; gecerli: number; uyarili: number; hatali: number; bos: number;
  eklenecek: number; guncellenecek: number; atlanan: number; kisiEklenecek: number;
  hatalar: SatirHata[]; uyarilar: SatirHata[]; genelUyarilar: string[];
  daireler?: DairePlan[]; devirler?: DevirPlan[]; devirFisi?: DevirFisiOzet; banka?: BankaPlan[];
  /** tümü-ya-hiç: hata varsa false; hataliAtla ile yalnız uygulanacak kayıt varsa true */
  uygulanabilir: boolean;
  engel?: string;
  ozet: string;
}

// ---- anahtarlar
export const blokAnahtar = (b: string) => norm(b).replace(/\bblok\b/g, "").replace(/\s+/g, "").replace(/^0+(?=\d)/, "");
export const noAnahtar = (n: string) => norm(n).replace(/\s+/g, "").replace(/^0+(?=\d)/, "");
export const daireAnahtar = (blok: string, no: string) => `${blokAnahtar(blok)}|${noAnahtar(no)}`;
export const bankaAnahtar = (tarih: string, tutarKurus: number, aciklama: string) => `${tarih}|${tutarKurus}|${norm(aciklama)}`;
export const blokAdiYap = (ham: string) => { const t = ham.trim().replace(/\s+/g, " "); return /blok$/i.test(t) ? t : `${t} Blok`; };

/** "B-3", "B Blok 3", "3" (+ ayrı blok sütunu) → {blok, no}. null = çözülemedi. */
export function daireCoz(daireHam: string, blokHam: string, mevcutBloklar: string[]): { blok: string; no: string; tahmin?: boolean } | { hata: string } {
  const d = daireHam.trim();
  if (blokHam.trim()) return { blok: blokHam.trim(), no: d };
  const m = d.match(/^(.+?)\s*(?:blok)?\s*[-/.\s]\s*(\d+[A-Za-z]?)$/i);
  if (m) return { blok: m[1]!.trim(), no: m[2]! };
  if (/^\d+[A-Za-z]?$/.test(d)) {
    if (mevcutBloklar.length === 1) return { blok: mevcutBloklar[0]!, no: d, tahmin: true };
    if (mevcutBloklar.length === 0) return { blok: "A Blok", no: d, tahmin: true };
    return { hata: `blok belirtilmeli (birden fazla blok var): '${daireHam}'` };
  }
  return { hata: `daire no okunamadı: '${daireHam}'` };
}

const bosOnizleme = (tur: HedefTur): Onizleme => ({
  tur, satirSayisi: 0, gecerli: 0, uyarili: 0, hatali: 0, bos: 0, eklenecek: 0, guncellenecek: 0, atlanan: 0, kisiEklenecek: 0,
  hatalar: [], uyarilar: [], genelUyarilar: [], uygulanabilir: false, ozet: "",
});

export function limitKontrol(satirSayisi: number, bayt?: number): string | null {
  if (bayt !== undefined && bayt > LIMITLER.maxBayt) return `Dosya ${(bayt / 1048576).toFixed(1).replace(".", ",")} MB; en çok ${LIMITLER.maxBayt / 1048576} MB yüklenebilir.`;
  if (satirSayisi > LIMITLER.maxSatir) return `Dosyada ${satirSayisi} satır var; en çok ${LIMITLER.maxSatir} satır yüklenebilir. Dosyayı bölün.`;
  return null;
}

const oran = (toplam: number, payda: number) => {
  const x = Math.round((toplam * 10000) / payda); // yalnız gösterim
  return `${Math.trunc(x / 10000)},${String(x % 10000).padStart(4, "0").replace(/0+$/, "").padEnd(2, "0")}`;
};

/**
 * Önizleme: hiçbir şey yazmaz. Her satırı doğrular, mevcut veriyle karşılaştırır, ne olacağını sayar.
 * Satır numaraları dosyadaki gerçek satırdır (SatirGirdi.no).
 */
export function aktarimOnizle(tur: HedefTur, satirlar: SatirGirdi[], esleme: Esleme, mevcut: MevcutVeri, secenek: OnizleSecenek = {}): Onizleme {
  const o = bosOnizleme(tur);
  o.satirSayisi = satirlar.length;
  const limit = limitKontrol(satirlar.length, secenek.dosyaBayt);
  if (limit) { o.engel = limit; o.ozet = limit; return o; }

  const sonuclar = satirlar.map((s) => ({
    s, r: satirDogrula(tur, s.hucreler, esleme, { satirNo: s.no, basliklar: secenek.basliklar, kesirOku: secenek.kesirOku, acilisTarihi: secenek.acilisTarihi }),
  }));
  const hataliSatir = new Set<number>();
  const mesajHata = (no: number, kod: string, alan: string, mesaj: string) => { hataliSatir.add(no); o.hatalar.push({ kod, alan, mesaj: `Satır ${no}: ${mesaj}` }); };
  const say = (d: SatirDurum) => sonuclar.filter((x) => x.r.durum === d).length;
  for (const { r } of sonuclar) { o.hatalar.push(...r.hatalar); o.uyarilar.push(...r.uyarilar); }
  for (const { s, r } of sonuclar) if (r.durum === "HATA") hataliSatir.add(s.no);

  const mevcutBlok = mevcut.bloklar;
  const mevcutDaire = new Map(mevcut.daireler.map((d) => [daireAnahtar(d.blok, d.no), d]));

  if (tur === "DAIRE_MALIK") {
    const toplu = new Map<string, DairePlan & { rolSatiri: boolean; ilkSatir: number }>();
    for (const { s, r } of sonuclar) {
      if (r.durum === "BOS" || r.durum === "HATA" || !r.deger) continue;
      const d = r.deger as DaireDeger;
      const c = daireCoz(d.daireHam, d.blokHam, mevcutBlok);
      if ("hata" in c) { mesajHata(s.no, "DAIRE_COZ", "daire", c.hata); continue; }
      const anahtar = daireAnahtar(c.blok, c.no);
      const var_ = toplu.get(anahtar);
      if (var_) {
        if (!(var_.rolSatiri && d.rolSatiri)) { mesajHata(s.no, "TEKRAR", "daire", `daire '${c.blok}-${c.no}' dosyada tekrarlı (ilk geçtiği satır ${var_.ilkSatir})`); continue; }
        var_.kisiler.push(...d.kisiler);
        var_.tur ??= d.tur; var_.m2 ??= d.m2; var_.arsaPayi ??= d.arsaPayi; var_.arsaPayiPayda ??= d.arsaPayiPayda; var_.kisiSayisi ??= d.kisiSayisi;
        continue;
      }
      const blokMevcut = mevcutBlok.find((b) => blokAnahtar(b) === blokAnahtar(c.blok));
      toplu.set(anahtar, {
        satirNo: s.no, ilkSatir: s.no, rolSatiri: d.rolSatiri, islem: "EKLE", blok: blokMevcut ?? blokAdiYap(c.blok), blokYeni: !blokMevcut, no: c.no.trim(),
        tur: d.tur, m2: d.m2, arsaPayi: d.arsaPayi, arsaPayiPayda: d.arsaPayiPayda, kisiSayisi: d.kisiSayisi, kisiler: [...d.kisiler], doldurulacak: [],
      });
    }
    const plan = [...toplu.values()];
    const dosyaPayToplam = plan.reduce((t, p) => t + (p.arsaPayi ?? 0), 0);
    const mevcutPayda = mevcut.daireler.find((d) => d.arsaPayiPayda > 1)?.arsaPayiPayda;
    const globalPayda = secenek.arsaPayiPayda ?? mevcutPayda ?? (dosyaPayToplam > 0 ? dosyaPayToplam : undefined);
    const yeniBlokSet = new Set<string>();
    let arsaAtlanan = 0;
    for (const p of plan) {
      const m = mevcutDaire.get(daireAnahtar(p.blok, p.no));
      if (p.arsaPayi !== undefined) p.arsaPayiPayda ??= globalPayda;
      if (!m) {
        p.tur ??= mevcut.varsayilanTur;
        p.islem = "EKLE"; o.eklenecek++; o.kisiEklenecek += p.kisiler.length;
        if (p.blokYeni) yeniBlokSet.add(blokAnahtar(p.blok));
        continue;
      }
      if ((secenek.mod ?? "GUNCELLE") === "ATLA") { if (p.arsaPayi !== undefined) arsaAtlanan++; p.islem = "ATLA"; p.kisiler = []; o.atlanan++; continue; }
      const dold: string[] = [];
      const yeniKisi = p.kisiler.filter((k) => (k.rol === "MALIK" ? !m.malikVar : !m.kiraciVar));
      // aynı rolde birden çok kişi: yalnız dosyadaki ilk malik/kiracı boş role yazılır (mevcut kişiye dokunulmaz)
      p.kisiler = yeniKisi;
      if (p.tur !== undefined && p.tur === (m.tur ?? "KONUT")) p.tur = undefined; else if (p.tur !== undefined) dold.push("tür");
      if (p.m2 !== undefined && m.m2 > 0) p.m2 = undefined; else if (p.m2 !== undefined) dold.push("m²");
      if (p.arsaPayi !== undefined && m.arsaPayi > 0) { p.arsaPayi = undefined; p.arsaPayiPayda = undefined; arsaAtlanan++; } else if (p.arsaPayi !== undefined) dold.push("arsa payı");
      p.kisiSayisi = undefined; // kişi sayısı varsayılanı 1 "dolu" sayılır; ezilmez
      if (yeniKisi.length) dold.push(`${yeniKisi.length} kişi`);
      p.doldurulacak = dold;
      if (dold.length) { p.islem = "GUNCELLE"; o.guncellenecek++; o.kisiEklenecek += yeniKisi.length; } else { p.islem = "ATLA"; o.atlanan++; }
    }
    if (arsaAtlanan) o.genelUyarilar.push(`Dosyadaki ${arsaAtlanan} satırın arsa payı atlanacak: bu dairelerde arsa payı zaten dolu (kurulumda "eşit" seçildiyse hepsine 1/N atanmıştır). Gerçek payları girecekseniz Daireler ekranından düzeltin; yeni kurulumda 'sonra' seçin.`);
    // arsa payı toplamı uyarısı (yalnız tüm daireler dolu ve tek payda ise)
    const son = new Map<string, { pay: number; payda: number }>();
    for (const m of mevcut.daireler) son.set(daireAnahtar(m.blok, m.no), { pay: m.arsaPayi, payda: m.arsaPayiPayda });
    for (const p of plan) {
      if (p.islem === "ATLA") continue;
      const k = daireAnahtar(p.blok, p.no);
      const eski = son.get(k);
      if (p.arsaPayi !== undefined && p.arsaPayiPayda) son.set(k, { pay: p.arsaPayi, payda: p.arsaPayiPayda });
      else if (!eski) son.set(k, { pay: 0, payda: 1 });
    }
    const hepsi = [...son.values()];
    if (plan.some((p) => p.arsaPayi !== undefined) && hepsi.length && hepsi.every((x) => x.pay > 0 && x.payda === hepsi[0]!.payda)) {
      const t = hepsi.reduce((a, x) => a + x.pay, 0), p0 = hepsi[0]!.payda;
      if (t !== p0) o.genelUyarilar.push(`Arsa payları toplamı ${oran(t, p0)} (beklenen 1): pay toplamı ${t}, payda ${p0}. Dosyayı kontrol edin.`);
    }
    o.daireler = plan.map(({ rolSatiri: _r, ilkSatir: _i, ...p }) => p);
    if (yeniBlokSet.size) o.genelUyarilar.push(`${yeniBlokSet.size} yeni blok oluşturulacak.`);
  } else if (tur === "DEVIR") {
    const goruldu = new Map<string, number>();
    const planlar: DevirPlan[] = [];
    const tarihler = new Set<string>();
    for (const { s, r } of sonuclar) {
      if (r.durum === "BOS" || r.durum === "HATA" || !r.deger) continue;
      const d = r.deger as DevirDeger;
      const c = daireCoz(d.daireHam, d.blokHam, mevcutBlok);
      if ("hata" in c) { mesajHata(s.no, "DAIRE_COZ", "daire", c.hata); continue; }
      const m = mevcutDaire.get(daireAnahtar(c.blok, c.no));
      if (!m) { mesajHata(s.no, "DAIRE_YOK", "daire", `daire bulunamadı: '${d.daireHam}'${d.blokHam ? ` (blok '${d.blokHam}')` : ""}. Önce daireleri aktarın.`); continue; }
      const k = daireAnahtar(m.blok, m.no);
      const once = goruldu.get(k);
      if (once !== undefined) { mesajHata(s.no, "TEKRAR", "daire", `'${m.blok}-${m.no}' için devir dosyada tekrarlı (ilk geçtiği satır ${once})`); continue; }
      goruldu.set(k, s.no);
      if (m.devirVar) { mesajHata(s.no, "DEVIR_VAR", "daire", `'${m.blok}-${m.no}' için devir bakiyesi daha önce aktarılmış`); continue; }
      if (d.kurus === 0) { o.atlanan++; continue; }
      if (d.tarih) tarihler.add(d.tarih);
      planlar.push({ satirNo: s.no, blok: m.blok, no: m.no, kurus: d.kurus, yon: d.yon });
    }
    o.devirler = planlar;
    o.eklenecek = planlar.length;
    const sirali = [...tarihler].sort();
    const tarih = secenek.acilisTarihi ?? sirali[0] ?? null;
    if (sirali.length > 1 && !secenek.acilisTarihi) o.genelUyarilar.push(`Satırlarda ${sirali.length} farklı tarih var; tek açılış fişi en eski tarihle (${sirali[0]}) yazılır.`);
    if (planlar.length && !tarih) { o.engel = "Açılış tarihi belirtilmedi: dosyaya 'Tarih' sütunu ekleyin ya da açılış tarihini seçin."; }
    o.devirFisi = {
      borcSatir: planlar.filter((p) => p.yon === "B").length, alacakSatir: planlar.filter((p) => p.yon === "A").length,
      borcToplamKurus: planlar.filter((p) => p.yon === "B").reduce((t, p) => t + p.kurus, 0),
      alacakToplamKurus: planlar.filter((p) => p.yon === "A").reduce((t, p) => t + p.kurus, 0), tarih,
    };
  } else {
    const var_ = new Set(mevcut.bankaAnahtarlari ?? []);
    const planlar: BankaPlan[] = [];
    for (const { s, r } of sonuclar) {
      if (r.durum === "BOS" || r.durum === "HATA" || !r.deger) continue;
      const d = r.deger as BankaDeger;
      const mukerrer = var_.has(bankaAnahtar(d.tarih, d.tutarKurus, d.aciklama));
      planlar.push({ satirNo: s.no, tarih: d.tarih, aciklama: d.aciklama, tutarKurus: d.tutarKurus, mukerrer });
      if (mukerrer) o.atlanan++; else o.eklenecek++;
    }
    o.banka = planlar;
    if (o.atlanan) o.genelUyarilar.push(`${o.atlanan} hareket zaten kayıtlı (tarih + tutar + açıklama aynı); tekrar eklenmeyecek.`);
  }

  o.hatali = hataliSatir.size;
  o.bos = say("BOS");
  o.uyarili = sonuclar.filter((x) => x.r.durum === "UYARI" && !hataliSatir.has(x.s.no)).length;
  o.gecerli = o.satirSayisi - o.bos - o.hatali - o.uyarili;
  const yazilacak = tur === "DAIRE_MALIK" ? o.eklenecek + o.guncellenecek : o.eklenecek;
  if (o.engel) o.uygulanabilir = false;
  else if (o.hatali > 0 && !secenek.hataliAtla) { o.uygulanabilir = false; o.engel = `${o.hatali} satırda hata var. Hataları düzeltin ya da hatalı satırları atlayarak devam edin.`; }
  else if (yazilacak === 0) { o.uygulanabilir = false; o.engel = "Aktarılacak yeni kayıt yok."; }
  else o.uygulanabilir = true;
  o.ozet = ozetYaz(o);
  return o;
}

function ozetYaz(o: Onizleme): string {
  const p: string[] = [];
  if (o.tur === "DAIRE_MALIK") { p.push(`${o.eklenecek} daire eklenecek`); if (o.guncellenecek) p.push(`${o.guncellenecek} güncellenecek`); p.push(`${o.kisiEklenecek} kişi`);
    const TUR_AD: Record<string, string> = { KONUT: "konut", ISYERI: "işyeri", DEPO: "depo", OTOPARK: "otopark", DIGER: "diğer" };
    const sayi = new Map<string, number>();
    for (const d of o.daireler ?? []) if (d.islem !== "ATLA" && d.tur) sayi.set(d.tur, (sayi.get(d.tur) ?? 0) + 1);
    if (sayi.size) p.push(`tür: ${[...sayi].map(([t, n]) => `${n} ${TUR_AD[t] ?? t}`).join(", ")}`);
  }
  else if (o.tur === "DEVIR") {
    const f = o.devirFisi!;
    p.push(`${o.eklenecek} daire devir bakiyesi`, `${kurusTL(f.borcToplamKurus)} ₺ B (${f.borcSatir})`, `${kurusTL(f.alacakToplamKurus)} ₺ A (${f.alacakSatir})`);
  } else { p.push(`${o.eklenecek} banka hareketi eklenecek`); }
  if (o.atlanan) p.push(`${o.atlanan} atlanacak`);
  if (o.hatali) p.push(`${o.hatali} hatalı satır`);
  const uy = o.uyarilar.length + o.genelUyarilar.length;
  if (uy) p.push(`${uy} uyarı`);
  return p.join(" · ");
}
