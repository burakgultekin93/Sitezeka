// RP-7 / RP4-1 (ONAY-71 3. adım, ONAY-79 = A): açılış (devir) bakiyesinin HESAP MOTORUNA işlenmesi.
// Açılış fişi (ACILIS; 120 DEVIR borç / 340 DEVIR alacak) defteri zaten doğru yazar. Motor yalnız Tahakkuk/Odeme okuduğu için devir ayrıca:
//   devir borcu   = Tahakkuk (kalem DEVIR, vade = açılış tarihi, fisId = AÇILIŞ FİŞİ — yeni fiş KESİLMEZ)
//   devir alacağı = Odeme (kaynak DEVIR, fisId = açılış fişi, kasasız, makbuzsuz) → motorda avans
// İDEMPOTENT: beklenen (fişten) − mevcut (Tahakkuk/Odeme) farkı kadar yazar; ikinci çalıştırma iş yapmaz. Fişi TERS edilmiş açılış atlanır.
// Gecikme tazminatı: ayarDonustur(devirTazminat) — varsayılan kapalı. Kayıt silinmez; her yazım DenetimIzi'ne düşer.
import { gun, iso, kilitGetir, type Istemci } from "./finans-ortak";

export interface DevirEksik { fisId: string; fisNo: number; tarih: string; cariId: string; daireId: string; tur: "BORC" | "ALACAK"; tutarKurus: number }

export interface DevirSonuc {
  eksikBorcAdet: number; eksikBorcKurus: number; eksikAlacakAdet: number; eksikAlacakKurus: number;
  etkilenenDaire: number; mahsupDegisecekOdeme: number;
  /** yalnız yazıldığında */
  yazilanTahakkuk: number; yazilanOdeme: number; tahsilatFisiYenilenen: number; ekFis: number;
}

/** Açılış fişlerinden beklenen devir ile motor kayıtlarını karşılaştırır; EKSİK parçaları döner (yazmaz). */
export async function devirEksikleriBul(c: Istemci, siteId: string): Promise<DevirEksik[]> {
  const fisler = await c.yevmiyeFis.findMany({
    where: { siteId, tur: "ACILIS", durum: "AKTIF", satirlar: { some: { kalemKodu: "DEVIR" } } },
    include: { satirlar: { where: { kalemKodu: "DEVIR", cariId: { not: null } } } }, orderBy: { no: "asc" },
  });
  if (!fisler.length) return [];
  const cariler = await c.cariHesap.findMany({ where: { siteId, tur: { in: ["UYE_MALIK", "UYE_KIRACI"] }, daireId: { not: null } }, select: { id: true, daireId: true } });
  const cariDaire = new Map(cariler.map((x) => [x.id, x.daireId!]));
  const out: DevirEksik[] = [];
  for (const f of fisler) {
    const bek = new Map<string, { b: number; a: number }>();
    for (const s of f.satirlar) {
      const x = bek.get(s.cariId!) ?? bek.set(s.cariId!, { b: 0, a: 0 }).get(s.cariId!)!;
      if (s.hesapKod === "120") x.b += s.borcKurus - s.alacakKurus;
      else if (s.hesapKod === "340") x.a += s.alacakKurus - s.borcKurus;
    }
    const tah = await c.tahakkuk.findMany({ where: { siteId, fisId: f.id, durum: "AKTIF", kalem: { kod: "DEVIR" } }, select: { cariId: true, tutarKurus: true } });
    const od = await c.odeme.findMany({ where: { siteId, fisId: f.id, durum: "AKTIF", kaynak: "DEVIR" }, select: { cariId: true, tutarKurus: true } });
    for (const [cariId, v] of bek) {
      const daireId = cariDaire.get(cariId);
      if (!daireId) continue; // üye carisi değil: motor kapsamı dışı
      const mevB = tah.filter((t) => t.cariId === cariId).reduce((s, t) => s + t.tutarKurus, 0);
      const mevA = od.filter((o) => o.cariId === cariId).reduce((s, o) => s + o.tutarKurus, 0);
      if (v.b - mevB > 0) out.push({ fisId: f.id, fisNo: f.no, tarih: iso(f.tarih), cariId, daireId, tur: "BORC", tutarKurus: v.b - mevB });
      if (v.a - mevA > 0) out.push({ fisId: f.id, fisNo: f.no, tarih: iso(f.tarih), cariId, daireId, tur: "ALACAK", tutarKurus: v.a - mevA });
    }
  }
  return out;
}

async function devirKalemi(tx: Istemci, siteId: string): Promise<string> {
  const k = await tx.kalem.findUnique({ where: { siteId_kod: { siteId, kod: "DEVIR" } } });
  return k?.id ?? (await tx.kalem.create({ data: { siteId, kod: "DEVIR", ad: "Devir" } })).id;
}

export interface DevirIslemSecenek {
  kullanici?: string;
  /** Mahsup/defter eşitleme ağır yolu zorla (onarım betiği); kurulumda yalnız gerektiğinde çalışır. */
  zorlaTam?: boolean;
}

/**
 * Eksik devir kayıtlarını yazar ve etkilenen dairelerde motor/DB mahsubunu + defteri eşitler.
 * Kurulum ve aktarım AÇILIŞ FİŞİNİ yazdıktan hemen sonra aynı transaction'da çağırır; onarım betiği mevcut siteler için çağırır.
 */
export async function devirMotoraIsle(tx: Istemci, siteId: string, bugun: string, sec: DevirIslemSecenek = {}): Promise<DevirSonuc> {
  const eksik = await devirEksikleriBul(tx, siteId);
  const sonuc: DevirSonuc = {
    eksikBorcAdet: eksik.filter((e) => e.tur === "BORC").length, eksikBorcKurus: eksik.filter((e) => e.tur === "BORC").reduce((s, e) => s + e.tutarKurus, 0),
    eksikAlacakAdet: eksik.filter((e) => e.tur === "ALACAK").length, eksikAlacakKurus: eksik.filter((e) => e.tur === "ALACAK").reduce((s, e) => s + e.tutarKurus, 0),
    etkilenenDaire: new Set(eksik.map((e) => e.daireId)).size, mahsupDegisecekOdeme: 0, yazilanTahakkuk: 0, yazilanOdeme: 0, tahsilatFisiYenilenen: 0, ekFis: 0,
  };
  if (!eksik.length) return sonuc;
  const daireIds = [...new Set(eksik.map((e) => e.daireId))];
  const ayarSatiri = await tx.siteAyar.findUniqueOrThrow({ where: { siteId } });
  const kullanici = sec.kullanici ?? "sistem (devir)";

  const kalemId = await devirKalemi(tx, siteId);
  for (const e of eksik) {
    if (e.tur === "BORC") {
      const t = await tx.tahakkuk.create({
        data: { siteId, daireId: e.daireId, kalemId, donem: e.tarih.slice(0, 7), tutarKurus: e.tutarKurus, vade: gun(e.tarih), cariId: e.cariId, fisId: e.fisId, aciklama: `Devir borcu (açılış fişi #${e.fisNo})` },
      });
      await tx.denetimIzi.create({ data: { siteId, tablo: "Tahakkuk", kayitId: t.id, islem: "OLUSTUR", kullanici, sonraki: JSON.stringify({ kalem: "DEVIR", tutarKurus: e.tutarKurus, fisNo: e.fisNo, vade: e.tarih }), neden: "Açılış (devir) borcu hesap motoruna işlendi (RP4-1)" } });
      sonuc.yazilanTahakkuk++;
    } else {
      const o = await tx.odeme.create({
        data: { siteId, daireId: e.daireId, tutarKurus: e.tutarKurus, tarih: gun(e.tarih), kaynak: "DEVIR", cariId: e.cariId, kasaHesapId: null, yontem: "NAKIT", fisId: e.fisId },
      });
      await tx.denetimIzi.create({ data: { siteId, tablo: "Odeme", kayitId: o.id, islem: "OLUSTUR", kullanici, sonraki: JSON.stringify({ kaynak: "DEVIR", tutarKurus: e.tutarKurus, fisNo: e.fisNo, tarih: e.tarih }), neden: "Açılış (devir) alacağı hesap motoruna işlendi (RP4-1)" } });
      sonuc.yazilanOdeme++;
    }
  }

  // Ağır yol: dairede devir dışı kayıt varsa (mevcut site) ya da aynı dairede hem devir borcu hem alacağı varsa motor kayıtları eşitlenir.
  const digerVar = await tx.tahakkuk.count({ where: { siteId, daireId: { in: daireIds }, durum: "AKTIF", kalem: { kod: { not: "DEVIR" } } } })
    + await tx.odeme.count({ where: { siteId, daireId: { in: daireIds }, durum: "AKTIF", kaynak: { not: "DEVIR" } } });
  const cift = daireIds.some((d) => eksik.some((e) => e.daireId === d && e.tur === "BORC") && eksik.some((e) => e.daireId === d && e.tur === "ALACAK"));
  if (sec.zorlaTam || digerVar > 0 || cift) {
    const { mahsupFarkliOdemeler, mahsupYenile, tahsilatFisiYenileTx } = await import("./tahsilat");
    const { defterEsitle } = await import("./borclandirma");
    const kilit = await kilitGetir(tx, siteId);
    const farkli = await mahsupFarkliOdemeler(tx, siteId, daireIds, ayarSatiri, bugun);
    sonuc.mahsupDegisecekOdeme = farkli.length;
    await mahsupYenile(tx, siteId, daireIds, ayarSatiri, bugun);
    for (const odemeId of farkli) {
      const r = await tahsilatFisiYenileTx(tx, siteId, odemeId, bugun, "Devir bakiyesi motora işlendi: eski borç (devir) önce mahsup edilir (RP4-1, ESKI_BORC_ONCE)");
      if (r.yenilendi) sonuc.tahsilatFisiYenilenen++;
    }
    sonuc.ekFis = await defterEsitle(tx, siteId, daireIds, bugun, siteId, ayarSatiri, kilit, "DevirMotor", true);
  }
  return sonuc;
}
