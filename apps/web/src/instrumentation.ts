// Next.js sunucu açılışında bir kez çalışır. DEMO_MODE=false iken zorunlu ortam değişkenleri yoksa sunucu BAŞLAMAZ (süreç çıkar):
// yarım yapılandırılmış bir kurulum gerçek veriyle çalışmasın (konteyner restart döngüsüne girer, log'da neden yazar).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { pilotOrtamHatalari } = await import("@/lib/pilot-ortam");
  const hatalar = pilotOrtamHatalari(process.env);
  if (hatalar.length) {
    console.error(`[pilot] Ortam hatalı, sunucu başlatılmıyor:\n - ${hatalar.join("\n - ")}`);
    const surec = process as unknown as { exit(kod: number): never }; // Edge derleyicisi statik Node API uyarısı vermesin
    surec.exit(1);
  }
}
