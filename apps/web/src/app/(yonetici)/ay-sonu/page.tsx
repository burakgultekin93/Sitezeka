import { SayfaBasligi } from "@/components/sayfa-basligi";
import { LinkButton } from "@/components/ui/button";
import { AySonuSihirbazi } from "@/components/ay-sonu/ay-sonu-sihirbazi";
import { aySonuPaketiGetir } from "@/lib/veri/ay-sonu-actions";
import { KVKK_UYARISI, TASLAK_UYARISI } from "@/lib/veri/ay-sonu-belge";
import { BUGUN } from "@/lib/veri/daireler";
import { ayBicim } from "@/lib/format";

export const dynamic = "force-dynamic";

/** Bugünün ayından geriye 6 dönem (YYYY-AA). Yalnız tarih dizgesi işlemi; para hesabı yok. */
function donemler(): { donem: string; ad: string }[] {
  let y = Number(BUGUN.slice(0, 4)), m = Number(BUGUN.slice(5, 7));
  const l: { donem: string; ad: string }[] = [];
  for (let i = 0; i < 6; i++) {
    const d = `${y}-${String(m).padStart(2, "0")}`;
    l.push({ donem: d, ad: ayBicim(d) });
    if (--m === 0) { m = 12; y--; }
  }
  return l;
}

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ donem?: string }> }) {
  const sp = await searchParams;
  const liste = donemler();
  const donem = liste.some((d) => d.donem === sp.donem) ? sp.donem! : liste[0]!.donem;
  const r = await aySonuPaketiGetir(donem);
  return (
    <>
      <SayfaBasligi baslik="Dönemi kapat: ay sonu paketi" aciklama="Eksikleri kontrol edin, yönetim kuruluna sunacağınız paketi ve açıklamayı hazırlayın. Bu ekran hiçbir muhasebe kaydı oluşturmaz.">
        <LinkButton href="/panel" variant="outline">← Bugün yapılacaklar</LinkButton>
      </SayfaBasligi>
      {r.ok
        ? <AySonuSihirbazi key={donem} paket={r.paket} aciklama={r.aciklama} donemler={liste} taslakUyarisi={TASLAK_UYARISI} kvkkUyarisi={KVKK_UYARISI} />
        : <p role="alert" data-testid="ay-sonu-hata" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">{r.hata}</p>}
    </>
  );
}
