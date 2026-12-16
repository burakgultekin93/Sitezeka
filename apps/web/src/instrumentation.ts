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

// Sayfa / route handler / server action içindeki yakalanmamış hatalar: yapılandırılmış, kişisel veriden arındırılmış kayıt (lib/log.ts).
export async function onRequestError(
  err: unknown,
  istek: { path: string; method: string; headers: Record<string, string | string[] | undefined> },
  baglam: { routeType?: string; routePath?: string },
) {
  // Koşul BİÇİMİ önemli: Next bu kalıbı Edge paketinden ayıklar (node:fs içeren log.ts Edge'e girmesin).
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { istekHatasiKaydet } = await import("@/lib/log");
    await istekHatasiKaydet(err, istek, baglam);
  }
}
