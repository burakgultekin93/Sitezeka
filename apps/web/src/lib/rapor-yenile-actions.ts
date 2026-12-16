"use server";
// RP-3c: rapor ekranı "Yenile": sunucu önbelleğini (surum-onbellek) atlatır; ardından istemci router.refresh() çağırır. Veri yazmaz.
import { izinGerekli } from "@/lib/yetki";
import { veriSurumunuArtir } from "@/lib/veri/surum-onbellek";

export async function raporYenileAction(): Promise<{ ok: boolean }> {
  try { await izinGerekli("okuma.mali"); } catch { return { ok: false }; }
  veriSurumunuArtir();
  return { ok: true };
}
