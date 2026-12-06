import { AlertCircle } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BelgeAnahtarlari } from "@/components/sakin/belge-anahtarlari";
import { yoneticiBelgeleri } from "@/lib/veri/sakin-portal-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sakine açık belgeler · Doku Yönetim demo" };

export default async function BelgelerAyarSayfasi() {
  const r = await yoneticiBelgeleri();
  return (
    <>
      <SayfaBasligi baslik="Sakine açık belgeler" aciklama="Hangi belgelerin sakin portalında görüneceğine siz karar verirsiniz. Varsayılan olarak hiçbiri açık değildir." />
      {r.ok ? <BelgeAnahtarlari ilk={r.belgeler} /> : (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{r.hata}</p>
      )}
    </>
  );
}
