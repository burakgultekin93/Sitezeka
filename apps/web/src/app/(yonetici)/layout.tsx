import type { ReactNode } from "react";
import { UygulamaKabugu } from "@/components/yerlesim/uygulama-kabugu";
import { siteSecimiGetir } from "@/lib/veri/site-secim";
import { menuRozetleri } from "@/lib/veri/menu-rozet";
import { aktifBaglam, kullaniciGostergesi } from "@/lib/oturum";
import { IZINLER, kullaniciEtkinIzinleri } from "@/lib/yetki";

export const dynamic = "force-dynamic";

export default async function YoneticiLayout({ children }: { children: ReactNode }) {
  const [{ siteler, aktif }, kullanici] = await Promise.all([siteSecimiGetir(), kullaniciGostergesi()]);
  const rozetler = await menuRozetleri().catch(() => ({}));
  // KY-F: etkin izinler (menü + "Düzeltme talep et" gösterimi). Yönetici/demo: hepsi. Asıl yetki sunucuda (izinGerekli).
  const izinler = await aktifBaglam().then(async (b) => (b.roller.includes("YONETICI") ? [...IZINLER] : b.oturum ? [...(await kullaniciEtkinIzinleri(b.siteId, b.oturum.kullaniciId, b.roller))] : [])).catch(() => []);
  return <UygulamaKabugu siteler={siteler} aktif={aktif} kullanici={kullanici} rozetler={rozetler} izinler={izinler}>{children}</UygulamaKabugu>;
}
