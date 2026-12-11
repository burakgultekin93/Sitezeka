// B6: TOTP sırrı AES-256-GCM ile şifreli saklanır (anahtar = SHA-256("sz-platform-totp-v1|" + OTURUM_GIZLI)).
// UYARI: OTURUM_GIZLI değişirse kayıtlı TOTP sırları çözülemez; platform yöneticisi CLI ile yeniden oluşturulur.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

function anahtar(): Buffer {
  const g = process.env.OTURUM_GIZLI;
  if (!g || g.length < 16) throw new Error("OTURUM_GIZLI tanımlı değil (en az 16 karakter). Platform girişi için zorunlu.");
  return createHash("sha256").update(`sz-platform-totp-v1|${g}`).digest();
}

export function sirSifrele(sir: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", anahtar(), iv);
  const ct = Buffer.concat([c.update(sir, "utf8"), c.final()]);
  return `v1:${iv.toString("hex")}:${c.getAuthTag().toString("hex")}:${ct.toString("hex")}`;
}

/** Çözemezse (bozuk/anahtar farklı) null. */
export function sirCoz(kayit: string | null | undefined): string | null {
  const p = String(kayit ?? "").split(":");
  if (p.length !== 4 || p[0] !== "v1") return null;
  // Sıkı biçim: küçük harfli, çift uzunluklu hex; iv 12 bayt, etiket 16 bayt (kısa GCM etiketi sahteciliğe açıktır).
  const hex = /^[0-9a-f]+$/;
  if (!p.slice(1).every((x) => x!.length % 2 === 0 && hex.test(x!))) return null;
  if (p[1]!.length !== 24 || p[2]!.length !== 32) return null;
  try {
    const d = createDecipheriv("aes-256-gcm", anahtar(), Buffer.from(p[1]!, "hex"), { authTagLength: 16 });
    d.setAuthTag(Buffer.from(p[2]!, "hex"));
    return Buffer.concat([d.update(Buffer.from(p[3]!, "hex")), d.final()]).toString("utf8");
  } catch { return null; }
}
