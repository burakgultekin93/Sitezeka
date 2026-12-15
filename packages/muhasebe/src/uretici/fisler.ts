import { MuhasebeHatasi, kurusDogrula } from "../hata";
import { ERTELENMIS_TAZMINAT_HESABI, hariciGelirHesabi, hesapTuru, kalemHesabi } from "../hesap-plani";
import type { Fis, FisGirdisiOrtak, KasaRef } from "../tipler";
import { bitir, kasaDogrula, satir, yeniFis } from "./ortak";

export interface CariPay {
  cariId: string;
  tutarKurus: number;
}

/** 120 B (cari başına) / gelir hesabı A (toplam). Sıfır paylar atlanır. DEVIR için acilisFisi kullanılır. */
export function borclandirmaFisi(g: FisGirdisiOrtak & { kalem: string; paylar: CariPay[] }): Fis {
  const gelir = kalemHesabi(g.kalem);
  const paylar = g.paylar.filter((p) => {
    kurusDogrula(p.tutarKurus, `pay ${p.cariId}`);
    return p.tutarKurus > 0;
  });
  if (paylar.length === 0) throw new MuhasebeHatasi("Borçlandırmada tutarı > 0 pay yok");
  const toplam = paylar.reduce((s, p) => s + p.tutarKurus, 0);
  return bitir(
    yeniFis("BORCLANDIRMA", g, `${g.kalem} borçlandırma`, [
      ...paylar.map((p) => satir("120", p.tutarKurus, 0, { cariId: p.cariId, kalemKodu: g.kalem })),
      satir(gelir, 0, toplam, { kalemKodu: g.kalem }),
    ]),
  );
}

export interface TahsilatKirilim {
  kalemKodu: string;
  tutarKurus: number;
  tazminat?: boolean;
}

/**
 * Kasa/banka B = toplam; mahsup kırılımı kadar 120 A (kalem bazlı; tazminat payı aciklama "tazminat");
 * fazla ödeme (avans) 340 A. Σ kırılım + avans = tutar olmalı.
 * ONAY-65: tahsil edilen gecikme tazminatı bu fişte gelir olur: 380 B (ertelenmiş) / 642 A, tazminat kırılımı kadar (iptalde ters fişle birlikte döner).
 */
export function tahsilatFisi(
  g: FisGirdisiOrtak & { kasa: KasaRef; cariId: string; tutarKurus: number; kirilim: TahsilatKirilim[]; avansKurus?: number },
): Fis {
  kasaDogrula(g.kasa);
  kurusDogrula(g.tutarKurus, "tutarKurus", false);
  const avans = g.avansKurus ?? 0;
  kurusDogrula(avans, "avansKurus");
  g.kirilim.forEach((k) => kurusDogrula(k.tutarKurus, `kırılım ${k.kalemKodu}`));
  const mahsup = g.kirilim.reduce((s, k) => s + k.tutarKurus, 0);
  if (mahsup + avans !== g.tutarKurus)
    throw new MuhasebeHatasi(`Tahsilat dağılımı tutarla uyuşmuyor: ${mahsup} + avans ${avans} ≠ ${g.tutarKurus}`);
  const tazminatTahsil = g.kirilim.filter((k) => k.tazminat).reduce((t, k) => t + k.tutarKurus, 0);
  return bitir(
    yeniFis("TAHSILAT", g, "Tahsilat", [
      satir(g.kasa.hesapKod, g.tutarKurus, 0, { kasaHesapId: g.kasa.kasaHesapId }),
      ...g.kirilim
        .filter((k) => k.tutarKurus > 0)
        .map((k) => satir("120", 0, k.tutarKurus, { cariId: g.cariId, kalemKodu: k.kalemKodu, aciklama: k.tazminat ? "tazminat" : undefined })),
      ...(avans > 0 ? [satir("340", 0, avans, { cariId: g.cariId })] : []),
      ...(tazminatTahsil > 0 ? [satir(ERTELENMIS_TAZMINAT_HESABI, tazminatTahsil, 0, { aciklama: "tazminat tahsil" }), satir("642", 0, tazminatTahsil, { aciklama: "tazminat tahsil" })] : []),
    ]),
  );
}

/**
 * Avans mahsubu / yeniden sınıflandırma: 340 B / 120 A (avans -> borç).
 * `yon: "AVANSA"` ters yöndür (120 B / 340 A; geri al sonrası fazla ödemenin avansa dönmesi), tür AVANS_SINIFLAMA.
 */
export function mahsupFisi(g: FisGirdisiOrtak & { cariId: string; tutarKurus: number; kalemKodu?: string; yon?: "BORCA" | "AVANSA" }): Fis {
  kurusDogrula(g.tutarKurus, "tutarKurus", false);
  const avansa = g.yon === "AVANSA";
  return bitir(
    yeniFis(avansa ? "AVANS_SINIFLAMA" : "AVANS_MAHSUP", g, avansa ? "Fazla ödeme avansa aktarım" : "Avans mahsubu", [
      satir("340", avansa ? 0 : g.tutarKurus, avansa ? g.tutarKurus : 0, { cariId: g.cariId }),
      satir("120", avansa ? g.tutarKurus : 0, avansa ? 0 : g.tutarKurus, { cariId: g.cariId, kalemKodu: g.kalemKodu }),
    ]),
  );
}

/**
 * RP-8 (ONAY-80 A): yönetici onayıyla malik avansının (340, malik carisi) kiracı borcuna uygulanması = cariler arası mahsup/virman.
 * 340 B (malik carisi, toplam) / 120 A (kiracı carisi, kalem bazlı; tazminat payı aciklama "tazminat"). Kasa/banka hareketi YOKTUR.
 * ONAY-65: uygulanan gecikme tazminatı bu fişte gelir olur (380 B / 642 A), tahsilat fişiyle aynı kural. Σ kırılım = tutar.
 */
export function malikAvansiUygulamaFisi(
  g: FisGirdisiOrtak & { malikCariId: string; gruplar: { cariId: string; kirilim: TahsilatKirilim[] }[] },
): Fis {
  const tum = g.gruplar.flatMap((x) => x.kirilim);
  tum.forEach((k) => kurusDogrula(k.tutarKurus, `kırılım ${k.kalemKodu}`));
  const toplam = tum.reduce((s, k) => s + k.tutarKurus, 0);
  if (toplam <= 0) throw new MuhasebeHatasi("Malik avansı uygulaması: tutar > 0 olmalı");
  const tazminat = tum.filter((k) => k.tazminat).reduce((t, k) => t + k.tutarKurus, 0);
  return bitir(
    yeniFis("AVANS_MAHSUP", g, "Malik avansı kiracı borcuna uygulandı", [
      satir("340", toplam, 0, { cariId: g.malikCariId, aciklama: "malik avansı kiracı borcuna uygulandı" }),
      ...g.gruplar.flatMap((x) =>
        x.kirilim.filter((k) => k.tutarKurus > 0).map((k) => satir("120", 0, k.tutarKurus, { cariId: x.cariId, kalemKodu: k.kalemKodu, aciklama: k.tazminat ? "tazminat" : undefined })),
      ),
      ...(tazminat > 0 ? [satir(ERTELENMIS_TAZMINAT_HESABI, tazminat, 0, { aciklama: "tazminat tahsil" }), satir("642", 0, tazminat, { aciklama: "tazminat tahsil" })] : []),
    ]),
  );
}

/**
 * Fark = motor tahakkuk eden toplam tazminat − defterde yazılmış. Fark 0 ise BOŞ fiş (satirlar=[]).
 * ONAY-65: tazminat alacağı üyeye yazılır (120) ama GELİR OLARAK DEĞİL; karşılığı 380 ertelenmiş hesaptır. Gelir (642) tahsilde doğar (tahsilatFisi).
 */
export function tazminatFarkFisi(
  g: FisGirdisiOrtak & { cariId: string; motorToplamTazminatKurus: number; yazilmisTazminatKurus: number },
): Fis {
  kurusDogrula(g.motorToplamTazminatKurus, "motorToplamTazminatKurus");
  if (!Number.isInteger(g.yazilmisTazminatKurus)) throw new MuhasebeHatasi("yazilmisTazminatKurus tamsayı olmalı");
  const fark = g.motorToplamTazminatKurus - g.yazilmisTazminatKurus;
  const f = yeniFis("TAZMINAT_TAHAKKUK", g, fark < 0 ? "Gecikme tazminatı düzeltmesi" : "Gecikme tazminatı tahakkuku", []);
  if (fark === 0) return f;
  const m = Math.abs(fark);
  f.satirlar = [
    satir("120", fark > 0 ? m : 0, fark > 0 ? 0 : m, { cariId: g.cariId, aciklama: "tazminat" }),
    satir(ERTELENMIS_TAZMINAT_HESABI, fark > 0 ? 0 : m, fark > 0 ? m : 0),
  ];
  return bitir(f);
}

/**
 * ONAY-65 yeniden sınıflandırma: tahsil edilen tazminat (motor: Σ tahakkuk − kalan) ile defterde gelir yazılmış (642) fark.
 * Pozitif fark (ledger 380 bakiyesi, motor kalan tazminattan büyük: avans mahsubu gibi tahsilat fişi dışında kapanan tazminat) = 380 B / 642 A;
 * negatif fark ters yön. Fark 0 ise BOŞ fiş. Tutarlar kuruş tamsayı.
 */
export function tazminatGelirFarkFisi(g: FisGirdisiOrtak & { farkKurus: number }): Fis {
  if (!Number.isInteger(g.farkKurus)) throw new MuhasebeHatasi("farkKurus tamsayı olmalı");
  const f = yeniFis("TAZMINAT_TAHAKKUK", g, g.farkKurus > 0 ? "Tahsil edilen gecikme tazminatı geliri" : "Gecikme tazminatı gelir düzeltmesi", []);
  if (g.farkKurus === 0) return f;
  const m = Math.abs(g.farkKurus);
  f.satirlar = [
    satir(ERTELENMIS_TAZMINAT_HESABI, g.farkKurus > 0 ? m : 0, g.farkKurus > 0 ? 0 : m, { aciklama: "tazminat tahsil" }),
    satir("642", g.farkKurus > 0 ? 0 : m, g.farkKurus > 0 ? m : 0, { aciklama: "tazminat tahsil" }),
  ];
  return bitir(f);
}

/** Gider hesabı (7xx / 255) B, 320 (firma) ya da 335 (personel) A. */
export function giderTahakkukFisi(
  g: FisGirdisiOrtak & { giderHesapKod: string; tedarikciCariId: string; tutarKurus: number; personel?: boolean; belgeNo?: string; karsiTaraf?: string },
): Fis {
  kurusDogrula(g.tutarKurus, "tutarKurus", false);
  if (hesapTuru(g.giderHesapKod) !== "GIDER" && g.giderHesapKod !== "255")
    throw new MuhasebeHatasi(`Gider hesabı geçersiz: ${g.giderHesapKod}`);
  const f = yeniFis("GIDER_TAHAKKUK", g, "Gider tahakkuku", [
    satir(g.giderHesapKod, g.tutarKurus, 0),
    satir(g.personel ? "335" : "320", 0, g.tutarKurus, { cariId: g.tedarikciCariId }),
  ]);
  f.belgeNo = g.belgeNo;
  f.karsiTaraf = g.karsiTaraf;
  return bitir(f);
}

/**
 * Gider ödemesi (kısmi olabilir): 320/335 B / kasa-banka A. `giderHesapKod` verilir ve tedarikçi cari yoksa
 * doğrudan masraf (ör. 780 B / 102 A). Gider tutarı ve önceki ödeme verilirse fazla ödeme engellenir.
 */
export function giderOdemeFisi(
  g: FisGirdisiOrtak & {
    kasa: KasaRef;
    tutarKurus: number;
    tedarikciCariId?: string;
    personel?: boolean;
    giderHesapKod?: string;
    giderTutarKurus?: number;
    oncekiOdenenKurus?: number;
    belgeNo?: string;
    karsiTaraf?: string;
  },
): Fis {
  kasaDogrula(g.kasa);
  kurusDogrula(g.tutarKurus, "tutarKurus", false);
  if (g.giderTutarKurus !== undefined) {
    kurusDogrula(g.giderTutarKurus, "giderTutarKurus");
    const kalan = g.giderTutarKurus - (g.oncekiOdenenKurus ?? 0);
    if (g.tutarKurus > kalan) throw new MuhasebeHatasi(`Ödeme kalan borcu (${kalan}) aşıyor`);
  }
  let borc;
  if (g.tedarikciCariId) borc = satir(g.personel ? "335" : "320", g.tutarKurus, 0, { cariId: g.tedarikciCariId });
  else if (g.giderHesapKod && hesapTuru(g.giderHesapKod) === "GIDER") borc = satir(g.giderHesapKod, g.tutarKurus, 0);
  else throw new MuhasebeHatasi("Gider ödemesi için tedarikçi carisi ya da gider hesabı gerekli");
  const f = yeniFis("GIDER_ODEME", g, "Gider ödemesi", [borc, satir(g.kasa.hesapKod, 0, g.tutarKurus, { kasaHesapId: g.kasa.kasaHesapId })]);
  f.belgeNo = g.belgeNo;
  f.karsiTaraf = g.karsiTaraf;
  return bitir(f);
}

export function virmanFisi(g: FisGirdisiOrtak & { kaynak: KasaRef; hedef: KasaRef; tutarKurus: number }): Fis {
  kasaDogrula(g.kaynak);
  kasaDogrula(g.hedef);
  if (g.kaynak.kasaHesapId === g.hedef.kasaHesapId) throw new MuhasebeHatasi("Aynı hesaba virman yapılamaz");
  kurusDogrula(g.tutarKurus, "tutarKurus", false);
  return bitir(
    yeniFis("VIRMAN", g, "Virman", [
      satir(g.hedef.hesapKod, g.tutarKurus, 0, { kasaHesapId: g.hedef.kasaHesapId }),
      satir(g.kaynak.hesapKod, 0, g.tutarKurus, { kasaHesapId: g.kaynak.kasaHesapId }),
    ]),
  );
}

/** ONAY-66: `tur` (KIRA/REKLAM/FAIZ/DIGER; boş = DIGER) 602 alt hesabını seçer. */
export function hariciGelirFisi(g: FisGirdisiOrtak & { kasa: KasaRef; tutarKurus: number; grup?: string; tur?: string }): Fis {
  kasaDogrula(g.kasa);
  kurusDogrula(g.tutarKurus, "tutarKurus", false);
  const f = yeniFis("HARICI_GELIR", g, `Harici gelir${g.grup ? ` — ${g.grup}` : ""}`, [
    satir(g.kasa.hesapKod, g.tutarKurus, 0, { kasaHesapId: g.kasa.kasaHesapId }),
    satir(hariciGelirHesabi(g.tur), 0, g.tutarKurus, { aciklama: g.grup }),
  ]);
  return bitir(f);
}

/**
 * Açılış/devir: kasa/banka B, üye devir borcu 120 B (kalem DEVIR) / 500 A (toplam);
 * üye devir alacağı 500 B / 340 A.
 */
export function acilisFisi(
  g: FisGirdisiOrtak & { kasalar?: (KasaRef & { tutarKurus: number })[]; devirBorclari?: CariPay[]; devirAlacaklari?: CariPay[] },
): Fis {
  const kasalar = (g.kasalar ?? []).filter((k) => (kasaDogrula(k), kurusDogrula(k.tutarKurus, `kasa ${k.kasaHesapId}`), k.tutarKurus > 0));
  const borclar = (g.devirBorclari ?? []).filter((p) => (kurusDogrula(p.tutarKurus, `devir borcu ${p.cariId}`), p.tutarKurus > 0));
  const alacaklar = (g.devirAlacaklari ?? []).filter((p) => (kurusDogrula(p.tutarKurus, `devir alacağı ${p.cariId}`), p.tutarKurus > 0));
  const borcTop = kasalar.reduce((s, k) => s + k.tutarKurus, 0) + borclar.reduce((s, p) => s + p.tutarKurus, 0);
  const alacTop = alacaklar.reduce((s, p) => s + p.tutarKurus, 0);
  if (borcTop === 0 && alacTop === 0) throw new MuhasebeHatasi("Açılış fişinde tutar yok");
  return bitir(
    yeniFis("ACILIS", g, "Açılış / devir bakiyeleri", [
      ...kasalar.map((k) => satir(k.hesapKod, k.tutarKurus, 0, { kasaHesapId: k.kasaHesapId })),
      ...borclar.map((p) => satir("120", p.tutarKurus, 0, { cariId: p.cariId, kalemKodu: "DEVIR" })),
      ...(borcTop > 0 ? [satir("500", 0, borcTop)] : []),
      ...(alacTop > 0 ? [satir("500", alacTop, 0)] : []),
      ...alacaklar.map((p) => satir("340", 0, p.tutarKurus, { cariId: p.cariId, kalemKodu: "DEVIR" })),
    ]),
  );
}
