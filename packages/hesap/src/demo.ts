/**
 * Demo "bugün" tarihi — apps/web DIŞINDAki kodun tek kaynağı.
 * Ortam değişkeni DEMO_BUGUN (YYYY-MM-DD) ile ezilebilir.
 * Not: demo verisi (demo-dosyalar/demo-veri) 2026-11-28 referans tarihiyle üretilmiştir;
 * farklı bir tarih yalnızca ekran/hesap denemeleri içindir, kontrol.ts sayıları varsayılan tarihte doğrulanır.
 */
export const DEMO_BUGUN_VARSAYILAN = "2026-11-28";

function gecerli(s: string | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const _env = typeof process !== "undefined" ? process.env?.DEMO_BUGUN : undefined;
export const DEMO_BUGUN: string = gecerli(_env) ? _env : DEMO_BUGUN_VARSAYILAN;
