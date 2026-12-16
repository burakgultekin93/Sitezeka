import { bakiyeHesapla, tahsilatOrani, type BakiyeSonuc } from "@sitezeka/hesap";
import { eksikListesi } from "@sitezeka/takvim";
import { dogalSira, donemAdi, daireKoduNormalize, oncekiDonem, tarihTR, tl } from "./bicim.js";
import type { AracSonucu, AsistanVeri, DaireKaydi, Taslak, Ton } from "./tipler.js";

export interface DaireBorc {
  daire: string;
  blok: string;
  malik: string;
  /** Vadesi gelmiş, anapara kalanı > 0 olan AIDAT borcu sayısı */
  borcluAy: number;
  anaparaKurus: number;
  tazminatKurus: number;
  toplamKurus: number;
  enEskiVade: string | null;
  kalemler: Array<{ kalem: string; toplamKurus: number; anaparaKurus: number; tazminatKurus: number }>;
}

/** Her daire için hesap motoru (bakiyeHesapla). Rakamların TEK kaynağı. */
export function daireBorclari(veri: AsistanVeri): DaireBorc[] {
  return veri.daireler.map((d) => {
    const borclar = veri.tahakkuklar
      .filter((t) => t.daire === d.kod)
      .map((t) => ({ id: t.id, kalem: t.kalem, anaparaKurus: t.tutarKurus, vade: t.vade, sorumlu: t.sorumlu }));
    const odemeler = veri.odemeler.filter((o) => o.daire === d.kod).map((o) => ({ tarih: o.tarih, tutarKurus: o.tutarKurus, kapsam: o.kapsam }));
    const r: BakiyeSonuc = bakiyeHesapla(borclar, odemeler, veri.bugun, veri.ayar ?? {});
    const acik = r.borclar.filter((b) => b.toplamKurus > 0);
    const vadeler = acik.map((b) => b.vade).sort();
    return {
      daire: d.kod,
      blok: d.blok,
      malik: d.malikAd ?? "-",
      borcluAy: r.borclar.filter((b) => b.kalem === "AIDAT" && b.anaparaKurus > 0 && b.vade <= veri.bugun).length,
      anaparaKurus: r.anaparaToplamKurus,
      tazminatKurus: r.tazminatKalanToplamKurus,
      toplamKurus: r.borcBakiyesiKurus,
      enEskiVade: vadeler[0] ?? null,
      kalemler: Object.entries(r.kalemBakiyeleri).filter(([, v]) => v.toplamKurus > 0).map(([kalem, v]) => ({ kalem, toplamKurus: v.toplamKurus, anaparaKurus: v.anaparaKurus, tazminatKurus: v.tazminatKurus })),
    };
  });
}

const KALEM_AD: Record<string, string> = { AIDAT: "Aidat", YAKIT: "Yakıt", DEMIRBAS: "Demirbaş", ELEKTRIK: "Elektrik", SU: "Su", DOGALGAZ: "Doğalgaz", DIGER: "Diğer" };
const kalemAd = (k: string) => KALEM_AD[k] ?? k;

export interface BorcluGirdi { blok?: string; minAy?: number; minTutarKurus?: number; enCok?: number }

export function borcluDaireler(veri: AsistanVeri, girdi: BorcluGirdi = {}): AracSonucu {
  const blok = girdi.blok?.toUpperCase();
  const minAy = girdi.minAy ?? 0;
  const minTutar = girdi.minTutarKurus ?? 0;
  let liste = daireBorclari(veri).filter(
    (b) => b.toplamKurus > 0 && (!blok || b.blok === blok) && b.borcluAy >= minAy && b.toplamKurus >= minTutar,
  );
  liste = girdi.enCok
    ? liste.sort((a, b) => b.toplamKurus - a.toplamKurus || dogalSira(a.daire, b.daire)).slice(0, girdi.enCok)
    : liste.sort((a, b) => dogalSira(a.daire, b.daire));
  const parcalar = [blok ? `${blok} blok` : "tüm bloklar"];
  if (minAy > 0) parcalar.push(`en az ${minAy} aylık açık aidat borcu`);
  if (minTutar > 0) parcalar.push(`borç ≥ ${tl(minTutar)}`);
  if (girdi.enCok) parcalar.push(`borcu en yüksek ${girdi.enCok} daire`);
  const filtre = `Sorguladım: ${parcalar.join(", ")}. Tutarlar hesap motorundan (${tarihTR(veri.bugun)}, gecikme tazminatı dahil).`;
  const topla = (f: (b: DaireBorc) => number) => liste.reduce((s, b) => s + f(b), 0);
  return {
    arac: "borclu_daireler",
    girdi: { ...girdi },
    ozet: `${liste.length} daire bulundu, toplam ${tl(topla((b) => b.toplamKurus))}.`,
    filtre,
    veri: liste,
    llmVeri: liste.map(({ malik: _m, ...r }) => r),
    tablo: {
      basliklar: ["Daire", "Malik", "Borçlu ay", "Anapara", "Gecikme tazminatı", "Toplam", "En eski vade"],
      satirlar: liste.map((b) => [b.daire, b.malik, String(b.borcluAy), tl(b.anaparaKurus), tl(b.tazminatKurus), tl(b.toplamKurus), b.enEskiVade ? tarihTR(b.enEskiVade) : "-"]),
      toplam: ["Toplam", "", "", tl(topla((b) => b.anaparaKurus)), tl(topla((b) => b.tazminatKurus)), tl(topla((b) => b.toplamKurus)), ""],
    },
    daireKodlari: liste.map((b) => b.daire),
    kaynak: "hesap",
  };
}

export function daireOzeti(veri: AsistanVeri, girdi: { daire: string }): AracSonucu {
  const kod = daireKoduNormalize(girdi.daire) ?? girdi.daire;
  const b = daireBorclari(veri).find((x) => x.daire === kod);
  if (!b) {
    return { arac: "daire_ozeti", girdi: { daire: kod }, ozet: `${kod} kodlu daire bulunamadı.`, filtre: `Daire: ${kod}`, veri: null, llmVeri: null, kaynak: "hesap" };
  }
  const { malik: _m, ...llm } = b;
  return {
    arac: "daire_ozeti",
    girdi: { daire: kod },
    ozet: b.toplamKurus > 0 ? `${kod}: toplam borç ${tl(b.toplamKurus)} (${b.kalemler.map((k) => `${kalemAd(k.kalem)} ${tl(k.toplamKurus)}`).join(", ")}).` : `${kod}: açık borç yok.`,
    filtre: `Daire: ${kod}. Tutarlar hesap motorundan (${tarihTR(veri.bugun)}).`,
    veri: b,
    llmVeri: llm,
    tablo: {
      basliklar: ["Kalem", "Borç (tazminat dahil)"],
      satirlar: b.kalemler.map((k) => [kalemAd(k.kalem), tl(k.toplamKurus)]),
      toplam: ["Toplam", tl(b.toplamKurus)],
    },
    daireKodlari: b.toplamKurus > 0 ? [kod] : [],
    kaynak: "hesap",
  };
}

export function eksikYukumlulukler(veri: AsistanVeri, girdi: { ay?: string } = {}): AracSonucu {
  const ay = girdi.ay ?? veri.bugun.slice(0, 7);
  const ayinSonu = new Date(Date.UTC(Number(ay.slice(0, 4)), Number(ay.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const l = eksikListesi(veri.yukumlulukler ?? [], veri.kayitlar ?? [], veri.bugun, { bitis: ayinSonu });
  const satirlar = l.olaylar.filter((o) => o.durum === "GECIKTI" || (o.durum === "YAKLASIYOR" && o.donem === ay));
  const eksikSayi = satirlar.filter((o) => o.durum === "GECIKTI").length;
  return {
    arac: "eksik_yukumlulukler",
    girdi: { ay },
    ozet: `${donemAdi(ay)}: ${eksikSayi} eksik, ${satirlar.length - eksikSayi} yaklaşan.`,
    filtre: `Dönem: ${donemAdi(ay)} sonuna kadar; durum: yapılmamış (önceki aylardan kalanlar dahil) veya 7 gün içinde yaklaşan. Takvim motoru (${tarihTR(veri.bugun)}).`,
    veri: satirlar,
    llmVeri: satirlar.map((o) => ({ ad: o.ad, durum: o.durum, vade: o.vade, gecikmeGun: o.gecikmeGun, kalanGun: o.kalanGun })),
    tablo: {
      basliklar: ["Yükümlülük", "Vade", "Durum", "Öneri"],
      satirlar: satirlar.map((o) => [o.ad, tarihTR(o.vade), o.durum === "GECIKTI" ? `${o.gecikmeGun} gün gecikti` : o.kalanGun === 0 ? "Vadesi bugün" : `${o.kalanGun} gün kaldı`, o.oneri ?? ""]),
    },
    kaynak: "takvim",
  };
}

/** Panel ve sakin portalıyla aynı tanım: son 6 ay, vadesi gelmiş, anapara (tazminat hariç). */
export function genelTahsilatOrani(veri: AsistanVeri) {
  const mahsuplar = veri.daireler.flatMap((d) => {
    const borclar = veri.tahakkuklar.filter((t) => t.daire === d.kod).map((t) => ({ id: t.id, kalem: t.kalem, anaparaKurus: t.tutarKurus, vade: t.vade, sorumlu: t.sorumlu }));
    const odemeler = veri.odemeler.filter((o) => o.daire === d.kod).map((o) => ({ tarih: o.tarih, tutarKurus: o.tutarKurus, kapsam: o.kapsam }));
    return bakiyeHesapla(borclar, odemeler, veri.bugun, veri.ayar ?? {}).mahsuplar;
  });
  return tahsilatOrani(veri.tahakkuklar.map((t) => ({ id: t.id, anaparaKurus: t.tutarKurus, vade: t.vade, sorumlu: t.sorumlu })), mahsuplar, veri.bugun);
}

export function tahsilatOzeti(veri: AsistanVeri, girdi: { donem?: string } = {}): AracSonucu {
  const donem = girdi.donem ?? veri.bugun.slice(0, 7);
  const tahakkuk = veri.tahakkuklar.filter((t) => t.donem === donem).reduce((s, t) => s + t.tutarKurus, 0);
  const tahsilat = veri.odemeler.filter((o) => o.tarih.slice(0, 7) === donem).reduce((s, o) => s + o.tutarKurus, 0);
  const borclar = daireBorclari(veri).filter((b) => b.toplamKurus > 0);
  const acik = borclar.reduce((s, b) => s + b.toplamKurus, 0);
  const oran = tahakkuk > 0 ? `%${(Math.round((tahsilat * 1000) / tahakkuk) / 10).toFixed(1).replace(".", ",")}` : "-";
  // Ana rakam: panel/sakin portalı ile aynı tek tanım (packages/hesap tahsilatOrani).
  const genel = genelTahsilatOrani(veri);
  const genelStr = `%${genel.oran.toFixed(1).replace(".", ",")}`;
  return {
    arac: "tahsilat_ozeti",
    girdi: { donem },
    ozet: `Tahsilat oranı ${genelStr} (son 6 ay, vadesi gelmiş anapara, gecikme tazminatı hariç). ${donemAdi(donem)} ayı: tahakkuk ${tl(tahakkuk)}, tahsilat ${tl(tahsilat)} (${oran}); site genelinde açık borç ${tl(acik)}, ${borclar.length} daire.`,
    filtre: `Ana oran: son 6 ay, vadesi gelmiş anapara, tazminat hariç (panel ile aynı tanım). Dönem: ${donemAdi(donem)}. Tahsilat = o ay alınan ödemeler (önceki dönem borçları dahil olabilir). Hesap motoru (${tarihTR(veri.bugun)}).`,
    veri: { tahsilatOrani6Ay: genel.oran, donem, tahakkukKurus: tahakkuk, tahsilatKurus: tahsilat, acikBorcKurus: acik, borcluDaireSayisi: borclar.length },
    llmVeri: { tahsilatOrani6Ay: genel.oran, donem, tahakkukKurus: tahakkuk, tahsilatKurus: tahsilat, acikBorcKurus: acik, borcluDaireSayisi: borclar.length },
    tablo: {
      basliklar: ["Kalem", "Tutar"],
      satirlar: [["Tahsilat oranı (son 6 ay)", genelStr], [`${donemAdi(donem)} tahakkuku`, tl(tahakkuk)], [`${donemAdi(donem)} tahsilatı`, tl(tahsilat)], [`${donemAdi(donem)} tahsilat / tahakkuk`, oran], ["Site genelinde açık borç", tl(acik)], ["Borçlu daire sayısı", String(borclar.length)]],
    },
    kaynak: "hesap",
  };
}

export function bankaBekleyen(veri: AsistanVeri): AracSonucu {
  const l = veri.bankaBekleyen ?? [];
  const toplam = l.reduce((s, x) => s + x.tutarKurus, 0);
  return {
    arac: "banka_bekleyen",
    girdi: {},
    ozet: l.length ? `${l.length} banka hareketi onay/eşleştirme bekliyor, toplam ${tl(toplam)}.` : "Eşleştirme bekleyen banka hareketi yok.",
    filtre: "Durum: eşleştirmesi onaylanmamış banka hareketleri.",
    veri: l,
    llmVeri: l.map((x) => ({ sira: x.sira, tarih: x.tarih, tutarKurus: x.tutarKurus, oneriDaire: x.oneriDaire ?? null, guven: x.guven ?? null })),
    tablo: {
      basliklar: ["Sıra", "Tarih", "Tutar", "Önerilen daire", "Güven"],
      satirlar: l.map((x) => [String(x.sira), tarihTR(x.tarih), tl(x.tutarKurus), x.oneriDaire ?? "-", x.guven == null ? "-" : `%${x.guven}`]),
      toplam: ["Toplam", "", tl(toplam), "", ""],
    },
    kaynak: "veri",
  };
}

export function genelKurulDurumu(veri: AsistanVeri): AracSonucu {
  const g = veri.genelKurul;
  const gun = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  const satirlar: string[][] = [];
  if (g?.sonToplantiTarihi) satirlar.push(["Son toplantı", `${tarihTR(g.sonToplantiTarihi)} (${gun(g.sonToplantiTarihi, veri.bugun)} gün önce)`]);
  else satirlar.push(["Son toplantı", "kayıt yok"]);
  if (g?.planliToplantiTarihi) satirlar.push(["Planlı toplantı", `${tarihTR(g.planliToplantiTarihi)} (${gun(veri.bugun, g.planliToplantiTarihi)} gün sonra)`]);
  else satirlar.push(["Planlı toplantı", "yok"]);
  satirlar.push(["Çağrı", g?.planliToplantiTarihi ? (g.cagriGonderildi ? "hazırlandı" : "henüz hazırlanmadı") : "-"]);
  const ekler: string[] = [];
  if (g?.planliToplantiTarihi && g.cagri) {
    const c = g.cagri;
    satirlar.push(["Çağrı süresi", `${c.gun} gün kaldı; ${c.saglandi ? "yasal süre yeterli" : "yasal süre için çok geç, tarih ertelenmeli"}`]);
    ekler.push(`Toplantıya ${c.gun} gün var; çağrı süresi ${c.saglandi ? "yeterli" : "yetersiz"}.`);
  }
  if (g?.planliToplantiTarihi && g.hazirun) {
    const h = g.hazirun;
    if (!h.alindi) {
      satirlar.push(["Hazirun", "Hazirun henüz alınmadı; Genel Kurul sayfasından başlatabilirsiniz."]);
      ekler.push("Hazirun henüz alınmadı; Genel Kurul sayfasından başlatabilirsiniz.");
    } else {
      const nisap = h.nisapAranir ? (h.nisapSaglandi ? "toplantı nisabı sağlandı" : "toplantı nisabı sağlanamadı") : "toplantı nisabı aranmaz";
      satirlar.push(["Hazirun", `${h.hazirOy}/${h.toplamOy} bölüm, arsa payı ${h.hazirPay}/${h.toplamPay}; ${nisap}`]);
      ekler.push(`Hazır ${h.hazirOy}/${h.toplamOy} bölüm (arsa payı ${h.hazirPay}/${h.toplamPay}); ${nisap}.`);
    }
  }
  if (g?.maddeler?.length) {
    const ad = { KABUL: "KABUL", RET: "RET", NISAP_YOK: "karar nisabı sağlanamadı", KARAR_ALINMAZ: "karar alınmaz" } as const;
    for (const m of g.maddeler) satirlar.push([`Madde ${m.sira}`, `${m.baslik}: ${ad[m.sonuc]} (kabul ${m.kabulOy}, ret ${m.retOy}, çekimser ${m.cekimserOy})`]);
    const say = (s: string) => g.maddeler!.filter((m) => m.sonuc === s).length;
    ekler.push(`Oylama: ${say("KABUL")} madde kabul, ${say("RET")} ret, ${say("NISAP_YOK")} nisap sağlanamadı, ${say("KARAR_ALINMAZ")} maddede karar alınmaz.`);
  }
  const bas = g?.planliToplantiTarihi ? `Planlı genel kurul ${tarihTR(g.planliToplantiTarihi)}; çağrı ${g.cagriGonderildi ? "hazır" : "henüz hazırlanmadı"}.` : "Planlanmış genel kurul yok.";
  return {
    arac: "genel_kurul_durumu",
    girdi: {},
    ozet: [bas, ...ekler].join(" "),
    filtre: "Kaynak: Genel Kurul kayıtları; nisap ve çağrı süresi genel kurul hesap motoru ile (eşiklerin kaynağını kontrol edin).",
    veri: g ?? null,
    llmVeri: g ? { sonToplantiTarihi: g.sonToplantiTarihi ?? null, planliToplantiTarihi: g.planliToplantiTarihi ?? null, cagriGonderildi: !!g.cagriGonderildi, cagri: g.cagri ?? null, hazirun: g.hazirun ?? null, maddeler: g.maddeler ?? null } : null,
    tablo: { basliklar: ["Konu", "Durum"], satirlar },
    kaynak: "veri",
  };
}

// ---- Hatırlatma taslağı (şablon tabanlı; LLM metin yazmaz, KVKK: her daireye AYRI metin) ----

export const TASLAK_BASLIK = "TASLAK — YÖNETİCİ ONAYI BEKLİYOR (gönderilmedi)";

/**
 * Atıf cümlesi sabittir. DOĞRULANMADI: KMK m.20 güncel metni (7579 değişikliği) ve gecikme yöntemi
 * avukat onayında kesinleşecek (ONAY-04); bu not kullanıcıya görünen metne yazılmaz.
 */
export const KMK_ATIF = "Kat Mülkiyeti Kanunu m.20 uyarınca";
/** Taslak ekranında ayrı alan olarak gösterilir; mektup metninin parçası DEĞİLDİR. */
export const PANO_UYARISI = "Metin yalnızca ilgili daireye özeldir; pano/WhatsApp grubunda paylaşmayın.";
/** Site ayarı yoksa demo sabitleri (gerçek IBAN/kişi verisi yok). */
export const DEMO_ILETISIM = "Site yönetim ofisi, hafta içi 09.00-17.00";
export const DEMO_ODEME_YOLU = "banka bilgileri için yönetimle iletişime geçin";

function taslakMetni(b: DaireBorc, d: DaireKaydi | undefined, ton: Ton, veri: AsistanVeri): string {
  const hitap = d?.malikAd ? `Sayın ${d.malikAd},` : `Sayın ${b.daire} sakini,`;
  const site = veri.siteAd ?? "sitemiz";
  const iletisim = veri.siteAyar?.iletisim ?? DEMO_ILETISIM;
  const odemeYolu = veri.siteAyar?.odemeYolu ?? DEMO_ODEME_YOLU;
  const oneri = veri.siteAyar?.sonOdemeOnerisi;
  const kalemler = b.kalemler.map((k) => `${kalemAd(k.kalem)}: ${tl(k.anaparaKurus)}`).join("; ");
  const tutarlar = [
    `Kalemler (anapara): ${kalemler}`,
    `Anapara: ${tl(b.anaparaKurus)}`,
    `Gecikme tazminatı: ${tl(b.tazminatKurus)} (${KMK_ATIF} hesaplanmıştır)`,
    `Toplam: ${tl(b.toplamKurus)}`,
    "Bu tutarlar bilgilendirme amaçlıdır, ödeme tarihine göre değişebilir.",
  ];
  const odemeSatiri = `Ödeme yolu: ${odemeYolu} (açıklama kısmına daire numaranızı yazmanız eşleştirmeyi kolaylaştırır).${oneri ? ` Önerilen ödeme tarihi: ${tarihTR(oneri)}.` : ""}`;
  const kvkk = "Bu mesaj yalnızca sizinle paylaşılmıştır. Kişisel verileriniz aidat takibi amacıyla işlenir.";
  if (ton === "NAZIK") {
    return [
      TASLAK_BASLIK, "", hitap, "",
      `${site} yönetiminden iyi günler dileriz.`,
      `Kayıtlarımıza göre ${tarihTR(veri.bugun)} itibarıyla ${b.daire} no'lu bağımsız bölümünüze ait ödenmemiş tutar görünmektedir:`,
      ...tutarlar, "",
      `Ödemeyi yaptıysanız bu mesajı dikkate almayınız. Bir yanlışlık gördüğünüzü düşünüyorsanız veya ödeme konusunda görüşmek isterseniz ${iletisim} üzerinden bize ulaşabilirsiniz.`,
      odemeSatiri, "", kvkk, "", "Teşekkür ederiz.", `${site} Yönetimi`,
    ].join("\n");
  }
  return [
    TASLAK_BASLIK, "", hitap, "",
    `${tarihTR(veri.bugun)} tarihli kayıtlarımıza göre ${b.daire} no'lu bağımsız bölümünüze ait aşağıdaki tutarlar ödenmemiş görünmektedir:`,
    ...tutarlar, "",
    `Ödemenin ${oneri ? `${tarihTR(oneri)} tarihine kadar ` : ""}yapılmasını rica ederiz. ${odemeSatiri} Ödeme yapılmışsa dekontun, tutarlara itiraz veya düzeltme talebiniz varsa gerekçenizin ${iletisim} aracılığıyla iletilmesi yeterlidir. Ödeme planı için görüşme talep edebilirsiniz.`,
    "", "Bu bildirim yalnızca ilgili bağımsız bölüm için hazırlanmıştır. Kişisel verileriniz aidat takibi amacıyla işlenir.", "", `${site} Yönetimi`,
  ].join("\n");
}

/** Pilot SMS şablonu: tutar dökümü yok, reklam yok (Müdür kararı G-37). Gönderim yok; yalnız şablon. */
export function smsMetni(daire: string, veri: AsistanVeri): string {
  const iletisim = veri.siteAyar?.iletisim ?? DEMO_ILETISIM;
  return `${veri.siteAd ?? "Site"} yönetimi: ${daire} için bilgilendirme mevcuttur. Ayrıntı için ${iletisim}.`;
}

export function hatirlatmaTaslagi(veri: AsistanVeri, girdi: { daireler: string[]; ton?: Ton; demoMode?: boolean }): AracSonucu {
  const ton: Ton = girdi.ton ?? "NAZIK";
  const borclar = daireBorclari(veri);
  const taslaklar: Taslak[] = [];
  for (const ham of girdi.daireler) {
    const kod = daireKoduNormalize(ham) ?? ham;
    const b = borclar.find((x) => x.daire === kod);
    if (!b || b.toplamKurus <= 0) continue;
    const d = veri.daireler.find((x) => x.kod === kod);
    const uyari: string[] = [];
    if (!d?.malikAd) uyari.push(`${kod} için malik adı kayıtlı değil; hitap genel ("Sayın ${kod} sakini") kullanıldı. Göndermeden önce alıcıyı doğrulayın.`);
    if (!girdi.demoMode && (!veri.siteAyar?.iletisim || !veri.siteAyar?.odemeYolu)) uyari.push("Site ayarlarında iletişim/ödeme yolu tanımlı değil; demo varsayılanı kullanıldı.");
    taslaklar.push({ daire: kod, alici: b.malik, ton, metin: taslakMetni(b, d, ton, veri), durum: "taslak", uyari, kanal: "EPOSTA", ortakAlanUyarisi: PANO_UYARISI });
  }
  return {
    arac: "hatirlatma_taslagi",
    girdi: { daireler: girdi.daireler, ton },
    ozet: `${taslaklar.length} ayrı hatırlatma taslağı hazırlandı (${ton === "NAZIK" ? "nazik" : "resmi"} ton). Hiçbiri gönderilmedi. ${PANO_UYARISI}`,
    filtre: `Her daireye yalnızca kendi borcunu içeren ayrı metin; ton: ${ton === "NAZIK" ? "nazik" : "resmi"}. Şablon tabanlı, tutarlar hesap motorundan. ${PANO_UYARISI}`,
    veri: taslaklar,
    llmVeri: taslaklar.map((t) => ({ daire: t.daire, ton: t.ton })),
    taslaklar,
    daireKodlari: taslaklar.map((t) => t.daire),
    kaynak: "hesap",
  };
}

export { oncekiDonem };
