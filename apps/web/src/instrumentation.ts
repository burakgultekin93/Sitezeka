// Next.js sunucu açılışında bir kez çalışır. DEMO_MODE=false iken zorunlu ortam değişkenleri yoksa sunucu başlamaz.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { pilotOrtamHatalari } = await import("@/lib/pilot-ortam");
  const hatalar = pilotOrtamHatalari(process.env);
  if (hatalar.length) {
    const m = `[pilot] Ortam hatalı, sunucu başlatılmıyor:\n - ${hatalar.join("\n - ")}`;
    console.error(m);
    throw new Error(m);
  }
}
