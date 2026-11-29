"use server";
// V2-09 giriş/çıkış server action'ları (frontend /giris ekranı ve kullanıcı menüsü bunları çağırır).
import { revalidatePath } from "next/cache";
import { cikis, kodDogrula, kodGonder, kullaniciGostergesi, type KodDogrulaSonuc, type KodGonderSonuc, type KullaniciGostergesi } from "./oturum";

/** DEMO: yanıttaki demoKod ekranda gösterilir (SMS gönderilmez). */
export async function kodGonderAction(telefon: string): Promise<KodGonderSonuc> {
  return kodGonder(telefon);
}
export async function kodDogrulaAction(telefon: string, kod: string): Promise<KodDogrulaSonuc> {
  const s = await kodDogrula(telefon, kod);
  if (s.ok) revalidatePath("/", "layout");
  return s;
}
export async function cikisAction(): Promise<void> {
  await cikis();
  revalidatePath("/", "layout");
}
export async function kullaniciGostergesiAction(): Promise<KullaniciGostergesi> {
  return kullaniciGostergesi();
}
