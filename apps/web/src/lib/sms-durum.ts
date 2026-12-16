// SMS-0: tek anahtar. SMS_AKTIF=true yalnız gerçek SMS sağlayıcı bağlandığında açılır; varsayılan kapalı.
// Kapalıyken: kullanıcı geçici şifreyle eklenir ve giriş bilgisi yönetici tarafından elle iletilir (WhatsApp vb.).
// DEMO_MODE'dan bağımsızdır (demo girişi kodu ekranda göstermeye devam eder). Yalnız sunucuda okunur.
export function smsAktif(env: Record<string, string | undefined> = process.env): boolean {
  return (env.SMS_AKTIF ?? "").trim().toLowerCase() === "true";
}
