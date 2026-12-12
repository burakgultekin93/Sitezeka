// KY-B seed: 2 KULLANICI (muhasebe yardımcısı + personel; sahte telefon 0555 000 00xx), 3 BEKLIYOR talep (FİŞ YAZMAZ), 1 onaylı + 1 reddedilmiş geçmiş talep.
// Kilit demo rakamlarına dokunmaz: BEKLIYOR talepler yalnız kayıt; onaylı geçmiş DAIRE_KISI (para dışı, fiş yok) ve alanı gerçekten uygulanmış; reddedilen ODEME (kayıt değişmez).
// kayitSurum biçimi apps/web/src/lib/veri/duzeltme.ts kayitOku imzasıyla AYNI olmalı (onayda değişim denetimi).
import type { PrismaClient } from "@prisma/client";
import { DEMO_BUGUN } from "../packages/hesap/src/index";

const topla = (s: string, n: number) => { const d = new Date(`${s}T00:00:00.000Z`); d.setUTCDate(d.getUTCDate() + n); return d; };
const iso = (d: Date) => d.toISOString().slice(0, 10);

export async function yetkiSeed(prisma: PrismaClient, siteId: string): Promise<{ kullanici: number; bekleyen: number; gecmis: number }> {
  const KULLANICILAR = [
    { telefon: "05550000091", ad: "Ayşe Muhasebe (muhasebe yardımcısı)", eposta: "ayse.muhasebe@ornek.test" },
    { telefon: "05550000092", ad: "Mehmet Yardımcı (personel)", eposta: "mehmet.yardimci@ornek.test" },
  ];
  const kul: Record<string, string> = {};
  for (const k of KULLANICILAR) {
    const u = await prisma.kullanici.upsert({ where: { telefon: k.telefon }, update: { ad: k.ad, aktif: true, eposta: k.eposta }, create: k });
    kul[k.telefon] = u.id;
    await prisma.kullaniciRol.create({ data: { kullaniciId: u.id, siteId, rol: "KULLANICI" } });
    await prisma.denetimIzi.create({ data: { siteId, tablo: "Kullanici", kayitId: u.id, islem: "KULLANICI_EKLENDI", kullanici: "seed", sonraki: JSON.stringify({ ad: k.ad, rol: "KULLANICI" }), neden: "Demo seed: KULLANICI rolü" } });
  }
  const ayse = { id: kul["05550000091"]!, ad: KULLANICILAR[0]!.ad };
  const mehmet = { id: kul["05550000092"]!, ad: KULLANICILAR[1]!.ad };
  // Personel: doğrudan tahsilat girişi kapalı (kişi başı KALDIR) — pakette olan izin istisnayla kapatılır ("özel" rozeti).
  await prisma.kullaniciIzin.create({ data: { siteId, kullaniciId: mehmet.id, izin: "tahsilat.gir", islem: "KALDIR", veren: "seed", tarih: topla(DEMO_BUGUN, -3) } });
  await prisma.denetimIzi.create({ data: { siteId, tablo: "KullaniciIzin", kayitId: mehmet.id, islem: "IZIN_DEGISTI", kullanici: "seed", sonraki: JSON.stringify({ izin: "tahsilat.gir", islem: "KALDIR" }), neden: "Demo seed: personelin doğrudan tahsilat girişi kapalı" } });

  const talepYaz = async (t: {
    kayitTuru: string; kayitId: string; degisiklik: object[]; gerekce: string; kisi: { id: string; ad: string }; imza: string; gun: number;
    durum?: string; karar?: { gerekce: string | null; fis?: string[] }; surum?: boolean;
  }) => {
    const k = await prisma.duzeltmeTalebi.create({
      data: {
        siteId, kayitTuru: t.kayitTuru, kayitId: t.kayitId, degisiklik: JSON.stringify(t.degisiklik), gerekce: t.gerekce, durum: t.durum ?? "BEKLIYOR",
        talepEden: t.kisi.id, talepEdenAd: t.kisi.ad, talepTarihi: topla(DEMO_BUGUN, t.gun), kayitSurum: t.imza,
        ...(t.karar ? { kararVeren: "seed", kararVerenAd: "Demo Yönetici", kararGerekcesi: t.karar.gerekce, kararTarihi: topla(DEMO_BUGUN, t.gun + 1), uygulananFisIdleri: t.karar.fis ? JSON.stringify(t.karar.fis) : null } : {}),
      },
    });
    await prisma.denetimIzi.create({ data: { siteId, tablo: "DuzeltmeTalebi", kayitId: k.id, islem: "OLUSTUR", kullanici: t.kisi.ad, sonraki: JSON.stringify({ kayitTuru: t.kayitTuru, kayitId: t.kayitId, degisiklik: t.degisiklik, talepEden: t.kisi.ad }), neden: t.gerekce } });
    if (t.durum === "ONAYLANDI") await prisma.denetimIzi.create({ data: { siteId, tablo: "DuzeltmeTalebi", kayitId: k.id, islem: "TALEP_ONAY", kullanici: "Demo Yönetici", onceki: JSON.stringify({ durum: "BEKLIYOR" }), sonraki: JSON.stringify({ durum: "ONAYLANDI", talepEden: t.kisi.ad, onaylayan: "Demo Yönetici" }), neden: t.gerekce } });
    if (t.durum === "REDDEDILDI") await prisma.denetimIzi.create({ data: { siteId, tablo: "DuzeltmeTalebi", kayitId: k.id, islem: "TALEP_RED", kullanici: "Demo Yönetici", onceki: JSON.stringify({ durum: "BEKLIYOR" }), sonraki: JSON.stringify({ durum: "REDDEDILDI", talepEden: t.kisi.ad }), neden: t.karar?.gerekce ?? "" } });
    return k;
  };

  // --- 3 BEKLIYOR (fiş YAZMAZ) ---
  const odemeler = await prisma.odeme.findMany({ where: { siteId, durum: "AKTIF", kaynak: "MANUEL", bankaHareketId: null, fisId: { not: null } }, orderBy: { tarih: "asc" }, take: 3 });
  const o1 = odemeler[0]!;
  const o1Deg = { tutarKurus: o1.tutarKurus, tarih: iso(o1.tarih), odeyenSifat: o1.odeyenSifat ?? "MALIK" };
  await talepYaz({
    kayitTuru: "ODEME", kayitId: o1.id, kisi: ayse, gun: -2, gerekce: "Makbuzdaki tutar ile kasa sayımı uyuşmuyor; rakamlar yer değiştirmiş.",
    degisiklik: [{ alan: "tutarKurus", once: o1.tutarKurus, sonra: o1.tutarKurus + 27000 }],
    imza: JSON.stringify({ d: "AKTIF", ...o1Deg, f: o1.fisId }),
  });
  const giderler = await prisma.gider.findMany({ where: { siteId, durum: "ONAYLI", tedarikciId: { not: null }, giderGrubuId: { not: null }, fisId: { not: null } }, orderBy: { donem: "desc" } });
  let g2 = null as (typeof giderler)[number] | null;
  for (const g of giderler) {
    const od = await prisma.giderOdeme.count({ where: { siteId, giderId: g.id, durum: "AKTIF" } });
    const dg = (await prisma.giderDagitim.count({ where: { siteId, giderId: g.id } })) + (await prisma.tahakkuk.count({ where: { siteId, giderId: g.id } }));
    if (od === 0 && dg === 0) { g2 = g; break; }
  }
  if (g2) {
    const gDeg = { tutarKurus: g2.tutarKurus, tarih: iso(g2.belgeTarihi!), vade: g2.sonOdeme ? iso(g2.sonOdeme) : null, belgeNo: g2.belgeNo ?? null };
    const yeniVade = iso(topla(gDeg.vade ?? gDeg.tarih, 10));
    await talepYaz({
      kayitTuru: "GIDER", kayitId: g2.id, kisi: ayse, gun: -1, gerekce: "Faturadaki son ödeme tarihi yanlış girilmiş; belge üzerinde 10 gün sonrası yazıyor.",
      degisiklik: [{ alan: "vade", once: gDeg.vade, sonra: yeniVade }],
      imza: JSON.stringify({ d: "ONAYLI", ...gDeg, f: g2.fisId, o: 0 }),
    });
  }
  const kisiler = await prisma.kisi.findMany({ where: { siteId }, orderBy: { ad: "asc" } });
  const k3 = kisiler[2]!;
  await talepYaz({
    kayitTuru: "DAIRE_KISI", kayitId: k3.id, kisi: mehmet, gun: 0, gerekce: "Malik telefonunu yenilediğini bildirdi; kayıttaki numara eski.",
    degisiklik: [{ alan: "telefon", once: k3.telefon, sonra: "0555 000 00 88" }],
    imza: JSON.stringify({ ad: k3.ad, telefon: k3.telefon ?? null, eposta: k3.eposta ?? null }),
  });

  // --- geçmiş: 1 onaylı (DAIRE_KISI; alan GERÇEKTEN uygulanmış, para etkisi yok) + 1 reddedilmiş (ODEME; kayıt değişmedi) ---
  const k4 = kisiler[3]!;
  const eskiEposta = k4.eposta ?? null;
  const yeniEposta = eskiEposta ? eskiEposta.replace("@", ".guncel@") : "kisi.guncel@ornek.test";
  await prisma.kisi.update({ where: { id: k4.id }, data: { eposta: yeniEposta } });
  await prisma.denetimIzi.create({ data: { siteId, tablo: "Kisi", kayitId: k4.id, islem: "DUZELT", kullanici: "Demo Yönetici", onceki: JSON.stringify({ ad: k4.ad, telefon: k4.telefon, eposta: eskiEposta }), sonraki: JSON.stringify({ ad: k4.ad, telefon: k4.telefon, eposta: yeniEposta, talepEden: ayse.ad, onaylayan: "Demo Yönetici" }), neden: "Demo seed: onaylanmış düzeltme talebi" } });
  await talepYaz({
    kayitTuru: "DAIRE_KISI", kayitId: k4.id, kisi: ayse, gun: -9, gerekce: "E-posta adresi yazım hatalı; malik yeni adresini bildirdi.", durum: "ONAYLANDI", karar: { gerekce: null },
    degisiklik: [{ alan: "eposta", once: eskiEposta, sonra: yeniEposta }],
    imza: JSON.stringify({ ad: k4.ad, telefon: k4.telefon ?? null, eposta: eskiEposta }),
  });
  const o2 = odemeler[1]!;
  await talepYaz({
    kayitTuru: "ODEME", kayitId: o2.id, kisi: mehmet, gun: -12, gerekce: "Tahsilat tarihini bir gün geri almak istiyorum.", durum: "REDDEDILDI",
    karar: { gerekce: "Makbuz tarihi ve banka kaydı mevcut tarihle uyumlu; düzeltme gerekmiyor." },
    degisiklik: [{ alan: "tarih", once: iso(o2.tarih), sonra: iso(topla(iso(o2.tarih), -1)) }],
    imza: JSON.stringify({ d: "AKTIF", tutarKurus: o2.tutarKurus, tarih: iso(o2.tarih), odeyenSifat: o2.odeyenSifat ?? "MALIK", f: o2.fisId }),
  });
  return { kullanici: 2, bekleyen: g2 ? 3 : 2, gecmis: 2 };
}
