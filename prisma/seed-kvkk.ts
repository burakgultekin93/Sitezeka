// V3-H2b seed: sahte KVKK kayıtları (gerçek isim/TCKN yok). Kilit demo rakamlarına dokunmaz.
import type { PrismaClient } from "@prisma/client";
import { DEMO_BUGUN } from "../packages/hesap/src/index";

const gun = (s: string) => new Date(`${s}T00:00:00.000Z`);
const topla = (s: string, n: number) => { const d = gun(s); d.setUTCDate(d.getUTCDate() + n); return d; };

export async function kvkkSeed(prisma: PrismaClient, siteId: string): Promise<{ riza: number; basvuru: number; okundu: number }> {
  const SURUM = "0.1";
  const riza = [
    { d: "B-9", islem: "VERILDI", t: -20 }, { d: "B-3", islem: "VERILDI", t: -18 }, { d: "A-2", islem: "VERILDI", t: -15 },
    { d: "B-11", islem: "VERILDI", t: -12 }, { d: "B-11", islem: "GERI_ALINDI", t: -3 },
  ];
  for (const r of riza) {
    const k = await prisma.rizaKaydi.create({ data: { siteId, daireId: r.d, rizaKodu: "R-1", islem: r.islem, surum: SURUM, tarih: topla(DEMO_BUGUN, r.t) } });
    await prisma.denetimIzi.create({ data: { siteId, tablo: "RizaKaydi", kayitId: k.id, islem: "OLUSTUR", kullanici: `sakin:${r.d}`, sonraki: JSON.stringify({ rizaKodu: "R-1", islem: r.islem }), neden: "Demo seed: rıza kaydı" } });
  }
  // B-3: demo davet akışı (/d/DEMOJETONBUC) "Okudum" kapısını göstermek için okundu kaydı YOK; yalnız B-9 okumuş.
  for (const d of ["B-9"]) {
    const k = await prisma.aydinlatmaOkundu.create({ data: { siteId, daireId: d, metinKodu: "aydinlatma", surum: SURUM, tarih: topla(DEMO_BUGUN, -20) } });
    await prisma.denetimIzi.create({ data: { siteId, tablo: "AydinlatmaOkundu", kayitId: k.id, islem: "OLUSTUR", kullanici: `sakin:${d}`, sonraki: JSON.stringify({ metinKodu: "aydinlatma", surum: SURUM }), neden: "Demo seed: aydınlatma okundu" } });
  }
  const basvurular = [
    { basvuran: "Demo Sakin Ayşe (sahte)", daireKod: "B-3", talepTuru: "SILME", aciklama: "Komşu rehberindeki kaydımın silinmesini istiyorum.", gun: -24 }, // 6 gün kaldı
    { basvuran: "Demo Sakin Veli (sahte)", daireKod: "A-2", talepTuru: "BILGI", aciklama: "Hakkımda hangi verilerin işlendiğini öğrenmek istiyorum.", gun: -5 }, // 25 gün kaldı
  ];
  for (const b of basvurular) {
    const alinma = topla(DEMO_BUGUN, b.gun);
    const k = await prisma.kvkkBasvuru.create({ data: { siteId, basvuran: b.basvuran, daireKod: b.daireKod, talepTuru: b.talepTuru, aciklama: b.aciklama, alinmaTarihi: alinma, sonTarih: topla(alinma.toISOString().slice(0, 10), 30) } });
    await prisma.denetimIzi.create({ data: { siteId, tablo: "KvkkBasvuru", kayitId: k.id, islem: "OLUSTUR", kullanici: `sakin:${b.daireKod}`, sonraki: JSON.stringify({ talepTuru: b.talepTuru }), neden: "Demo seed: KVKK başvurusu" } });
  }
  return { riza: riza.length, basvuru: basvurular.length, okundu: 2 };
}
