"use client";
import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";

const ANAHTAR = "sitezeka-demo-riza-r1";

/** Gizlilik ve verilerim: aydınlatma bağlantısı + açık rıza (önceden işaretsiz). Demoda yalnız bu tarayıcıda saklanır; dışarı hiçbir şey gönderilmez. */
export function GizlilikKarti() {
  const [r1, setR1] = React.useState(false);
  React.useEffect(() => { setR1(localStorage.getItem(ANAHTAR) === "1"); }, []);
  return (
    <Card className="p-5" data-testid="gizlilik-karti">
      <h2 className="text-base font-semibold">Gizlilik ve verilerim</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Verileriniz nasıl işleniyor, <Link className="font-medium text-primary underline" href="/giris/kvkk/aydinlatma" data-testid="sakin-aydinlatma">aydınlatma metninde</Link> okuyabilirsiniz. Bu metni okumak bir onay değildir.
      </p>
      <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 size-5 shrink-0" checked={r1} data-testid="riza-r1"
          onChange={(e) => { setR1(e.target.checked); localStorage.setItem(ANAHTAR, e.target.checked ? "1" : "0"); }} />
        <span>Telefon numaramın ve adımın sakinlere açık komşu rehberinde gösterilmesine açık rıza veriyorum. İstediğim zaman geri alabilirim; hizmetlerden yararlanmamı etkilemez. <Link className="text-primary underline" href="/giris/kvkk/riza">Metnin tamamı</Link></span>
      </label>
      <p className="mt-2 text-xs text-muted-foreground" role="status">{r1 ? "Rıza verildi (yalnız demo, bu cihazda)." : "Rıza verilmedi. Varsayılan budur."}</p>
    </Card>
  );
}
