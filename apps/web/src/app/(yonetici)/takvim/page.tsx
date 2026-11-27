import { CalendarClock } from "lucide-react";
import { Yakinda } from "@/components/yakinda";

export default function Sayfa() {
  return <Yakinda baslik="Takvim" ikon={CalendarClock} aciklama="Yasal yükümlülük takvimi ve eksik listesi hazırlanıyor." />;
}
