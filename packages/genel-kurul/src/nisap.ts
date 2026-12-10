import { vekaletKontrol } from "./vekalet.js";
import {
  VARSAYILAN_AYAR,
  type Ayar, type Daire, type GundemSonucu, type GundemTanimi, type Katilim, type KararSonucu, type NisapSonucu,
  type Olcut, type Oy, type ToplantiBilgisi, type ToplantiNisabi,
} from "./tipler.js";

const DOGRULANMADI = "Kuralların kaynağını kontrol edin (K-15).";

/** 2*x > taban */
const yarıdanFazla = (x: number, taban: number) => 2 * x > taban;
/** Yarıdan fazlanın asgari tam sayı değeri: floor(taban/2)+1 */
const asgariYarıdanFazla = (taban: number) => Math.floor(taban / 2) + 1;

function olcut(deger: number, taban: number, gereken: number, saglandi: boolean): Olcut {
  return { deger, taban, gereken, saglandi };
}

/**
 * Toplantı nisabı ve her gündem maddesi için karar nisabını hesaplar. Saf fonksiyon, tam sayı aritmetiği.
 * Sayı (oy) ve arsa payı ayrı ayrı değerlendirilir; ikisi birlikte sağlanmalıdır (DOĞRULANMADI).
 *
 * Paylı mülkiyet: bölüm başına tek oy (K-18). Temsilcisiz paylı bölüm oy SAYILMAZ + uyarı (ONAY-GK-5).
 * Vekil sınırı aşımı: sınırı aşan bölümler sayım dışı (K-19).
 */
export function nisapHesapla(
  daireler: Daire[],
  katilimlar: Katilim[],
  oylar: Oy[],
  ayarKismi: Partial<Ayar> = {},
  toplanti: ToplantiBilgisi = { sira: 1, gundem: [] },
): NisapSonucu {
  const ayar: Ayar = { ...VARSAYILAN_AYAR, ...ayarKismi };
  const uyarilar: string[] = [];
  const agirlik = (d: Daire) => (ayar.oyBirimi === "MALIK" ? Math.max(1, d.malikSayisi) : 1);
  const daireMap = new Map(daireler.map((d) => [d.id, d]));
  const N = daireler.reduce((s, d) => s + agirlik(d), 0);
  const T = daireler.reduce((s, d) => s + d.arsaPayi, 0);

  // Katılımı bölüm bazında tekilleştir (paydaş satırları tek oya iner).
  const bolumKatilim = new Map<string, Katilim>();
  for (const k of katilimlar) {
    const mevcut = bolumKatilim.get(k.daireId);
    if (!daireMap.has(k.daireId)) { uyarilar.push(`Bilinmeyen daire katılımı yok sayıldı: ${k.daireId}`); continue; }
    if (!mevcut) bolumKatilim.set(k.daireId, { ...k });
    else if (k.temsilciVar) mevcut.temsilciVar = true;
  }

  const sayilan = new Set<string>();
  for (const [id, k] of bolumKatilim) {
    const d = daireMap.get(id)!;
    if (d.malikSayisi > 1 && k.temsilciVar !== true) {
      uyarilar.push(`Daire ${id}: paylı bölümde temsilci/yetki yok; oy SAYILMADI (K-18, ONAY-GK-5).`);
      continue;
    }
    sayilan.add(id);
  }

  const vekalet = vekaletKontrol([...bolumKatilim.values()].filter((k) => sayilan.has(k.daireId)), N, ayar);
  for (const id of vekalet.dusenDaireler) sayilan.delete(id);
  uyarilar.push(...vekalet.hatalar);

  let hazirOy = 0, hazirPay = 0;
  for (const id of sayilan) { const d = daireMap.get(id)!; hazirOy += agirlik(d); hazirPay += d.arsaPayi; }

  // Toplantı nisabı
  const ikinci = toplanti.sira === 2;
  const aranir = !(ikinci && ayar.ikinciToplantiKurali === "NISAP_ARANMAZ");
  let tn: ToplantiNisabi;
  if (!aranir) {
    tn = { aranir: false, oy: null, pay: null, saglandi: true, aciklama: `İkinci toplantı: toplantı nisabı aranmaz; hazır bulunanlarla yapılır. ${DOGRULANMADI}` };
  } else {
    let oy = olcut(hazirOy, N, asgariYarıdanFazla(N), yarıdanFazla(hazirOy, N));
    let pay = olcut(hazirPay, T, asgariYarıdanFazla(T), yarıdanFazla(hazirPay, T));
    let modNotu = "";
    if (ayar.toplantiNisabiModu === "SABIT_SAYI") {
      const n = ayar.toplantiNisabiSayi;
      if (!Number.isInteger(n) || n! < 1) uyarilar.push("Toplantı nisabı: yönetim planındaki sayı geçersiz; kanuni nisap uygulandı.");
      else {
        if (n! > N) uyarilar.push(`Toplantı nisabı: yönetim planındaki sayı (${n}) toplam birimden (${N}) fazla; en fazla ${N} sayıldı.`);
        const g = Math.min(n!, N);
        oy = olcut(hazirOy, N, g, hazirOy >= g);
        pay = olcut(hazirPay, T, 0, true); // arsa payı ölçütü aranmaz (hukuk varsayımı)
        modNotu = `Yönetim planındaki sayı uygulandı (en az ${g} bağımsız bölüm; arsa payı aranmadı). TASLAK — AVUKAT ONAYI BEKLİYOR. `;
      }
    } else if (ayar.toplantiNisabiModu === "OZEL_ORAN") {
      const y = ayar.toplantiNisabiYuzde;
      if (!Number.isInteger(y) || y! < 1 || y! > 100) uyarilar.push("Toplantı nisabı: yönetim planındaki oran geçersiz; kanuni nisap uygulandı.");
      else {
        // en az %y: 100*hazir >= y*toplam (tam sayı aritmetiği); gereken = ceil(y*toplam/100)
        const gereken = (x: number) => Math.ceil((y! * x) / 100);
        oy = olcut(hazirOy, N, gereken(N), 100 * hazirOy >= y! * N);
        pay = olcut(hazirPay, T, gereken(T), 100 * hazirPay >= y! * T);
        modNotu = `Yönetim planındaki oran uygulandı (en az %${y}). TASLAK — AVUKAT ONAYI BEKLİYOR. `;
      }
    }
    const saglandi = oy.saglandi && pay.saglandi;
    tn = {
      aranir: true, oy, pay, saglandi,
      aciklama: modNotu +
        `Sayı: ${hazirOy}/${N} (gereken ≥ ${oy.gereken}) ${oy.saglandi ? "sağlandı" : "sağlanmadı"}; ` +
        `arsa payı: ${hazirPay}/${T} (gereken ≥ ${pay.gereken}) ${pay.saglandi ? "sağlandı" : "sağlanmadı"}. ` +
        `${saglandi ? "Toplantı nisabı sağlandı." : "Toplantı nisabı YOK: toplantı yapılamaz, ikinci toplantıya geçilir."} ${DOGRULANMADI}`,
    };
  }

  // Oylar: yalnız sayılan bölümlerinki; bölüm başına bir oy (ilki).
  const oyMap = new Map<string, Oy>();
  for (const o of oylar) {
    if (!sayilan.has(o.daireId)) { if (daireMap.has(o.daireId)) uyarilar.push(`Daire ${o.daireId}: katılım sayılmadığı için oyu yok sayıldı (gündem ${o.gundemId}).`); continue; }
    const key = `${o.gundemId}|${o.daireId}`;
    if (!oyMap.has(key)) oyMap.set(key, o);
  }
  const gundemler: GundemTanimi[] = toplanti.gundem.length
    ? toplanti.gundem
    : [...new Set(oylar.map((o) => o.gundemId))].map((id) => ({ id, nisapTuru: "BASIT" as const }));

  const gundem = gundemler.map((g) => {
    const t = { kabulOy: 0, retOy: 0, cekimserOy: 0, kabulPay: 0, retPay: 0, cekimserPay: 0 };
    // GK-5 / ONAY-60: ibra maddesinde ibra edilenlerin oyu sayılmaz; payda (toplam ve hazır) bu bölümler düşülerek hesaplanır.
    // Payda dışı tutma HUKUK ÖNERİSİ/ürün varsayımıdır: DOĞRULANMADI (avukat teyidi gerekir; belgede payda hükmü yok).
    const oyDisi = new Set<string>(g.ibra ? (g.ibraEdilenDaireler ?? []).filter((id) => daireMap.has(id)) : []);
    let gN = N, gT = T, gHO = hazirOy, gHP = hazirPay;
    for (const id of oyDisi) {
      const d = daireMap.get(id)!;
      gN -= agirlik(d); gT -= d.arsaPayi;
      if (sayilan.has(id)) { gHO -= agirlik(d); gHP -= d.arsaPayi; }
    }
    for (const [key, o] of oyMap) {
      if (!key.startsWith(`${g.id}|`)) continue;
      if (oyDisi.has(o.daireId)) continue;
      const d = daireMap.get(o.daireId)!;
      const w = agirlik(d);
      if (o.deger === "KABUL") { t.kabulOy += w; t.kabulPay += d.arsaPayi; }
      else if (o.deger === "RET") { t.retOy += w; t.retPay += d.arsaPayi; }
      else { t.cekimserOy += w; t.cekimserPay += d.arsaPayi; }
    }
    const sonuc = gundemSonucu(g, t, { N: gN, T: gT, hazirOy: gHO, hazirPay: gHP, ikinci, ayar, tn });
    if (oyDisi.size) {
      sonuc.oyDisiDaireler = [...oyDisi];
      sonuc.uyarilar.push(`İbra maddesi: ${oyDisi.size} bölümün (${[...oyDisi].join(", ")}) oyu sayılmadı ve nisap paydasından düşüldü (ONAY-60; payda yöntemi DOĞRULANMADI, avukat teyidi).`);
    }
    return sonuc;
  });

  return { toplamOy: N, toplamPay: T, hazirOy, hazirPay, toplanti: tn, gundem, vekalet, uyarilar };
}

type Toplamlar = Pick<GundemSonucu, "kabulOy" | "retOy" | "cekimserOy" | "kabulPay" | "retPay" | "cekimserPay">;

function gundemSonucu(
  g: GundemTanimi, t: Toplamlar,
  c: { N: number; T: number; hazirOy: number; hazirPay: number; ikinci: boolean; ayar: Ayar; tn: ToplantiNisabi },
): GundemSonucu {
  const { N, T, hazirOy, hazirPay, ikinci, ayar, tn } = c;
  const uyarilar: string[] = [];
  const baz = { gundemId: g.id, nisapTuru: g.nisapTuru, ...t };

  if (!tn.saglandi) {
    return { ...baz, uygulananModel: "-", sayi: null, pay: null, gecti: false, sonuc: "NISAP_YOK", modeller: null, uyarilar,
      aciklama: "Toplantı nisabı sağlanmadığından karar alınamaz." };
  }

  const sonuc = (gecti: boolean): KararSonucu => (gecti ? "KABUL" : "RET");
  let sayi: Olcut, pay: Olcut, model: string, modeller: GundemSonucu["modeller"] = null, metin: string;

  if (g.nisapTuru === "NITELIKLI") {
    // Beşte dört (K-17): 5*kabul >= 4*toplam. İkinci toplantı kolaylığı YOK.
    sayi = olcut(t.kabulOy, N, Math.floor((4 * N + 4) / 5), 5 * t.kabulOy >= 4 * N);
    pay = olcut(t.kabulPay, T, Math.floor((4 * T + 4) / 5), 5 * t.kabulPay >= 4 * T);
    model = "NITELIKLI";
    metin = `Nitelikli çoğunluk (beşte dört, toplam üzerinden${ikinci ? "; ikinci toplantı kolaylığı yok" : ""})`;
    uyarilar.push("Nisap türü için kaynağı kontrol edin (K-17).");
  } else if (g.nisapTuru === "OYBIRLIGI") {
    sayi = olcut(t.kabulOy, N, N, t.kabulOy === N);
    pay = olcut(t.kabulPay, T, T, t.kabulPay === T);
    model = "OYBIRLIGI";
    metin = "Oybirliği (tüm bölümler ve tüm arsa payı)";
    uyarilar.push("Nisap türü için kaynağı kontrol edin (K-17).");
  } else {
    const toplam = (): [Olcut, Olcut] => [
      olcut(t.kabulOy, N, asgariYarıdanFazla(N), yarıdanFazla(t.kabulOy, N)),
      olcut(t.kabulPay, T, asgariYarıdanFazla(T), yarıdanFazla(t.kabulPay, T)),
    ];
    const katilan = (): [Olcut, Olcut] => [
      olcut(t.kabulOy, hazirOy, asgariYarıdanFazla(hazirOy), yarıdanFazla(t.kabulOy, hazirOy)),
      olcut(t.kabulPay, hazirPay, asgariYarıdanFazla(hazirPay), yarıdanFazla(t.kabulPay, hazirPay)),
    ];
    const [to, tp] = toplam();
    const [ko, kp] = katilan();
    const tGecti = to.saglandi && tp.saglandi;
    // Q-4 (ONAY-18 (2026-12-04) onaylı varsayılan): ikinci toplantıda yalnız sayı ölçütü ayarı.
    const yalnizSayi = ikinci && ayar.ikinciToplantiKurali === "NISAP_ARANMAZ" && ayar.ikinciToplantiOlcut === "YALNIZ_SAYI";
    const kGecti = ko.saglandi && (yalnizSayi || kp.saglandi);
    modeller = { TOPLAM: tGecti, KATILAN: kGecti };
    // İkinci toplantıda (nisap aranmaz kuralıyla) karar katılanlara göre (K-16).
    model = ikinci && ayar.ikinciToplantiKurali === "NISAP_ARANMAZ" ? "KATILAN" : ayar.kararNisabiTabani;
    [sayi, pay] = model === "KATILAN" ? [ko, kp] : [to, tp];
    metin = model === "KATILAN" ? "Hazır bulunanların sayı ve arsa payı çoğunluğu" : "Toplam üzerinden sayı ve arsa payı çoğunluğu";
    if (tGecti !== kGecti) {
      uyarilar.push("TOPLAM ve KATILAN karar modelleri farklı sonuç veriyor: karar modeli için kaynağı kontrol edin (ONAY-GK-3).");
    }
  }

  const yalnizSayiKarar = model === "KATILAN" && ikinci && ayar.ikinciToplantiKurali === "NISAP_ARANMAZ" && ayar.ikinciToplantiOlcut === "YALNIZ_SAYI" && g.nisapTuru === "BASIT";
  const gecti = sayi.saglandi && (yalnizSayiKarar || pay.saglandi);
  return {
    ...baz, uygulananModel: model, sayi, pay, gecti, sonuc: sonuc(gecti), modeller, uyarilar,
    aciklama:
      `${metin}: sayı ${sayi.deger}/${sayi.taban} (gereken ≥ ${sayi.gereken}) ${sayi.saglandi ? "sağlandı" : "sağlanmadı"}; ` +
      `arsa payı ${pay.deger}/${pay.taban} (gereken ≥ ${pay.gereken}) ${pay.saglandi ? "sağlandı" : "sağlanmadı"}. ` +
      `${gecti ? "KABUL." : "KABUL EDİLMEDİ."} ${DOGRULANMADI}`,
  };
}
