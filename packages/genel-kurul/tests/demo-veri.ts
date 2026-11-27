import { nisapAlanlari, nisapHesapla, type BelgeVeri, type Daire, type Katilim, type Oy } from "../src/index.js";

/** Demo: 48 bölüm, payda 12000 (250 x 48). Sahte adlar. B-5 paylı (2 malik). 32 bölüm katılır. */
export function demoBelgeVerisi(): BelgeVeri {
  const daireler: Daire[] = [];
  const katilimlar: Katilim[] = [];
  const oylar: Oy[] = [];
  const GUNDEM = [
    { sira: 1, metin: "Divan oluşturulması (başkan, yazman, oy toplayıcı seçimi)" },
    { sira: 2, metin: "Yönetim kurulu/yöneticinin faaliyet ve hesap raporunun görüşülmesi, ibrası" },
    { sira: 3, metin: "Denetçi raporunun okunması" },
    { sira: 4, metin: "Bir sonraki dönem işletme projesi ve aidat/avans miktarının belirlenmesi" },
    { sira: 5, metin: "Yöneticinin seçilmesi / görev süresi" },
    { sira: 6, metin: "Dilek ve temenniler" },
  ];
  const malikler: BelgeVeri[] = [];
  for (let i = 1; i <= 48; i++) {
    const id = `A-${i}`;
    const payli = i === 5;
    daireler.push({ id, arsaPayi: 250, malikSayisi: payli ? 2 : 1 });
    const katildi = i <= 32;
    const vekil = i === 31 || i === 32 ? "Demo Vekil" : undefined;
    if (katildi) {
      katilimlar.push({ daireId: id, temsilciVar: true, ...(vekil ? { vekilId: vekil } : {}) });
      for (const g of GUNDEM.slice(0, 5)) {
        oylar.push({ gundemId: `G${g.sira}`, daireId: id, deger: i % 11 === 0 && g.sira === 4 ? "RET" : "KABUL" });
      }
    }
    malikler.push({
      sira: String(i), daire_kodu: id,
      malik_ad: payli ? `Demo Malik ${i}a; Demo Malik ${i}b` : `Demo Malik ${i}`,
      arsa_payi: "250/12000", katildi: katildi ? "Evet" : "Hayır",
      vekil_ad: vekil ?? "—", vekil_belge_no: vekil ? `VK-${i}` : "—", oy_sayilir: katildi ? "Evet" : "Hayır",
    });
  }
  const r = nisapHesapla(daireler, katilimlar, oylar, {}, {
    sira: 1, gundem: GUNDEM.map((g) => ({ id: `G${g.sira}`, nisapTuru: "BASIT" as const })),
  });
  const kararlar: BelgeVeri[] = [];
  const maddeler: BelgeVeri[] = [];
  for (const g of r.gundem.slice(0, 5)) {
    const sira = Number(g.gundemId.slice(1));
    const m: BelgeVeri = {
      sira: String(sira), metin: GUNDEM[sira - 1]!.metin,
      gorusme_ozeti: "Madde görüşüldü (demo taslak özet).",
      kabul_oy: String(g.kabulOy), ret_oy: String(g.retOy), cekimser_oy: String(g.cekimserOy),
      kabul_pay: String(g.kabulPay), ret_pay: String(g.retPay), cekimser_pay: String(g.cekimserPay),
      nisap_turu_aciklama: "Toplam üzerinden sayı ve arsa payı çoğunluğu",
      sonuc: g.sonuc === "KABUL" ? "KABUL" : g.sonuc === "RET" ? "RET" : "NİSAP SAĞLANMADI",
      karar_metni: `Gündemin ${sira}. maddesi (demo): ${g.sonuc === "KABUL" ? "kabul edilmiştir" : "kabul edilmemiştir"}.`,
      karar_no: `2027/${sira}`, muhalifler: [],
    };
    maddeler.push(m);
    kararlar.push(m);
  }
  return {
    site_adi: "Kalevar Demo Sitesi", site_adres: "Demo Mah. Örnek Sok. No:1 (sahte)",
    yonetici_ad: "Demo Yönetici", yonetici_unvan: "Site Yöneticisi", malik_hitap: "Kat Maliki",
    toplanti_turu: "Olağan", toplanti_sirasi: "1", toplanti_tarihi: "15.01.2027", toplanti_saati: "19:00",
    toplanti_yeri: "Site toplantı salonu", cagri_tarihi: "28.12.2026", cagri_yontemi: "imza karşılığı çağrı",
    ikinci_toplanti: true, ikinci_toplanti_tarihi: "22.01.2027", ikinci_toplanti_saati: "19:00", ikinci_toplanti_yeri: "Site toplantı salonu",
    gundem: GUNDEM.map((g) => ({ sira: String(g.sira), metin: g.metin })),
    acilis_saati: "19:10", kapanis_saati: "21:00", acilis_yapan: "Demo Yönetici",
    divan_baskan: "Demo Malik 1", divan_yazman: "Demo Malik 2", divan_oy_toplayici: "Demo Malik 3", divan_oylama_sonucu: "Oybirliğiyle kabul edildi",
    sayfa_sayisi: "3", nusha_sayisi: "2", hazirun_sayfa: "2", iptal_sure_hatirlatma: "15.02.2027 (bilgi)",
    ...nisapAlanlari(r),
    malikler, maddeler, kararlar,
    imzalar: malikler.filter((m) => m.katildi === "Evet").map((m) => ({ daire_kodu: m.daire_kodu, ad: m.vekil_ad !== "—" ? m.vekil_ad : m.malik_ad })),
  };
}
