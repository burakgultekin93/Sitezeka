import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlatformGirisFormu } from "@/components/platform/giris-formu";
import { platformOturum } from "@/lib/platform/oturum";

export const dynamic = "force-dynamic";
export const metadata = { title: "Platform girişi" };

export default async function PlatformGirisSayfasi() {
  if (await platformOturum()) redirect("/platform");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <Card>
        <CardHeader><CardTitle>Platform girişi</CardTitle></CardHeader>
        <CardContent><PlatformGirisFormu /></CardContent>
      </Card>
    </main>
  );
}
