// F-3: yönetim kurulu 1 sayfalık açıklama. AI yalnız {{yer_tutucu}} şablonu yazar; sayıları sunucu motor verisinden doldurur.
// DEMO_MODE / anahtarsız: hazır şablon (aynı doğrulama hattından geçer). Model hatası/geçersiz çıktı: 1 yeniden deneme, sonra hazır şablon.
import { claudeFetchIstemcisi, soruMaskele, tl as tlMotor, type ClaudeCevap, type ClaudeIstemci } from "@sitezeka/asistan";
import { ayPaketiVerisi, type AyPaketiVerisi } from "./ay-sonu";
import { dayanakAdi, kisiselVeriBul, yerTutucuDoldur, yerTutucuDogrula } from "./ay-sonu-yer-tutucu";

/** Motor "1.234,56 TL" üretir; yönetici ekranında ve paket belgesinde tutarlı "₺" gösterilir. */
const tl = (k: number) => tlMotor(k).replace(/ TL$/, " ₺");

export const AI_ETIKETI = "Yapay zekâ taslağı, yönetici onayına tabi";
export const ZORUNLU_YER_TUTUCU = ["R4.toplamGelir", "R4.toplamGider", "R9.toplamBorc"] as const;

const sayi = (n: number) => String(n);

/** Sunucunun doldurduğu değerler: hepsi mevcut rapor/motor çıktısından (burada yalnız biçimlenir, hesap yok). */
export function yerTutucuDegerleri(v: AyPaketiVerisi): Record<string, string> {
  const o = v.gelirGider.ozet, k = v.kapanis;
  const toplamSatir = (grup: string) => v.gelirGider.satirlar.find((s) => s.grup === grup);
  const gelirT = toplamSatir("TOPLAM GELİR"), giderT = toplamSatir("TOPLAM GİDER");
  const degerler: Record<string, string> = {
    "DONEM.ad": v.ad,
    "R4.toplamGelir": tl(o.toplamGelir ?? 0), "R4.toplamGider": tl(o.toplamGider ?? 0), "R4.fazla": tl(o.fazla ?? 0), // doğan (tahakkuk esaslı)
    "R4.nakitGelir": tl(o.nakitGelir ?? 0), "R4.nakitGider": tl(o.nakitGider ?? 0), "R4.nakitFazla": tl(o.nakitFazla ?? 0), // RP-3b ONAY-64: ana görünüm nakit
    "R4.oncekiGelir": tl(o.oncekiGelir ?? 0), "R4.oncekiGider": tl(o.oncekiGider ?? 0),
    "R4.gelirFark": tl(Number(gelirT?.fark ?? 0)), "R4.giderFark": tl(Number(giderT?.fark ?? 0)),
    "R5.toplamBorc": tl(v.mizan.ozet.toplamBorc ?? 0), "R5.toplamAlacak": tl(v.mizan.ozet.toplamAlacak ?? 0),
    "R9.borcluDaireSayisi": sayi(v.borcluToplam.daireSayisi), "R9.toplamBorc": tl(v.borcluToplam.toplamKurus),
    "R9.anapara": tl(v.borcluToplam.anaparaKurus), "R9.tazminat": tl(v.borcluToplam.tazminatKurus),
    "TAHSILAT.oran": `%${String(v.tahsilatOrani).replace(".", ",")}`,
    "KONTROL.uyariSayisi": sayi(k.uyariSayisi),
  };
  for (const s of k.satirlar) degerler[`KONTROL.${s.anahtar}`] = sayi(s.sayi);
  const gider = v.gelirGider.satirlar.filter((s) => s.grup === "Gider" && Number(s.donem) > 0).sort((a, b) => Number(b.donem) - Number(a.donem)).slice(0, 3);
  gider.forEach((s, i) => { degerler[`GIDER${i + 1}.ad`] = String(s.ad); degerler[`GIDER${i + 1}.tutar`] = tl(Number(s.donem)); });
  return degerler;
}

/** Hazır (demo) şablon. Yalnız mevcut değerler için yer tutucu içerir. */
export function hazirSablon(degerler: Readonly<Record<string, string>>): string[] {
  const var_ = (k: string) => k in degerler;
  const p: string[] = [];
  p.push("{{DONEM.ad}} döneminde kasa/bankaya giren para {{R4.nakitGelir}}, çıkan para {{R4.nakitGider}} olmuştur (nakit esaslı sonuç {{R4.nakitFazla}}). Doğan (tahakkuk) esasıyla toplam gelir {{R4.toplamGelir}}, toplam gider {{R4.toplamGider}}; doğan esaslı dönem sonucu {{R4.fazla}} düzeyindedir.");
  p.push("Önceki dönemde gelir {{R4.oncekiGelir}}, gider {{R4.oncekiGider}} idi. Gider toplamındaki değişim {{R4.giderFark}} olmuştur.");
  const g = [1, 2, 3].filter((i) => var_(`GIDER${i}.ad`)).map((i) => `{{GIDER${i}.ad}} ({{GIDER${i}.tutar}})`);
  if (g.length) p.push(`Dönemin öne çıkan gider kalemleri ${g.join(", ")} olmuştur.`);
  p.push("Borç durumu: {{R9.borcluDaireSayisi}} dairede toplam {{R9.toplamBorc}} açık borç bulunmaktadır; bunun {{R9.tazminat}} tutarı gecikme tazminatıdır. Yakın dönem tahsilat oranı {{TAHSILAT.oran}} düzeyindedir.");
  p.push("Dikkat edilecekler: kapanış kontrolünde {{KONTROL.uyariSayisi}} başlık uyarı vermektedir. Eşleşmeyen banka hareketi {{KONTROL.bankaBekleyen}}, girilmemiş fatura {{KONTROL.eksikFatura}}, borçlandırılmamış daire {{KONTROL.borclandirilmamis}}, onay bekleyen ödeme bildirimi {{KONTROL.bildirimBekleyen}}, açık taslak talimat {{KONTROL.taslakTalimat}} adettir. Bu kalemler tamamlanmadan dönem sonuçlarının kesinleşmiş sayılmaması önerilir.");
  return p;
}

/**
 * Modele giden maskeli girdi (ONAY-05 A): yalnız anonim toplamlar ve yer tutucu kataloğu.
 * İsim, daire kodu, TCKN, IBAN, telefon yoktur; "borçlu A-3" yerine yalnız daire sayısı gider.
 */
export function modelGirdisi(v: AyPaketiVerisi, degerler: Record<string, string>): { sistem: string; kullanici: string } {
  const katalog = Object.entries(degerler).map(([anahtar, deger]) => ({ anahtar: `{{${anahtar}}}`, deger }));
  const sistem = [
    "Sen site yönetim kuruluna konuşan sakin bir muhasebecisin. Türkçe, sade, en çok 250 kelime, 4-6 kısa paragraf yaz.",
    "Yalnız verilen kataloğu kullan. Her sayıyı, tutarı, yüzdeyi ve adedi ASLA rakamla yazma; katalogdaki {{yer_tutucu}} ile yaz.",
    "Yer tutucu dışında hiçbir rakam ya da sayı sözcüğü kullanma. Hukuki karar verme, ibra/yeterlilik ifadesi kullanma, kimseyi suçlama, para önerisi verme, bilmediğini yazma.",
    "Çıktı yalnız JSON olsun: {\"paragraflar\":[{\"metin\":\"...\",\"dayanak\":[\"R4.toplamGelir\"]}],\"uyarilar\":[]}.",
    `Metinde en az şu yer tutucular geçmeli: ${ZORUNLU_YER_TUTUCU.map((k) => `{{${k}}}`).join(", ")}.`,
  ].join(" ");
  const kullanici = JSON.stringify({ donem: v.donem, katalog });
  // Savunma katmanı: ortak maskeleme (e-posta/IBAN/telefon/TCKN) + desen taraması. Bulunursa model çağrılmaz.
  const maskeli = soruMaskele(kullanici, { daireler: [] });
  if (kisiselVeriBul(maskeli).length) throw new Error("Model girdisinde kişisel veri deseni bulundu; çağrı iptal edildi.");
  return { sistem, kullanici: maskeli };
}

/** Model cevabını paragraf listesine çevirir: JSON {paragraflar:[{metin}]} ya da düz metin (boş satırla ayrılmış). */
export function cevaptanParagraflar(cevap: ClaudeCevap): string[] {
  const ham = (cevap.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("\n").trim();
  const jsonAday = ham.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    const j = JSON.parse(jsonAday) as { paragraflar?: unknown };
    if (Array.isArray(j.paragraflar)) return j.paragraflar.map((p) => (typeof p === "string" ? p : String((p as { metin?: unknown })?.metin ?? ""))).filter(Boolean);
  } catch { /* düz metin */ }
  return ham.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
}

export interface AciklamaParagraf { metin: string; sablon: string; dayanak: string[] }
export interface AyPaketiAciklamasi {
  donem: string;
  /** DEMO: hazır şablon (demo/anahtarsız); AI: model şablonu doğrulandı; SABLON_YEDEK: model reddedildi/hata, hazır şablon. */
  kaynak: "DEMO" | "AI" | "SABLON_YEDEK";
  demoModu: boolean;
  etiket: string;
  paragraflar: AciklamaParagraf[];
  /** Reddedilen cümleler, geri dönüşler vb. (kullanıcıya gösterilebilir). */
  uyarilar: string[];
  /** Paketin başındaki kontrol uyarıları (açıkça yazılır). */
  kontrolUyarilari: string[];
}

export interface AciklamaSecenek {
  /** Test/enjeksiyon: verilirse DEMO_MODE ve anahtar kontrolü atlanır. */
  istemci?: ClaudeIstemci;
  /** Verilirse ortam değişkeni yerine bu kullanılır. */
  demoMode?: boolean;
  veri?: AyPaketiVerisi;
  /** Yönetici düzenlemesi: yer tutucu şablon paragrafları (aynı doğrulamadan geçer, model çağrılmaz). */
  duzenlenmisSablon?: string[];
}

export function sablonuDoldur(donem: string, sablon: string[], degerler: Record<string, string>, kaynak: AyPaketiAciklamasi["kaynak"], demoModu: boolean, uyarilar: string[], kontrolUyarilari: string[]): AyPaketiAciklamasi {
  const dg = yerTutucuDogrula(sablon, Object.keys(degerler), ZORUNLU_YER_TUTUCU);
  const paragraflar: AciklamaParagraf[] = dg.paragraflar.map((p) => ({
    metin: yerTutucuDoldur(p.metin, degerler), sablon: p.metin, dayanak: [...new Set(p.yerTutucular.map(dayanakAdi))],
  }));
  return { donem, kaynak, demoModu, etiket: AI_ETIKETI, paragraflar, uyarilar: [...uyarilar, ...dg.reddedilenCumleler.map((r) => `Cümle çıkarıldı (${r.neden}): ${r.cumle}`)], kontrolUyarilari };
}

export async function ayPaketiAciklama(donem: string, secenek: AciklamaSecenek = {}): Promise<AyPaketiAciklamasi> {
  const v = secenek.veri ?? (await ayPaketiVerisi(donem));
  const degerler = yerTutucuDegerleri(v);
  const kontrolUyarilari = v.kapanis.satirlar.filter((s) => s.durum === "UYARI").map((s) => `${s.ad}: ${s.sayi}`);
  const izinli = Object.keys(degerler);
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const demoMode = secenek.demoMode ?? (process.env.DEMO_MODE !== "false" || !apiKey);
  const kaynakDemo = hazirSablon(degerler);

  if (secenek.duzenlenmisSablon) {
    const dg = yerTutucuDogrula(secenek.duzenlenmisSablon, izinli, ZORUNLU_YER_TUTUCU);
    if (!dg.gecerli) throw new Error(`Düzenlenen metin geçersiz: ${dg.eksikZorunlu.length ? `eksik yer tutucu ${dg.eksikZorunlu.join(", ")}` : "kullanılabilir paragraf yok"}.`);
    return sablonuDoldur(v.donem, secenek.duzenlenmisSablon, degerler, "AI", demoMode, ["Yönetici düzenlemesi: rakamlar yine yer tutucudan dolduruldu."], kontrolUyarilari);
  }
  const istemci = secenek.istemci ?? (!demoMode && apiKey ? claudeFetchIstemcisi({ apiKey }) : undefined);
  if (!istemci) return sablonuDoldur(v.donem, kaynakDemo, degerler, "DEMO", true, [], kontrolUyarilari);

  const uyarilar: string[] = [];
  const { sistem, kullanici } = modelGirdisi(v, degerler);
  for (let deneme = 1; deneme <= 2; deneme++) {
    try {
      // tools alanı yok: asistan istemcisi gövdeyi olduğu gibi gönderir.
      const govde = { model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5", max_tokens: 1024, system: sistem, messages: [{ role: "user" as const, content: kullanici }] };
      const cevap = await istemci(govde as never);
      const paragraflar = cevaptanParagraflar(cevap);
      const dg = yerTutucuDogrula(paragraflar, izinli, ZORUNLU_YER_TUTUCU);
      if (dg.gecerli) {
        const nitelik = dg.reddedilenCumleler.length ? [`Model çıktısında ${dg.reddedilenCumleler.length} cümle doğrulamadan geçmedi ve çıkarıldı.`] : [];
        return sablonuDoldur(v.donem, paragraflar, degerler, "AI", false, [...uyarilar, ...nitelik], kontrolUyarilari);
      }
      uyarilar.push(`Model çıktısı reddedildi (deneme ${deneme}): ${dg.eksikZorunlu.length ? `eksik yer tutucu ${dg.eksikZorunlu.join(", ")}` : "kullanılabilir paragraf yok"}.`);
    } catch (e) {
      uyarilar.push(`Model çağrısı başarısız (deneme ${deneme}): ${(e as Error).message}`);
    }
  }
  uyarilar.push("Hazır şablon metne dönüldü.");
  return sablonuDoldur(v.donem, kaynakDemo, degerler, "SABLON_YEDEK", false, uyarilar, kontrolUyarilari);
}
