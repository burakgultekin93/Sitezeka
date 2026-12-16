"use client";
// B6: platform eylem formları (neden zorunlu). Sonuç satır içi gösterilir; başarıda sayfa sunucu verisiyle tazelenir.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { aktifEtAction, askiyaAlAction, denemeUzatAction, odemeOnaylaAction, odemeReddetAction, yenidenAcAction, type EylemSonuc } from "@/app/platform/actions";

function useEylem() {
  const router = useRouter();
  const [sonuc, setSonuc] = useState<EylemSonuc | null>(null);
  const [bekle, basla] = useTransition();
  const calistir = (f: () => Promise<EylemSonuc>) => basla(async () => { const r = await f(); setSonuc(r); if (r.ok) router.refresh(); });
  const mesaj = sonuc && <p role={sonuc.ok ? "status" : "alert"} data-testid="platform-eylem-sonuc" className={`mt-2 rounded-lg px-3 py-2 text-sm ${sonuc.ok ? "bg-success-soft text-success-text" : "bg-danger-soft text-danger"}`}>{sonuc.ok ? sonuc.mesaj : sonuc.hata}</p>;
  return { calistir, bekle, mesaj };
}

const alan = "flex flex-col gap-1 text-sm font-medium";

export function SiteEylemleri({ siteId, durum, planlar, planKodu, pilot }: { siteId: string; durum: string | null; planlar: { kod: string; ad: string }[]; planKodu: string | null; pilot: boolean }) {
  const { calistir, bekle, mesaj } = useEylem();
  const [donem, setDonem] = useState("AYLIK");
  const [plan, setPlan] = useState("");
  const [gun, setGun] = useState("14");
  const [aktifNeden, setAktifNeden] = useState("");
  const [uzatNeden, setUzatNeden] = useState("");
  const [askiNeden, setAskiNeden] = useState("");
  const kilitli = !durum;
  const askida = durum === "ASKIDA" || durum === "IPTAL";
  return (
    <div className="grid gap-4 md:grid-cols-2" data-testid="platform-site-eylemleri">
      <section className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <h3 className="font-semibold">Aktive et</h3>
        <label className={alan}>Dönem
          <Select value={donem} onChange={(e) => setDonem(e.target.value)} data-testid="aktif-donem"><option value="AYLIK">Aylık (1 ay)</option><option value="YILLIK">Yıllık (12 ay)</option></Select>
        </label>
        {(pilot || planKodu === "PILOT") && (
          <label className={alan}>Plan
            <Select value={plan} onChange={(e) => setPlan(e.target.value)}><option value="">Seçin</option>{planlar.map((p) => <option key={p.kod} value={p.kod}>{p.ad}</option>)}</Select>
          </label>
        )}
        <label className={alan}>Neden (zorunlu)
          <Input value={aktifNeden} onChange={(e) => setAktifNeden(e.target.value)} placeholder="örn. havale teyit edildi" data-testid="aktif-neden" />
        </label>
        <Button disabled={bekle || kilitli} onClick={() => calistir(() => aktifEtAction(siteId, donem, aktifNeden, plan))} data-testid="aktif-et">Aktive et</Button>
      </section>
      <section className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <h3 className="font-semibold">Deneme uzat</h3>
        <label className={alan}>Gün (1-365)
          <Input type="number" min={1} max={365} value={gun} onChange={(e) => setGun(e.target.value)} data-testid="uzat-gun" />
        </label>
        <label className={alan}>Neden (zorunlu)
          <Input value={uzatNeden} onChange={(e) => setUzatNeden(e.target.value)} data-testid="uzat-neden" />
        </label>
        <Button variant="outline" disabled={bekle || kilitli} onClick={() => calistir(() => denemeUzatAction(siteId, Number(gun), uzatNeden))} data-testid="uzat">Uzat</Button>
      </section>
      <section className="flex flex-col gap-3 rounded-lg border border-border p-4 md:col-span-2">
        <h3 className="font-semibold">{askida ? "Yeniden aç" : "Askıya al"}</h3>
        <label className={alan}>Neden (zorunlu)
          <Input value={askiNeden} onChange={(e) => setAskiNeden(e.target.value)} data-testid="aski-neden" />
        </label>
        {askida
          ? <Button disabled={bekle} onClick={() => calistir(() => yenidenAcAction(siteId, askiNeden))} data-testid="yeniden-ac">Yeniden aç</Button>
          : <Button variant="outline" disabled={bekle || kilitli} onClick={() => calistir(() => askiyaAlAction(siteId, askiNeden))} data-testid="askiya-al">Askıya al</Button>}
      </section>
      <div className="md:col-span-2">{mesaj}</div>
    </div>
  );
}

export function OdemeEylemleri({ odemeId, donemOnerisi }: { odemeId: string; donemOnerisi: "AYLIK" | "YILLIK" }) {
  const { calistir, bekle, mesaj } = useEylem();
  const [donem, setDonem] = useState<string>(donemOnerisi);
  const [not, setNot] = useState("");
  const [red, setRed] = useState("");
  return (
    <div className="mt-3 flex flex-col gap-3" data-testid={`odeme-eylem-${odemeId}`}>
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
        <label className={alan}>Dönem
          <Select value={donem} onChange={(e) => setDonem(e.target.value)} data-testid="onay-donem"><option value="AYLIK">1 ay</option><option value="YILLIK">1 yıl</option></Select>
        </label>
        <label className={alan}>Not (isteğe bağlı)
          <Input value={not} onChange={(e) => setNot(e.target.value)} placeholder="banka teyit notu" />
        </label>
        <Button disabled={bekle} onClick={() => calistir(() => odemeOnaylaAction(odemeId, donem, not))} data-testid="odeme-onayla">Onayla</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className={alan}>Red nedeni (zorunlu)
          <Input value={red} onChange={(e) => setRed(e.target.value)} data-testid="red-neden" />
        </label>
        <Button variant="outline" disabled={bekle} onClick={() => calistir(() => odemeReddetAction(odemeId, red))} data-testid="odeme-reddet">Reddet</Button>
      </div>
      {mesaj}
    </div>
  );
}
