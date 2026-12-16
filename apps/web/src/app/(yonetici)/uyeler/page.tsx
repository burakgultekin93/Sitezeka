import { UyeSayfasi, type UyeSP } from "@/components/uyeler/uye-sayfasi";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<UyeSP> }) {
  return <UyeSayfasi sp={await searchParams} yol="/uyeler" eylem={null} />;
}
