// PDF-1: hesap durumu PDF'i (@react-pdf/renderer, MIT). Yalnız sunucuda çalışır. İçinde mektup/mesaj metni YOK: "sakin gözü" hesap özeti.
// Font: Inter (SIL OFL 1.1), apps/web/assets/fonts/inter/ (lisans aynı klasörde). Türkçe karakterler gömülü fontla doğru çıkar.
import path from "node:path";
import { existsSync } from "node:fs";
import React from "react";
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { HesapDurumuVeri } from "@/lib/veri/hesap-durumu";
import { ROL_ADI } from "@/lib/hesap-durumu";

const h = React.createElement;
const TR = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
/** 1.234,56 ₺ (Intl'e bağlı değil; sunucu yerelinden bağımsız). */
export function tlPdf(kurus: number): string {
  const neg = kurus < 0, k = Math.abs(Math.trunc(kurus));
  return `${neg ? "-" : ""}${Math.floor(k / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(k % 100).padStart(2, "0")} ₺`;
}
/** Bakiye gösterimi: negatif = alacak ("1.494,00 ₺ alacak"); sıfır = "0,00 ₺". Yalnız gösterim, rakam değişmez. */
export function bakiyePdf(kurus: number): string {
  return kurus < 0 ? `${tlPdf(-kurus)} alacak` : tlPdf(kurus);
}
const bakiyeStil = (kurus: number) => (kurus < 0 ? { color: R.alacak } : {});
const AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const donemTR = (d: string) => (d ? `${AY[Number(d.slice(5, 7)) - 1] ?? ""} ${d.slice(0, 4)}` : "");

function fontKlasoru(): string {
  const adaylar = [path.join(process.cwd(), "assets/fonts/inter"), path.join(process.cwd(), "apps/web/assets/fonts/inter")];
  return adaylar.find((a) => existsSync(path.join(a, "Inter-Regular.ttf"))) ?? adaylar[0]!;
}
let fontKayitli = false;
function fontKaydet() {
  if (fontKayitli) return;
  const k = fontKlasoru();
  Font.register({ family: "Inter", fonts: [
    { src: path.join(k, "Inter-Regular.ttf"), fontWeight: 400 },
    { src: path.join(k, "Inter-SemiBold.ttf"), fontWeight: 600 },
    { src: path.join(k, "Inter-Bold.ttf"), fontWeight: 700 },
  ] });
  Font.registerHyphenationCallback((w) => [w]); // Türkçe sözcükler tireyle bölünmesin
  fontKayitli = true;
}

const R = { yazi: "#0F172A", soluk: "#475569", cizgi: "#E2E8F0", zemin: "#F8FAFC", marka: "#1E3A5F", borc: "#B45309", borcZemin: "#FEF3E2", alacak: "#047857", alacakZemin: "#E6F6EF", yaklasan: "#334155", yaklasanZemin: "#EEF2F7" };
const BUYUK = (t: string) => t.toLocaleUpperCase("tr-TR");
const st = StyleSheet.create({
  sayfa: { fontFamily: "Inter", fontSize: 9, color: R.yazi, paddingTop: 0, paddingBottom: 52, paddingHorizontal: 0, lineHeight: 1.3 },
  bant: { backgroundColor: R.marka, color: "#fff", paddingHorizontal: 36, paddingTop: 20, paddingBottom: 14 },
  bantUst: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  site: { fontSize: 15, fontWeight: 700, color: "#fff", maxWidth: 330, lineHeight: 1.25 },
  baslik: { fontSize: 11, fontWeight: 600, color: "#CBD5E1", marginTop: 4 },
  tarih: { fontSize: 9, color: "#CBD5E1", textAlign: "right" },
  kimlik: { flexDirection: "row", marginTop: 10, gap: 22 },
  kimlikEtiket: { fontSize: 7.5, color: "#94A3B8", letterSpacing: 0.6 },
  kimlikDeger: { fontSize: 12, fontWeight: 600, color: "#fff", marginTop: 1 },
  govde: { paddingHorizontal: 36, paddingTop: 12 },
  kutular: { flexDirection: "row", gap: 10 },
  kutu: { flexGrow: 1, flexBasis: 0, borderRadius: 6, padding: 9 },
  kutuEtiket: { fontSize: 8.5, fontWeight: 600 },
  kutuTutar: { fontSize: 16, fontWeight: 700, marginTop: 4, lineHeight: 1.25 },
  kutuNot: { fontSize: 7.5, color: R.soluk, marginTop: 5 },
  bolum: { fontSize: 10.5, fontWeight: 700, marginTop: 12, marginBottom: 5, color: R.marka },
  tHead: { flexDirection: "row", backgroundColor: R.zemin, borderTopWidth: 1, borderBottomWidth: 1, borderColor: R.cizgi, paddingVertical: 5, paddingHorizontal: 4 },
  tSatir: { flexDirection: "row", borderBottomWidth: 0.6, borderColor: R.cizgi, paddingVertical: 2.5, paddingHorizontal: 4 },
  th: { fontSize: 7.5, fontWeight: 700, color: R.soluk },
  sag: { textAlign: "right" },
  bosNot: { fontSize: 9, color: R.soluk, paddingVertical: 8 },
  odemeKutu: { borderWidth: 1, borderColor: R.cizgi, borderRadius: 6, padding: 11, backgroundColor: R.zemin },
  odemeSatir: { flexDirection: "row", marginBottom: 2 },
  odemeEtiket: { width: 92, color: R.soluk },
  altSerit: { position: "absolute", left: 36, right: 36, bottom: 26, borderTopWidth: 0.6, borderColor: R.cizgi, paddingTop: 6 },
  altYazi: { fontSize: 7.5, color: R.soluk },
});

const hucre = (genislik: number | string, metin: string, ekstra: object = {}) =>
  h(Text, { style: { width: genislik as number, paddingRight: 4, ...ekstra } }, metin);

export function HesapDurumuBelgesi({ v }: { v: HesapDurumuVeri }) {
  const kutu = (etiket: string, tutar: number, renk: string, zemin: string, not: string) =>
    h(View, { style: [st.kutu, { backgroundColor: zemin }] },
      h(Text, { style: [st.kutuEtiket, { color: renk }] }, etiket),
      h(Text, { style: [st.kutuTutar, { color: renk }] }, tlPdf(tutar)),
      h(Text, { style: st.kutuNot }, not));

  const acikKolonlar = v.tazminatGoster ? [78, 120, 70, 100, 100] : [110, 150, 90, 120];
  const topAnapara = v.acikKalemler.reduce((t, x) => t + x.anaparaKurus, 0);
  const topTaz = v.acikKalemler.reduce((t, x) => t + x.tazminatKurus, 0);

  const dipnot = `Bu belge ${TR(v.tarih)} itibarıyla kayıtlara göre hazırlanmıştır. Ödeme yaptıysanız dikkate almayınız; farklılık olduğunu düşünüyorsanız lütfen yönetime bildiriniz.`;
  const altBilgi = h(View, { style: st.altSerit, fixed: true },
    v.tazminatGoster ? h(Text, { style: st.altYazi }, v.yontemNotu) : null,
    h(Text, { style: st.altYazi }, dipnot),
    null);

  const tablo = v.hareketler.length === 0
    ? h(Text, { style: st.bosNot }, "Seçilen dönemde hareket yok.")
    : h(View, null,
      h(View, { style: st.tHead, fixed: true },
        hucre(58, BUYUK("Tarih"), st.th), hucre(250, BUYUK("Açıklama"), st.th), hucre(70, BUYUK("Borç"), { ...st.th, ...st.sag }), hucre(70, BUYUK("Ödeme"), { ...st.th, ...st.sag }), hucre(65, BUYUK("Bakiye"), { ...st.th, ...st.sag })),
      v.devirKurus !== 0 ? h(View, { style: st.tSatir, wrap: false },
        hucre(58, ""), hucre(250, "Önceki dönemden devreden", { color: R.soluk }), hucre(70, ""), hucre(70, ""), hucre(65, bakiyePdf(v.devirKurus), { ...st.sag, fontWeight: 600, ...bakiyeStil(v.devirKurus) })) : null,
      ...v.hareketler.map((x, i) => h(View, { key: i, style: st.tSatir, wrap: false },
        hucre(58, TR(x.tarih)),
        hucre(250, x.aciklama + (x.yaklasan ? " (yaklaşan)" : "")),
        hucre(70, x.borcKurus ? tlPdf(x.borcKurus) : "", { ...st.sag, color: R.borc }),
        hucre(70, x.odemeKurus ? tlPdf(x.odemeKurus) : "", { ...st.sag, color: R.alacak }),
        hucre(65, bakiyePdf(x.bakiyeKurus), { ...st.sag, fontWeight: 600, ...bakiyeStil(x.bakiyeKurus) }))),
      h(View, { style: [st.tSatir, { backgroundColor: R.zemin }], wrap: false },
        hucre(58, ""), hucre(250, "Toplam kalan (vadesi gelmiş + yaklaşan)", { fontWeight: 700 }), hucre(70, ""), hucre(70, ""), hucre(65, bakiyePdf(v.kalanKurus), { ...st.sag, fontWeight: 700, ...bakiyeStil(v.kalanKurus) })));

  const acikYok = v.acikKalemler.length === 0;
  const acik = acikYok
    ? h(Text, { style: [st.bosNot, { color: R.alacak, fontWeight: 600 }] }, "Vadesi geçmiş borcunuz bulunmuyor.")
    : h(View, null,
      h(View, { style: st.tHead, fixed: true },
        ...[["Dönem", false], ["Kalem", false], ["Vade", false], ["Kalan tutar", true], ...(v.tazminatGoster ? [["Gecikme tazminatı", true] as [string, boolean]] : [])]
          .map(([t, s], i) => hucre(acikKolonlar[i]!, BUYUK(t as string), s ? { ...st.th, ...st.sag } : st.th))),
      ...v.acikKalemler.map((x, i) => h(View, { key: i, style: st.tSatir, wrap: false },
        hucre(acikKolonlar[0]!, donemTR(x.donem)), hucre(acikKolonlar[1]!, x.kalem), hucre(acikKolonlar[2]!, TR(x.vade)),
        hucre(acikKolonlar[3]!, tlPdf(x.anaparaKurus), { ...st.sag, color: R.borc }),
        ...(v.tazminatGoster ? [hucre(acikKolonlar[4]!, x.tazminatKurus ? tlPdf(x.tazminatKurus) : "", { ...st.sag, color: R.borc })] : []))),
      h(View, { style: [st.tSatir, { backgroundColor: R.zemin }], wrap: false },
        hucre(acikKolonlar[0]!, ""), hucre(acikKolonlar[1]!, "Toplam", { fontWeight: 700 }), hucre(acikKolonlar[2]!, ""),
        hucre(acikKolonlar[3]!, tlPdf(topAnapara), { ...st.sag, fontWeight: 700 }),
        ...(v.tazminatGoster ? [hucre(acikKolonlar[4]!, tlPdf(topTaz), { ...st.sag, fontWeight: 700 })] : [])));

  return h(Document, { title: `Hesap durumu ${v.daireKodu}`, author: v.siteAd, subject: "Hesap durumu", creator: "SiteZeka", producer: "SiteZeka" },
    h(Page, { size: "A4", style: st.sayfa },
      altBilgi,
      h(View, { style: st.bant },
        h(View, { style: st.bantUst },
          h(View, null, h(Text, { style: st.site }, v.siteAd), h(Text, { style: st.baslik }, "Hesap Durumu")),
          h(View, null, h(Text, { style: st.tarih }, `Düzenleme tarihi: ${TR(v.tarih)}`), h(Text, { style: st.tarih }, `Dönem: ${TR(v.baslangic)} – ${v.bitis >= "2099" ? "güncel" : TR(v.bitis)}`))),
        h(View, { style: st.kimlik },
          h(View, null, h(Text, { style: st.kimlikEtiket }, BUYUK("Bağımsız bölüm")), h(Text, { style: st.kimlikDeger }, v.daireKodu)),
          h(View, null, h(Text, { style: st.kimlikEtiket }, BUYUK(ROL_ADI[v.rol])), h(Text, { style: st.kimlikDeger }, v.kisiAd)))),
      h(View, { style: st.govde },
        h(View, { style: st.kutular },
          kutu("Vadesi gelmiş borç", v.kutu.vadesiGelmisKurus, v.kutu.vadesiGelmisKurus > 0 ? R.borc : R.soluk, v.kutu.vadesiGelmisKurus > 0 ? R.borcZemin : R.zemin, v.tazminatGoster ? "Gecikme tazminatı dahil" : "Yalnız ana tutar"),
          kutu("Yaklaşan (vadesi gelmemiş)", v.kutu.yaklasanKurus, R.yaklasan, R.yaklasanZemin, "Vadesi geldiğinde borca geçer"),
          kutu("Avans / alacak", v.kutu.avansKurus, v.kutu.avansKurus > 0 ? R.alacak : R.soluk, v.kutu.avansKurus > 0 ? R.alacakZemin : R.zemin, "Fazla ödeme; kendiliğinden mahsup edilmez")),
        h(Text, { style: st.bolum }, "Ödeme bilgisi"),
        h(View, { style: st.odemeKutu, wrap: false },
          h(View, { style: st.odemeSatir }, h(Text, { style: st.odemeEtiket }, "Hesap adı"), h(Text, { style: { fontWeight: 600 } }, v.odeme.hesapAdi)),
          h(View, { style: st.odemeSatir }, h(Text, { style: st.odemeEtiket }, "IBAN"), h(Text, { style: { fontWeight: 600 } }, v.odeme.ibanMaske)),
          h(View, { style: st.odemeSatir }, h(Text, { style: st.odemeEtiket }, "Açıklama"), h(Text, { style: { fontWeight: 600 } }, `Lütfen ödeme açıklamasına daire kodunu yazınız: ${v.daireKodu}`))),
        h(Text, { style: st.bolum, minPresenceAhead: 60 }, "Hesap hareketleri"),
        tablo,
        acikYok ? null : h(Text, { style: st.bolum, minPresenceAhead: 60 }, "Vadesi geçmiş açık kalemler"),
        acik)));
}

export async function hesapDurumuPdf(v: HesapDurumuVeri): Promise<Buffer> {
  fontKaydet();
  return renderToBuffer(HesapDurumuBelgesi({ v }));
}
