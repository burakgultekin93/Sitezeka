"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { bugun } from "@/lib/bugun";
import { izinMesaji } from "@/lib/yetki";
import { siteGetir } from "./daireler";

const STANDART_GUNDEM = [
  "Divan oluşturulması (başkan, yazman, oy toplayıcı seçimi)",
  "Yönetim kurulu/yöneticinin faaliyet ve hesap raporunun görüşülmesi, ibrası",
  "Denetçi raporunun okunması",
  "Bir sonraki dönem işletme projesi ve aidat/avans miktarının belirlenmesi",
  "Yöneticinin seçilmesi / görev süresi",
  "Dilek ve temenniler",
];

function gunEkle(iso: string, n: number): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + n, 9, 0, 0));
}

/** Boş sitede ilk (taslak) olağan toplantıyı standart gündemle açar. Tarihler öneridir; sihirbazdan değiştirilir. */
export async function toplantiOlustur(): Promise<{ ok: boolean; hata?: string }> {
  const y = await izinMesaji("ayar.degistir");
  if (y) return { ok: false, hata: y };
  const site = await siteGetir();
  if (await db.toplanti.findFirst({ where: { siteId: site.id }, select: { id: true } })) return { ok: false, hata: "Bu sitede zaten bir toplantı var." };
  const b = bugun();
  const t = await db.toplanti.create({
    data: { siteId: site.id, tur: "OLAGAN", birinciTarih: gunEkle(b, 30), ikinciTarih: gunEkle(b, 37), saat: "19:00", yer: "________________", durum: "TASLAK" },
  });
  for (let i = 0; i < STANDART_GUNDEM.length; i++) {
    await db.gundemMaddesi.create({ data: { siteId: site.id, toplantiId: t.id, sira: i + 1, baslik: STANDART_GUNDEM[i]!, nisapTuru: "BASIT" } });
  }
  revalidatePath("/genel-kurul");
  return { ok: true };
}
