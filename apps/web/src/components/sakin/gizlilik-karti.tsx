"use client";
import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { aydinlatmaOkunduKaydet, rizaGeriAl, rizaVer } from "@/lib/veri/kvkk-actions";

/** Gizlilik ve verilerim: aydınlatma bağlantısı + "okudum" kaydı (rıza değildir) + açık rıza R-1 (önceden işaretsiz, geri alınabilir). Kayıtlar veritabanındadır (V3-H2b). */
export function GizlilikKarti({ daire, rizaIlk, okunduIlk, demo = true, salt = false }: { demo?: boolean; salt?: boolean; daire: string; rizaIlk: boolean; okunduIlk: boolean }) {
  const [r1, setR1] = React.useState(rizaIlk);
  const [okundu, setOkundu] = React.useState(okunduIlk);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [mesgul, setMesgul] = React.useState(false);
  async function rizaDegistir(ac: boolean) {
    if (salt) return;
    setMesgul(true); setMesaj(null); setR1(ac); // iyimser: sunucu reddederse geri alınır
    const r = ac ? await rizaVer(daire, "R-1") : await rizaGeriAl(daire, "R-1");
    setMesgul(false);
    if (r.ok) setR1(r.durum.verildi); else { setR1(!ac); setMesaj(r.hata); }
  }
  async function okudum() {
    if (salt) return;
    setMesgul(true); setMesaj(null);
    const r = await aydinlatmaOkunduKaydet(daire);
    setMesgul(false);
    if (r.ok) setOkundu(r.durum.okundu); else setMesaj(r.hata);
  }
  return (
    <Card className="p-5" data-testid="gizlilik-karti">
      <h2 className="text-base font-semibold">Gizlilik ve verilerim</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Verileriniz nasıl işleniyor, <Link className="font-medium text-primary underline" href="/giris/kvkk/aydinlatma" data-testid="sakin-aydinlatma">aydınlatma metninde</Link> okuyabilirsiniz. Bu metni okumak bir onay değildir.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        {okundu ? <span className="text-muted-foreground" data-testid="okundu-durum">Aydınlatma metnini okuduğunuz kaydedildi.</span> : (
          <button type="button" disabled={mesgul || salt} onClick={okudum} data-testid="okudum" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 font-medium hover:bg-muted">Aydınlatma metnini okudum</button>
        )}
      </div>
      <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 size-5 shrink-0" checked={r1} disabled={salt} data-testid="riza-r1"
          onChange={(e) => { void rizaDegistir(e.target.checked); }} />
        <span>Telefon numaramın ve adımın sakinlere açık komşu rehberinde gösterilmesine açık rıza veriyorum. İstediğim zaman geri alabilirim; hizmetlerden yararlanmamı etkilemez. <Link className="text-primary underline" href="/giris/kvkk/riza">Metnin tamamı</Link></span>
      </label>
      <p className="mt-2 text-xs text-muted-foreground" role="status">{mesaj ?? (r1 ? (demo ? "Rıza verildi (yalnız demo, sahte veri)." : "Rıza verildi.") : "Rıza verilmedi. Varsayılan budur.")}</p>
    </Card>
  );
}
