// KR-2: Kurulum v2 çekirdeği (veritabanı). Oturum/çerez bilmez; tek transaction (tx) içinde çağrılır. Girdi `kurulumDogrula`dan GEÇMİŞ olmalı.
// Site + abonelik/ayar/kalem/hesap planı (siteTemeliKur) + blok + daire (m², pay/payda, tür, kat) + kişi + DaireKisi + cari
// + aidat ayarı (AidatGrubu; plan yalnız KAYIT, pasif) + TEK açılış fişi (devir; gecikme tazminatı işlemez) + YONETICI rolü + denetim izi.
import type { Prisma } from "@prisma/client";
import { acilisFisi } from "@sitezeka/muhasebe";
import { norm } from "../../../../../packages/aktarim/src/ayristir";
import { blokAnahtar } from "../../../../../packages/aktarim/src/onizle";
import { siteTemeliKur, type KurulumSecenek } from "@/lib/veri/kurulum-cekirdek";
import { durumdanTablo, kurulumDogrula, VARSAYILAN_VADE_GUNU, type KurulumDurumu, type KurulumV2Ozet } from "@/lib/veri/kurulum-v2-tipler";
import { fisYaz, gun } from "@/lib/veri/finans-ortak";
import { devirMotoraIsle } from "@/lib/veri/devir";

type Tx = Prisma.TransactionClient;

export async function siteKurV2Cekirdek(tx: Tx, d: KurulumDurumu, bugun: string, kurucuId: string | null, kullaniciAd: string, neden: string, secenek: KurulumSecenek = {}): Promise<KurulumV2Ozet> {
  // Savunma: çağıran doğrulamayı atlasa bile geçersiz durum hiçbir kayıt oluşturmadan reddedilir.
  const dog = kurulumDogrula(d, bugun);
  if (!dog.gecerli) throw new Error(dog.ilkHata ?? "Kurulum bilgileri geçersiz.");
  const tablo = dog.tablo;
  const satirlar = tablo.satirlar;
  const ad = d.site.ad.trim();
  const acilis = d.site.acilisTarihi;
  const kural = d.aidat.kural;
  const vadeGunu = d.aidat.vadeGunu ?? VARSAYILAN_VADE_GUNU;
  const tutar = d.aidat.tutarKurus ?? 0;

  // ---- site + temel
  const tumuIsyeri = satirlar.length > 0 && satirlar.every((s) => s.tur === "ISYERI");
  const site = await siteTemeliKur(tx, { ad, il: d.site.il, ilce: d.site.ilce ?? "", adres: d.site.adres, birimAdi: tumuIsyeri ? "İşyeri" : "Daire", toplamDaire: satirlar.length }, secenek);

  // ---- bloklar (Adım 1 sırası; tabloda olup listede olmayan blok tabloDogrula'da zaten reddedilir)
  const blokAdlari = durumdanTablo(d).blokAdlari ?? [];
  const blokId = new Map<string, string>();
  const blokSira: string[] = [];
  for (const b of blokAdlari) {
    const k = blokAnahtar(b);
    if (blokId.has(k)) continue;
    blokId.set(k, (await tx.blok.create({ data: { siteId: site.id, ad: b.trim() } })).id);
    blokSira.push(b.trim());
  }

  // ---- daireler
  const payda = tablo.payda;
  await tx.daire.createMany({
    data: satirlar.map((s) => ({
      siteId: site.id, blokId: blokId.get(blokAnahtar(s.blok))!, no: s.no, tur: s.tur, m2: s.m2, kisiSayisi: 1, kat: s.kat,
      arsaPayi: s.pay ?? 0, arsaPayiPayda: s.pay !== null && payda ? payda : 1, // 0/1 = "henüz girilmedi" (v1 ile aynı kural)
    })),
  });
  const kayitli = await tx.daire.findMany({ where: { siteId: site.id }, select: { id: true, blokId: true, no: true } });
  if (kayitli.length !== satirlar.length) throw new Error("Daireler oluşturulamadı."); // "0 kayıtla başarılı" denmez
  const daireId = new Map(kayitli.map((x) => [`${x.blokId}|${x.no}`, x.id]));
  const idOf = (s: (typeof satirlar)[number]) => daireId.get(`${blokId.get(blokAnahtar(s.blok))}|${s.no}`)!;

  // ---- aidat ayarı
  let aylikToplam = 0;
  if (kural === "SABIT") {
    const grup = tutar > 0 ? await tx.aidatGrubu.create({ data: { siteId: site.id, ad: "Sabit aidat", tutarKurus: tutar } }) : null;
    for (const s of satirlar) {
      if (s.aidatIstisnaKurus !== null) {
        const g = await tx.aidatGrubu.create({ data: { siteId: site.id, ad: `Aidat — ${s.kod}`, tutarKurus: s.aidatIstisnaKurus } });
        await tx.daire.update({ where: { id: idOf(s) }, data: { aidatGrubuId: g.id } });
        aylikToplam += s.aidatIstisnaKurus;
      } else if (grup) {
        await tx.daire.update({ where: { id: idOf(s) }, data: { aidatGrubuId: grup.id } });
        aylikToplam += tutar;
      }
    }
  } else if (kural === "ARSA_PAYI" || kural === "M2") {
    await tx.aidatGrubu.create({ data: { siteId: site.id, ad: kural === "ARSA_PAYI" ? "Arsa payına göre aidat (aylık toplam)" : "m²'ye göre aidat (aylık toplam)", tutarKurus: tutar } });
    aylikToplam = tutar;
  }
  if (kural !== "SONRA") {
    // Borçlandır ekranını ön doldurmak için pasif plan KAYDI: aktif=false, hiçbir taslak/borç kendiliğinden üretilmez (sessiz para işlemi yok).
    const yontem = kural === "SABIT" ? "GRUP" : kural; // GRUP = AIDAT_GRUBU (DB adı)
    await tx.borclandirmaPlan.create({
      data: {
        siteId: site.id, ad: "Aylık aidat (kurulumdan)", kalem: "AIDAT", yontem: yontem as never, gun: 1, vadeGunu, aktif: false,
        parametre: JSON.stringify({ tutarKurus: kural === "SABIT" ? 0 : tutar, hedef: "TUMU", sorumlu: "MALIK", aciklama: "Kurulum sihirbazından; pasif (borçlandırmayı yönetici başlatır)", kararNo: "" }),
      },
    });
  }

  // ---- kişiler + DaireKisi + cariler
  const kisiOf = new Map<string, string>(); // norm(ad)|tel → Kisi.id (yalnız geçerli telefonla birleştirilir)
  let kisiSayisi = 0, daireKisiSayisi = 0, malikBilgisiz = 0;
  const baslangic = gun(acilis);
  const kisiBul = async (k: { ad: string; telefon: string | null }): Promise<string> => {
    const anahtar = k.telefon && k.telefon.length === 10 ? `${norm(k.ad)}|${k.telefon}` : null;
    const var_ = anahtar ? kisiOf.get(anahtar) : undefined;
    if (var_) return var_;
    const yeni = await tx.kisi.create({ data: { siteId: site.id, ad: k.ad, telefon: k.telefon } });
    kisiSayisi++;
    if (anahtar) kisiOf.set(anahtar, yeni.id);
    return yeni.id;
  };
  const borclar: { cariId: string; tutarKurus: number }[] = [];
  const alacaklar: { cariId: string; tutarKurus: number }[] = [];
  const devir = (cariId: string, v: { kurus: number; yon: "B" | "A" } | null) => { if (v) (v.yon === "B" ? borclar : alacaklar).push({ cariId, tutarKurus: v.kurus }); };
  for (const s of satirlar) {
    const did = idOf(s);
    let malikCari;
    if (s.malik) {
      const kid = await kisiBul(s.malik);
      await tx.daireKisi.create({ data: { siteId: site.id, daireId: did, kisiId: kid, rol: "MALIK", baslangic } });
      daireKisiSayisi++;
      malikCari = await tx.cariHesap.create({ data: { siteId: site.id, tur: "UYE_MALIK", daireId: did, kisiId: kid, ad: `${s.kod} — ${s.malik.ad} (Malik)` } });
    } else {
      malikBilgisiz++;
      malikCari = await tx.cariHesap.create({ data: { siteId: site.id, tur: "UYE_MALIK", daireId: did, ad: "Malik bilgisi girilmedi" } });
    }
    devir(malikCari.id, s.malikDevir);
    if (s.kiraci) {
      const kid = await kisiBul(s.kiraci);
      await tx.daireKisi.create({ data: { siteId: site.id, daireId: did, kisiId: kid, rol: "KIRACI", baslangic } });
      daireKisiSayisi++;
      const kc = await tx.cariHesap.create({ data: { siteId: site.id, tur: "UYE_KIRACI", daireId: did, kisiId: kid, ad: `${s.kod} — ${s.kiraci.ad} (Kiracı)`, acilis: baslangic } });
      devir(kc.id, s.kiraciDevir);
    }
  }

  // ---- tek açılış fişi (devir). Devir kayıtlarına gecikme tazminatı İŞLEMEZ (SiteAyar.devirTazminat varsayılan false).
  let fisNo: number | null = null;
  if (borclar.length || alacaklar.length) {
    const fis = acilisFisi({ tarih: acilis, siteId: site.id, aciklama: "Açılış / devir bakiyeleri (kurulum)", kaynakTur: "Kurulum", kaynakId: site.id, kasalar: [], devirBorclari: borclar, devirAlacaklari: alacaklar });
    const yazilan = await fisYaz(tx, site.id, fis, null);
    fisNo = yazilan.no;
    await tx.denetimIzi.create({
      data: { siteId: site.id, tablo: "YevmiyeFis", kayitId: yazilan.id, islem: "OLUSTUR", kullanici: kullaniciAd, kullaniciId: kurucuId, sonraki: JSON.stringify({ tur: "ACILIS", fisNo, borcSatir: borclar.length, alacakSatir: alacaklar.length }), neden: "Açılış / devir bakiyeleri (kurulum sihirbazı)" },
    });
    // RP-7 / RP4-1: devir yalnız defterde kalmasın — Tahakkuk (DEVIR) / Odeme (kaynak DEVIR) olarak da yazılır (fisId = bu açılış fişi; yeni fiş yok).
    await devirMotoraIsle(tx, site.id, bugun, { kullanici: kullaniciAd });
  }

  if (kurucuId) await tx.kullaniciRol.create({ data: { kullaniciId: kurucuId, siteId: site.id, rol: "YONETICI" } });
  const devirBorc = tablo.devir.borcKurus, devirAlacak = tablo.devir.alacakKurus;
  await tx.denetimIzi.create({
    data: {
      siteId: site.id, tablo: "Site", kayitId: site.id, islem: "OLUSTUR", kullanici: kullaniciAd, kullaniciId: kurucuId, neden,
      sonraki: JSON.stringify({ surum: "kurulum-v2", il: d.site.il.trim(), blok: blokSira.length, daire: satirlar.length, kisi: kisiSayisi, aidat: kural, vadeGunu, devirBorcKurus: devirBorc, devirAlacakKurus: devirAlacak, ornekAtlanan: tablo.ornekAtlanan }),
    },
  });
  return {
    siteId: site.id, blokSayisi: blokSira.length, daireSayisi: satirlar.length, kisiSayisi, daireKisiSayisi, malikBilgisizDaire: malikBilgisiz,
    devirBorcKurus: devirBorc, devirAlacakKurus: devirAlacak, acilisFisNo: fisNo, aidatKurali: kural, vadeGunu, aylikAidatToplamKurus: aylikToplam,
  };
}
