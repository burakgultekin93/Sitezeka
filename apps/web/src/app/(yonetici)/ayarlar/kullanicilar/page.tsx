import { AlertCircle } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { KullaniciPaneli } from "@/components/kullanici/kullanici-paneli";
import { smsAktif } from "@/lib/sms-durum";
import { uygulamaUrl } from "@/lib/alan";
import { kullaniciListele } from "@/lib/veri/kullanici-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kullanıcılar · Doku Yönetim" };

export default async function KullanicilarSayfasi() {
  const r = await kullaniciListele();
  return (
    <>
      <SayfaBasligi baslik="Kullanıcılar ve yetkiler" aciklama="Muhasebe yardımcınız, denetçiniz ve kurul üyeleriniz neyi görebilir, neyi yapabilir: siz belirlersiniz." />
      {r.ok ? <KullaniciPaneli ilk={r.kullanicilar} smsAktif={smsAktif()} uygulamaUrl={uygulamaUrl()} /> : (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{r.hata}</p>
      )}
    </>
  );
}
