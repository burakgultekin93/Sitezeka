import { LinkButton } from "@/components/ui/button";

export default function DaireYok() {
  return (
    <div className="py-10 text-center">
      <h1 className="text-xl font-semibold">Bu daire bulunamadı</h1>
      <p className="mt-1 text-muted-foreground">Lütfen listeden dairenizi yeniden seçin.</p>
      <LinkButton href="/sakin" className="mt-4">Daire seç</LinkButton>
    </div>
  );
}
