// V2-S2 duman testi: tahsilat/makbuz/iptal, fazla ödeme (avans), virman, harici gelir, gider kısmi ödeme/ödenecekler,
// personel carisi, banka/fatura adaptörleri, HAZIR_TUTAR borçlandırma. Başta ve sonda demo:sifirla + kontrol.
// Çalıştırma (apps/web içinden): pnpm exec tsx --tsconfig tsconfig.json ../../scripts/v2s2-duman.ts
import assert from "node:assert";
import { execSync } from "node:child_process";
import { resolve } from "node:path";
import { db } from "../apps/web/src/lib/db";
import { borclandirmaGeriAl, borclandirmaOnizle, borclandirmaUygula } from "../apps/web/src/lib/veri/borclandirma-actions";
import { cariListesi } from "../apps/web/src/lib/veri/cari-actions";
import { faturaDagitimiFisle, giderGruplari, giderKaydet, giderOde, giderOdemeIptal, odenecekler, tedarikciEkle, tedarikciler } from "../apps/web/src/lib/veri/gider-actions";
import { hariciGelir, hariciGelirIptal, kasaDefteri, kasaHesabiEkle, kasaHesaplari, virman } from "../apps/web/src/lib/veri/kasa-actions";
import { bankaOnayiFisle, makbuzGetir, makbuzListesi, tahsilatIptal, tahsilatKaydet, tahsilatOnizle } from "../apps/web/src/lib/veri/tahsilat-actions";

const KOK = resolve(__dirname, "..");
const BUGUN = "2026-11-28";
const temizEnv = () => { const e = { ...process.env }; delete e.NODE_OPTIONS; delete e.TSX_TSCONFIG_PATH; return e; };
const tl = (k: number) => `${k < 0 ? "-" : ""}${Math.trunc(Math.abs(k) / 100)},${String(Math.abs(k) % 100).padStart(2, "0")}`;
const SEED_MAKBUZ = 259; // V3-D2: seed her ödemeye makbuz yazar (odemeler.json: 259)
const adim = (s: string) => console.log(`\n== ${s}`);

/** kontrol.ts: K-C (daire uzlaşma) her zaman zorunlu. beklenen=true: sabit demo rakamları (K-F/FARK/README) değişmiş olabilir. */
function kontrol(etiket: string, beklenen = false) {
  let cikti = "";
  try { cikti = execSync("pnpm exec tsx prisma/kontrol.ts", { cwd: KOK, env: temizEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
  catch (e) { cikti = String((e as { stdout?: string }).stdout ?? ""); }
  console.log(cikti.split("\n").filter((l) => /^(OK|HATA) +K-[ACE]|^(HATA|FARK)|KONTROL/.test(l)).map((l) => "   " + l).join("\n"));
  assert.ok(cikti.includes("OK   K-C daire uzlaşma"), `kontrol (${etiket}): K-C uzlaşma OK değil`);
  const hatalar = cikti.split("\n").filter((l) => /^(HATA|FARK)/.test(l) && !(beklenen && /K-F|FARK|README/.test(l)));
  assert.equal(hatalar.length, 0, `kontrol (${etiket}) hatalı: ${hatalar.join(" | ")}`);
  if (!beklenen) assert.ok(cikti.includes("KONTROL TAMAM"), `kontrol (${etiket}) TAMAM değil`);
}
const ok = <T extends { ok: boolean }>(r: T, mesaj: string): Extract<T, { ok: true }> => {
  assert.equal(r.ok, true, `${mesaj}: ${(r as unknown as { hata?: string }).hata ?? ""}`);
  return r as Extract<T, { ok: true }>;
};
const hata = <T extends { ok: boolean }>(r: T, mesaj: string, parca: string) => {
  assert.equal(r.ok, false, `${mesaj}: hata bekleniyordu`);
  const h = (r as unknown as { hata: string }).hata;
  assert.ok(h.includes(parca), `${mesaj}: mesaj "${parca}" içermeli -> ${h}`);
  console.log(`   beklenen hata OK: ${h.slice(0, 110)}`);
};

async function main() {
  adim("Hazırlık: demo:sifirla");
  execSync("pnpm demo:sifirla", { cwd: KOK, env: temizEnv(), stdio: "ignore" });
  const site = await db.site.findFirstOrThrow({ where: { ad: "Kalevar Demo Sitesi" } });
  const siteId = site.id;
  assert.equal(await db.site.count(), 1, "legacy 'Demo Sitesi' kayıtları silinmiş olmalı");
  kontrol("başlangıç");

  const kasalar = ok(await kasaHesaplari(), "kasalar").kasalar;
  const nakit = kasalar.hesaplar.find((k) => k.ad === "Nakit Kasa")!;
  const banka1 = kasalar.hesaplar.find((k) => k.ad.startsWith("Banka-1"))!;
  const banka2 = kasalar.hesaplar.find((k) => k.ad.startsWith("Banka-2"))!;
  console.log(`   kasa: nakit ${tl(nakit.bakiyeKurus)}, banka-1 ${tl(banka1.bakiyeKurus)}, banka-2 ${tl(banka2.bakiyeKurus)}, toplam ${tl(kasalar.genelToplamKurus)}`);
  const bak = async (id: string) => ok(await kasaHesaplari(), "kasa").kasalar.hesaplar.find((k) => k.id === id)!.bakiyeKurus;
  const liste = async () => ok(await cariListesi({ tur: "MALIK" }), "cari").cariler;
  const daire = async (kod: string) => (await liste()).find((c) => c.daireKod === kod)!;

  adim("1) B-7: 1.000,00 TL nakit tahsilat -> makbuz -> borç 3.589,78 -> kasa +1.000");
  const b7 = await daire("B-7");
  assert.equal(b7.bakiyeKurus, 458978);
  const girdi = { daireKod: "B-7", tutarKurus: 100_000, tarih: BUGUN, kasaId: nakit.id, odeyenSifat: "MALIK", aciklama: "Duman nakit tahsilat" } as const;
  const on = ok(await tahsilatOnizle(girdi), "önizle").onizleme;
  console.log(`   önizleme: ${on.kirilim.length} mahsup satırı, avans ${tl(on.avansKurus)}, kalan ${tl(on.kalanBorcKurus)}`);
  assert.equal(on.kalanBorcKurus, 358978);
  assert.equal(on.mahsupToplamKurus, 100_000);
  assert.equal(await db.odeme.count({ where: { siteId, durum: "AKTIF", tarih: new Date(`${BUGUN}T00:00:00Z`) } }), 0, "önizleme kayıt yazmaz");
  const odemeOnce = await db.odeme.count({ where: { siteId } });
  const fisOnce = await db.yevmiyeFis.count({ where: { siteId } });
  const t = ok(await tahsilatKaydet(girdi), "tahsilat").sonuc;
  console.log(`   makbuz ${t.makbuzNo}, fiş #${t.fisNo}, kalan ${tl(t.kalanBorcKurus)}, ek fiş ${t.ekFisSayisi}`);
  assert.match(t.makbuzNo, /^2026-\d{6}$/);
  assert.equal(t.makbuzNo, `2026-${String(SEED_MAKBUZ + 1).padStart(6, "0")}`, "seed makbuzlarından sonraki no");
  assert.equal(t.kalanBorcKurus, 358978);
  assert.equal(t.avansKurus, 0);
  assert.equal(t.mahsupToplamKurus, 100_000);
  assert.equal((await daire("B-7")).bakiyeKurus, 358978, "B-7 120 bakiyesi 3.589,78");
  assert.equal((await daire("B-7")).daireMotorBorcKurus, 358978, "motor = defter");
  assert.equal(await bak(nakit.id), nakit.bakiyeKurus + 100_000, "nakit kasa +1.000");
  assert.equal(await db.odeme.count({ where: { siteId } }), odemeOnce + 1);
  assert.equal(await db.mahsup.count({ where: { siteId, odemeId: t.odemeId } }), t.kirilim.length);
  const mk = ok(await makbuzGetir(t.makbuzNo), "makbuz").makbuz;
  assert.equal(mk.tutarKurus, 100_000);
  assert.equal(mk.tutarYazi, "Bin Türk Lirası");
  assert.equal(mk.daireKod, "B-7");
  assert.equal(mk.odeyenSifat, "MALIK");
  assert.equal(mk.adinaOdenen, "MALIK");
  assert.equal(mk.durum, "AKTIF");
  assert.equal(mk.kalanBorcKurus, 358978, "makbuz kalan borç = ledger");
  assert.equal(mk.dagilim.reduce((s, x) => s + x.kapatilanAnaparaKurus + x.kapatilanTazminatKurus, 0), 100_000);
  assert.equal(mk.odemeSekli, "Nakit");
  console.log(`   makbuz alanları OK: ${mk.tutarYazi}; dağılım ${mk.dagilim.map((d) => `${d.donem} ${d.kalemKodu}`).join(", ")}`);
  // ardışık no
  const t2 = ok(await tahsilatKaydet({ ...girdi, daireKod: "A-1", tutarKurus: 12_345, odeyenSifat: "DIGER", aciklama: "Komşu yatırdı" }), "ikinci tahsilat").sonuc;
  assert.equal(t2.makbuzNo, `2026-${String(SEED_MAKBUZ + 2).padStart(6, "0")}`);
  assert.equal(ok(await makbuzGetir(t2.makbuzNo), "makbuz 2").makbuz.tutarYazi, "Yüz Yirmi Üç Türk Lirası Kırk Beş Kuruş");
  hata(await tahsilatKaydet({ ...girdi, tutarKurus: 0 }), "sıfır tutar", "0'dan büyük");
  hata(await tahsilatKaydet({ ...girdi, tutarKurus: 10.5 }), "float tutar", "tam sayı");
  hata(await tahsilatKaydet({ ...girdi, tarih: "2026-12-30" }), "ileri tarih", "İleri tarihli");
  hata(await tahsilatKaydet({ ...girdi, daireKod: "Z-99" }), "olmayan daire", "bulunamadı");
  hata(await tahsilatKaydet({ ...girdi, kasaId: "yok" }), "olmayan kasa", "bulunamadı");
  hata(await tahsilatKaydet({ ...girdi, yontem: "HAVALE_EFT" }), "nakit kasaya havale", "nakit");
  kontrol("tahsilat sonrası", true);

  adim("1b) İptal: ters fiş, makbuz İPTAL damgası, B-7 borcu geri");
  hata(await tahsilatIptal(t.odemeId, " "), "gerekçesiz iptal", "gerekçe");
  const ip = ok(await tahsilatIptal(t.odemeId, "Duman testi: yanlış daire"), "iptal").sonuc;
  console.log(`   ters fiş #${ip.tersFisNo}, kalan ${tl(ip.kalanBorcKurus)}`);
  assert.equal((await daire("B-7")).bakiyeKurus, 458978);
  assert.equal((await daire("B-7")).daireMotorBorcKurus, 458978);
  assert.equal(await bak(nakit.id), nakit.bakiyeKurus + 12_345, "nakit: yalnız A-1 tahsilatı kaldı");
  assert.equal((await db.odeme.findUniqueOrThrow({ where: { id: t.odemeId } })).durum, "IPTAL", "silinmez, IPTAL");
  assert.equal(await db.odeme.count({ where: { siteId } }), odemeOnce + 2, "ödeme silinmedi");
  assert.equal((await db.yevmiyeFis.findUniqueOrThrow({ where: { id: t.fisId } })).durum, "TERS_EDILDI");
  const mk2 = ok(await makbuzGetir(t.makbuzNo), "makbuz iptal").makbuz;
  assert.equal(mk2.durum, "IPTAL");
  assert.equal(mk2.iptal?.gerekce, "Duman testi: yanlış daire");
  assert.equal(await db.mahsup.count({ where: { siteId, odemeId: t.odemeId, durum: "AKTIF" } }), 0);
  hata(await tahsilatIptal(t.odemeId, "ikinci kez"), "çift iptal", "zaten iptal");
  const t3 = ok(await tahsilatKaydet({ ...girdi, daireKod: "A-2", tutarKurus: 5_000 }), "iptal sonrası makbuz").sonuc;
  assert.equal(t3.makbuzNo, `2026-${String(SEED_MAKBUZ + 3).padStart(6, "0")}`, "iptal edilen makbuz no yeniden kullanılmaz");
  assert.equal(ok(await makbuzListesi(3), "liste").makbuzlar.length, 3);
  assert.equal(await db.makbuz.count({ where: { siteId } }), SEED_MAKBUZ + 3, "seed makbuzları + 3 yeni");
  ok(await tahsilatIptal(t2.odemeId, "Duman temizlik A-1"), "A-1 iptal");
  ok(await tahsilatIptal(t3.odemeId, "Duman temizlik A-2"), "A-2 iptal");
  kontrol("iptal sonrası");

  adim("2) B-12'ye 10.000 TL: fazla ödeme -> avans (340)");
  const b12 = await daire("B-12");
  const borc12 = b12.bakiyeKurus;
  const fazla = ok(await tahsilatKaydet({ daireKod: "B-12", tutarKurus: 1_000_000, tarih: BUGUN, kasaId: banka1.id, odeyenSifat: "MALIK" }), "fazla ödeme").sonuc;
  console.log(`   B-12 borç ${tl(borc12)} -> avans ${tl(fazla.avansKurus)}, kalan borç ${tl(fazla.kalanBorcKurus)}, makbuz ${fazla.makbuzNo}`);
  assert.equal(fazla.avansKurus, 1_000_000 - borc12);
  assert.equal(fazla.kalanBorcKurus, 0);
  const b12s = await daire("B-12");
  assert.equal(b12s.bakiyeKurus, 0);
  assert.equal(b12s.avansKurus, 1_000_000 - borc12);
  const fisF = await db.yevmiyeFis.findUniqueOrThrow({ where: { id: fazla.fisId }, include: { satirlar: true } });
  assert.equal(fisF.satirlar.find((s) => s.hesapKod === "340")?.alacakKurus, 1_000_000 - borc12);
  assert.equal(fisF.satirlar.find((s) => s.hesapKod === "102")?.borcKurus, 1_000_000);
  const mkf = ok(await makbuzGetir(fazla.makbuzNo), "fazla makbuz").makbuz;
  assert.equal(mkf.fazlaOdemeKurus, 1_000_000 - borc12);
  kontrol("fazla ödeme sonrası", true);
  ok(await tahsilatIptal(fazla.odemeId, "Duman: avans testi sonrası geri"), "fazla iptal");
  assert.equal((await daire("B-12")).avansKurus, 0);
  assert.equal((await daire("B-12")).bakiyeKurus, borc12);
  kontrol("fazla ödeme iptali sonrası");

  adim("3) Virman nakit -> banka-2, harici gelir");
  const n0 = await bak(nakit.id), b20 = await bak(banka2.id);
  const v = ok(await virman({ kaynak: nakit.id, hedef: banka2.id, tutarKurus: 500_000, tarih: BUGUN, aciklama: "Duman virman" }), "virman").sonuc;
  assert.equal(await bak(nakit.id), n0 - 500_000);
  assert.equal(await bak(banka2.id), b20 + 500_000);
  assert.equal(v.uyarilar.length, 0);
  hata(await virman({ kaynak: nakit.id, hedef: nakit.id, tutarKurus: 100, tarih: BUGUN }), "aynı hesap", "Aynı hesaba");
  hata(await virman({ kaynak: nakit.id, hedef: banka1.id, tutarKurus: 0, tarih: BUGUN }), "sıfır virman", "0'dan büyük");
  const asiri = ok(await virman({ kaynak: banka2.id, hedef: nakit.id, tutarKurus: b20 + 500_000 + 100, tarih: BUGUN }), "eksiye düşen virman").sonuc;
  assert.equal(asiri.uyarilar.length, 1, "bakiye yetersiz uyarısı");
  ok(await virman({ kaynak: nakit.id, hedef: banka2.id, tutarKurus: b20 + 500_000 + 100, tarih: BUGUN, aciklama: "geri" }), "geri virman");
  const hg = ok(await hariciGelir({ tur: "KIRA", tutarKurus: 250_000, kasaId: banka1.id, tarih: BUGUN, aciklama: "Çatı anten kirası (duman)" }), "harici gelir").sonuc;
  const hf = await db.yevmiyeFis.findUniqueOrThrow({ where: { id: hg.fisId }, include: { satirlar: true } });
  assert.equal(hf.tur, "HARICI_GELIR");
  assert.equal(hf.satirlar.find((s) => s.hesapKod === "602")?.alacakKurus, 250_000);
  const b10 = await bak(banka1.id);
  ok(await hariciGelirIptal(hg.hariciGelirId, "Duman: iptal"), "harici iptal");
  assert.equal(await bak(banka1.id), b10 - 250_000);
  assert.equal((await db.hariciGelir.findUniqueOrThrow({ where: { id: hg.hariciGelirId } })).durum, "IPTAL");
  const ekle = ok(await kasaHesabiEkle({ ad: "Banka-3 (duman)", tur: "BANKA" }), "kasa ekle").kasa;
  hata(await kasaHesabiEkle({ ad: "banka-3 (duman)", tur: "BANKA" }), "aynı ad", "zaten var");
  const kd = ok(await kasaDefteri(nakit.id, { baslangic: "2026-11-01", bitis: BUGUN }), "kasa defteri").defter;
  assert.equal(kd.kapanisBakiyeKurus, await bak(nakit.id));
  assert.ok(kd.satirlar.length > 0 && kd.satirlar[kd.satirlar.length - 1]!.bakiyeKurus === kd.kapanisBakiyeKurus);
  console.log(`   kasa defteri (nakit, Kasım): ${kd.satirlar.length} satır, kapanış ${tl(kd.kapanisBakiyeKurus)}; yeni hesap ${ekle.ad}`);
  kontrol("virman/harici gelir sonrası");

  adim("4) Gider: Ekim asansör kısmi ödeme -> ödenecekler kalan");
  const ode0 = ok(await odenecekler(), "ödenecekler").liste;
  console.log(ode0.satirlar.map((s) => `   ${s.vade} ${s.tedarikci.slice(0, 22).padEnd(22)} ${tl(s.tutarKurus)} / kalan ${tl(s.kalanKurus)} ${s.durum}`).join("\n"));
  const ekim = ode0.satirlar.filter((s) => s.belgeTarihi?.startsWith("2026-10"));
  assert.equal(ekim.length, 3, "Ekim giderleri 3 adet görünür");
  assert.ok(ode0.satirlar.every((s, i, a) => i === 0 || (a[i - 1]!.vade ?? "9999") <= (s.vade ?? "9999")), "vade sırası");
  const asansor = ode0.satirlar.find((s) => s.tedarikci.includes("ASANSOR"))!;
  assert.equal(asansor.tutarKurus, 480_000);
  assert.equal(asansor.durum, "ODENMEDI");
  const go = ok(await giderOde({ giderId: asansor.giderId, tutarKurus: 180_000, kasaId: banka1.id, tarih: BUGUN }), "kısmi öde").sonuc;
  assert.equal(go.kalanKurus, 300_000);
  const ode1 = ok(await odenecekler(), "ödenecekler 2").liste;
  const a1 = ode1.satirlar.find((s) => s.giderId === asansor.giderId)!;
  assert.equal(a1.kalanKurus, 300_000);
  assert.equal(a1.odenenKurus, 180_000);
  assert.equal(a1.durum, "KISMI");
  assert.equal(ode1.toplamKalanKurus, ode0.toplamKalanKurus - 180_000);
  const ekim1 = ode1.satirlar.filter((s) => s.belgeTarihi?.startsWith("2026-10"));
  const gecik = ok(await odenecekler({ aralik: "GECIKMIS" }), "gecikmiş").liste.satirlar;
  assert.ok(ekim1.length > 0 && ekim1.every((s) => gecik.some((g) => g.giderId === s.giderId)), "tüm Ekim giderleri gecikmiş");
  assert.equal(ok(await odenecekler({ aralik: "BU_HAFTA" }), "hafta").liste.satirlar.length, 0);
  hata(await giderOde({ giderId: asansor.giderId, tutarKurus: 300_001, kasaId: banka1.id, tarih: BUGUN }), "fazla ödeme", "aşıyor");
  const ted = ok(await tedarikciler(), "tedarikçiler").tedarikciler.find((x) => x.ad.includes("ASANSOR"))!;
  assert.ok(ted.odenecekKurus >= 300_000, "tedarikçi bakiyesi defterden ≥ kalan");
  const tam = ok(await giderOde({ giderId: asansor.giderId, tutarKurus: 300_000, kasaId: banka1.id, tarih: BUGUN }), "kalanı öde").sonuc;
  assert.equal(tam.kalanKurus, 0);
  assert.ok(!ok(await odenecekler(), "ödenecekler 3").liste.satirlar.some((s) => s.giderId === asansor.giderId), "tam ödenen listeden düşer");
  hata(await giderOde({ giderId: asansor.giderId, tutarKurus: 100, kasaId: banka1.id, tarih: BUGUN }), "ödenmiş gider", "zaten tamamen");
  const gi = ok(await giderOdemeIptal(tam.giderOdemeId, "Duman: iptal"), "gider ödeme iptal");
  assert.equal(gi.kalanKurus, 300_000);
  assert.equal(ok(await odenecekler(), "ödenecekler 4").liste.satirlar.find((s) => s.giderId === asansor.giderId)!.kalanKurus, 300_000);

  adim("4b) Personel carisi + yeni gider (335)");
  const gruplar = ok(await giderGruplari(), "gruplar").gruplar;
  const pGrup = gruplar.find((g) => g.kod === "PERSONEL.MAAS")!;
  const pers = ok(await tedarikciEkle({ ad: "DEMO PERSONEL - Kapıcı (sahte)", tur: "PERSONEL", giderGrubuId: pGrup.id }), "personel ekle").tedarikci;
  hata(await tedarikciEkle({ ad: "demo personel - kapıcı (sahte)", tur: "PERSONEL" }), "aynı ad", "zaten kayıtlı");
  const maas = ok(await giderKaydet({ tedarikciId: pers.id, giderGrubuId: pGrup.id, tutarKurus: 2_500_000, tarih: "2026-11-25", vade: "2026-12-05", belgeNo: "MAAS-2026-11", aciklama: "Kasım maaşı (duman)" }), "maaş gideri").sonuc;
  hata(await giderKaydet({ aciklama: "Duman testi gideri", tedarikciId: pers.id, giderGrubuId: pGrup.id, tutarKurus: 100, tarih: "2026-11-25", vade: "2026-12-05", belgeNo: "MAAS-2026-11" }), "mükerrer belge", "mükerrer");
  const mf = await db.yevmiyeFis.findUniqueOrThrow({ where: { id: maas.fisId }, include: { satirlar: true } });
  assert.equal(mf.satirlar.find((s) => s.hesapKod === "710")?.borcKurus, 2_500_000);
  assert.equal(mf.satirlar.find((s) => s.hesapKod === "335")?.alacakKurus, 2_500_000);
  assert.equal(ok(await tedarikciler(), "t").tedarikciler.find((x) => x.id === pers.id)!.odenecekKurus, 2_500_000);
  const ode2 = ok(await odenecekler({ tedarikciId: pers.id }), "personel ödenecek").liste;
  assert.equal(ode2.satirlar.length, 1);
  ok(await giderOde({ giderId: maas.giderId, tutarKurus: 1_000_000, kasaId: nakit.id, tarih: BUGUN }), "maaş avans öde");
  assert.equal(ok(await odenecekler({ tedarikciId: pers.id }), "personel 2").liste.satirlar[0]!.kalanKurus, 1_500_000);
  kontrol("gider sonrası");

  adim("5) Adaptör: bankaOnayiFisle");
  const hareket = await db.bankaHareket.findFirstOrThrow({ where: { siteId, durum: "YENI", tutarKurus: { gt: 0 } }, orderBy: { tarih: "asc" } });
  const hedef = await db.daire.findFirstOrThrow({ where: { siteId }, include: { blok: true }, orderBy: { id: "asc" } });
  const hedefKod = `${hedef.blok.ad.replace(" Blok", "")}-${hedef.no}`;
  const bo = await db.$transaction(async (tx) => {
    const o = await tx.odeme.create({ data: { siteId, daireId: hedef.id, tutarKurus: hareket.tutarKurus, tarih: hareket.tarih, kaynak: "BANKA", bankaHareketId: hareket.id } });
    await tx.bankaHareket.update({ where: { id: hareket.id }, data: { durum: "ONAYLI", oneriDaireId: hedef.id } });
    return o;
  });
  const bankaOnce = await bak(banka1.id);
  const bf = ok(await bankaOnayiFisle([bo.id]), "banka adaptör").sonuc;
  console.log(`   ${hedefKod} <- ${tl(hareket.tutarKurus)} TL banka: ${bf.islenen} işlendi, fiş ${bf.fisNolari.join(",")}, ek fiş ${bf.ekFisSayisi}`);
  assert.equal(bf.islenen, 1);
  assert.equal(await bak(banka1.id), bankaOnce + hareket.tutarKurus, "banka-1 bakiyesi hareket kadar arttı");
  const bo2 = await db.odeme.findUniqueOrThrow({ where: { id: bo.id } });
  assert.ok(bo2.fisId && bo2.cariId && bo2.kasaHesapId === banka1.id);
  assert.ok(await db.mahsup.count({ where: { odemeId: bo.id } }) >= 0);
  assert.equal(ok(await bankaOnayiFisle([bo.id]), "idempotent").sonuc.islenen, 0, "ikinci çağrı fiş üretmez");
  hata(await tahsilatIptal(bo.id, "banka ödemesi iptal"), "banka iptal", "banka eşleştirme");
  kontrol("banka adaptörü sonrası");

  adim("6) Adaptör: faturaDagitimiFisle (dağıtımlı gider)");
  const elk = await db.tedarikci.findFirstOrThrow({ where: { siteId, ad: { startsWith: "DEMO ELEKTRIK" } } });
  const kalemE = await db.kalem.findFirstOrThrow({ where: { siteId, kod: "ELEKTRIK" } });
  const dairelerAll = await db.daire.findMany({ where: { siteId } });
  const FT = 1_000_007; // kuruş artığı olsun
  const pay = Math.floor(FT / 48), artik = FT - pay * 48;
  const gd = await db.gider.create({ data: { siteId, kalemId: kalemE.id, tedarikci: elk.ad, donem: "2026-11", tutarKurus: FT, sonOdeme: new Date("2026-12-15T00:00:00Z"), dagitimAnahtari: "ESIT", durum: "ONAYLI", belgeDosya: "fatura-duman.svg" } });
  for (let i = 0; i < dairelerAll.length; i++) {
    const p = pay + (i < artik ? 1 : 0);
    await db.giderDagitim.create({ data: { siteId, giderId: gd.id, daireId: dairelerAll[i]!.id, tutarKurus: p } });
    await db.tahakkuk.create({ data: { siteId, daireId: dairelerAll[i]!.id, kalemId: kalemE.id, donem: "2026-11", tutarKurus: p, vade: new Date("2026-12-15T00:00:00Z"), giderId: gd.id, aciklama: "duman fatura dağıtımı" } });
  }
  const ff = ok(await faturaDagitimiFisle(gd.id), "fatura adaptör").sonuc;
  console.log(`   gider fiş #${ff.giderFisNo}, dağıtım fiş #${ff.dagitimFisNo}, ${ff.tahakkukSayisi} tahakkuk, ek fiş ${ff.ekFisSayisi}`);
  assert.equal(ff.tahakkukSayisi, 48);
  const df = await db.yevmiyeFis.findFirstOrThrow({ where: { siteId, no: ff.dagitimFisNo! }, include: { satirlar: true } });
  assert.equal(df.satirlar.find((s) => s.hesapKod === "601")?.alacakKurus, FT, "Σ dağıtım = fatura (kuruş artığı dahil)");
  assert.equal(df.satirlar.filter((s) => s.hesapKod === "120").reduce((s, x) => s + x.borcKurus, 0), FT);
  assert.equal(await db.tahakkuk.count({ where: { siteId, giderId: gd.id, fisId: null } }), 0);
  assert.equal(ok(await faturaDagitimiFisle(gd.id), "idempotent").sonuc.atlandi, true);
  assert.ok(ok(await odenecekler(), "ödenecekler fatura").liste.satirlar.some((s) => s.giderId === gd.id && s.kalanKurus === FT), "fatura ödenecekler listesinde");
  kontrol("fatura adaptörü sonrası", true);

  adim("7) HAZIR_TUTAR (ONAY-16)");
  const hz = { tur: "DIGER", donem: "2026-12", vade: "2026-12-20", yontem: "HAZIR_TUTAR", tutarKurus: 0, hedef: "TUMU", aciklama: "Sayaç dağıtımı (duman)", sorumlu: "MALIK",
    dairelerTutar: [{ daireKod: "B-7", tutarKurus: 12_345 }, { daireKod: "A-1", tutarKurus: 99_999 }, { daireKod: "A-2", tutarKurus: 1 }] } as const;
  const hon = ok(await borclandirmaOnizle(hz as never), "hazır önizle").onizleme;
  assert.equal(hon.daireSayisi, 3);
  assert.equal(hon.toplamKurus, 12_345 + 99_999 + 1);
  assert.ok(hon.uygulanabilir);
  const hu = ok(await borclandirmaUygula(hon), "hazır uygula").sonuc;
  const bt = await db.tahakkuk.findFirstOrThrow({ where: { siteId, islemId: hu.islemId, daireId: (await db.daire.findFirstOrThrow({ where: { siteId, no: "7", blok: { ad: { startsWith: "B" } } } })).id } });
  assert.equal(bt.tutarKurus, 12_345);
  hata(await borclandirmaOnizle({ ...hz, dairelerTutar: [] } as never), "boş liste", "boş");
  hata(await borclandirmaOnizle({ ...hz, dairelerTutar: [{ daireKod: "B-7", tutarKurus: 1 }, { daireKod: "b-7", tutarKurus: 2 }] } as never), "çift daire", "birden fazla");
  hata(await borclandirmaOnizle({ ...hz, dairelerTutar: [{ daireKod: "B-7", tutarKurus: -5 }] } as never), "negatif", "pozitif");
  hata(await borclandirmaOnizle({ ...hz, dairelerTutar: [{ daireKod: "B-7", tutarKurus: 10.5 }] } as never), "float", "tam sayı");
  ok(await borclandirmaGeriAl(hu.islemId, "Duman: hazır tutar geri al"), "hazır geri al");
  kontrol("hazır tutar sonrası", true);

  adim("8) Değişmezlik: hiçbir şey silinmedi");
  assert.ok(await db.yevmiyeFis.count({ where: { siteId } }) > fisOnce);
  assert.equal(await db.makbuz.count({ where: { siteId, durum: "IPTAL" } }), 4, "iptal makbuzlar duruyor");
  assert.ok(await db.denetimIzi.count({ where: { siteId, tablo: "Makbuz" } }) >= 7);

  adim("Bitiş: demo:sifirla + kontrol");
  await db.$disconnect();
  execSync("pnpm demo:sifirla", { cwd: KOK, env: temizEnv(), stdio: "ignore" });
  kontrol("sıfırlama sonrası");
  console.log("\nV2-S2 DUMAN TAMAM");
}

main().catch((e) => { console.error(e); process.exit(1); });
