import { demoModuAcik } from "@/lib/oturum-imza";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { UygulamaKabugu } from "@/components/yerlesim/uygulama-kabugu";
import { siteSecimiGetir } from "@/lib/veri/site-secim";
import { menuRozetleri } from "@/lib/veri/menu-rozet";
import { aktifBaglam, kullaniciGostergesi, oturumGetir } from "@/lib/oturum";
import { AbonelikBandi } from "@/components/abonelik/abonelik-bandi";
import { aktifAbonelikOzeti } from "@/lib/veri/abonelik";
import { BirimSaglayici } from "@/components/birim-baglam";
import { siteGetir } from "@/lib/veri/daireler";
import { IHLAL_GIZLI, SAYAC_GIZLI } from "@/components/yerlesim/menu";
import { ihlalAyariOku } from "@/lib/veri/ihlal";
import { menuKonumuGetir } from "@/lib/veri/menu-tercih";
import { kaliciSilAcikMi } from "@/lib/platform/kalici-sil";
import { KALICI_SIL_ACIK } from "@/lib/silme-baglam";
import { IZINLER, kullaniciEtkinIzinleri } from "@/lib/yetki";

export const dynamic = "force-dynamic";

export default async function YoneticiLayout({ children }: { children: ReactNode }) {
  // B5: e-posta ile yeni kayıt olmuş, henüz sitesi olmayan kullanıcı: kabuk (menü/site seçici) yok; yalnız kurulum sihirbazı (middleware başka yolları /kurulum'a yönlendirir).
  const o = await oturumGetir();
  if (o?.sifreDegistirmeli) redirect("/hesap/sifre"); // SG-1: geçici şifreyle girenler önce şifresini değiştirir (yönetici ekranları açılmaz)
  if (o && o.roller.length === 0) return <main className="mx-auto w-full max-w-4xl px-4 py-8" data-testid="sitesiz-kabuk">{children}</main>;
  const [{ siteler, aktif }, kullanici] = await Promise.all([siteSecimiGetir(), kullaniciGostergesi()]);
  const rozetler = await menuRozetleri().catch(() => ({}));
  // KY-F: etkin izinler (menü + "Düzeltme talep et" gösterimi). Yönetici/demo: hepsi. Asıl yetki sunucuda (izinGerekli).
  const izinler: string[] = await aktifBaglam().then(async (b) => (b.roller.includes("YONETICI") ? [...IZINLER] : b.oturum ? [...(await kullaniciEtkinIzinleri(b.siteId, b.oturum.kullaniciId, b.roller))] : [])).catch(() => []);
  const sayacKapali = await siteGetir().then((s) => s.ayar?.sayacKullan === false).catch(() => false); // SY-1
  if (sayacKapali) izinler.push(SAYAC_GIZLI);
  if (await kaliciSilAcikMi().catch(() => false)) izinler.push(KALICI_SIL_ACIK); // SIL-1: destek modu + devir öncesi
  if (!(await ihlalAyariOku().then((a) => a.ihlalModulu).catch(() => false))) izinler.push(IHLAL_GIZLI); // KI-2
  const abonelik = await aktifAbonelikOzeti().catch(() => null);
  const birimAdi = await siteGetir().then((s) => s.birimAdi).catch(() => "Daire");
  const menuKonumu = await menuKonumuGetir(aktif.demo); // UM-1
  return <BirimSaglayici birimAdi={birimAdi}><AbonelikBandi ozet={abonelik} /><UygulamaKabugu siteler={siteler} aktif={aktif} kullanici={kullanici} rozetler={rozetler} izinler={izinler} menuKonumu={menuKonumu} demoModu={demoModuAcik()}>{children}</UygulamaKabugu></BirimSaglayici>;
}
