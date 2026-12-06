// PIL-A: pilot/gerçek kurulumda (DEMO_MODE=false) zorunlu ortam değişkenleri. Eksikse uygulama BAŞLAMAZ (instrumentation.ts).
// Saf fonksiyon (test edilebilir); process.env'i parametre alır.
export function pilotOrtamHatalari(env: Record<string, string | undefined>): string[] {
  if (env.DEMO_MODE !== "false") return [];
  const h: string[] = [];
  if (!env.OTURUM_GIZLI || env.OTURUM_GIZLI.length < 16) h.push("OTURUM_GIZLI tanımlı değil veya 16 karakterden kısa (oturum imzası için zorunlu).");
  // ACIK_KAYIT=true (herkese açık kayıt): kapı uygulanmaz, ekranları oturum korur -> ERISIM_SIFRE zorunlu değil (varsa yok sayılır).
  if (env.ACIK_KAYIT !== "true" && (!env.ERISIM_SIFRE || env.ERISIM_SIFRE.trim().length < 8)) h.push("ERISIM_SIFRE tanımlı değil veya 8 karakterden kısa (internete açık kurulumda erişim kapısı zorunlu; herkese açık kayıt için ACIK_KAYIT=true).");
  if (!env.DATABASE_URL || !env.DATABASE_URL.startsWith("file:")) h.push("DATABASE_URL tanımlı değil (örn. file:/data/sitezeka.db).");
  return h;
}
