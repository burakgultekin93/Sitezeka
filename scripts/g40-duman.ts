// G-40 duman testi. Çalıştır: cd apps/web && DEMO_MODE=true pnpm exec tsx ../../scripts/g40-duman.ts
// Not: DB'deki genel kurul katılım/oy/karar kayıtlarını sıfırlar (demo).
import assert from "node:assert/strict";
import { cevapUret } from "@sitezeka/asistan";
import { asistanVerisiKur } from "@/lib/veri/asistan";
import { hazirunDurumu, malikListesi } from "@/lib/veri/genel-kurul";
import { demoSifirla, hizliDemoKatilim, hizliDemoOylama, katilimKaydet, kararlariOlustur, oyKaydet } from "@/lib/veri/genel-kurul-actions";
import { toplantiGetir } from "@/lib/veri/genel-kurul";
import { GET } from "@/app/api/genel-kurul/belge/[tur]/route";

async function main() {
  const veri = await asistanVerisiKur();
  const c = await cevapUret("B blokta 3 aydan fazla borcu olanları listele ve hatırlatma yazısı hazırla", veri, { demoMode: true });
  assert.deepEqual(c.tablo!.satirlar.map((s) => s[0]), ["B-3", "B-7", "B-11", "B-14"]);
  assert.ok(c.tablo!.toplam!.join(" ").includes("32.227,79"), `toplam: ${c.tablo!.toplam}`);
  console.log("asistan OK:", c.tablo!.toplam!.join(" | "));

  await demoSifirla();
  const m = await malikListesi();
  assert.ok(m.length > 0);
  console.log("daire:", m.length, "paylı:", m.filter((x) => x.payli).map((x) => x.kod));
  const t = await toplantiGetir();
  // vekil sınırı: aynı vekil 3 bölüm -> küçük yapıda (≤40) sınır 2; (48 bölümde floor(48*5/100)=2)
  const ilk = await katilimKaydet({ daireKod: m[0]!.kod, katilanAd: "Demo Vekil", vekilMi: true, vekaletBelgeNo: "VK-1" });
  const ikinci = await katilimKaydet({ daireKod: m[1]!.kod, katilanAd: "Demo Vekil", vekilMi: true, vekaletBelgeNo: "VK-2" });
  const ucuncu = await katilimKaydet({ daireKod: m[2]!.kod, katilanAd: "Demo Vekil", vekilMi: true, vekaletBelgeNo: "VK-3" });
  assert.ok(ilk.ok && ikinci.ok, "ilk iki vekalet kabul");
  assert.equal(ucuncu.ok, false);
  console.log("vekil sınırı:", ucuncu.hata);
  await hizliDemoKatilim(32);
  const r0 = await hazirunDurumu();
  console.log("hazır oy/pay:", r0.hazirOy, r0.hazirPay, "toplam:", r0.toplamOy, r0.toplamPay, "nisap:", r0.toplanti.saglandi);
  assert.equal(r0.hazirOy, 32);
  await oyKaydet({ gundemId: t.gundem[0]!.id, daireKod: m[0]!.kod, deger: "KABUL" });
  const o = await hizliDemoOylama(85);
  assert.ok(o.ok);
  const k = await kararlariOlustur();
  assert.ok(k.ok);
  const r = await hazirunDurumu();
  console.log("gündem sonuçları:", r.gundem.map((g) => `${g.kabulOy}/${g.retOy}/${g.cekimserOy}=${g.sonuc}`).join(" "));
  // dilek-temenni maddesinde karar alınmaz (kararAlinmazMi)
  assert.equal((await toplantiGetir()).kararlar.length, t.gundem.filter((g) => !/dilek/i.test(g.baslik)).length);

  for (const tur of ["cagri", "hazirun", "tutanak", "karar-defteri"]) {
    const res = await GET(new Request("http://x"), { params: Promise.resolve({ tur }) });
    assert.equal(res.status, 200, `${tur} ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    assert.equal(buf.subarray(0, 2).toString(), "PK");
    console.log(tur, buf.length, "bayt", res.headers.get("content-disposition"));
  }
  assert.equal((await GET(new Request("http://x"), { params: Promise.resolve({ tur: "x" }) })).status, 404);
  await demoSifirla();
  console.log("G-40 DUMAN OK");
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
