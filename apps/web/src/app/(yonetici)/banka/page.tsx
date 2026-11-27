import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BankaEkrani } from "@/components/banka/banka-ekrani";
import { bankaVeriGetir } from "@/lib/veri/banka";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const veri = await bankaVeriGetir();
  return (
    <>
      <SayfaBasligi baslik="Banka ekstresi" aciklama="Ekstreyi yükleyin, önerileri gözden geçirin, tek seferde onaylayın." />
      <BankaEkrani veri={veri} />
    </>
  );
}
