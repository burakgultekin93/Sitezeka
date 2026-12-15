import { UyeSayfasi, type UyeSP } from "@/components/uyeler/uye-sayfasi";

export const dynamic = "force-dynamic";

/** Menüdeki "Toplu SMS gönder": üye listesi, SMS eylemi vurgulu açılır. Gönderim mevcut İletişim akışındadır. */
export default async function Sayfa({ searchParams }: { searchParams: Promise<UyeSP> }) {
  return <UyeSayfasi sp={await searchParams} yol="/uyeler/toplu-sms" eylem="sms" />;
}
