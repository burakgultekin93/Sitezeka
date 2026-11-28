import type { Fis } from "./tipler";

export interface MotorBakiye {
  cariId: string;
  borcBakiyesiKurus: number; // bakiyeHesapla().borcBakiyesiKurus
  alacakBakiyesiKurus: number; // bakiyeHesapla().alacakBakiyesiKurus
}
export interface UzlastirmaFarki {
  cariId: string;
  hesap: "120" | "340";
  motorKurus: number;
  defterKurus: number;
  farkKurus: number; // defter − motor
}
export interface UzlastirmaSonuc {
  tamam: boolean;
  kontrolEdilenCari: number;
  farklar: UzlastirmaFarki[];
}

/**
 * Kimlik: 120 bakiyesi (B−A) = motor borcBakiyesi; 340 bakiyesi (A−B) = motor alacakBakiyesi.
 * Defterde olup motor listesinde olmayan cari motor için 0 sayılır.
 */
export function uzlastirma(fisler: Fis[], motorBakiyeleri: MotorBakiye[]): UzlastirmaSonuc {
  const d = new Map<string, { b120: number; a340: number }>();
  for (const f of fisler)
    for (const s of f.satirlar) {
      if (!s.cariId || (s.hesapKod !== "120" && s.hesapKod !== "340")) continue;
      const x = d.get(s.cariId) ?? { b120: 0, a340: 0 };
      if (s.hesapKod === "120") x.b120 += s.borcKurus - s.alacakKurus;
      else x.a340 += s.alacakKurus - s.borcKurus;
      d.set(s.cariId, x);
    }
  const motor = new Map(motorBakiyeleri.map((m) => [m.cariId, m]));
  const ids = [...new Set([...motor.keys(), ...d.keys()])].sort();
  const farklar: UzlastirmaFarki[] = [];
  for (const id of ids) {
    const m = motor.get(id);
    const x = d.get(id) ?? { b120: 0, a340: 0 };
    const m120 = m?.borcBakiyesiKurus ?? 0;
    const m340 = m?.alacakBakiyesiKurus ?? 0;
    if (x.b120 !== m120) farklar.push({ cariId: id, hesap: "120", motorKurus: m120, defterKurus: x.b120, farkKurus: x.b120 - m120 });
    if (x.a340 !== m340) farklar.push({ cariId: id, hesap: "340", motorKurus: m340, defterKurus: x.a340, farkKurus: x.a340 - m340 });
  }
  return { tamam: farklar.length === 0, kontrolEdilenCari: ids.length, farklar };
}

/** Defterde yazılmış tazminat tahakkuku (cari): AKTIF TAZMINAT_TAHAKKUK fişlerinde 642 karşılığı 120 borç − alacak. */
export function yazilmisTazminat(fisler: Fis[], cariId: string): number {
  let t = 0;
  for (const f of fisler) {
    if (f.tur !== "TAZMINAT_TAHAKKUK" || f.durum !== "AKTIF") continue;
    for (const s of f.satirlar) if (s.hesapKod === "120" && s.cariId === cariId) t += s.borcKurus - s.alacakKurus;
  }
  return t;
}
