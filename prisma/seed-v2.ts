// V2-07 iletişim merkezi + V2-08 sayaç/yakıt demo verisi (SAHTE). B-3/B-7 ve diğer finans rakamlarına DOKUNMAZ:
// Gider/Tahakkuk/fiş yazılmaz; Kasım yakıt dağıtımı yalnız UYGULANMAMIŞ taslaktır.
import type { PrismaClient } from "@prisma/client";
import { sayacDagit, okumaMilli } from "../packages/hesap/src/index";
import { SISTEM_SABLONLARI, epostaMaskele } from "../packages/iletisim/src/index";

const HAZIR_SABLONLAR = ["BORC_NAZIK", "KIRACI_BORCU_MALIKE", "TOPLANTI_CAGRISI"];
export const KASIM_YAKIT_FATURA_KURUS = 9_600_000; // 96.000,00 TL (sahte)
export const KASIM_ORTAK_YUZDE = "20"; // DEMO varsayımı; kalorimetre oranı mevzuat DOĞRULANMADI (ONAY-16)

/** Deterministik sahte sayı üreteci (seed her seferinde aynı sonucu verir). */
function lcg(tohum: number) {
  let s = tohum >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export async function iletisimSayacSeed(prisma: PrismaClient, siteId: string): Promise<{ sablon: number; sayac: number; okuma: number }> {
  // ---- V2-07: 3 hazır şablon + 1 geçmiş simüle gönderim (e-posta: kredi harcamaz, kredi 500 kalır)
  for (const kod of HAZIR_SABLONLAR) {
    const s = SISTEM_SABLONLARI.find((x) => x.kod === kod)!;
    await prisma.iletisimSablon.create({
      data: {
        siteId, kod: s.kod, ad: s.ad, ton: s.ton ?? null, hukuki: s.hukuki, sms: s.sms, epostaKonu: s.eposta?.konu ?? null,
        epostaGovde: s.eposta?.govde ?? null, kitleJson: JSON.stringify(s.varsayilanKitle), sistem: true,
      },
    });
  }
  const daireler = await prisma.daire.findMany({
    where: { siteId }, include: { blok: true, kisiler: { where: { rol: "MALIK", bitis: null }, include: { kisi: true } } },
  });
  const kodOf = (d: (typeof daireler)[number]) => `${d.blok.ad.replace(" Blok", "")}-${d.no}`;
  daireler.sort((a, b) => (a.blok.ad === b.blok.ad ? Number(a.no) - Number(b.no) : a.blok.ad < b.blok.ad ? -1 : 1));
  const gecmisAlicilar = daireler.filter((d) => d.kisiler[0]?.kisi.eposta).slice(0, 10);
  const metinGecmis = (ad: string) => `Sayın ${ad},\n\nKalevar Demo Sitesi yönetiminden duyuru: asansör bakımı 12 Kasım 2026 günü 10.00-12.00 arasında yapılacaktır.\n\nKalevar Demo Sitesi Yönetimi`;
  const g = await prisma.iletisimGonderim.create({
    data: {
      siteId, ad: "Asansör bakım duyurusu (simüle)", sablonKod: "GENEL_DUYURU", kanal: "EPOSTA", kitleJson: JSON.stringify({ kitle: { tur: "MALIKLER" }, birlestir: true }),
      birlestir: true, aliciSayisi: gecmisAlicilar.length, atlananSayisi: 0, smsAdedi: 0, durum: "SIMULE_EDILDI",
      islemTarihi: new Date("2026-11-09T09:30:00.000Z"), olusturan: "demo-yonetici", olusturma: new Date("2026-11-09T09:30:00.000Z"),
    },
  });
  for (const d of gecmisAlicilar) {
    const k = d.kisiler[0]!.kisi;
    await prisma.iletisimAlici.create({
      data: {
        siteId, gonderimId: g.id, daireKod: kodOf(d), kisiAd: k.ad, rol: "MALIK", kanal: "EPOSTA", hedef: epostaMaskele(k.eposta),
        konu: "Kalevar Demo Sitesi — Duyuru", metin: metinGecmis(k.ad), durum: "SIMULE_EDILDI", olusturma: new Date("2026-11-09T09:30:00.000Z"),
      },
    });
  }

  // ---- V2-08: 48 daireye ısı sayacı; Ekim + Kasım okumaları; Kasım yakıt dağıtım taslağı
  const rnd = lcg(20261128);
  const sayaclar: { id: string; daireKod: string; arsaPayi: number; m2: number; bas: number; ekim: number; kasim: number }[] = [];
  let n = 0;
  for (const d of daireler) {
    n++;
    const kod = kodOf(d);
    const bas = 1000 + Math.floor(rnd() * 4000); // kWh benzeri birim
    const ekim = 90 + Math.floor(rnd() * 70) + (d.m2 >= 130 ? 40 : 0); // Ekim tüketimi
    let kasim = Math.round(ekim * (1.25 + rnd() * 0.45));
    if (n === 12) kasim = ekim * 4; // sapma: önceki dönemin 4 katı
    if (n === 30) kasim = Math.max(2, Math.round(ekim * 0.1)); // sapma: çok düşük (sayaç durmuş olabilir)
    const s = await prisma.sayac.create({
      data: { siteId, daireId: d.id, tur: "ISI", birim: "kWh", seriNo: `ISI-${kod}`, basOkuma: bas * 1000, ortak: false },
    });
    sayaclar.push({ id: s.id, daireKod: kod, arsaPayi: d.arsaPayi, m2: d.m2, bas, ekim, kasim });
  }
  let okuma = 0;
  for (const s of sayaclar) {
    const ekimYeni = s.bas + s.ekim;
    const kasimYeni = ekimYeni + s.kasim;
    await prisma.sayacOkuma.create({
      data: { siteId, sayacId: s.id, donem: "2026-10", onceki: s.bas * 1000, yeni: ekimYeni * 1000, tuketim: s.ekim * 1000, kaynak: "ELLE", okuyan: "demo-yonetici", tarih: new Date("2026-11-01T08:00:00.000Z") },
    });
    await prisma.sayacOkuma.create({
      data: { siteId, sayacId: s.id, donem: "2026-11", onceki: ekimYeni * 1000, yeni: kasimYeni * 1000, tuketim: s.kasim * 1000, kaynak: "ELLE", okuyan: "demo-yonetici", tarih: new Date("2026-11-27T08:00:00.000Z") },
    });
    okuma += 2;
  }
  const dagit = sayacDagit({
    toplamTutar: KASIM_YAKIT_FATURA_KURUS, ortakAlanYuzde: KASIM_ORTAK_YUZDE, ortakAnahtar: "ARSA_PAYI",
    tuketimler: sayaclar.map((s) => ({ id: s.daireKod, tuketim: s.kasim, arsaPayi: s.arsaPayi, m2: s.m2 })),
  });
  await prisma.sayacDagitim.create({
    data: {
      siteId, donem: "2026-11", tur: "ISI", ad: "Kasım 2026 yakıt faturası (taslak)", toplamKurus: KASIM_YAKIT_FATURA_KURUS, ortakYuzde: KASIM_ORTAK_YUZDE,
      ortakAnahtar: "ARSA_PAYI", durum: "TASLAK",
      satirlarJson: JSON.stringify(dagit.satirlar.map((x) => ({ daireKod: x.id, tuketimMilli: okumaMilli(x.tuketim), ortakKurus: x.ortakKurus, tuketimKurus: x.tuketimKurus, toplamKurus: x.toplamKurus }))),
    },
  });
  return { sablon: HAZIR_SABLONLAR.length, sayac: sayaclar.length, okuma };
}
