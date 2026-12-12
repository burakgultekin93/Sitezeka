"use client";
// PL-K2: kullanıcı detayında roller + eylemler. Her eylem onay penceresinden geçer; neden isteğe bağlı.
import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, KeyRound, LogIn, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { EylemPenceresi } from "./eylem-penceresi";
import { PaylasKarti, type PaylasBilgi } from "./paylas-karti";
import { DestekGirisi } from "./destek-giris";
import { ATANABILIR_ROL, ROL_ADI_ISTEMCI, sifreOner } from "./kullanici-ortak";
import { aktiflikAction, geciciSifreAction, rolDegistirAction, rolEkleAction, rolKaldirAction, siteyeTasiAction } from "@/app/platform/kullanici-actions";

type Rol = { rolId: string; siteId: string; siteAd: string; rol: string; daireKodu?: string };
type Islem = { tur: "degistir" | "tasi" | "kaldir"; rol: Rol } | { tur: "ekle" } | { tur: "sifre" } | { tur: "aktiflik" } | null;
const Alan = ({ e, children }: { e: string; children: React.ReactNode }) => <label className="flex flex-col gap-1 text-sm font-medium">{e}{children}</label>;

export function KullaniciEylemleri({ k, siteler }: { k: { id: string; ad: string; telefon: string | null; girisEposta: string | null; aktif: boolean; platformYonetici: boolean; roller: Rol[] }; siteler: { id: string; ad: string }[] }) {
  const router = useRouter();
  const [islem, setIslem] = React.useState<Islem>(null);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [paylas, setPaylas] = React.useState<PaylasBilgi | null>(null);
  const [yeniRol, setYeniRol] = React.useState("KULLANICI");
  const [hedefSite, setHedefSite] = React.useState("");
  const [sifre, setSifre] = React.useState("");
  const kapat = () => setIslem(null);
  const bitti = (m: string) => { setIslem(null); setMesaj(m); router.refresh(); };
  const kimlik = k.telefon ?? k.girisEposta ?? "";
  const rolAdi = (r: string) => ROL_ADI_ISTEMCI[r] ?? r;
  const hedefler = (r: Rol) => siteler.filter((s) => s.id !== r.siteId);
  const ac = (i: Islem) => {
    if (i && "rol" in i) { setYeniRol(i.rol.rol === "YONETICI" ? "KULLANICI" : "YONETICI"); setHedefSite(hedefler(i.rol)[0]?.id ?? ""); }
    if (i?.tur === "ekle") { setYeniRol("YONETICI"); setHedefSite(siteler[0]?.id ?? ""); }
    if (i?.tur === "sifre") setSifre(sifreOner());
    setMesaj(null); setIslem(i);
  };
  const r = islem && "rol" in islem ? islem.rol : null;
  return (
    <div className="flex flex-col gap-4">
      {mesaj && <p role="status" data-testid="eylem-mesaj" className="rounded-lg bg-success-soft p-3 text-sm text-success-text">{mesaj}</p>}
      {paylas && <PaylasKarti p={paylas} kapat={() => setPaylas(null)} />}

      <ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card" data-testid="rol-listesi">
        {k.roller.length === 0 && <li className="p-4 text-sm text-muted-foreground">Bu kullanıcının hiçbir sitede rolü yok.</li>}
        {k.roller.map((x) => (
          <li key={x.rolId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between" data-testid="rol-satiri">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="font-medium">{x.siteAd}</span><Badge tone={x.rol === "YONETICI" ? "primary" : "neutral"}>{rolAdi(x.rol)}</Badge>
              {x.daireKodu && <span className="text-xs text-muted-foreground">{x.daireKodu}</span>}
              <DestekGirisi siteId={x.siteId} kisayol ad={x.siteAd} />
            </div>
            {x.rol === "SAKIN" ? <p className="text-xs text-muted-foreground">Sakin rolü buradan değişmez.</p> : (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => ac({ tur: "degistir", rol: x })} data-testid="rol-degistir"><Pencil className="size-4" aria-hidden />Rolü değiştir</Button>
                <Button size="sm" variant="outline" onClick={() => ac({ tur: "tasi", rol: x })} disabled={hedefler(x).length === 0} data-testid="rol-tasi"><ArrowRightLeft className="size-4" aria-hidden />Başka siteye taşı</Button>
                <Button size="sm" variant="outline" onClick={() => ac({ tur: "kaldir", rol: x })} data-testid="rol-kaldir" className="text-danger"><Trash2 className="size-4" aria-hidden />Kaldır</Button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => ac({ tur: "ekle" })} data-testid="rol-ekle"><Plus className="size-4" aria-hidden />Siteye rol ekle</Button>
        {!k.platformYonetici && <Button variant="outline" onClick={() => ac({ tur: "sifre" })} data-testid="sifre-ver"><KeyRound className="size-4" aria-hidden />Geçici şifre ver</Button>}
        {!k.platformYonetici && <Button variant="outline" onClick={() => ac({ tur: "aktiflik" })} data-testid="aktiflik"><Power className="size-4" aria-hidden />{k.aktif ? "Pasifleştir" : "Aktifleştir"}</Button>}
        {k.platformYonetici && <p className="flex items-center gap-1 text-sm text-muted-foreground"><LogIn className="size-4" aria-hidden />Platform yöneticisi hesabı buradan pasifleştirilemez, şifresi değişmez.</p>}
      </div>

      <EylemPenceresi acik={islem?.tur === "degistir"} kapat={kapat} baslik="Rolü değiştir" dugme="Rolü değiştir" testid="pencere-degistir"
        aciklama={r && <>{k.ad} · {r.siteAd} sitesinde şu an <strong>{rolAdi(r.rol)}</strong>.</>}
        calistir={(s) => rolDegistirAction(r!.rolId, yeniRol, s)} tamam={(x) => bitti(x.mesaj)}>
        <Alan e="Yeni rol"><Select data-testid="yeni-rol" value={yeniRol} onChange={(e) => setYeniRol(e.target.value)}>{ATANABILIR_ROL.filter((a) => a.kod !== r?.rol).map((a) => <option key={a.kod} value={a.kod}>{a.ad}</option>)}</Select></Alan>
      </EylemPenceresi>

      <EylemPenceresi acik={islem?.tur === "tasi"} kapat={kapat} baslik="Başka siteye taşı" dugme="Taşı" testid="pencere-tasi"
        aciklama={r && <>{k.ad} kullanıcısının <strong>{r.siteAd}</strong> sitesindeki {rolAdi(r.rol)} rolü seçeceğiniz siteye taşınır. Hedef sitede zaten rolü varsa işlem reddedilir.</>}
        calistir={(s) => siteyeTasiAction(r!.rolId, hedefSite, s)} tamam={(x) => bitti(x.mesaj)}>
        <Alan e="Hedef site"><Select data-testid="hedef-site" value={hedefSite} onChange={(e) => setHedefSite(e.target.value)}>{r && hedefler(r).map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</Select></Alan>
      </EylemPenceresi>

      <EylemPenceresi acik={islem?.tur === "kaldir"} kapat={kapat} baslik="Rolü kaldır" dugme="Rolü kaldır" testid="pencere-kaldir"
        aciklama={r && <>{k.ad} kullanıcısı <strong>{r.siteAd}</strong> sitesinde {rolAdi(r.rol)} olarak erişemeyecek. Kullanıcı kaydı silinmez.</>}
        calistir={(s) => rolKaldirAction(r!.rolId, s)} tamam={(x) => bitti(x.mesaj)} />

      <EylemPenceresi acik={islem?.tur === "ekle"} kapat={kapat} baslik="Siteye rol ekle" dugme="Rolü ekle" testid="pencere-ekle"
        calistir={(s) => rolEkleAction(k.id, hedefSite, yeniRol, s)} tamam={(x) => bitti(x.mesaj)}>
        <Alan e="Site"><Select data-testid="ekle-site" value={hedefSite} onChange={(e) => setHedefSite(e.target.value)}>{siteler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</Select></Alan>
        <Alan e="Rol"><Select data-testid="ekle-rol" value={yeniRol} onChange={(e) => setYeniRol(e.target.value)}>{ATANABILIR_ROL.map((a) => <option key={a.kod} value={a.kod}>{a.ad}</option>)}</Select></Alan>
      </EylemPenceresi>

      <EylemPenceresi acik={islem?.tur === "sifre"} kapat={kapat} baslik="Geçici şifre ver" dugme="Şifreyi belirle" testid="pencere-sifre"
        aciklama="Kullanıcı ilk girişte kendi şifresini belirler. Şifre yalnız bir sonraki adımda, paylaşım kartında görünür."
        calistir={(s) => geciciSifreAction(k.id, sifre, s)} tamam={(x) => { setPaylas({ ad: k.ad, kimlik, sifre }); bitti(x.mesaj); }}>
        <Alan e="Geçici şifre"><input data-testid="gecici-sifre" value={sifre} onChange={(e) => setSifre(e.target.value)} className="h-11 rounded-lg border border-border bg-card px-3 font-mono text-sm font-normal" autoComplete="off" /></Alan>
      </EylemPenceresi>

      <EylemPenceresi acik={islem?.tur === "aktiflik"} kapat={kapat} baslik={k.aktif ? "Kullanıcıyı pasifleştir" : "Kullanıcıyı aktifleştir"} dugme={k.aktif ? "Pasifleştir" : "Aktifleştir"} testid="pencere-aktiflik"
        aciklama={k.aktif ? `${k.ad} artık giriş yapamaz. Kayıtları silinmez; istediğiniz zaman yeniden aktifleştirebilirsiniz.` : `${k.ad} yeniden giriş yapabilir.`}
        calistir={(s) => aktiflikAction(k.id, !k.aktif, s)} tamam={(x) => bitti(x.mesaj)} />
    </div>
  );
}
