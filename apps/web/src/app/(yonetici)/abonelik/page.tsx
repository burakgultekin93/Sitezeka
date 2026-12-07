import Link from "next/link";
import { BadgeCheck, CalendarClock, Lock, Hourglass } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Card, CardContent } from "@/components/ui/card";
import { OdemeBolumu } from "@/components/abonelik/odeme-bolumu";
import { aktifSiteId } from "@/lib/oturum";
import { abonelikEkraniOku } from "@/lib/veri/abonelik-odeme";
import { istanbulTarihi } from "@/lib/bugun";
import { tarihBicim } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Abonelik · Doku Yönetim" };

// Yazma kilidinde de AÇIK: bu sayfa yalnız okur; ödeme bildirimi action'ı kilitten muaftır (abonelik-odeme-actions.ts).
export default async function AbonelikSayfasi() {
  const e = await abonelikEkraniOku(await aktifSiteId());
  const o = e.ozet;
  const bit = o?.etkinDurum === "DENEME" ? o.denemeBitis : o?.donemBitis;
  const bitisTarih = bit ? tarihBicim(istanbulTarihi(new Date(bit))) : null;
  const pilot = o?.etkinDurum === "PILOT" || !o;
  let baslik = "Pilot hesap", satir = "Pilot dönemde ücret alınmaz; ödeme yapmanız gerekmez.", Ikon = BadgeCheck, ton = "bg-success-soft text-success-text";
  if (o?.etkinDurum === "DENEME") { baslik = "Deneme sürümü"; satir = `${o.kalanGun === 0 ? "Deneme bugün bitiyor" : `${o.kalanGun} gün kaldı`}${bitisTarih ? ` · bitiş ${bitisTarih}` : ""}`; Ikon = Hourglass; ton = "bg-primary-soft text-primary"; }
  else if (o?.etkinDurum === "AKTIF") { baslik = "Abonelik aktif"; satir = bitisTarih ? `Dönem sonu ${bitisTarih}${o.odemeBekleniyor ? " · yenileme ödemesi bekleniyor" : ""}` : "Süresiz aktif"; Ikon = BadgeCheck; ton = "bg-success-soft text-success-text"; }
  else if (o && !o.yazmaIzni) { baslik = "Salt okunur mod"; satir = o.mesaj ?? "Hesabınız salt okunur."; Ikon = Lock; ton = "bg-warning-soft text-warning-text"; }
  return (
    <>
      <SayfaBasligi baslik="Abonelik" aciklama="Planınızı görün, ödemenizi havale/EFT ile yapın ve bize bildirin." />
      <div className="grid max-w-3xl gap-5">
        <Card data-testid="abonelik-durum">
          <CardContent className="flex items-start gap-4 p-5">
            <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${ton}`} aria-hidden><Ikon className="size-5" /></span>
            <div className="min-w-0">
              <p className="text-lg font-semibold tracking-tight" data-testid="abonelik-baslik">{baslik}</p>
              <p className="mt-0.5 text-sm text-muted-foreground" data-testid="abonelik-satir">{satir}</p>
              {o && !o.yazmaIzni && <p className="mt-2 text-sm">Verileriniz korunuyor; görüntüleyebilir ve dışa aktarabilirsiniz. Ödemeniz onaylanınca hesabınız yeniden yazmaya açılır.</p>}
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarClock className="size-3.5" aria-hidden />{e.siteAd}{e.planAd && !pilot ? ` · ${e.planAd} planı` : ""}</p>
            </div>
          </CardContent>
        </Card>
        {pilot ? null : <OdemeBolumu e={e} />}
        <p className="text-xs text-muted-foreground">Ayrıntılar: <Link className="underline" href="/yasal/kullanim-kosullari">kullanım koşulları</Link> · <Link className="underline" href="/yasal/mesafeli-satis">mesafeli satış ve ön bilgilendirme</Link></p>
      </div>
    </>
  );
}
