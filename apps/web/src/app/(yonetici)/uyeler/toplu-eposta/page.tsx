import { UyeSayfasi, type UyeSP } from "@/components/uyeler/uye-sayfasi";

export const dynamic = "force-dynamic";

/** Menüdeki "Toplu e-posta gönder": üye listesi, e-posta eylemi vurgulu açılır. Sistem e-posta göndermez. */
export default async function Sayfa({ searchParams }: { searchParams: Promise<UyeSP> }) {
  return <UyeSayfasi sp={await searchParams} yol="/uyeler/toplu-eposta" eylem="eposta" />;
}
