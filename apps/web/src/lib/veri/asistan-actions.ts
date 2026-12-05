"use server";
import { okumaYetkisi } from "@/lib/oturum";
import { izinGerekli, type Izin } from "@/lib/yetki";

import { cevapUret, claudeFetchIstemcisi, type Cevap, type Taslak } from "@sitezeka/asistan";
import { db } from "@/lib/db";
import { asistanVerisiKur } from "./asistan";
import { siteGetir } from "./daireler";

export interface TaslakKayit {
  id: string; daire: string | null; ton: string | null; metin: string; kaynak: "ASISTAN" | "ELLE"; durum: "TASLAK" | "ARSIV"; tarih: string;
}

/** Soruyu yanıtlar. DEMO_MODE !== "false" ise hazır/deterministik; gerçek modda anahtar yoksa demo'ya düşer. */
export async function soruSor(soru: string): Promise<Cevap> {
  await okumaYetkisi();
  const metin = String(soru ?? "").trim().slice(0, 1000);
  if (!metin) throw new Error("Soru boş olamaz");
  const veri = await asistanVerisiKur();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const demoMode = process.env.DEMO_MODE !== "false" || !apiKey;
  if (demoMode) return cevapUret(metin, veri, { demoMode: true });
  return cevapUret(metin, veri, {
    demoMode: false, istemci: claudeFetchIstemcisi({ apiKey: apiKey! }), model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5",
  });
}

/** Taslağı kaydeder (GÖNDERİLMEZ). Denetim izi yazılır. */
export async function taslakKaydet(taslak: Pick<Taslak, "daire" | "ton" | "metin">, kaynak: "ASISTAN" | "ELLE" = "ASISTAN"): Promise<TaslakKayit> {
  await izinGerekli("iletisim.gonder");
  const site = await siteGetir();
  const metin = String(taslak.metin ?? "").trim();
  if (!metin) throw new Error("Taslak metni boş olamaz");
  const k = await db.taslakMesaj.create({
    data: { siteId: site.id, daire: taslak.daire || null, tur: "HATIRLATMA", ton: taslak.ton ?? null, metin, kaynak, durum: "TASLAK", olusturan: "demo-yonetici" },
  });
  await db.denetimIzi.create({
    data: { siteId: site.id, tablo: "TaslakMesaj", kayitId: k.id, islem: "OLUSTUR", kullanici: "demo-yonetici", sonraki: JSON.stringify({ daire: k.daire, ton: k.ton, kaynak }) },
  });
  return donustur(k);
}

export async function taslaklariListele(): Promise<TaslakKayit[]> {
  await okumaYetkisi();
  const site = await siteGetir();
  const l = await db.taslakMesaj.findMany({ where: { siteId: site.id, durum: "TASLAK" }, orderBy: { olusturmaTarihi: "desc" } });
  return l.map(donustur);
}

function donustur(k: { id: string; daire: string | null; ton: string | null; metin: string; kaynak: "ASISTAN" | "ELLE"; durum: "TASLAK" | "ARSIV"; olusturmaTarihi: Date }): TaslakKayit {
  return { id: k.id, daire: k.daire, ton: k.ton, metin: k.metin, kaynak: k.kaynak, durum: k.durum, tarih: k.olusturmaTarihi.toISOString() };
}
