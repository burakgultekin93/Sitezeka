import { redirect } from "next/navigation";
// /fiyat ayrı sayfa değil; tanıtım sayfasındaki fiyat bölümüne gider (kök alanda "/" tanıtımdır; uygulama alanında /tanitim).
export default function Fiyat() { redirect("/tanitim#fiyat"); }
