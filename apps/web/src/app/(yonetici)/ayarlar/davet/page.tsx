import { AlertCircle } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { DavetPaneli } from "@/components/sakin/davet-paneli";
import { sakinDavetListele } from "@/lib/veri/sakin-davet-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sakin davetleri · Doku Yönetim demo" };

export default async function DavetSayfasi() {
  const r = await sakinDavetListele();
  return (
    <>
      <SayfaBasligi baslik="Sakin davetleri" aciklama="Sakinlerinize kendi borç ve ödeme bilgilerine girebilecekleri bir bağlantı gönderin. Şifre gerekmez, telefona gelen kodla girerler." />
      {r.ok ? <DavetPaneli ilk={r.liste} /> : (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{r.hata}</p>
      )}
    </>
  );
}
