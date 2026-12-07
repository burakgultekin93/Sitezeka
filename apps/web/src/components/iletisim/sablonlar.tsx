import { ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import type { SablonKaydi } from "@/lib/veri/iletisim";
import { kitleAdlari } from "./ortak";
import { useBirim } from "@/components/birim-baglam";

export function Sablonlar({ sablonlar }: { sablonlar: SablonKaydi[] }) {
  const KITLE_ADI = kitleAdlari(useBirim());
  return (
    <ul className="grid gap-4 md:grid-cols-2" data-testid="sablon-listesi">
      {sablonlar.map((s) => (
        <li key={s.kod}>
          <Card className="h-full">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle>{s.ad}</CardTitle>
              <span className="flex gap-1.5">{s.ton && <Badge tone="neutral">{s.ton === "NAZIK" ? "Nazik" : "Resmî"}</Badge>}{s.sistem && <Badge tone="primary">Hazır şablon</Badge>}</span>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              {s.hukuki && <p className="flex items-start gap-2 text-xs text-warning-text"><ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />Hukuki içerikli şablon: gönderimden önce metni gözden geçirin.</p>}
              <div><p className="text-xs font-medium text-muted-foreground">SMS</p><p className="whitespace-pre-wrap">{s.sms}</p></div>
              {s.epostaGovde && <div><p className="text-xs font-medium text-muted-foreground">E-posta: {s.epostaKonu}</p><p className="line-clamp-4 whitespace-pre-wrap">{s.epostaGovde}</p></div>}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">Önerilen kitle: {KITLE_ADI[s.varsayilanKitle.tur] ?? s.varsayilanKitle.tur}</span>
                <LinkButton href={`/iletisim?sablon=${s.kod}`} variant="outline" size="sm">Bu şablonla yaz</LinkButton>
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
