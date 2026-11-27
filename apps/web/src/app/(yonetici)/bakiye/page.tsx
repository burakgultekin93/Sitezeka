import { redirect } from "next/navigation";
import { daireleriGetir } from "@/lib/veri/daireler";

export const dynamic = "force-dynamic";

export default async function BakiyeGiris() {
  const liste = await daireleriGetir();
  redirect(`/bakiye/${(liste.find((d) => d.gecikmis) ?? liste[0]!).id}`);
}
