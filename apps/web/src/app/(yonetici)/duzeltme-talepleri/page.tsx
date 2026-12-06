import { AlertCircle } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { TalepPaneli } from "@/components/duzeltme/talep-paneli";
import { duzeltmeTalepleri } from "@/lib/veri/duzeltme-actions";
import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol } from "@/lib/yetki";

export const dynamic = "force-dynamic";
export const metadata = { title: "Düzeltme talepleri · Doku Yönetim demo" };

export default async function DuzeltmeTalepleriSayfasi() {
  const [r, karar] = await Promise.all([duzeltmeTalepleri(), aktifBaglam().then((b) => izinKontrol(b, "duzeltme.karar"))]);
  return (
    <>
      <SayfaBasligi
        baslik={karar ? "Düzeltme talepleri" : "Taleplerim"}
        aciklama={karar ? "Personelin “şu kayıt yanlış” dediği yerler. Önce/sonra farkını görün, onaylarsanız sistem eski kaydı silmeden düzeltir." : "Açtığınız düzeltme talepleri ve yöneticinin kararı."}
      />
      {r.ok ? <TalepPaneli ilk={r.talepler} karar={karar} /> : (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{r.hata}</p>
      )}
    </>
  );
}
