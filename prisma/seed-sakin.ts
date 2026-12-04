// P1-1-B seed: sahte sakin davetleri, site belgeleri, duyurular. Gerçek isim/telefon yok (0555 000 00xx serisi). Kilit demo rakamlarına dokunmaz.
// Davet jeton özeti: apps/web/src/lib/veri/sakin-davet.ts jetonOzeti ile AYNI formül (sha256("sakin-davet:"+jeton)). Demo jetonları (sahte): bkz. DEMO_JETON.
import { createHash } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { DEMO_BUGUN } from "../packages/hesap/src/index";

const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);
const topla = (s: string, n: number) => { const d = gun(s); d.setUTCDate(d.getUTCDate() + n); return d; };
const ozet = (j: string) => createHash("sha256").update(`sakin-davet:${j}`).digest("hex");
/** B-3 daveti GONDERILDI_DEMO ve KULLANILMAMIŞ: e2e/demoda /d/DEMOJETONBUC ile girilir (OTP demo kodu ekranda). */
export const DEMO_JETON_B3 = "DEMOJETONBUC";

export async function sakinSeed(prisma: PrismaClient, siteId: string, daireId: Record<string, string>): Promise<{ davet: number; belge: number; duyuru: number }> {
  const site = await prisma.site.findUniqueOrThrow({ where: { id: siteId } });
  const metin = `${site.ad} sakin portali daveti. Giris: sz.demo/d/************ Bilgi: sz.demo/kvkk`;
  const sonGecerlilik = topla(DEMO_BUGUN, 365);
  const davetler = [
    { d: "B-7", tel: "05550000007", durum: "GONDERILDI_DEMO", jeton: "DEMOJETONB7A", giris: topla(DEMO_BUGUN, -2) },
    { d: "B-3", tel: "05550000027", durum: "GONDERILDI_DEMO", jeton: DEMO_JETON_B3, giris: null },
    { d: "B-9", tel: "05550000034", durum: "ONAYLANDI", jeton: null, giris: null },
    { d: "B-11", tel: "05550000037", durum: "TASLAK", jeton: null, giris: null },
    { d: "B-12", tel: "05550000039", durum: "TASLAK", jeton: null, giris: null },
    { d: "B-1", tel: "05550000024", durum: "TASLAK", jeton: null, giris: null },
  ];
  for (const v of davetler) {
    const gonderildi = v.durum === "GONDERILDI_DEMO";
    const k = await prisma.sakinDavet.create({
      data: {
        siteId, daireId: daireId[v.d]!, telefon: v.tel, durum: v.durum,
        onayTarihi: v.durum === "TASLAK" ? null : topla(DEMO_BUGUN, -5), onaylayan: v.durum === "TASLAK" ? null : "yonetici",
        jetonHash: gonderildi ? ozet(v.jeton!) : null, sonGecerlilik: gonderildi ? sonGecerlilik : null,
        gonderimTarihi: gonderildi ? topla(DEMO_BUGUN, -4) : null, metin: gonderildi ? metin : null, girisTarihi: v.giris,
      },
    });
    await prisma.denetimIzi.create({ data: { siteId, tablo: "SakinDavet", kayitId: k.id, islem: "OLUSTUR", kullanici: "yonetici", sonraki: JSON.stringify({ daire: v.d, durum: v.durum }), neden: "Demo seed: sakin daveti" } });
    if (gonderildi) {
      // Bağlı OTP kullanıcısı (B-7 demo sakini zaten var; upsert). Yönetim rolü olan numaralar seçilmedi.
      const u = await prisma.kullanici.upsert({ where: { telefon: v.tel }, update: {}, create: { telefon: v.tel, ad: `Sakin ${v.d}` } });
      const var_ = await prisma.kullaniciRol.findFirst({ where: { kullaniciId: u.id, siteId, rol: "SAKIN" } });
      if (!var_) await prisma.kullaniciRol.create({ data: { kullaniciId: u.id, siteId, rol: "SAKIN", daireId: daireId[v.d]! } });
    }
  }
  const belgeler = [
    { tur: "KARAR", baslik: "2026 Olağan Genel Kurul Kararları (özet)", tarih: "2026-03-14", yol: "karar-2026-ozet.html", acik: true },
    { tur: "KARAR", baslik: "Yönetim kurulu kararı: yakıt alım planı", tarih: "2026-09-12", yol: "kurul-karari-yakit.html", acik: false },
    { tur: "BILANCO", baslik: "2025 yıllık gelir-gider özeti", tarih: "2026-03-01", yol: "bilanco-2025-ozet.html", acik: false },
  ];
  for (const b of belgeler) {
    const k = await prisma.siteBelgesi.create({ data: { siteId, tur: b.tur, baslik: b.baslik, tarih: gun(b.tarih), dosyaYolu: b.yol, sakineAcik: b.acik, acilmaTarihi: b.acik ? topla(DEMO_BUGUN, -10) : null, acan: b.acik ? "yonetici" : null } });
    await prisma.denetimIzi.create({ data: { siteId, tablo: "SiteBelgesi", kayitId: k.id, islem: "OLUSTUR", kullanici: "yonetici", sonraki: JSON.stringify({ baslik: b.baslik, sakineAcik: b.acik }), neden: "Demo seed: site belgesi" } });
  }
  const duyurular = [
    { baslik: "Asansör bakımı", metin: "Salı günü 10:00–12:00 arasında asansör bakımı yapılacaktır (sahte demo duyurusu).", g: -2 },
    { baslik: "Kış dönemi yakıt alımı tamamlandı", metin: "Yakıt alımı tamamlanmıştır; dağılım sayaç okumalarına göre yapılacaktır (sahte demo duyurusu).", g: -9 },
    { baslik: "Bahçe düzenleme çalışması", metin: "Bahçe düzenleme çalışması hafta sonu tamamlanacaktır (sahte demo duyurusu).", g: -20 },
  ];
  for (const d of duyurular) {
    await prisma.duyuru.create({ data: { siteId, baslik: d.baslik, metin: d.metin, yayinTarihi: topla(DEMO_BUGUN, d.g) } });
  }
  return { davet: davetler.length, belge: belgeler.length, duyuru: duyurular.length };
}
