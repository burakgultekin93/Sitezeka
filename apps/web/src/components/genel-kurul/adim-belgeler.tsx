import { ClipboardList, Download, FileCheck2, FileText, Gavel, ShieldAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { kararlariOlustur } from "@/lib/veri/genel-kurul-actions";
import type { AdimProps } from "./sihirbaz";

const BELGELER: { tur: string; ad: string; aciklama: string; ikon: LucideIcon }[] = [
  { tur: "cagri", ad: "Toplantı çağrısı", aciklama: "Maliklere gönderilecek çağrı yazısı: tarih, yer, gündem.", ikon: FileText },
  { tur: "hazirun", ad: "Hazirun cetveli", aciklama: "Katılan malikler, vekiller ve arsa payları; imza sütunlu.", ikon: ClipboardList },
  { tur: "tutanak", ad: "Toplantı tutanağı", aciklama: "Açılış, divan, nisap ve madde madde sonuçlar.", ikon: FileCheck2 },
  { tur: "karar-defteri", ad: "Karar defteri", aciklama: "Alınan kararlar, oy sayıları ve arsa payı oranları.", ikon: Gavel },
];
const SONUC_AD = { KABUL: "KABUL", RET: "RET", NISAP_YOK: "NİSAP YOK" } as const;

export function AdimBelgeler({ veri, bekliyor, calistir }: AdimProps) {
  const { toplanti: t } = veri;
  const hazir = t.kararlar.length > 0;
  return (
    <div className="grid gap-5">
      <div role="note" data-testid="taslak-uyari" className="flex items-start gap-3 rounded-[var(--radius-card)] border-2 border-warning/60 bg-warning-soft p-5">
        <ShieldAlert className="mt-1 size-7 shrink-0 text-warning-text" aria-hidden />
        <div>
          <p className="text-xl font-bold tracking-tight text-warning-text sm:text-2xl">TASLAK — AVUKAT ONAYI BEKLİYOR</p>
          <p className="mt-1 text-sm text-warning-text">Aşağıdaki dört belge taslaktır. Sayılar nisap motorundan gelir; metinleri imzalamadan veya dağıtmadan önce avukatınıza onaylatın.</p>
        </div>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <p className="text-base font-semibold">{hazir ? `${t.kararlar.length} karar oluşturuldu` : "Kararlar henüz oluşturulmadı"}</p>
          <p className="text-sm text-muted-foreground">{hazir ? "Oylar değiştiyse kararları yeniden oluşturabilirsiniz." : "Oylamadaki sonuçlar karar kaydına dönüştürülür; ardından belgeler indirilir."}</p>
        </div>
        <Button disabled={bekliyor || t.oylar.length === 0} onClick={() => calistir(kararlariOlustur)} data-testid="kararlari-olustur">
          <Gavel /> {hazir ? "Kararları yeniden oluştur" : "Kararları oluştur"}
        </Button>
      </Card>
      {t.oylar.length === 0 && <p className="-mt-2 text-sm text-muted-foreground">Önce oylama adımında oy girin.</p>}

      {hazir && (
        <>
          <ul className="grid gap-2" aria-label="Kararlar" data-testid="karar-listesi">
            {t.kararlar.map((k) => (
              <li key={k.gundemId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm">
                <span>Madde {k.sira}: {k.metin}</span>
                <Badge tone={k.sonuc === "KABUL" ? "success" : k.sonuc === "RET" ? "warning" : "neutral"}>{SONUC_AD[k.sonuc]}</Badge>
              </li>
            ))}
          </ul>
          <section aria-label="Belgeler" className="grid gap-4 sm:grid-cols-2" data-testid="belge-kartlari">
            {BELGELER.map((b) => (
              <Card key={b.tur} className="flex flex-col gap-3 p-5">
                <span className="grid size-11 place-items-center rounded-lg bg-primary-soft text-primary"><b.ikon className="size-6" aria-hidden /></span>
                <div className="flex-1">
                  <h3 className="text-base font-semibold">{b.ad}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{b.aciklama}</p>
                  <Badge tone="warning" className="mt-2">Taslak</Badge>
                </div>
                <LinkButton href={`/api/genel-kurul/belge/${b.tur}`} download data-testid={`indir-${b.tur}`} aria-label={`${b.ad} indir (.docx)`}><Download /> İndir (.docx)</LinkButton>
              </Card>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
