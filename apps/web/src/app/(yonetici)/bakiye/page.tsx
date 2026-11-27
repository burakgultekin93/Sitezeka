import { redirect } from "next/navigation";
import { daireler } from "@/lib/demo-veri";

export default function BakiyeGiris() {
  redirect(`/bakiye/${daireler.find((d) => d.id === "B-12")?.id ?? daireler[0]!.id}`);
}
