"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PlatformGirisFormu() {
  const [hata, setHata] = useState<string | null>(null);
  const [bekle, setBekle] = useState(false);
  async function gonder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBekle(true); setHata(null);
    try {
      const r = await fetch("/api/platform/giris", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ eposta: f.get("eposta"), sifre: f.get("sifre"), kod: f.get("kod") }),
      });
      const j = (await r.json().catch(() => null)) as { ok?: boolean; hata?: string; yonlendir?: string } | null;
      if (r.ok && j?.ok) { window.location.assign(j.yonlendir ?? "/platform"); return; }
      setHata(j?.hata ?? "Giriş yapılamadı.");
    } catch { setHata("Bağlantı hatası."); }
    setBekle(false);
  }
  return (
    <form onSubmit={gonder} className="flex flex-col gap-4" data-testid="platform-giris-formu">
      <label className="flex flex-col gap-1 text-sm font-medium">E-posta
        <Input name="eposta" type="email" autoComplete="username" required />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">Şifre
        <Input name="sifre" type="password" autoComplete="current-password" required />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">Doğrulama kodu (6 hane)
        <Input name="kod" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required className="tracking-[0.4em]" />
      </label>
      {hata && <p role="alert" data-testid="platform-giris-hata" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{hata}</p>}
      <Button type="submit" disabled={bekle}>{bekle ? "Giriş yapılıyor…" : "Giriş yap"}</Button>
    </form>
  );
}
