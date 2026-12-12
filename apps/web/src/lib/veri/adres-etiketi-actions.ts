"use server";
import { YetkiHatasi } from "@/lib/oturum";
import { izinGerekli } from "@/lib/yetki";
import { adresEtiketiCiktiKaydet as kaydetCekirdek, adresEtiketiVerisi as veriCekirdek, EtiketHatasi, type AdresEtiketiVerisi, type EtiketSecimi } from "./adres-etiketi";

// Adres etiketi: kişisel veri içerdiğinden yalnız yönetici (spec §6). Çıktı otomatik gönderilmez.
export type EtiketSonuc<T> = ({ ok: true } & T) | { ok: false; hata: string };

async function sar<T extends object>(f: () => Promise<T>): Promise<EtiketSonuc<T>> {
  try { await izinGerekli("okuma.kisi"); return { ok: true, ...(await f()) }; } catch (e) {
    if (e instanceof YetkiHatasi || e instanceof EtiketHatasi) return { ok: false, hata: e.message };
    console.error("[adres-etiketi]", e);
    return { ok: false, hata: "Beklenmeyen bir hata oluştu." };
  }
}
export async function adresEtiketiGetir(secim: EtiketSecimi = {}, yerlesim: { sutun?: number; satir?: number } = {}): Promise<EtiketSonuc<{ veri: AdresEtiketiVerisi }>> {
  return sar(async () => ({ veri: await veriCekirdek(secim, yerlesim) }));
}
export async function adresEtiketiYazdirildi(secim: EtiketSecimi, adet: number): Promise<EtiketSonuc<{ id: string }>> {
  return sar(() => kaydetCekirdek(secim, adet));
}
