"use client";
// PL-K2: "Yeni kullanıcı" formu (kullaniciOlusturAction) + sonuçta giriş bilgisi paylaşım kartı.
import * as React from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { EylemPenceresi } from "./eylem-penceresi";
import { PaylasKarti, type PaylasBilgi } from "./paylas-karti";
import { ATANABILIR_ROL, sifreOner } from "./kullanici-ortak";
import { kullaniciOlusturAction } from "@/app/platform/kullanici-actions";

const Alan = ({ e, children }: { e: string; children: React.ReactNode }) => <label className="flex flex-col gap-1 text-sm font-medium">{e}{children}</label>;
const GIRDI = "h-11 rounded-lg border border-border bg-card px-3 text-sm font-normal";

export function YeniKullanici({ siteler, varsayilanSiteId }: { siteler: { id: string; ad: string }[]; varsayilanSiteId?: string }) {
  const router = useRouter();
  const [acik, setAcik] = React.useState(false);
  const [f, setF] = React.useState({ ad: "", telefon: "", eposta: "", siteId: varsayilanSiteId ?? siteler[0]?.id ?? "", rol: "YONETICI", sifre: "" });
  const [paylas, setPaylas] = React.useState<PaylasBilgi | null>(null);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const ac = () => { setF((x) => ({ ...x, sifre: sifreOner() })); setAcik(true); setMesaj(null); };
  const g = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  return (
    <>
      <Button onClick={ac} data-testid="yeni-kullanici"><UserPlus className="size-4" aria-hidden />Yeni kullanıcı</Button>
      {paylas && <div className="basis-full"><PaylasKarti p={paylas} kapat={() => setPaylas(null)} /></div>}
      {mesaj && !paylas && <p role="status" className="basis-full text-sm text-success-text">{mesaj}</p>}
      <EylemPenceresi acik={acik} kapat={() => setAcik(false)} baslik="Yeni kullanıcı" dugme="Kullanıcıyı oluştur" testid="yeni-kullanici-pencere"
        aciklama="Telefon zaten kayıtlıysa yeni kişi açılmaz; mevcut kullanıcıya bu sitede rol eklenir."
        calistir={(s) => kullaniciOlusturAction({ ad: f.ad, telefon: f.telefon, eposta: f.eposta || undefined, siteId: f.siteId, rol: f.rol, geciciSifre: f.sifre, ...s })}
        tamam={(r) => { setAcik(false); setMesaj(r.mesaj); setPaylas({ ad: f.ad || "Kullanıcı", kimlik: f.telefon, sifre: f.sifre }); router.refresh(); }}>
        <Alan e="Ad soyad"><input data-testid="yk-ad" value={f.ad} onChange={g("ad")} className={GIRDI} autoComplete="off" /></Alan>
        <Alan e="Telefon"><input data-testid="yk-telefon" value={f.telefon} onChange={g("telefon")} inputMode="tel" className={GIRDI} placeholder="05xx xxx xx xx" autoComplete="off" /></Alan>
        <Alan e="E-posta (isteğe bağlı)"><input data-testid="yk-eposta" type="email" value={f.eposta} onChange={g("eposta")} className={GIRDI} autoComplete="off" /></Alan>
        <div className="grid gap-3 sm:grid-cols-2">
          <Alan e="Site"><Select data-testid="yk-site" value={f.siteId} onChange={g("siteId")}>{siteler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</Select></Alan>
          <Alan e="Rol"><Select data-testid="yk-rol" value={f.rol} onChange={g("rol")}>{ATANABILIR_ROL.map((r) => <option key={r.kod} value={r.kod}>{r.ad}</option>)}</Select></Alan>
        </div>
        <Alan e="Geçici şifre (ilk girişte değiştirilir)">
          <span className="flex gap-2"><input data-testid="yk-sifre" value={f.sifre} onChange={g("sifre")} className={`${GIRDI} flex-1 font-mono`} autoComplete="off" />
            <Button type="button" variant="outline" size="icon" aria-label="Yeni şifre öner" onClick={() => setF((x) => ({ ...x, sifre: sifreOner() }))}><RefreshCw className="size-4" aria-hidden /></Button></span>
        </Alan>
      </EylemPenceresi>
    </>
  );
}
