// Kalevar Demo Sitesi — TAMAMEN SAHTE demo veri üretici.
// Sabit tohum (SEED) ile her çalıştırmada aynı çıktı üretilir.
// Çalıştırma: pnpm exec tsx scripts/demo-veri-uret.ts
// Ödeme tutarları (gecikme tazminatı dahil) packages/hesap motoruyla hesaplanır.
// Gerçek kişi, TCKN, IBAN, adres ve telefon KULLANILMAZ.

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bakiyeHesapla, DEMO_BUGUN } from '../packages/hesap/src/index';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../demo-dosyalar/demo-veri');
const SEED = 20261128;
const TODAY = DEMO_BUGUN;
const WIN_START = '2026-09-01';
const DONEMLER = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
const SITE_ID = 'kalevar-demo';
const PAYDA = 12000;
const AIDAT_TOPLAM = 7200000; // kuruş / ay (72.000,00 TL)
const AIDAT_BIRIM = AIDAT_TOPLAM / PAYDA; // 600 kuruş / pay (tam sayı)
const YAKIT_HAVUZ = 4800000; // kuruş (48.000,00 TL, kış sezonu)
const DEMIRBAS = 25000; // kuruş / daire (250,00 TL), tek tahakkuk
const ACILIS_BAKIYE = 41235080; // kuruş, 01.09.2026

// ---------- Yardımcılar ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED);
const ri = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pad = (n, w) => String(n).padStart(w, '0');
function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const ddmmyyyy = (iso) => { const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; };
const asc = (s) => s.replace(/[çÇğĞıİöÖşŞüÜ]/g, (c) => ({ ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U' })[c]);
const fmtTL = (k) => { const a = Math.abs(k); return `${k < 0 ? '-' : ''}${Math.floor(a / 100)},${pad(a % 100, 2)}`; };
const AYLAR = { '01': 'OCAK', '02': 'SUBAT', '03': 'MART', '04': 'NISAN', '05': 'MAYIS', '06': 'HAZIRAN', '07': 'TEMMUZ', '08': 'AGUSTOS', '09': 'EYLUL', '10': 'EKIM', '11': 'KASIM', '12': 'ARALIK' };
const ayAd = (donem) => AYLAR[donem.slice(5, 7)];
const inWin = (iso) => iso >= WIN_START && iso <= TODAY;

// Largest-remainder: toplamı tam tutan tam sayı dağıtımı
function lrDistribute(total, weights) {
  const W = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (total * w) / W);
  const fl = raw.map(Math.floor);
  let rem = total - fl.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]);
  for (let k = 0; k < rem; k++) fl[order[k][1]]++;
  return fl;
}

// ---------- 1) Site ve daireler ----------
const BLOKLAR = ['A', 'B', 'C'];
const daireler = [];
for (const b of BLOKLAR) {
  const tipler = shuffle([...Array(5).fill('1+1'), ...Array(7).fill('2+1'), ...Array(4).fill('3+1')]);
  for (let n = 1; n <= 16; n++) {
    const tip = tipler[n - 1];
    const m2 = tip === '1+1' ? ri(62, 72) : tip === '2+1' ? ri(88, 108) : ri(128, 158);
    daireler.push({ id: `${b}-${n}`, blok: b, no: n, kat: Math.floor((n - 1) / 4) + 1, tip, m2 });
  }
}
const payDagitim = lrDistribute(PAYDA, daireler.map((d) => d.m2));
const yakitDagitim = lrDistribute(YAKIT_HAVUZ, daireler.map((d) => d.m2));
daireler.forEach((d, i) => { d.pay = payDagitim[i]; d.yakitPayi = yakitDagitim[i]; });
const daireById = Object.fromEntries(daireler.map((d) => [d.id, d]));

// ---------- 2) Özel senaryo kümeleri ----------
// Bilerek borçlu daireler (5): B blokta 4 daire 3+ ay borçlu, A-12 aidat+yakıt+demirbaş borçlu.
const BORCLU = new Set(['B-3', 'B-7', 'B-11', 'B-14', 'A-12']);
const digerler = shuffle(daireler.filter((d) => !BORCLU.has(d.id)).map((d) => d.id));
const ORTAK = digerler.slice(0, 2); // paylı mülkiyet (2 daire, 2 malik)
const KIRACI = digerler.slice(2, 14); // 12 kiracılı daire
const GEC = digerler.slice(14, 21); // 7 daire 1-3 ay geç öder
const KISMI = digerler.slice(21, 25); // 4 daire Ekim aidatını kısmi öder

function explicitOdendi(did, t) {
  if (did === 'B-3') return false; // aidat, yakıt, demirbaş: hiç ödemiyor
  if (did === 'B-7') {
    if (t.kalemKod === 'AIDAT' && ['2026-07', '2026-08', '2026-09', '2026-10'].includes(t.donem)) return false;
    if (t.kalemKod === 'AIDAT' && t.donem === '2026-11') return 'kismi';
    return true;
  }
  if (did === 'B-11') return !(t.kalemKod === 'AIDAT' && ['2026-08', '2026-09', '2026-10'].includes(t.donem));
  if (did === 'B-14') return !(t.kalemKod === 'AIDAT' && ['2026-09', '2026-10', '2026-11'].includes(t.donem));
  if (did === 'A-12') {
    if (t.kalemKod === 'AIDAT' && ['2026-10', '2026-11'].includes(t.donem)) return false;
    if (t.kalemKod === 'YAKIT' || t.kalemKod === 'DEMIRBAS') return false;
    return true;
  }
  return true;
}

// ---------- 3) Kişiler (sahte) ----------
const K_AD = ['Ayşe', 'Fatma', 'Zeynep', 'Elif', 'Merve', 'Ebru', 'Gül', 'Selin', 'Derya', 'Nurcan', 'Hatice', 'Sevim', 'Aylin', 'Özlem', 'Pınar', 'Tuğba', 'Seda', 'Rabia'];
const E_AD = ['Mehmet', 'Ahmet', 'Mustafa', 'Hüseyin', 'Emre', 'Kadir', 'Serkan', 'Oğuz', 'Cem', 'Tolga', 'Murat', 'Haluk', 'Volkan', 'Rıza', 'Selçuk', 'Barış', 'Kemal', 'Engin', 'Orhan'];
// "Yalkın" soyadı yalnızca C-6 malikine atanır (belirsiz ekstre satırı için)
const SOYAD = ['Kaleli', 'Tarhanlı', 'Ateşoğlu', 'Bozkurt', 'Demirkan', 'Sarıgül', 'Erdoğmuş', 'Kocabaş', 'Akgül', 'Mutlu', 'Çelebi', 'Özgüven', 'Taşkent', 'Armağan', 'Durgun', 'Güneşli', 'Pamukçu', 'Sönmez', 'Karaca', 'Arslanbek', 'Ünal', 'Coşkun', 'Eroğlu', 'Hasırcı'];
const kullanilan = new Set(['Ahmet Yalkın']);
function yeniAd() {
  for (;;) {
    const female = rnd() < 0.5;
    const ad = pick(female ? K_AD : E_AD);
    const soyad = pick(SOYAD);
    const k = `${ad} ${soyad}`;
    if (!kullanilan.has(k)) { kullanilan.add(k); return { ad, soyad }; }
  }
}
const kisiler = [];
let kNo = 0;
for (const d of daireler) {
  const kiracili = KIRACI.includes(d.id);
  const ortakli = ORTAK.includes(d.id);
  const { ad, soyad } = yeniAd();
  kisiler.push({ id: `K-${pad(++kNo, 3)}`, ad, soyad, rol: 'malik', daireId: d.id, oturuyor: !kiracili, ortakMalik: ortakli, ortakOran: ortakli ? '1/2' : null });
  if (ortakli) {
    const o = yeniAd();
    kisiler.push({ id: `K-${pad(++kNo, 3)}`, ad: o.ad, soyad: o.soyad, rol: 'malik', daireId: d.id, oturuyor: true, ortakMalik: true, ortakOran: '1/2' });
  }
  if (kiracili) {
    const k = yeniAd();
    kisiler.push({ id: `K-${pad(++kNo, 3)}`, ad: k.ad, soyad: k.soyad, rol: 'kiracı', daireId: d.id, oturuyor: true, ortakMalik: false, ortakOran: null });
  }
}
// C-6 malikine belirsiz ekstre örneği için sabit ad (AHMET Y.)
const c6 = kisiler.find((k) => k.daireId === 'C-6' && k.rol === 'malik');
c6.ad = 'Ahmet';
c6.soyad = 'Yalkın';
kisiler.forEach((k, i) => {
  k.telefon = `0555 000 00 ${pad(i + 1, 2)}`;
  k.eposta = `kisi${pad(i + 1, 2)}@ornek.test`;
  k.sahte = true;
});
const malikOf = {};
for (const k of kisiler) if (k.rol === 'malik' && !malikOf[k.daireId]) malikOf[k.daireId] = k;

// ---------- 4) Tahakkuklar ----------
const tahakkuklar = [];
let tSeq = 0;
const addT = (daireId, kalemKod, kalemAd, donem, vade, tutar) =>
  tahakkuklar.push({ id: `TH-${pad(++tSeq, 4)}`, daireId, kalemKod, kalemAd, donem, vade, tutar });
for (const d of daireler) for (const dn of DONEMLER) addT(d.id, 'AIDAT', 'Aidat', dn, `${dn}-05`, d.pay * AIDAT_BIRIM);
for (const d of daireler) addT(d.id, 'YAKIT', 'Yakıt (kış sezonu)', '2026-11', '2026-11-15', d.yakitPayi);
for (const d of daireler) addT(d.id, 'DEMIRBAS', 'Demirbaş', '2026-09', '2026-09-30', DEMIRBAS);
const thOf = (did) => tahakkuklar.filter((t) => t.daireId === did);

// ---------- 5) Ödemeler ----------
const odemeler = [];
// Motor: site ayarı varsayılanları (SiteAyar: GUN_BAZLI, 0.05, 30, ESKI_BORC_ONCE, TAZMINAT_ONCE)
const AYAR = { gecikmeYontemi: 'GUN_BAZLI', gecikmeOraniAylik: '0.05', gecikmeBolen: 30, mahsupSirasi: 'ESKI_BORC_ONCE', tazminatSirasi: 'TAZMINAT_ONCE', kalemSirasi: 'AIDAT,YAKIT,DEMIRBAS,ELEKTRIK,SU,DOGALGAZ,DIGER' } as any;
const borcOf = (ths) => ths.map((t) => ({ id: t.id, kalem: t.kalemKod, anaparaKurus: t.tutar, vade: t.vade }));
const motor = (ths, od, tarih) => bakiyeHesapla(borcOf(ths), od.map((o) => ({ tarih: o.tarih, tutarKurus: o.tutar })), tarih, AYAR);
function addOdeme(daireId, tarih, tutar) {
  const yontem = rnd() < 0.08 ? 'nakit' : rnd() < 0.5 ? 'havale' : 'eft';
  odemeler.push({ daireId, tarih, tutar, yontem, mahsup: [] });
}
// Daire içinde kronolojik: mahsup dağılımını motorun ürettiği sıradan al
function mahsupDoldur(ths, did) {
  const od = odemeler.filter((o) => o.daireId === did);
  // motor ödemeleri (tarih, giriş sırası) ile işler; od zaten bu sırada eklendi
  const sirali = od.map((o, k) => ({ o, k })).sort((x, y) => (x.o.tarih < y.o.tarih ? -1 : x.o.tarih > y.o.tarih ? 1 : x.k - y.k)).map((x) => x.o);
  let onceki = 0;
  for (let k = 1; k <= sirali.length; k++) {
    const rk = motor(ths, sirali.slice(0, k), TODAY);
    sirali[k - 1].mahsup = rk.mahsuplar.slice(onceki).map((m) => ({ tahakkukId: m.borcId, tur: m.tur, tutar: m.tutarKurus }));
    onceki = rk.mahsuplar.length;
  }
}
for (const d of daireler) {
  const ths = thOf(d.id);
  if (GEC.includes(d.id)) {
    // Geç ödeyen: tahakkuk vadesinden 20-85 gün sonra, o güne kadar en az 20 gün gecikmiş TÜM borcu
    // gecikme tazminatı dahil kapatır (daha yeni borçlar açık kalır) (tutar motorla hesaplanır); bugünden sonrası açık kalır.
    const gunler = [...new Set(ths.map((t) => addDays(t.vade, ri(20, 85))))].filter((g) => g <= TODAY).sort();
    for (const tarih of gunler) {
      const onceki = odemeler.filter((o) => o.daireId === d.id);
      const r = motor(ths, onceki, tarih);
      const tutar = r.borclar.filter((b) => b.vade <= addDays(tarih, -20)).reduce((s, b) => s + b.toplamKurus, 0);
      if (tutar > 0) addOdeme(d.id, tarih, tutar);
    }
    mahsupDoldur(ths, d.id);
    continue;
  }
  const explicit = BORCLU.has(d.id);
  for (const dn of DONEMLER) {
    const grp = ths.filter((t) => t.donem === dn);
    let tutar = 0;
    for (const t of grp) {
      let a = t.tutar;
      if (explicit) {
        const r = explicitOdendi(d.id, t);
        if (r === false) continue;
        if (r === 'kismi') a = 50000; // 500,00 TL kısmi
      } else if (KISMI.includes(d.id) && dn === '2026-10' && t.kalemKod === 'AIDAT') {
        a = Math.floor((t.tutar * 0.6) / 100) * 100; // %60 kısmi; kalan açık
      }
      tutar += a;
    }
    if (!tutar) continue;
    const aidat = grp.find((t) => t.kalemKod === 'AIDAT');
    // Düzenli ödeyen: vade günü veya öncesi (0-4 gün önce; borçlular 0-6 gün önce) => tazminat 0
    const tarih = addDays(aidat.vade, -(explicit ? ri(0, 6) : ri(0, 4)));
    if (tarih > TODAY) continue;
    // Eski açık borcun o güne kadar işlemiş tazminatı (motor tazminatı önce mahsup eder): tutara eklenir,
    // böylece amaçlanan anapara ödenmiş sayılır; borçlu dairelerin açık anaparası kasıtlı senaryodan sapmaz.
    const tazOnce = motor(ths, odemeler.filter((o) => o.daireId === d.id), tarih).tazminatKalanToplamKurus;
    addOdeme(d.id, tarih, tutar + tazOnce); // tek transfer, aynı dönemin kalemleri birlikte
  }
  mahsupDoldur(ths, d.id);
}
odemeler.sort((a, b) => a.tarih.localeCompare(b.tarih) || a.daireId.localeCompare(b.daireId));
odemeler.forEach((o, i) => { o.id = `OD-${pad(i + 1, 4)}`; });

// ---------- 6) Yükümlülükler ----------
const YK = [
  { id: 'YK-01', ad: 'Asansör bakımı', tur: 'bakim', periyot: 'aylik', vadeGun: 15, tutarSabit: 480000, tedarikci: 'DEMO ASANSOR BAKIM LTD.', ekstre: 'DEMO ASANSOR BAKIM LTD. FATURA' },
  { id: 'YK-02', ad: 'Jeneratör bakımı', tur: 'bakim', periyot: 'aylik', vadeGun: 15, tutarSabit: 320000, tedarikci: 'DEMO JENERATOR SERVIS', ekstre: 'DEMO JENERATOR SERVIS BAKIM' },
  { id: 'YK-03', ad: 'Hidrofor bakımı', tur: 'bakim', periyot: '6ay', vadeGun: 15, tutarSabit: 245000, tedarikci: 'DEMO HIDROFOR SERVIS', ekstre: 'DEMO HIDROFOR SERVIS' },
  { id: 'YK-04', ad: 'Kazan bakımı (yaz ve kış)', tur: 'bakim', periyot: 'yaz-kis', vadeGun: 15, tutarSabit: 600000, tedarikci: 'DEMO KAZAN SERVIS', ekstre: 'DEMO KAZAN SERVIS BAKIM' },
  { id: 'YK-05', ad: 'Personel maaşı (2 görevli)', tur: 'maas', periyot: 'aylik', vadeGun: 25, tutarSabit: 5600000, tedarikci: 'Görevliler (sahte)', ekstre: 'PERSONEL MAAS ODEMESI (2 GOREVLI)' },
  { id: 'YK-06', ad: 'Elektrik faturası (ortak alan)', tur: 'fatura', periyot: 'aylik', vadeGun: 20, tutarAralik: [900000, 1300000], tedarikci: 'DEMO ELEKTRIK A.S.', ekstre: 'DEMO ELEKTRIK A.S. FATURA' },
  { id: 'YK-07', ad: 'Su faturası', tur: 'fatura', periyot: 'aylik', vadeGun: 20, tutarAralik: [380000, 450000], tedarikci: 'DEMO SU IDARESI', ekstre: 'DEMO SU IDARESI FATURA' },
  { id: 'YK-08', ad: 'Doğalgaz faturası', tur: 'fatura', periyot: 'aylik', vadeGun: 20, tutarAralik: [750000, 1200000], tedarikci: 'DEMO DOGALGAZ A.S.', ekstre: 'DEMO DOGALGAZ A.S. FATURA' },
  { id: 'YK-09', ad: 'Temizlik hizmeti (sözleşme)', tur: 'hizmet', periyot: 'aylik', vadeGun: 5, tutarSabit: 1800000, tedarikci: 'DEMO TEMIZLIK LTD.', ekstre: 'DEMO TEMIZLIK HIZMETI' },
];
// Kasıtlı eksikler (28.11.2026 itibarıyla Kasım yapılmadı)
const EKSIK = new Set(['YK-01|2026-11', 'YK-02|2026-11', 'YK-03|2026-11', 'YK-07|2026-11']);
const olaylar = [];
let oSeq = 0;
for (const y of YK) {
  const donemListe = y.periyot === '6ay' ? ['2026-05', '2026-11'] : y.periyot === 'yaz-kis' ? ['2026-06', '2026-11'] : DONEMLER;
  for (const dn of donemListe) {
    const vade = `${dn}-${pad(y.vadeGun, 2)}`;
    const eksik = EKSIK.has(`${y.id}|${dn}`);
    const tutar = y.tutarSabit ?? ri(Math.round(y.tutarAralik[0] / 100), Math.round(y.tutarAralik[1] / 100)) * 100;
    olaylar.push({
      id: `YO-${pad(++oSeq, 3)}`,
      yukumlulukId: y.id,
      donem: dn,
      vade,
      durum: eksik ? 'yapilmadi' : 'yapildi',
      tamamlanmaTarihi: eksik ? null : addDays(vade, ri(-6, 2)),
      tutar,
    });
  }
}

// ---------- 7) Banka ekstresi (01.09.2026 - 28.11.2026, 200 satır) ----------
function bankAciklama(d, malik, ayAdi) {
  const r = rnd();
  const kod = `${d.blok}${d.no}`;
  const kodTire = `${d.blok}-${d.no}`;
  const adSoyad = `${malik.ad} ${malik.soyad}`;
  if (r < 0.5) {
    const v = ri(0, 2);
    const text = v === 0 ? `${kod} ${ayAdi} AIDAT` : v === 1 ? `${kodTire} AIDAT ODEME` : `AIDAT ${kodTire} ${ayAdi}`;
    return { text, lo: 0.93, hi: 0.99, neden: 'Açıklamada daire kodu ve ay var; tutar aidatla uyumlu' };
  }
  if (r < 0.7) {
    const text = rnd() < 0.5 ? asc(adSoyad).toUpperCase() + ' AIDAT' : asc(adSoyad).toLowerCase() + ' aidat';
    return { text, lo: 0.6, hi: 0.8, neden: 'Açıklamada ad-soyad var, daire kodu yok; tutar destekliyor' };
  }
  if (r < 0.8) {
    const text = rnd() < 0.5 ? `${ayAdi} AIDTA ${kod}` : `ODMEE ${kodTire}`;
    return { text, lo: 0.65, hi: 0.85, neden: 'Daire kodu var ama yazım hatalı' };
  }
  if (r < 0.9) {
    return { text: `${asc(malik.ad).toUpperCase()} ${asc(malik.soyad)[0]}. ODEME`, lo: 0.3, hi: 0.5, neden: 'Yalnızca ad ve soyad baş harfi; aday birden fazla olabilir' };
  }
  if (r < 0.95) {
    return { text: `EFT ${ri(100000, 999999)} GONDEREN`, lo: 0.2, hi: 0.4, neden: 'Referans numarası dışında bilgi yok' };
  }
  const other = pick(daireler.filter((x) => x.id !== d.id));
  return { text: `${other.blok}-${other.no} ODEME`, lo: 0.4, hi: 0.55, neden: 'Açıklamadaki daire kodu ile tutar/malik uyuşmuyor' };
}

const rows = [];
const addRow = (iso, desc, kurus, meta) => rows.push({ iso, desc, kurus, ...meta });
const giris = odemeler.filter((o) => o.yontem !== 'nakit' && inWin(o.tarih));
let ahmetYazildi = false;
for (const o of giris) {
  const d = daireById[o.daireId];
  const malik = malikOf[o.daireId];
  const ilkDonem = tahakkuklar.find((t) => t.id === o.mahsup[0].tahakkukId).donem;
  let a;
  if (o.daireId === 'C-6' && !ahmetYazildi) {
    a = { text: 'AHMET Y. ODEME', lo: 0.3, hi: 0.4, neden: 'Ad ve soyad baş harfi; aynı ada sahip birden fazla malik olabilir' };
    ahmetYazildi = true;
  } else {
    a = bankAciklama(d, malik, ayAd(ilkDonem));
  }
  const g = Math.round((a.lo + (a.hi - a.lo) * rnd()) * 100) / 100;
  const kategori = g >= 0.9 ? 'yuksek' : g >= 0.6 ? 'orta' : 'dusuk';
  addRow(o.tarih, asc(a.text), o.tutar, { kind: 'aidat', odemeId: o.id, beklenenDaireId: d.id, guven: g, kategori, neden: a.neden });
}
if (!ahmetYazildi) throw new Error('C-6 için belirsiz satır yazılamadı');

const giderOlaylari = olaylar.filter((z) => z.durum === 'yapildi' && inWin(z.tamamlanmaTarihi));
for (const z of giderOlaylari) {
  const y = YK.find((x) => x.id === z.yukumlulukId);
  addRow(z.tamamlanmaTarihi, y.ekstre, -z.tutar, { kind: 'gider', odemeId: null, beklenenDaireId: null, guven: 1, kategori: 'gider', neden: 'Gider ödemesi (tedarikçi)' });
}
const BILINMEYEN_SAYI = 6;
for (let i = 0; i < BILINMEYEN_SAYI; i++) {
  const iso = addDays(WIN_START, ri(0, 88));
  const text = rnd() < 0.5 ? `EFT GELEN ${ri(100000, 999999)}` : `HAVALE ${ri(10000, 99999)} GELEN`;
  addRow(iso, text, ri(500, 2500) * 100, { kind: 'bilinmeyen', odemeId: null, beklenenDaireId: null, guven: 0.1, kategori: 'bilinmeyen', neden: 'Gönderen tanımlanamadı; daire eşleşmesi yok' });
}
for (const iso of ['2026-09-30', '2026-10-31', TODAY]) {
  addRow(iso, 'HESAP FAIZ GELIRI', ri(15000, 35000), { kind: 'faiz', odemeId: null, beklenenDaireId: null, guven: 1, kategori: 'faiz', neden: 'Hesap faiz geliri' });
}
const P = giris.length;
const E = 200 - rows.length;
if (E < 0 || E > P) throw new Error(`Masraf satırı sayısı uygun değil: E=${E}, P=${P}`);
const masrafAdaylari = shuffle(rows.filter((r) => r.kind === 'aidat' || r.kind === 'bilinmeyen').map((r) => r)).slice(0, E);
for (const r of masrafAdaylari) {
  addRow(r.iso, 'EFT MASRAFI', -pick([275, 350, 410]), { kind: 'masraf', odemeId: null, beklenenDaireId: null, guven: 1, kategori: 'masraf', neden: 'Banka işlem masrafı' });
}
if (rows.length !== 200) throw new Error(`Ekstre satır sayısı ${rows.length}`);
rows.sort((a, b) => a.iso.localeCompare(b.iso)); // stabil sıralama
let bakiye = ACILIS_BAKIYE;
for (const r of rows) { bakiye += r.kurus; r.bakiye = bakiye; }

// ---------- 8) Doğrulamalar ----------
const hatalar = [];
const esit = (a, b, m) => { if (a !== b) hatalar.push(`${m}: ${a} != ${b}`); };
esit(daireler.length, 48, 'daire sayısı');
for (const b of BLOKLAR) esit(daireler.filter((d) => d.blok === b).length, 16, `${b} blok daire`);
esit(daireler.reduce((s, d) => s + d.pay, 0), PAYDA, 'arsa payı toplamı');
esit(daireler.reduce((s, d) => s + d.yakitPayi, 0), YAKIT_HAVUZ, 'yakıt toplamı');
esit(tahakkuklar.filter((t) => t.kalemKod === 'AIDAT').reduce((s, t) => s + t.tutar, 0), AIDAT_TOPLAM * 6, 'aidat toplamı (6 ay)');
esit(rows.length, 200, 'ekstre satır');
for (const o of odemeler) esit(o.mahsup.reduce((s, m) => s + m.tutar, 0), o.tutar, `mahsup ${o.id}`);
const odenenMap = {};
for (const o of odemeler) for (const m of o.mahsup.filter((x) => x.tur === 'ANAPARA')) odenenMap[m.tahakkukId] = (odenenMap[m.tahakkukId] || 0) + m.tutar;
for (const t of tahakkuklar) if ((odenenMap[t.id] || 0) > t.tutar) hatalar.push(`fazla ödeme ${t.id}`);
const kisiMalik = kisiler.filter((k) => k.rol === 'malik').length;
const kisiKiracı = kisiler.filter((k) => k.rol === 'kiracı').length;
esit(new Set(kisiler.filter((k) => k.rol === 'malik').map((k) => k.daireId)).size, 48, 'malikli daire');
if (hatalar.length) throw new Error('Doğrulama hatası:\n' + hatalar.join('\n'));

// ---------- 9) Borç özeti ----------
const acik = {}; // daireId -> { toplam (anapara), donemler:Set, kalemler:Set, enEskiVade }
const thById = Object.fromEntries(tahakkuklar.map((t) => [t.id, t]));
for (const d of daireler) {
  const r = motor(thOf(d.id), odemeler.filter((o) => o.daireId === d.id), TODAY);
  for (const b of r.borclar) {
    if (b.anaparaKurus <= 0 || b.vade > TODAY) continue;
    const a = (acik[d.id] ||= { toplam: 0, donemler: new Set(), kalemler: new Set(), enEskiVade: b.vade });
    a.toplam += b.anaparaKurus;
    a.donemler.add(thById[b.id].donem);
    a.kalemler.add(b.kalem);
    if (b.vade < a.enEskiVade) a.enEskiVade = b.vade;
  }
}
const bSatirlar = [];
for (const d of daireler.filter((x) => x.blok === 'B')) {
  const r = motor(thOf(d.id), odemeler.filter((o) => o.daireId === d.id), TODAY);
  const ay = new Set(r.borclar.filter((b) => b.kalem === 'AIDAT' && b.anaparaKurus > 0 && b.vade <= TODAY).map((b) => thById[b.id].donem)).size;
  if (ay >= 3) bSatirlar.push(`| ${d.id} | ${ay} | ${fmtTL(r.anaparaToplamKurus)} | ${fmtTL(r.tazminatKalanToplamKurus)} | ${fmtTL(r.borcBakiyesiKurus)} |`);
}
const bTablo = () => ['| Daire | Borçlu ay (aidat) | Anapara (TL) | Gecikme tazminatı (TL) | Toplam (TL) |', '|---|---|---|---|---|', ...bSatirlar].join('\n');
const borclular = Object.keys(acik).sort();
const borcluListe = borclular.map((did) => ({
  daireId: did,
  malik: `${malikOf[did].ad} ${malikOf[did].soyad}`,
  acikTutarKurus: acik[did].toplam,
  acikDonemSayisi: acik[did].donemler.size,
  kalemler: [...acik[did].kalemler].sort(),
  enEskiVade: acik[did].enEskiVade,
}));
const uc = borcluListe.filter((b) => b.acikDonemSayisi >= 3).map((b) => b.daireId);
const bBlok3 = uc.filter((x) => x.startsWith('B-')).length;
const ucluKalem = borcluListe.filter((b) => ['AIDAT', 'YAKIT', 'DEMIRBAS'].every((k) => b.kalemler.includes(k))).map((b) => b.daireId);
if (bBlok3 < 4) throw new Error(`B blokta 3+ ay borçlu daire sayısı ${bBlok3} < 4`);
if (ucluKalem.length < 1) throw new Error('aidat+yakıt+demirbaş borçlu daire yok');

// ---------- 10) Yazım ----------
const siteJson = {
  siteId: SITE_ID,
  ad: 'Kalevar Demo Sitesi',
  sahte: true,
  uyari: 'TÜM VERİ SAHTEDİR',
  adres: 'Demo Mahallesi, Örnek Sokak No: 1 (sahte adres)',
  referansTarih: TODAY,
  bloklar: BLOKLAR.map((b) => ({ kod: b, ad: `${b} Blok`, bagimsizBolumSayisi: 16 })),
  arsaPayi: { payda: PAYDA, toplamPay: PAYDA, aciklama: 'Her dairenin payı m² ile orantılı; pay toplamı payda ile eşittir.' },
  aidat: { aylikToplamKurus: AIDAT_TOPLAM, payBirimKurus: AIDAT_BIRIM, aciklama: 'aidat tutarı = pay x payBirimKurus (kuruş, tam sayı)' },
  yakitKisHavuzKurus: YAKIT_HAVUZ,
  demirbasDaireBasiKurus: DEMIRBAS,
  daireler: daireler.map((d) => ({
    id: d.id,
    blok: d.blok,
    no: d.no,
    kat: d.kat,
    tip: d.tip,
    m2: d.m2,
    arsaPayi: { pay: d.pay, payda: PAYDA },
  })),
};
const kisilerJson = { siteId: SITE_ID, sahte: true, uyari: 'TÜM VERİ SAHTEDİR', kisiler };
const tahakkukJson = {
  siteId: SITE_ID,
  referansTarih: TODAY,
  para: 'kuruş (tam sayı)',
  tahakkuklar,
};
const odemeJson = { siteId: SITE_ID, para: 'kuruş (tam sayı)', odemeler };
const yukJson = {
  siteId: SITE_ID,
  referansTarih: TODAY,
  yukumlulukler: YK.map(({ ekstre, ...rest }) => rest),
  olaylar,
  bugunYapilmayanlar: olaylar.filter((z) => z.durum === 'yapilmadi' && z.donem === '2026-11').map((z) => z.yukumlulukId),
};
const cevap = rows.map((r, i) => ({
  satir: i + 1,
  tarih: r.iso,
  tutarKurus: r.kurus,
  tur: r.kind,
  odemeId: r.odemeId,
  beklenenDaireId: r.beklenenDaireId,
  beklenenGuven: r.guven,
  kategori: r.kategori,
  neden: r.neden,
}));

const csv = ['tarih;aciklama;tutar;bakiye', ...rows.map((r) => `${ddmmyyyy(r.iso)};${r.desc};${fmtTL(r.kurus)};${fmtTL(r.bakiye)}`)].join('\n') + '\n';

const sayilar = {
  daire: daireler.length,
  malik: kisiMalik,
  kiraci: kisiKiracı,
  tahakkuk: tahakkuklar.length,
  odeme: odemeler.length,
  nakitOdeme: odemeler.filter((o) => o.yontem === 'nakit').length,
  ekstre: rows.length,
  ekstreGiris: P,
  ekstreGider: giderOlaylari.length,
  kapanisBakiye: rows[rows.length - 1].bakiye,
  borclu: borcluListe.length,
};

function borcTablo() {
  const satirlar = borcluListe.map((b) =>
    `| ${b.daireId} | ${b.malik} | ${fmtTL(b.acikTutarKurus)} TL | ${b.acikDonemSayisi} | ${b.kalemler.join(', ')} | ${ddmmyyyy(b.enEskiVade)} |`
  );
  return ['| Daire | Malik (sahte) | Açık anapara | Açık dönem | Kalemler | En eski vade |', '|---|---|---|---|---|---|', ...satirlar].join('\n');
}

const readme = `# Kalevar Demo Sitesi — Demo Veri Seti

> **TÜM VERİ SAHTEDİR.** İsimler, telefonlar, e-postalar, adresler ve tutarlar uydurmadır.
> Gerçek kişi, TCKN, IBAN ve gerçek adres YOKTUR. Telefonlar 0555 000 00 xx biçimindedir.
> E-posta alan adı: ornek.test. Tedarikçi adları "DEMO" ile başlar.

Referans tarih: **${ddmmyyyy(TODAY)}**. Üretici: \`scripts/demo-veri-uret.ts\` (sabit tohum ${SEED}; ödeme tutarları \`packages/hesap\` motoruyla, gecikme tazminatı dahil hesaplanır).
Yeniden üretmek için: \`pnpm exec tsx scripts/demo-veri-uret.ts\` sonra \`pnpm db:seed\`

## Dosyalar

| Dosya | İçerik | Kayıt |
|---|---|---|
| \`site.json\` | Site, 3 blok (A, B, C), 48 bağımsız bölüm, her dairede arsa payı (pay/payda, payda 12000, toplam pay 12000) | 48 daire |
| \`kisiler.json\` | ${kisiMalik} malik kaydı (48 daire, 2 daire paylı mülkiyet) + ${kisiKiracı} kiracı | ${kisiler.length} kayıt |
| \`tahakkuklar.json\` | Aidat (Haziran–Kasım 2026, 6 ay), yakıt (Kasım 2026, kış sezonu), demirbaş (Eylül 2026, daire başı tek tahakkuk) | ${tahakkuklar.length} kayıt |
| \`odemeler.json\` | Tahsilat hareketleri; her ödemenin \`mahsup\` listesi tahakkuklara dağılımı | ${odemeler.length} kayıt (${sayilar.nakitOdeme} nakit) |
| \`banka-ekstresi.csv\` | Banka ekstresi, 01.09.2026–28.11.2026, ayraç \`;\`, tutar ve bakiye "1500,00" biçiminde (kuruş ayraçlı, binlik ayraçsız) | 200 satır |
| \`banka-ekstresi-cevap.json\` | Ekstre için beklenen eşleşme (cevap anahtarı, QA ve eşleştirme testi için) | 200 kayıt |
| \`yukumlulukler.json\` | Yükümlülük tanımları ve 6 aylık olaylar (asansör, jeneratör, hidrofor, kazan, personel maaşı, elektrik, su, doğalgaz, temizlik) | ${YK.length} tanım, ${olaylar.length} olay |

## Para ve tarih biçimi
- Tüm JSON tutarları **kuruş cinsinden tam sayı** (ör. 150000 = 1.500,00 TL). Float kullanılmaz.
- Tarihler ISO biçimindedir (YYYY-MM-DD); CSV'de dd.mm.yyyy.
- Aidat = pay x 600 kuruş (tam sayı, yuvarlama gerekmez). Ortalama daire aidatı 1.500,00 TL.

## Özel senaryolar

**Borçlu daireler (bilerek):**
- B-3: Haziran–Kasım aidat hiç ödenmedi; Kasım yakıt ve Eylül demirbaş da açık.
- B-7: Temmuz–Ekim aidat açık; Kasım aidatın yalnızca 500,00 TL'si ödendi (kısmi).
- B-11: Ağustos–Ekim aidat açık (3 ay).
- B-14: Eylül–Kasım aidat açık (3 ay).
- A-12: Ekim ve Kasım aidat, Kasım yakıt ve Eylül demirbaş açık (aidat + yakıt + demirbaş borçlu).

**Geç ödeyenler:** ${GEC.length} daire (${GEC.join(', ')}) tahakkukları vadeden 20–85 gün sonra, ödeme gününe kadarki gecikme tazminatı dahil öder; ödeme günü bugünden sonraya düşen tahakkuklar açıktır.
**Kısmi ödeme:** ${KISMI.length} daire (${KISMI.join(', ')}) Ekim aidatının %60'ını öder, kalanı açıktır.
**Zamanında ödeyenler:** kalan daireler vade günü veya 0–4 gün öncesinde öder (tazminat 0, anapara kalıntısı yok).

**Belirsiz banka satırı:** C-6 malikinin adı Ahmet Yalkın'dır; ekstrede "AHMET Y. ODEME" olarak geçer (düşük güven).

**Eksik yükümlülükler (Kasım 2026, bugün itibarıyla yapılmadı, toplam ${EKSIK.size}):** asansör bakımı (YK-01), jeneratör bakımı (YK-02), hidrofor bakımı (6 aylık, YK-03), su faturası (YK-07).

**Kapsam dışı (bilinçli):** kiracı değişimi tarihçesi ve pasif malikler yok. Yakıt yalnızca Kasım 2026'da tahakkuk etti (pencere içindeki tek kış ayı). Demirbaş tek tahakkuk.

## Ekstre eşleştirme karışımı
Ekstredeki ${giris.length} gelir satırının kalitesi karışıktır (cevap anahtarında \`kategori\` alanı):
- Yüksek güven: "A12 KASIM AIDAT", "B-7 AIDAT ODEME" biçimleri
- Orta: ad-soyad ("ozlem kaleli aidat"), yazım hatalı ("EKIM AIDTA C5")
- Düşük: baş harf + soyad ("AHMET Y. ODEME"), referans no ("EFT 412345 GONDEREN"), yanlış daire kodu
- Gider satırları (elektrik, doğalgaz, maaş, bakım), işlem masrafları ("EFT MASRAFI"), faiz, tanımlanamayan gelenler

## Borç özeti (${ddmmyyyy(TODAY)} itibarıyla, vadesi geçmiş açık anapara)
Vadesi geçmiş anapara borcu olan daire sayısı: **${borcluListe.length}** (prisma/kontrol.ts bu sayıyı ve listeyi veritabanıyla karşılaştırır).

${borcTablo()}

### B blok, 3+ ay aidat borçlu daireler (hesap motoru)
${bTablo()}

**Kontroller:**
- B blokta 3+ ay borçlu daire: ${uc.filter((x) => x.startsWith('B-')).join(', ')} (${bBlok3} adet)
- Aidat + yakıt + demirbaş borçlu daire: ${ucluKalem.join(', ')}

## Doğrulama (üretici script çalışırken otomatik kontrol eder)
- 48 daire (A, B, C; her blokta 16); arsa payı toplamı 12000 = payda
- Yakıt dağıtımı toplamı 4.800.000 kuruş; aidat toplamı 6 ay x 7.200.000 kuruş
- Her ödemenin mahsup toplamı = ödeme tutarı; hiçbir tahakkuk fazla ödenmez
- Ekstre tam 200 satır; bakiye satır satır tutarlı (açılış ${fmtTL(ACILIS_BAKIYE)}, kapanış ${fmtTL(sayilar.kapanisBakiye)} TL)

## Bilinen sınırlar
- Ekstre yalnızca gelen havaleleri ve giderleri içerir; nakit ödemeler ekstrede yoktur.
- Yakıt ve demirbaş dışındaki kalemler yoktur (sözleşme, sigorta, peyzaj tanımlı değil).
- Eksik listesinde gösterilen "yapılmadı" olayları bu tarih için kasıtlıdır.
`;

writeFileSync(join(OUT, 'site.json'), JSON.stringify(siteJson, null, 2) + '\n', 'utf8');
writeFileSync(join(OUT, 'kisiler.json'), JSON.stringify(kisilerJson, null, 2) + '\n', 'utf8');
writeFileSync(join(OUT, 'tahakkuklar.json'), JSON.stringify(tahakkukJson, null, 2) + '\n', 'utf8');
writeFileSync(join(OUT, 'odemeler.json'), JSON.stringify(odemeJson, null, 2) + '\n', 'utf8');
writeFileSync(join(OUT, 'banka-ekstresi.csv'), csv, 'utf8');
writeFileSync(join(OUT, 'banka-ekstresi-cevap.json'), JSON.stringify({ siteId: SITE_ID, uyari: 'TÜM VERİ SAHTEDİR', satirlar: cevap }, null, 2) + '\n', 'utf8');
writeFileSync(join(OUT, 'yukumlulukler.json'), JSON.stringify(yukJson, null, 2) + '\n', 'utf8');
writeFileSync(join(OUT, 'README.md'), readme, 'utf8');

console.log(JSON.stringify({ ...sayilar, borcluDaireler: borclular, bBlokUcAy: uc.filter((x) => x.startsWith('B-')), ucluKalem }, null, 2));
